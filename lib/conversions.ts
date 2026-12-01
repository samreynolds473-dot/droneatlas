/** Google Ads conversion labels.
 *  The live site is a static export, so the browser copy is /conversions.js.
 *  Keep the empty strings here and in that file the same.
 *  Fill a label with the Google Ads send_to suffix (the part after AW-18604061337/).
 *  An empty label does not send a conversion. */
export const GOOGLE_ADS_ID = "AW-18604061337";

export const conversionLabels = {
  quote_form: "",
  phone_click: "",
  whatsapp_click: "",
  email_click: "",
} as const;

export type ConversionKey = keyof typeof conversionLabels;

type Gtag = (...args: unknown[]) => void;

function gtag(): Gtag | null {
  if (typeof window === "undefined") return null;
  const fn = (window as Window & { gtag?: Gtag }).gtag;
  return typeof fn === "function" ? fn : null;
}

/** Sends a Google Ads conversion only when that label has been filled in. */
export function trackConversion(key: ConversionKey) {
  const label = conversionLabels[key];
  const fn = gtag();
  if (!label || !fn) return;
  fn("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${label}` });
}

/** Successful quote or contact form. Always records a lead. */
export function trackQuoteForm() {
  trackConversion("quote_form");
  gtag()?.("event", "generate_lead");
}

/** A click on a phone, WhatsApp, or email link. */
export function trackContact(method: "phone" | "whatsapp" | "email") {
  const key =
    method === "phone"
      ? "phone_click"
      : method === "whatsapp"
        ? "whatsapp_click"
        : "email_click";
  trackConversion(key);
  gtag()?.("event", "contact", { method });
}
