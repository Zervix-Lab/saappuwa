import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

/**
 * Password hashing with Node's built-in scrypt (no extra dependency).
 * Stored as "scrypt$N$r$p$<salt b64>$<hash b64>" so parameters can be raised later.
 */
const N = 16384;
const R = 8;
const P = 1;
const KEYLEN = 64;

const scrypt = (pw: string, salt: Buffer, opts: ScryptOptions) =>
  new Promise<Buffer>((res, rej) => scryptCb(pw.normalize("NFKC"), salt, KEYLEN, opts, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, { N, r: R, p: P });
  return ["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(pw: string, stored: string | null | undefined): Promise<boolean> {
  const parts = (stored ?? "").split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [n, r, p] = parts.slice(1, 4).map(Number);
  const salt = Buffer.from(parts[4], "base64");
  const want = Buffer.from(parts[5], "base64");
  const got = await scrypt(pw, salt, { N: n, r, p, maxmem: 256 * n * r });
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Same work as a real check, so "no such email" and "wrong password" take the same time. */
let dummy: Promise<string> | null = null;
export async function burnPasswordCheck(pw: string) {
  dummy ??= hashPassword("timing-equalizer");
  await verifyPassword(pw, await dummy);
}
