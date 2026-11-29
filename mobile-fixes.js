/*
  Mobile-only home scroll reset.
  Below 1024px, arriving on the home page (link, browser back, or bfcache)
  starts at the top. Desktop never touches scroll restoration.
  In-page hashes are left to the browser.
*/
(function () {
  var QUERY = "(max-width: 1023px)";
  var HOME = { "/": 1, "/he": 1, "/en": 1 };
  var lastKey = location.pathname + location.search + location.hash;
  var resetToken = 0;

  function mobile() {
    return window.matchMedia(QUERY).matches;
  }

  function homePath() {
    var path = location.pathname.replace(/\/index\.html$/, "").replace(/\/+$/, "");
    if (!path) path = "/";
    return HOME[path] === 1;
  }

  function syncRestoration() {
    if (!("scrollRestoration" in history)) return;
    history.scrollRestoration = mobile() ? "manual" : "auto";
  }

  function forceTop() {
    var token = ++resetToken;
    var run = function () {
      if (token !== resetToken) return;
      if (!mobile() || !homePath() || location.hash) return;
      var root = document.documentElement;
      var previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      root.style.scrollBehavior = previous;
    };
    run();
    requestAnimationFrame(function () {
      requestAnimationFrame(run);
    });
    [0, 60, 180, 400].forEach(function (delay) {
      setTimeout(run, delay);
    });
  }

  function onArrival(fromCache) {
    syncRestoration();
    var key = location.pathname + location.search + location.hash;
    var changed = key !== lastKey;
    lastKey = key;
    if (!mobile() || !homePath() || location.hash) return;
    if (!fromCache && !changed) return;
    forceTop();
  }

  syncRestoration();

  window.addEventListener("pageshow", function (event) {
    onArrival(event.persisted);
  });

  window.addEventListener("popstate", function () {
    onArrival(false);
  });

  window.addEventListener("hashchange", function () {
    lastKey = location.pathname + location.search + location.hash;
    resetToken += 1;
  });

  var pushState = history.pushState;
  var replaceState = history.replaceState;
  history.pushState = function () {
    var result = pushState.apply(this, arguments);
    onArrival(false);
    scheduleWhatsApp();
    return result;
  };
  history.replaceState = function () {
    var result = replaceState.apply(this, arguments);
    onArrival(false);
    scheduleWhatsApp();
    return result;
  };

  window.addEventListener(
    "touchstart",
    function () {
      resetToken += 1;
    },
    { passive: true }
  );
  window.addEventListener(
    "wheel",
    function () {
      resetToken += 1;
    },
    { passive: true }
  );

  window.addEventListener("resize", syncRestoration);

  var WA_URL =
    "https://wa.me/972552960624?text=%D7%94%D7%99%D7%99%2C%20%D7%90%D7%A9%D7%9E%D7%97%20%D7%9C%D7%A9%D7%9E%D7%95%D7%A2%20%D7%A2%D7%9C%20%D7%9E%D7%99%D7%A4%D7%95%D7%99%20%D7%91%D7%A8%D7%97%D7%A4%D7%9F";
  var WA_GLYPH =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.34 4.94L2 22l5.39-1.41a10 10 0 0 0 4.65 1.18h.01c5.46 0 9.89-4.4 9.89-9.83C21.94 6.4 17.5 2 12.04 2zm5.76 13.87c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.12.11-1.81-.11-.41-.14-.95-.31-1.64-.61-2.88-1.25-4.76-4.15-4.9-4.34-.14-.2-1.16-1.54-1.16-2.94s.73-2.08 1-2.37c.24-.28.64-.41 1.02-.41.12 0 .23 0 .33.01.3.01.44.03.64.49.24.56.82 1.94.89 2.08.07.14.12.31.02.49-.09.18-.14.29-.27.45-.14.16-.29.35-.41.47-.14.14-.28.28-.12.55.16.26.7 1.16 1.51 1.88 1.04.92 1.91 1.21 2.18 1.35.27.14.43.12.59-.07.16-.19.68-.79.86-1.06.18-.27.36-.22.6-.13.24.09 1.54.73 1.8.86.27.13.44.2.51.31.07.11.07.64-.17 1.32z"/></svg>';

  function phoneLayout() {
    return window.matchMedia("(max-width: 767px)").matches;
  }

  function waLabel() {
    return document.documentElement.lang === "en"
      ? "Chat on WhatsApp"
      : "שליחת הודעה ב-WhatsApp";
  }

  function waText() {
    return document.documentElement.lang === "en" ? "WhatsApp" : "וואטסאפ";
  }

  function contactParagraphs() {
    var found = [];
    var blocks = document.querySelectorAll("p");
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].querySelector('a[href^="tel:"]') && blocks[i].querySelector('a[href^="mailto:"]')) {
        found.push(blocks[i]);
      }
    }
    return found;
  }

  var waApplying = false;
  function applyWhatsApp() {
    if (waApplying) return;
    waApplying = true;
    try {
      var narrow = phoneLayout();
      var btn = document.getElementById("da-whatsapp");
      if (!narrow) {
        if (btn) btn.remove();
      } else if (!btn) {
        btn = document.createElement("a");
        btn.id = "da-whatsapp";
        btn.className = "da-whatsapp";
        btn.href = WA_URL;
        btn.target = "_blank";
        btn.rel = "noopener noreferrer";
        btn.setAttribute("aria-label", waLabel());
        btn.innerHTML = WA_GLYPH;
        document.body.appendChild(btn);
      } else {
        btn.href = WA_URL;
        btn.setAttribute("aria-label", waLabel());
      }

      var blocks = contactParagraphs();
      for (var i = 0; i < blocks.length; i++) {
        var p = blocks[i];
        var row = p.nextElementSibling;
        var isRow = row && row.classList && row.classList.contains("da-whatsapp-row");
        if (!narrow) {
          if (isRow) row.remove();
          continue;
        }
        if (!isRow) {
          row = document.createElement("a");
          row.className = "da-whatsapp-row";
          row.href = WA_URL;
          row.target = "_blank";
          row.rel = "noopener noreferrer";
          row.innerHTML = WA_GLYPH.replace("<svg ", '<svg class="da-whatsapp-icon" ');
          var label = document.createElement("span");
          row.appendChild(label);
          p.insertAdjacentElement("afterend", row);
        }
        row.href = WA_URL;
        row.setAttribute("aria-label", waLabel());
        var span = row.querySelector("span");
        if (span) span.textContent = waText();
      }
      placeWhatsApp();
    } finally {
      waApplying = false;
    }
  }

  function placeWhatsApp() {
    var btn = document.getElementById("da-whatsapp");
    if (!btn) return;
    var nav = document.getElementById("mobile-nav");
    var menuOpen = nav && !nav.hidden;
    if (menuOpen) btn.setAttribute("hidden", "");
    else btn.removeAttribute("hidden");
    var lift = 16;
    var obstacles = contactParagraphs();
    var submit = document.querySelector('button[type="submit"]');
    if (submit) obstacles.push(submit);
    var vh = window.innerHeight;
    for (var i = 0; i < obstacles.length; i++) {
      var r = obstacles[i].getBoundingClientRect();
      if (r.bottom > vh - 88 && r.top < vh) {
        var needed = Math.round(vh - r.top + 12);
        if (needed > lift && needed < vh * 0.55) lift = needed;
      }
    }
    btn.style.bottom = "calc(" + lift + "px + env(safe-area-inset-bottom, 0px))";
  }

  var waTimer = 0;
  function scheduleWhatsApp() {
    window.clearTimeout(waTimer);
    waTimer = window.setTimeout(applyWhatsApp, 50);
  }

  var PHONE_ICON =
    '<svg class="da-contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M8 3.5h2.1l1.1 2.8-1.5 1a12 12 0 0 0 5.9 5.9l1-1.5 2.8 1.1V15a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 5 8.7 2 2 0 0 1 7 6.5V3.5h1z"/></svg>';
  var MAIL_ICON =
    '<svg class="da-contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="1.6"/><path d="M4 7.2 12 13l8-5.8"/></svg>';

  function applyFooterContact() {
    var narrow = phoneLayout();
    var blocks = document.querySelectorAll("footer p");
    for (var i = 0; i < blocks.length; i++) {
      var p = blocks[i];
      var tel = p.querySelector('a[href^="tel:"]');
      var mail = p.querySelector('a[href^="mailto:"]');
      if (!tel || !mail) continue;
      p.querySelectorAll(".da-contact-icon").forEach(function (icon) {
        icon.remove();
      });
      if (!narrow) continue;
      tel.insertAdjacentHTML("afterbegin", PHONE_ICON);
      mail.insertAdjacentHTML("afterbegin", MAIL_ICON);
    }
  }

  function nudgeLidarPhoto() {
    if (!phoneLayout()) return;
    var img = document.querySelector("#sensor-panel img");
    if (!img) return;
    img.loading = "eager";
    if (!img.complete || img.naturalWidth === 0) {
      var src = img.getAttribute("src");
      if (src) img.src = src;
    }
  }

  function whenWhatsAppReady() {
    applyWhatsApp();
    nudgeLidarPhoto();
    applyFooterContact();
    [300, 1000].forEach(function (delay) {
      window.setTimeout(function () {
        applyWhatsApp();
        applyFooterContact();
      }, delay);
    });
    window.addEventListener("resize", function () {
      scheduleWhatsApp();
      applyFooterContact();
    });
    window.addEventListener("pageshow", function () {
      scheduleWhatsApp();
      nudgeLidarPhoto();
      applyFooterContact();
    });
    window.addEventListener(
      "scroll",
      function () {
        if (phoneLayout()) placeWhatsApp();
      },
      { passive: true }
    );
    var nav = document.getElementById("mobile-nav");
    if (nav && window.MutationObserver) {
      new MutationObserver(placeWhatsApp).observe(nav, {
        attributes: true,
        attributeFilter: ["hidden"]
      });
    }
    if (window.MutationObserver && document.body) {
      new MutationObserver(function () {
        var narrow = phoneLayout();
        var btn = document.getElementById("da-whatsapp");
        if (narrow && !btn) scheduleWhatsApp();
        if (!narrow && btn) scheduleWhatsApp();
        if (narrow && contactParagraphs().length && !document.querySelector("a.da-whatsapp-row")) {
          scheduleWhatsApp();
        }
        var tel = document.querySelector('footer a[href^="tel:"]');
        if (narrow && tel && !tel.querySelector(".da-contact-icon")) applyFooterContact();
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "complete") whenWhatsAppReady();
  else window.addEventListener("load", whenWhatsAppReady);
})();
