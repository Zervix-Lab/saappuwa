import { fill } from "./i18n/fill";

/** wa.me link: number without "+", message URL-encoded. */
export const waLink = (e164: string, text: string) => `https://wa.me/${e164.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

export const formatRs = (n: number) => n.toLocaleString("en-LK");

/** Item order message, e.g. "Hi! I'd like to order this:\nRibbon cake - Rs. 3,500\nhttps://…". */
export const itemMessage = (template: string, name: string, price: number, url: string) =>
  fill(template, { name, price: formatRs(price), url });
