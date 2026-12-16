/* Google Ads helper. Keep GOOGLE_ADS_ID, CONVERSION_LABELS, cookie
   names, the ref alphabet and LEADLOG identical to lib/conversions.ts.
   Empty labels send no conversion. The same interaction is ignored for
   1.5s so touch+click and a double submit count once. */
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
  var COOKIE_MAX_AGE = 90 * 24 * 60 * 60;
  var REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  /* Public publishable key. The table allows anonymous insert only. */
  var LEADLOG = {
    url: "https://bcownjuaedikbuhzgvsl.supabase.co",
    key: "sb_publishable_CcW-6Dk3Wu62rA1peTpE7w_lesToezw"
  };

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

  /* gtag hands the hit off asynchronously. A WhatsApp or tel click
     navigates away in the same turn, which cancels that request before
     Google or Tag Assistant can record it. Wait for event_callback, and
     at least 700ms, before following the link. */
  function gtagEvent(name, fields, done) {
    var payload = { transport_type: "beacon" };
    if (fields) {
      for (var key in fields) {
        if (Object.prototype.hasOwnProperty.call(fields, key)) payload[key] = fields[key];
      }
    }
    if (!done) {
      window.gtag("event", name, payload);
      return;
    }
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      done();
    }
    payload.event_callback = finish;
    window.gtag("event", name, payload);
    window.setTimeout(finish, 1000);
  }

  function conversion(key, done) {
    var label = CONVERSION_LABELS[key];
    if (!label) {
      if (done) done();
      return false;
    }
    gtagEvent("conversion", { send_to: GOOGLE_ADS_ID + "/" + label }, done);
    return true;
  }

  function formSubmit() {
    once("form_submit", function () {
      conversion("form_submit");
      gtagEvent("generate_lead");
    });
  }

  function getCookie(name) {
    var parts = document.cookie ? document.cookie.split("; ") : [];
    var prefix = encodeURIComponent(name) + "=";
    var plain = name + "=";
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (part.indexOf(prefix) === 0) return decodeURIComponent(part.slice(prefix.length));
      if (part.indexOf(plain) === 0) return decodeURIComponent(part.slice(plain.length));
    }
    return "";
  }

  function setCookie(name, value) {
    var secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie =
      encodeURIComponent(name) +
      "=" +
      encodeURIComponent(value) +
      "; Path=/; Max-Age=" +
      COOKIE_MAX_AGE +
      "; SameSite=Lax" +
      secure;
  }

  function captureClickIds() {
    var params;
    try {
      params = new URLSearchParams(location.search);
    } catch (err) {
      return;
    }
    ["gclid", "gbraid", "wbraid"].forEach(function (name) {
      var incoming = params.get(name);
      if (!incoming) return;
      var cookie = "_da_" + name;
      var stored = getCookie(cookie);
      if (stored && stored === incoming) return;
      setCookie(cookie, incoming);
      setCookie(cookie + "_ts", String(Date.now()));
    });
  }

  function clickIds() {
    return {
      gclid: getCookie("_da_gclid"),
      gbraid: getCookie("_da_gbraid"),
      wbraid: getCookie("_da_wbraid"),
      created: {
        gclid: getCookie("_da_gclid_ts"),
        gbraid: getCookie("_da_gbraid_ts"),
        wbraid: getCookie("_da_wbraid_ts")
      }
    };
  }

  function randomRef() {
    var bytes = new Uint8Array(5);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var out = "";
    for (var n = 0; n < bytes.length; n++) out += REF_ALPHABET[bytes[n] % REF_ALPHABET.length];
    return out;
  }

  function ref() {
    var existing = getCookie("_da_ref");
    if (existing && /^[A-HJ-NP-Z2-9]{5}$/.test(existing)) return existing;
    var created = randomRef();
    setCookie("_da_ref", created);
    setCookie("_da_ref_ts", String(Date.now()));
    return created;
  }

  function decorateWhatsApp(href) {
    var code = ref();
    var suffix = " (ref " + code + ")";
    try {
      var url = new URL(href, location.href);
      var host = url.hostname.replace(/^www\./, "");
      if (host !== "wa.me" && host !== "api.whatsapp.com") return href;
      var text = url.searchParams.get("text") || "";
      if (/\(ref [A-HJ-NP-Z2-9]{5}\)/.test(text)) return url.toString();
      url.searchParams.set("text", text ? text + suffix : "(ref " + code + ")");
      return url.toString();
    } catch (err) {
      return href;
    }
  }

  function leadLog() {
    if (!LEADLOG.url || !LEADLOG.key) return;
    var ids = clickIds();
    var payload = {
      ref: ref(),
      gclid: ids.gclid || "",
      gbraid: ids.gbraid || "",
      wbraid: ids.wbraid || "",
      page: location.pathname,
      lang: document.documentElement.lang === "en" ? "en" : "he"
    };
    try {
      fetch(LEADLOG.url + "/rest/v1/wa_leads", {
        method: "POST",
        keepalive: true,
        headers: {
          apikey: LEADLOG.key,
          Authorization: "Bearer " + LEADLOG.key,
          Prefer: "return=minimal",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }).catch(function () {});
    } catch (err) {}
  }

  function contact(method, done) {
    var key =
      method === "phone"
        ? "phone_click"
        : method === "whatsapp"
          ? "whatsapp_click"
          : method === "email"
            ? "email_click"
            : "";
    var ran = false;
    once("contact:" + method, function () {
      ran = true;
      if (method === "whatsapp") leadLog();
      var pending = 1;
      if (key && CONVERSION_LABELS[key]) pending++;
      function step() {
        pending--;
        if (pending === 0 && done) done();
      }
      if (key && CONVERSION_LABELS[key]) conversion(key, step);
      gtagEvent("contact", { method: method }, step);
    });
    return ran;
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

  function isDirectWhatsApp(href) {
    return /https?:\/\/(?:www\.)?(?:wa\.me|api\.whatsapp\.com)\//i.test(String(href || ""));
  }

  captureClickIds();

  var WA_MESSAGE = "היי, אשמח לשמוע על מיפוי ברחפן";
  var SERVICE_STYLE_ID = "da-service-actions-style";

  function ensureServiceStyle() {
    if (document.getElementById(SERVICE_STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = SERVICE_STYLE_ID;
    style.textContent =
      "#da-service-actions{display:flex;gap:.5rem;margin-top:1.25rem;align-items:stretch}" +
      "#da-service-actions .btn{flex:1 1 0;min-height:44px;height:3.25rem;padding-inline:.85rem}" +
      "@media (min-width:768px){#da-service-actions{display:none!important}}";
    document.head.appendChild(style);
  }

  function ensureServiceActions() {
    var path = location.pathname.replace(/\/index\.html$/i, "");
    if (!/^\/(he|en)\/services\/[^/]+\/?$/.test(path)) return;
    if (document.getElementById("da-service-actions")) return;
    var heading = document.querySelector("h1");
    var intro = heading && heading.nextElementSibling;
    if (!intro || intro.tagName !== "P" || !intro.parentNode) return;
    ensureServiceStyle();
    var english = document.documentElement.lang === "en";
    var row = document.createElement("div");
    row.id = "da-service-actions";
    row.className = "da-service-actions";
    var whatsapp = document.createElement("a");
    whatsapp.className = "btn btn-primary";
    whatsapp.href = "https://wa.me/972552960624?text=" + encodeURIComponent(WA_MESSAGE);
    whatsapp.textContent = english ? "WhatsApp" : "וואטסאפ";
    var call = document.createElement("a");
    call.className = "btn btn-ghost";
    call.href = "tel:+972552960624";
    call.textContent = english ? "Call" : "התקשרו";
    row.appendChild(whatsapp);
    row.appendChild(call);
    intro.parentNode.insertBefore(row, intro.nextSibling);
  }

  function reactMounted(node) {
    if (!node) return false;
    var keys = Object.keys(node);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf("__reactFiber") === 0) return true;
    }
    return false;
  }

  function startServiceActions() {
    var tries = 0;
    var watching = false;
    function check() {
      tries++;
      var heading = document.querySelector("h1");
      if ((heading && reactMounted(heading)) || tries > 180) {
        ensureServiceActions();
        if (!watching) {
          watching = true;
          new MutationObserver(function () {
            if (!document.getElementById("da-service-actions")) ensureServiceActions();
          }).observe(document.documentElement, { childList: true, subtree: true });
        }
        return;
      }
      window.requestAnimationFrame(check);
    }
    if (document.readyState === "complete") check();
    else window.addEventListener("load", check);
  }

  startServiceActions();

  document.addEventListener(
    "click",
    function (event) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var node = event.target;
      var link = node && node.closest ? node.closest("a") : null;
      if (!link) return;
      var method = methodFromHref(link.getAttribute("href") || link.href || "");
      if (!method) return;
      var href = link.href || link.getAttribute("href");
      if (method === "whatsapp" && isDirectWhatsApp(href)) {
        href = decorateWhatsApp(href);
        link.href = href;
      }
      var blank = (link.getAttribute("target") || "").toLowerCase() === "_blank";
      var hold = !blank && !!href && !event.defaultPrevented;
      if (!hold) {
        contact(method);
        return;
      }
      event.preventDefault();
      if (window.__daNavHold) return;
      window.__daNavHold = true;
      var started = Date.now();
      var ran = contact(method, function () {
        var wait = 700 - (Date.now() - started);
        window.setTimeout(function () {
          window.__daNavHold = false;
          window.location.assign(href);
        }, wait > 0 ? wait : 0);
      });
      if (!ran) {
        window.__daNavHold = false;
        window.location.assign(href);
      }
    },
    true
  );

  window.daTrack = {
    formSubmit: formSubmit,
    quoteForm: formSubmit,
    contact: contact,
    ref: ref,
    clickIds: clickIds,
    decorateWhatsApp: decorateWhatsApp
  };
})();
