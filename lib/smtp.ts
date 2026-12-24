import { randomUUID } from "node:crypto";
import net from "node:net";
import tls from "node:tls";

/**
 * A small SMTP sender on Node's own net/tls (no package). Enough for Gmail
 * (smtp.gmail.com, an "app password") or any SMTP host: STARTTLS on 587,
 * implicit TLS on 465, AUTH PLAIN / LOGIN, UTF-8 subject and body.
 *
 * Safety: a password is never sent over an unencrypted connection to a remote
 * host; header values can't contain line breaks (no header injection); every
 * step has a timeout.
 */

export type SmtpConfig = { host: string; port: number; secure: boolean; user?: string; pass?: string };
export type SmtpMessage = { from: string; to: string; subject: string; text: string; html: string };

const TIMEOUT_MS = 15_000;
const CRLF = "\r\n";
const isLoopback = (h: string) => h === "localhost" || h === "127.0.0.1" || h === "::1";

/** "Saappuwa <no-reply@saappuwa.com>" → { name, address } */
export function parseAddress(v: string): { name: string; address: string } {
  const m = /^\s*(?:"?([^"<]*?)"?\s*)?<([^<>\s]+)>\s*$/.exec(v);
  return m ? { name: (m[1] ?? "").trim(), address: m[2] } : { name: "", address: v.trim() };
}
const noBreaks = (s: string, what: string) => {
  if (/[\r\n]/.test(s)) throw new Error(`SMTP: line break in ${what}`);
  return s;
};
/** RFC 2047 encoded-word(s) for non-ASCII header text (each word ≤ 75 chars). */
const encodeHeader = (s: string) => {
  noBreaks(s, "header");
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  const out: string[] = [];
  let chunk = "";
  for (const ch of s) {
    if (Buffer.byteLength(chunk + ch) > 36) { out.push(chunk); chunk = ""; } // 36 bytes → 48 base64 chars + 12 framing
    chunk += ch;
  }
  if (chunk) out.push(chunk);
  return out.map((c) => `=?UTF-8?B?${Buffer.from(c).toString("base64")}?=`).join(" ");
};
const b64Lines = (s: string) => (Buffer.from(s, "utf8").toString("base64").match(/.{1,76}/g) ?? [""]).join(CRLF);

/** The full RFC 5322 message: multipart/alternative with a plain-text and an HTML part, both base64 UTF-8. */
export function buildMessage(m: SmtpMessage, domain: string): string {
  const from = parseAddress(noBreaks(m.from, "from"));
  const to = parseAddress(noBreaks(m.to, "to"));
  const boundary = `=_saappuwa_${randomUUID()}`;
  const fromHeader = from.name ? `${encodeHeader(from.name)} <${from.address}>` : from.address;
  return [
    `From: ${fromHeader}`,
    `To: ${to.address}`,
    `Subject: ${encodeHeader(m.subject)}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${randomUUID()}@${domain}>`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    ``,
    `--${boundary}`,
    `Content-Type: text/plain; charset=UTF-8`,
    `Content-Transfer-Encoding: base64`,
    ``,
    b64Lines(m.text),
    `--${boundary}`,
    `Content-Type: text/html; charset=UTF-8`,
    `Content-Transfer-Encoding: base64`,
    ``,
    b64Lines(m.html),
    `--${boundary}--`,
    ``,
  ].join(CRLF);
}

type Reply = { code: number; lines: string[] };

class Conn {
  private buf = "";
  private waiters: ((r: Reply) => void)[] = [];
  private queue: Reply[] = [];
  private error: Error | null = null;
  private fail: ((e: Error) => void)[] = [];
  constructor(public sock: net.Socket) {
    this.attach(sock);
  }
  private attach(sock: net.Socket) {
    sock.setTimeout(TIMEOUT_MS, () => this.die(new Error("SMTP: timeout")));
    sock.on("error", (e) => this.die(e));
    sock.on("close", () => this.die(new Error("SMTP: connection closed")));
    sock.on("data", (d) => {
      this.buf += d.toString("utf8");
      let i: number;
      const lines: string[] = [];
      while ((i = this.buf.indexOf("\n")) >= 0) {
        lines.push(this.buf.slice(0, i).replace(/\r$/, ""));
        this.buf = this.buf.slice(i + 1);
      }
      for (const l of lines) this.line(l);
    });
  }
  private pending: string[] = [];
  private line(l: string) {
    this.pending.push(l);
    if (/^\d{3} /.test(l) || /^\d{3}$/.test(l)) {
      const r = { code: Number(l.slice(0, 3)), lines: this.pending };
      this.pending = [];
      const w = this.waiters.shift();
      if (w) w(r);
      else this.queue.push(r);
    }
  }
  private die(e: Error) {
    if (this.error) return;
    this.error = e;
    for (const f of this.fail.splice(0)) f(e);
    this.sock.destroy();
  }
  /** Swap the plain socket for a TLS one (after STARTTLS) and keep reading replies. */
  upgrade(host: string) {
    this.sock.removeAllListeners("data");
    this.sock.removeAllListeners("close");
    this.sock.removeAllListeners("error");
    this.sock.setTimeout(0);
    const secured = tls.connect({ socket: this.sock, servername: net.isIP(host) ? undefined : host, rejectUnauthorized: !isLoopback(host) });
    this.buf = "";
    this.pending = [];
    this.sock = secured;
    this.attach(secured);
    return new Promise<void>((res, rej) => {
      secured.once("secureConnect", () => res());
      this.fail.push(rej);
    });
  }
  read(): Promise<Reply> {
    if (this.error) return Promise.reject(this.error);
    const q = this.queue.shift();
    if (q) return Promise.resolve(q);
    return new Promise((res, rej) => {
      this.waiters.push(res);
      this.fail.push(rej);
    });
  }
  write(s: string) {
    if (this.error) throw this.error;
    this.sock.write(s);
  }
  async cmd(line: string, ok: number[]): Promise<Reply> {
    this.write(line + CRLF);
    return this.expect(ok, line.split(" ")[0]);
  }
  async expect(ok: number[], what: string): Promise<Reply> {
    const r = await this.read();
    if (!ok.includes(r.code)) throw new Error(`SMTP ${what}: ${r.lines.join(" | ").slice(0, 200)}`);
    return r;
  }
  close() {
    this.sock.destroy();
  }
}

/** Send one message. Throws (with a short reason) if anything goes wrong. */
export async function smtpSend(cfg: SmtpConfig, msg: SmtpMessage): Promise<void> {
  const from = parseAddress(msg.from).address;
  const to = parseAddress(msg.to).address;
  if (!/^[^\s<>@]+@[^\s<>@]+$/.test(from) || !/^[^\s<>@]+@[^\s<>@]+$/.test(to)) throw new Error("SMTP: bad address");
  const domain = from.split("@")[1];
  const raw = buildMessage(msg, domain);
  const sock: net.Socket = cfg.secure
    ? tls.connect({ host: cfg.host, port: cfg.port, servername: net.isIP(cfg.host) ? undefined : cfg.host, rejectUnauthorized: !isLoopback(cfg.host) })
    : net.connect({ host: cfg.host, port: cfg.port });
  const c = new Conn(sock);
  const overall = setTimeout(() => c.close(), TIMEOUT_MS * 2);
  try {
    await c.expect([220], "greeting");
    let hello = await c.cmd(`EHLO ${domain}`, [250]);
    let encrypted = cfg.secure;
    if (!encrypted && hello.lines.some((l) => /STARTTLS/i.test(l))) {
      await c.cmd("STARTTLS", [220]);
      await c.upgrade(cfg.host);
      encrypted = true;
      hello = await c.cmd(`EHLO ${domain}`, [250]);
    }
    if (cfg.user) {
      if (!encrypted && !isLoopback(cfg.host)) throw new Error("SMTP: refusing to send a password without TLS (use port 587 with STARTTLS, or 465)");
      const authLine = hello.lines.map((l) => l.toUpperCase()).find((l) => /AUTH[ =]/.test(l)) ?? "";
      if (authLine.includes("PLAIN") || !authLine.includes("LOGIN")) {
        await c.cmd(`AUTH PLAIN ${Buffer.from(`\0${cfg.user}\0${cfg.pass ?? ""}`).toString("base64")}`, [235]);
      } else {
        await c.cmd("AUTH LOGIN", [334]);
        await c.cmd(Buffer.from(cfg.user).toString("base64"), [334]);
        await c.cmd(Buffer.from(cfg.pass ?? "").toString("base64"), [235]);
      }
    }
    await c.cmd(`MAIL FROM:<${from}>`, [250]);
    await c.cmd(`RCPT TO:<${to}>`, [250, 251]);
    await c.cmd("DATA", [354]);
    c.write(raw.replace(/^\./gm, "..") + CRLF + "." + CRLF); // dot-stuffing, then the end-of-data marker
    await c.expect([250], "message");
    try {
      c.write("QUIT" + CRLF);
    } catch {
      /* already closed: fine */
    }
  } finally {
    clearTimeout(overall);
    c.close();
  }
}
