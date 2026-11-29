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

  document.addEventListener(
    "click",
    function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      var link = event.target.closest && event.target.closest("a");
      if (!link) return;
      if (!link.hasAttribute("hreflang") && !link.hasAttribute("hrefLang")) return;
      var href = link.getAttribute("href");
      if (!href || href.charAt(0) !== "/") return;
      event.preventDefault();
      event.stopPropagation();
      location.assign(href);
    },
    true
  );

  var WA_PAGE = "https://droneatlas.co.il/whatsapp/";
  var WA_ICON =
    '<svg class="da-contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.2a7.3 7.3 0 0 0-6.3 11L4.4 19.6l4.5-1.2A7.3 7.3 0 1 0 12 4.2z"/><path d="M9.1 10.1c.15 1.5 1.45 2.8 3 3.2.35.08.7 0 1-.25l.55-.6c.15-.15.4-.15.55-.05l1.15.45c.25.1.4.35.3.6-.25.7-1 1.15-1.75 1.05-2-.15-3.9-2.05-4.35-4-.15-.7.15-1.4.8-1.65l.45-.15c.2-.08.4 0 .5.15l.45.8c.1.15.08.35-.05.5l-.4.35z"/></svg>';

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

  function rowFor(p) {
    if (p.closest("footer")) return p.querySelector("a.da-whatsapp-row");
    var next = p.nextElementSibling;
    return next && next.classList && next.classList.contains("da-whatsapp-row") ? next : null;
  }

  var waApplying = false;
  function applyWhatsApp() {
    if (waApplying) return;
    waApplying = true;
    try {
      var floating = document.getElementById("da-whatsapp");
      if (floating) floating.remove();
      var narrow = phoneLayout();
      var blocks = contactParagraphs();
      for (var i = 0; i < blocks.length; i++) {
        var p = blocks[i];
        var row = rowFor(p);
        if (!narrow) {
          if (row) row.remove();
          continue;
        }
        if (!row) {
          row = document.createElement("a");
          row.className = "da-whatsapp-row";
          row.innerHTML = WA_ICON;
          var label = document.createElement("span");
          row.appendChild(label);
          if (p.closest("footer")) p.appendChild(row);
          else p.insertAdjacentElement("afterend", row);
        }
        row.href = WA_PAGE;
        row.setAttribute("aria-label", waLabel());
        var span = row.querySelector("span");
        if (span) span.textContent = waText();
      }
    } finally {
      waApplying = false;
    }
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
      p.querySelectorAll('a[href^="tel:"] .da-contact-icon, a[href^="mailto:"] .da-contact-icon').forEach(function (icon) {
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
    if (window.MutationObserver && document.body) {
      new MutationObserver(function () {
        var narrow = phoneLayout();
        if (document.getElementById("da-whatsapp")) scheduleWhatsApp();
        var blocks = contactParagraphs();
        var missing = false;
        for (var i = 0; i < blocks.length; i++) {
          if (narrow && !rowFor(blocks[i])) missing = true;
          if (!narrow && rowFor(blocks[i])) missing = true;
        }
        if (missing) scheduleWhatsApp();
        var tel = document.querySelector('footer a[href^="tel:"]');
        if (narrow && tel && !tel.querySelector(".da-contact-icon")) applyFooterContact();
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "complete") whenWhatsAppReady();
  else window.addEventListener("load", whenWhatsAppReady);
})();
