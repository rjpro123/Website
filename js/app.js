/* ==========================================================
   SOUWEST LAWN & GARDEN SERVICE - SHARED SITE APP
   Nav highlighting, button glow, FormSubmit helpers, page transitions
   ========================================================== */

(function(){
  "use strict";

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Mark the current tab and bring it into view
  var rawHere = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  var here = rawHere.replace(/\.html$/, "") || "index";
  var tabs = document.querySelectorAll(".navtabs .tab");
  var active = null;
  Array.prototype.forEach.call(tabs, function(a){
    var href = (a.getAttribute("href") || "").split("/").pop().split("#")[0].toLowerCase().replace(/\.html$/, "");
    if (href && href === here){ a.classList.add("isactive"); a.setAttribute("aria-current", "page"); active = a; }
  });
  var nav = document.querySelector(".navtabs");
  if (active && nav && nav.scrollWidth > nav.clientWidth){
    var navRect = nav.getBoundingClientRect();
    var tabRect = active.getBoundingClientRect();
    var offset = (tabRect.left - navRect.left) + nav.scrollLeft - (nav.clientWidth / 2) + (tabRect.width / 2);
    nav.scrollLeft = Math.max(0, offset);
  }

  // Hover glow tracking for desktop pointers
  var GLOW_SELECTOR = ".tab,.svcchip,.areapill,.uploadbtn,.btnprimary,.showplaybtn,.shownav";
  var updateButtonGlow = function(e){
    if (e.pointerType === "touch") return;
    var btn = e.target && e.target.closest ? e.target.closest(GLOW_SELECTOR) : null;
    if (!btn) return;
    var rect = btn.getBoundingClientRect();
    btn.style.setProperty("--mx", (e.clientX - rect.left).toFixed(1) + "px");
    btn.style.setProperty("--my", (e.clientY - rect.top).toFixed(1) + "px");
  };
  document.addEventListener("pointerover", updateButtonGlow);
  document.addEventListener("pointermove", updateButtonGlow);

  // Ensure FormSubmit _next and _url match the current origin
  var nextInputs = document.querySelectorAll('input[name="_next"]');
  var urlInputs = document.querySelectorAll('input[name="_url"]');
  if (nextInputs.length || urlInputs.length){
    var prefix = window.location.pathname.indexOf("/Website/") === 0 ? "/Website/" : "/";
    var origin = window.location.origin;
    if (!origin || origin === "null" || origin === "file://"){
      origin = "http://127.0.0.1:3000";
    }
    var nextUrl = origin + prefix + "thanks.html";
    var pageUrl = origin + prefix;
    Array.prototype.forEach.call(nextInputs, function(el){
      el.value = nextUrl;
    });
    Array.prototype.forEach.call(urlInputs, function(el){
      el.value = pageUrl;
    });
  }

  // Thanks page countdown redirect & draft clear
  var countdownEl = document.getElementById("countdown");
  if (countdownEl){
    try { sessionStorage.removeItem("swquotedraft"); } catch (e) {}
    var seconds = parseInt(countdownEl.textContent, 10) || 12;
    var timer = null;
    var startCountdown = function(){
      if (timer) clearInterval(timer);
      timer = setInterval(function(){
        seconds = Math.max(0, seconds - 1);
        countdownEl.textContent = seconds;
        if (seconds <= 0){
          clearInterval(timer);
          timer = null;
          if (!document.body.classList.contains("leaving")){
            window.location.replace("gallery.html");
          }
        }
      }, 1000);
    };
    startCountdown();
    window.addEventListener("pagehide", function(){
      if (timer){ clearInterval(timer); timer = null; }
    });
    window.addEventListener("pageshow", function(e){
      if (e.persisted){
        if (seconds <= 0) window.location.replace("gallery.html");
        else startCountdown();
      }
    });
  }
})();

(function(){
  "use strict";

  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var reduced = reduceMQ.matches;
  var navigating = false;
  var veil = null;
  var ENTER_KEY = "swpageenter";

  if (reduceMQ.addEventListener){
    reduceMQ.addEventListener("change", function(e){ reduced = e.matches; });
  }

  /* ---------------- Souwest overlay veil between pages ---------------- */
  function ensureVeil(){
    if (veil) return veil;
    veil = document.createElement("div");
    veil.className = "pageveil";
    veil.setAttribute("aria-hidden", "true");
    var img = document.createElement("img");
    img.className = "veilmark";
    img.alt = "";
    img.src = "assets/logo.png";
    img.addEventListener("error", function(){ img.style.display = "none"; });
    var bar = document.createElement("span");
    bar.className = "veilbar";
    veil.appendChild(img);
    veil.appendChild(bar);
    document.body.appendChild(veil);
    return veil;
  }

  var resetTimer = null;
  var navTimer = null;
  var enterTimer = null;
  var prefetched = Object.create(null);

  function normPath(p){
    return p.replace(/\/index\.html$/i, "/").replace(/\.html$/i, "");
  }

  function isSamePage(url){
    return url.origin === window.location.origin &&
      normPath(url.pathname) === normPath(window.location.pathname) &&
      url.search === window.location.search &&
      !url.hash;
  }

  function resolveInternalUrl(link){
    var href = link.getAttribute("href");
    if (!href) return null;
    if (link.target === "_blank" || link.target === "_parent" || link.hasAttribute("download")) return null;
    if (/^(mailto:|tel:|sms:|javascript:|#)/i.test(href)) return null;
    var url;
    try { url = new URL(href, document.baseURI || window.location.href); } catch (e) { return null; }
    if (url.origin !== window.location.origin) return null;
    return url;
  }

  function prefetchUrl(url){
    if (!url || prefetched[url.href] || isSamePage(url)) return;
    if (navigator.connection && navigator.connection.saveData) return;
    prefetched[url.href] = true;
    var link = document.createElement("link");
    link.rel = "prefetch";
    link.href = url.href;
    document.head.appendChild(link);
  }

  function onHoverOrTouch(e){
    var anchor = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!anchor) return;
    var url = resolveInternalUrl(anchor);
    if (url) prefetchUrl(url);
  }

  function clearEnter(){
    if (enterTimer){ clearTimeout(enterTimer); enterTimer = null; }
    document.documentElement.classList.remove("swentering", "swentered");
  }

  function clearVeil(){
    navigating = false;
    if (navTimer){ clearTimeout(navTimer); navTimer = null; }
    if (resetTimer){ clearTimeout(resetTimer); resetTimer = null; }
    document.body.classList.remove("leaving");
    if (veil) veil.classList.remove("on");
  }

  function runEnter(){
    var entering = false;
    try {
      entering = sessionStorage.getItem(ENTER_KEY) === "1";
      if (entering) sessionStorage.removeItem(ENTER_KEY);
    } catch (e) {}
    if (!entering){
      clearEnter();
      return;
    }

    document.documentElement.classList.add("swentering");

    requestAnimationFrame(function(){
      document.documentElement.classList.add("swentered");
    });

    enterTimer = setTimeout(clearEnter, reduced ? 180 : 300);
  }

  function onClick(e){
    if (navigating) return;
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var link = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!link) return;

    var url = resolveInternalUrl(link);
    if (!url) return;

    if (isSamePage(url)){
      e.preventDefault();
      if (window.scrollY > 0){
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      }
      return;
    }

    if (url.origin === window.location.origin && normPath(url.pathname) === normPath(window.location.pathname) && url.search === window.location.search && url.hash){
      return;
    }

    e.preventDefault();
    navigating = true;
    clearEnter();
    prefetchUrl(url);

    var v = ensureVeil();
    void v.offsetWidth;
    document.body.classList.add("leaving");

    requestAnimationFrame(function(){
      v.classList.add("on");
    });

    navTimer = setTimeout(function(){
      navTimer = null;
      try { sessionStorage.setItem(ENTER_KEY, "1"); } catch (err) {}
      window.location.assign(url.href);
    }, reduced ? 40 : 300);

    resetTimer = setTimeout(clearVeil, 3500);
  }

  runEnter();
  document.addEventListener("click", onClick);
  document.addEventListener("pointerenter", onHoverOrTouch, true);
  document.addEventListener("focusin", onHoverOrTouch);
  document.addEventListener("touchstart", onHoverOrTouch, { passive: true });

  window.addEventListener("pagehide", function(){
    if (navTimer){ clearTimeout(navTimer); navTimer = null; }
    if (resetTimer){ clearTimeout(resetTimer); resetTimer = null; }
  });

  window.addEventListener("pageshow", function(e){
    clearVeil();
    if (e.persisted) clearEnter();
  });
})();
