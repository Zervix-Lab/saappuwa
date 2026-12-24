/**
 * One layout for every notice we email a seller: the message in English AND Sinhala
 * (we don't store a language per seller), a button for each language, plain-text twin.
 * Pure functions: nothing here touches the database. All text is HTML-escaped.
 */

export type MailBlock = {
  /** Short paragraphs, in order. */
  paras: string[];
  /** One button (label + absolute link). */
  cta?: { label: string; href: string };
  /** A small grey line under the button. */
  note?: string;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const SEP = "────────";

function blockText(b: MailBlock) {
  return [...b.paras, ...(b.cta ? [b.cta.label + ": " + b.cta.href] : []), ...(b.note ? [b.note] : [])].join("\n\n");
}
function blockHtml(b: MailBlock, si: boolean) {
  const lh = si ? "1.7" : "1.55";
  return [
    ...b.paras.map((p) => `<p style="font-size:15px;line-height:${lh};margin:0 0 12px">${esc(p)}</p>`),
    b.cta
      ? `<p style="margin:20px 0"><a href="${esc(b.cta.href)}" style="display:inline-block;background:#0B0D12;color:#fff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:999px">${esc(b.cta.label)}</a></p>`
      : "",
    b.note ? `<p style="font-size:13px;color:#5B6270;line-height:${lh};margin:0">${esc(b.note)}</p>` : "",
  ].join("");
}

export function renderBilingual(subject: string, en: MailBlock, si: MailBlock) {
  const text = [blockText(en), SEP, blockText(si), "Saappuwa · saappuwa.com"].join("\n\n");
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#0B0D12">
<p style="font-size:22px;font-weight:800;margin:0 0 16px">Saappuwa<span style="color:#F5B700">.</span></p>
${blockHtml(en, false)}
<hr style="border:0;border-top:1px solid #E3E7EE;margin:24px 0">
${blockHtml(si, true)}</div>`;
  return { subject, text, html };
}
