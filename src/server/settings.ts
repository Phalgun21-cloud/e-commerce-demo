import { all, run } from "./db.ts";
import { brand } from "../config/brand.ts";

export const SETTING_DEFAULTS: Record<string, string> = {
  store_name: brand.name,
  contact_email: "hello@example.com",
  contact_phone: "+91 99999 99999",
  whatsapp_number: brand.whatsappDefault,
  instagram_url: brand.instagram,
  free_shipping_above: "1999",
  flat_shipping: "79",
  cod_enabled: "1",
  cod_fee: "49",
  cod_max_order: "15000",
  online_enabled: "1",
  gstin: "",
  order_seq: "0",
  express_fee: "199",
  standard_days: "4–7 working days",
  express_days: "1–3 working days",
  address: "Store address to be confirmed, Pune, Maharashtra",
  announcement: "THE NEW SEASON IS HERE — DISCOVER CHECKOUT|FREE SHIPPING ABOVE ₹1,999|EASY 7-DAY RETURNS",
  hero_title: "NOT MADE TO BLEND IN.",
  hero_text: "Your everyday. Your rules. Your style.",
  story_title: "WEAR WHAT FEELS LIKE YOU.",
  story_text: "Checkout is for people who dress for themselves. We make streetwear and sharp Western staples, so your wardrobe can be as layered as you are. No dress codes, no seasons you have to follow, just clothes made to be worn your way. (Demonstration copy: edit in Admin > Content.)",
  campaign_title: "YOUR STYLE HAS NO RULES.",
  campaign_text: "Oversized, tailored, embroidered, distressed. Mix it however you want. That is the point.",
  policy_shipping: "",
  policy_returns: "",
  faq: "",
};

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const out = { ...SETTING_DEFAULTS };
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export async function setSetting(key: string, value: string) {
  await run("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", key, value);
}
