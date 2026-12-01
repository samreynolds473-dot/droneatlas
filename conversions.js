/* Google Ads helper. Keep GOOGLE_ADS_ID and CONVERSION_LABELS
   identical to lib/conversions.ts. Empty labels send no conversion.
   The same interaction is ignored for 1.5s so touch+click and a
   double submit count once. */
(function () {
  if (window.__daTrackBound) return;
  window.__daTrackBound = true;

  var GOOGLE_ADS_ID = "AW-18604061337";
  var CONVERSION_LABELS = {
    phone_click: "YwUlCLK2h8MdEJnljadF",
    whatsapp_click: "LoQmCK-2h8MdEJnljadF",
    email_click: "",
    form_submit: "b9lJCLDehsMdEJnljadF"
  };
  var DEDUPE_MS = 1500;
  var lastAt = {};

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
  }

  function once(key, fn) {
    var now = Date.now();
    if (lastAt[key] && now - lastAt[key] < DEDUPE_MS) return;
    lastAt[key] = now;
    fn();
  }

  function conversion(key) {
    var label = CONVERSION_LABELS[key];
    if (!label) return;
    window.gtag("event", "conversion", {
      send_to: GOOGLE_ADS_ID + "/" + label,
      transport_type: "beacon"
    });
  }

  function formSubmit() {
    once("form_submit", function () {
      conversion("form_submit");
      window.gtag("event", "generate_lead", { transport_type: "beacon" });
    });
  }

  function contact(method) {
    var key =
      method === "phone"
        ? "phone_click"
        : method === "whatsapp"
          ? "whatsapp_click"
          : method === "email"
            ? "email_click"
            : "";
    once("contact:" + method, function () {
      if (key) conversion(key);
      window.gtag("event", "contact", {
        method: method,
        transport_type: "beacon"
      });
    });
  }

  function methodFromHref(href) {
    if (!href) return "";
    var value = String(href).toLowerCase();
    if (value.indexOf("tel:") === 0) return "phone";
    if (value.indexOf("mailto:") === 0) return "email";
    if (
      value.indexOf("wa.me") !== -1 ||
      value.indexOf("api.whatsapp.com") !== -1 ||
      value.indexOf("whatsapp:") === 0 ||
      value.indexOf("whatsapp") !== -1
    ) {
      return "whatsapp";
    }
    return "";
  }

  document.addEventListener(
    "click",
    function (event) {
      var node = event.target;
      var link = node && node.closest ? node.closest("a") : null;
      if (!link) return;
      var method = methodFromHref(link.getAttribute("href") || "");
      if (!method) return;
      contact(method);
    },
    true
  );

  window.daTrack = { formSubmit: formSubmit, quoteForm: formSubmit, contact: contact };
})();
