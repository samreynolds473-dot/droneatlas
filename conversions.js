/* Google Ads helper for the static export.
   Labels match lib/conversions.ts. An empty label sends no conversion. */
(function () {
  var AW = "AW-18604061337";
  var SEND_TO = {
    quote_form: "",
    phone_click: "",
    whatsapp_click: "",
    email_click: ""
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function () {
      window.dataLayer.push(arguments);
    };

  function conversion(key) {
    var label = SEND_TO[key];
    if (!label) return;
    window.gtag("event", "conversion", { send_to: AW + "/" + label });
  }

  function quoteForm() {
    conversion("quote_form");
    window.gtag("event", "generate_lead");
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
    if (key) conversion(key);
    window.gtag("event", "contact", { method: method });
  }

  function methodFromHref(href) {
    if (!href) return "";
    var value = String(href).toLowerCase();
    if (value.indexOf("tel:") === 0) return "phone";
    if (value.indexOf("mailto:") === 0) return "email";
    if (
      value.indexOf("wa.me") !== -1 ||
      value.indexOf("api.whatsapp.com") !== -1 ||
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

  window.daTrack = { quoteForm: quoteForm, contact: contact };
})();
