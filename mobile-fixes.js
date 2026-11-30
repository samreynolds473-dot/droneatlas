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

  function homeHref(href) {
    if (!href || href.charAt(0) !== "/") return "";
    var path = href.split("#")[0].split("?")[0];
    if (path.length > 1 && path.charAt(path.length - 1) === "/") path = path.slice(0, -1);
    if (path === "/he" || path === "/en") return path + "/";
    return "";
  }

  document.addEventListener(
    "click",
    function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      var link = event.target.closest && event.target.closest("a");
      if (!link) return;
      var href = link.getAttribute("href");
      var home = homeHref(href);
      var lang = link.hasAttribute("hreflang") || link.hasAttribute("hrefLang");
      if (!home && !lang) return;
      if (!href || href.charAt(0) !== "/") return;
      event.preventDefault();
      event.stopPropagation();
      location.assign(home || href);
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
        if (!narrow || p.closest("footer")) {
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

  var allowDom = false;
  var waTimer = 0;
  function scheduleWhatsApp() {
    if (!allowDom) return;
    window.clearTimeout(waTimer);
    waTimer = window.setTimeout(applyWhatsApp, 50);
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

  var MOBILE_VIDEO = {
    "hero-turbine.mp4": "/videos/mobile/hero-turbine.mp4",
    "hero-coast-works.mp4": "/videos/mobile/hero-coast-works.mp4",
    "hero-site-works.mp4": "/videos/mobile/hero-site-works.mp4",
    "hero-earthworks.mp4": "/videos/mobile/hero-earthworks.mp4",
    "hero-drone-solar.mp4": "/videos/mobile/hero-drone-solar.mp4",
    "quarry-loading.mp4": "/videos/mobile/quarry-loading.mp4",
    "reel-ancient-site.mp4": "/videos/mobile/reel-ancient-site.mp4"
  };

  function lightVideos() {
    if (!phoneLayout()) return;
    var videos = document.querySelectorAll("video");
    for (var i = 0; i < videos.length; i++) {
      var video = videos[i];
      if (video.getAttribute("data-mobile-video")) continue;
      if (video.hasAttribute("autoplay") || video.autoplay) continue;
      var sources = video.querySelectorAll("source");
      var mp4 = null;
      for (var s = sources.length - 1; s >= 0; s--) {
        var raw = sources[s].getAttribute("src") || "";
        if (raw.indexOf(".webm") !== -1) {
          sources[s].parentNode.removeChild(sources[s]);
          continue;
        }
        if (raw.indexOf(".mp4") !== -1) mp4 = sources[s];
      }
      var direct = !mp4;
      var current = mp4 ? mp4.getAttribute("src") : (video.getAttribute("src") || "");
      if (!current || current.indexOf(".mp4") === -1) continue;
      var file = current.split("?")[0].split("/").pop();
      var mobile = MOBILE_VIDEO[file];
      if (!mobile) continue;
      video.setAttribute("data-mobile-video", "1");
      if (mp4) mp4.removeAttribute("src");
      if (direct) video.removeAttribute("src");
      video.preload = "none";
      try { video.load(); } catch (err) {}
      (function (node, url, el, useVideo) {
        var io = new IntersectionObserver(function (entries) {
          for (var n = 0; n < entries.length; n++) {
            if (!entries[n].isIntersecting) continue;
            if (useVideo) el.setAttribute("src", url);
            else node.setAttribute("src", url);
            el.preload = "metadata";
            try { el.load(); } catch (err) {}
            io.disconnect();
            return;
          }
        }, { rootMargin: "240px" });
        io.observe(el);
      })(mp4, mobile, video, direct);
    }
  }

  function reactMounted(node) {
    if (!node) return false;
    var keys = Object.keys(node);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf("__reactFiber") === 0) return true;
    }
    return false;
  }

  function whenWhatsAppReady() {
    var tries = 0;
    function check() {
      tries++;
      var el = document.querySelector("footer") || document.body;
      if (!reactMounted(el) && tries < 180) {
        requestAnimationFrame(check);
        return;
      }
      allowDom = true;
      applyWhatsApp();
      nudgeLidarPhoto();
      lightVideos();
      [300, 1000].forEach(function (delay) {
        window.setTimeout(applyWhatsApp, delay);
      });
      window.addEventListener("resize", function () {
        scheduleWhatsApp();
        lightVideos();
      });
      window.addEventListener("pageshow", function () {
        scheduleWhatsApp();
        nudgeLidarPhoto();
        lightVideos();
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
        }).observe(document.body, { childList: true, subtree: true });
      }
    }
    check();
  }

  if (document.readyState === "complete") whenWhatsAppReady();
  else window.addEventListener("load", whenWhatsAppReady);
})();
