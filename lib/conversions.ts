/** Paste the final Google Ads ID and conversion labels here.
 *  The live site is a static export, so keep this file and /conversions.js in sync.
 *  The tag URL in each page uses the same ID.
 *  A label is the suffix after the ID. An empty label does not send a conversion. */
export const GOOGLE_ADS_ID = "AW-18604061337";

export const conversionLabels = {
  phone_click: "YwUlCLK2h8MdEJnljadF",
  whatsapp_click: "LoQmCK-2h8MdEJnljadF",
  email_click: "",
  form_submit: "b9lJCLDehsMdEJnljadF",
} as const;

export type ConversionKey = keyof typeof conversionLabels;

/** 90 days. A stored click ID is replaced only when a different one arrives. */
export const CLICK_ID_MAX_AGE = 90 * 24 * 60 * 60;

export const clickIdCookies = {
  gclid: "_da_gclid",
  gbraid: "_da_gbraid",
  wbraid: "_da_wbraid",
} as const;

/** No I, O, 0 or 1, so a ref can be read back from a screenshot. */
export const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const REF_COOKIE = "_da_ref";

/** Public publishable key. The table allows anonymous insert only. */
export const LEADLOG = {
  url: "https://bcownjuaedikbuhzgvsl.supabase.co",
  key: "sb_publishable_CcW-6Dk3Wu62rA1peTpE7w_lesToezw",
};

type Gtag = (...args: unknown[]) => void;

function gtag(): Gtag | null {
  if (typeof window === "undefined") return null;
  const fn = (window as Window & { gtag?: Gtag }).gtag;
  return typeof fn === "function" ? fn : null;
}

/** Sends one Google Ads conversion when that label is filled in. */
export function trackConversion(key: ConversionKey) {
  const label = conversionLabels[key];
  const fn = gtag();
  if (!label || !fn) return;
  fn("event", "conversion", {
    send_to: `${GOOGLE_ADS_ID}/${label}`,
    transport_type: "beacon",
  });
}

/** One successful quote or contact form. */
export function trackFormSubmit() {
  trackConversion("form_submit");
  gtag()?.("event", "generate_lead", { transport_type: "beacon" });
}

/** One click on a phone, WhatsApp, or email link. */
export function trackContact(method: "phone" | "whatsapp" | "email") {
  const key =
    method === "phone"
      ? "phone_click"
      : method === "whatsapp"
        ? "whatsapp_click"
        : "email_click";
  trackConversion(key);
  gtag()?.("event", "contact", { method, transport_type: "beacon" });
}
