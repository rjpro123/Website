/* ==========================================================
   SOUWEST LAWN & GARDEN SERVICE - SHARED SITE APP
   Nav highlighting, button glow, FormSubmit helpers, quick popup, page transitions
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
    if (href && href === here){ a.classList.add("isactive"); active = a; }
  });
  var nav = document.querySelector(".navtabs");
  if (active && nav && nav.scrollWidth > nav.clientWidth){
    var navRect = nav.getBoundingClientRect();
    var tabRect = active.getBoundingClientRect();
    var offset = (tabRect.left - navRect.left) + nav.scrollLeft - (nav.clientWidth / 2) + (tabRect.width / 2);
    nav.scrollLeft = Math.max(0, offset);
  }

  // Hover glow tracking for desktop pointers
  var GLOW_SELECTOR = ".tab,.svcchip,.areapill,.uploadbtn,.btnprimary,.emailsend,.showplaybtn,.shownav,.emailclose,.quickemailbtn";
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

  // Ensure FormSubmit _next redirects back to the current origin's thanks.html
  var nextInputs = document.querySelectorAll('input[name="_next"]');
  if (nextInputs.length){
    var prefix = window.location.pathname.indexOf("/Website/") === 0 ? "/Website/" : "/";
    var origin = window.location.origin;
    if (!origin || origin === "null" || origin === "file://"){
      origin = "http://127.0.0.1:3000";
    }
    var nextUrl = origin + prefix + "thanks.html";
    Array.prototype.forEach.call(nextInputs, function(el){
      el.value = nextUrl;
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

  function initQuickEmail(){
    var btn = document.getElementById("emailBtn");
    var win = document.getElementById("emailWindow");
    var closeBtn = document.getElementById("emailClose");
    if (!btn || !win) return;

    var widthMQ = window.matchMedia ? window.matchMedia("(max-width: 640px)") : null;
    var touchMQ = window.matchMedia ? window.matchMedia("(hover: none) and (pointer: coarse)") : null;
    var ua = navigator.userAgent || "";
    var isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    function isMobile(){
      if (isMobileUA) return true;
      if (widthMQ && widthMQ.matches) return true;
      if (touchMQ && touchMQ.matches) return true;
      return window.innerWidth <= 640;
    }

    function openWin(){
      win.classList.add("isopen");
      win.setAttribute("aria-hidden", "false");
      btn.setAttribute("aria-expanded", "true");
      var firstInput = win.querySelector("input:not([type='hidden']):not(.hp)");
      if (firstInput){
        requestAnimationFrame(function(){
          try { firstInput.focus({ preventScroll: true }); } catch (err) { firstInput.focus(); }
        });
      }
    }

    function closeWin(restoreFocus){
      win.classList.remove("isopen");
      win.setAttribute("aria-hidden", "true");
      if (!isMobile()) btn.setAttribute("aria-expanded", "false");
      if (restoreFocus){
        try { btn.focus({ preventScroll: true }); } catch (err) { btn.focus(); }
      }
    }

    var defaultHref = btn.getAttribute("href") || "mailto:rileyhutchins12@gmail.com?subject=Quick%20message%20from%20website";
    var defaultLabel = btn.getAttribute("aria-label") || "Send us an email";

    function syncMode(){
      if (isMobile()){
        win.classList.remove("isopen");
        win.setAttribute("aria-hidden", "true");
        btn.removeAttribute("aria-expanded");
        btn.setAttribute("href", "index.html#mailForm");
        btn.setAttribute("aria-label", "Get a quote");
        btn.removeAttribute("target");
        btn.removeAttribute("rel");
      } else {
        var open = win.classList.contains("isopen");
        win.setAttribute("aria-hidden", open ? "false" : "true");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.setAttribute("href", defaultHref);
        btn.setAttribute("aria-label", defaultLabel);
        btn.setAttribute("target", "_blank");
        btn.setAttribute("rel", "noopener noreferrer");
      }
    }

    syncMode();
    [widthMQ, touchMQ].forEach(function(mq){
      if (!mq) return;
      if (mq.addEventListener) mq.addEventListener("change", syncMode);
      else if (mq.addListener) mq.addListener(syncMode);
    });

    var quickForm = win.querySelector("form");
    var quickSubmit = win.querySelector(".emailsend");
    if (quickForm && quickSubmit){
      quickForm.addEventListener("submit", function(e){
        Array.prototype.forEach.call(quickForm.querySelectorAll('input[type="text"]:not(.hp),input[type="email"],textarea'), function(el){
          el.value = el.value.trim();
        });
        if (quickForm.checkValidity && !quickForm.checkValidity()){
          e.preventDefault();
          if (quickForm.reportValidity) quickForm.reportValidity();
          return;
        }
        var emailEl = quickForm.querySelector('input[type="email"]');
        if (emailEl && emailEl.value){
          var replyEl = quickForm.querySelector('input[name="_replyto"]');
          if (!replyEl){
            replyEl = document.createElement("input");
            replyEl.type = "hidden";
            replyEl.name = "_replyto";
            quickForm.appendChild(replyEl);
          }
          replyEl.value = emailEl.value;
        }
        quickSubmit.disabled = true;
        quickSubmit.textContent = "Sending...";
      });
      window.addEventListener("pageshow", function(){
        quickSubmit.disabled = false;
        quickSubmit.textContent = "Send";
        closeWin(false);
        syncMode();
      });
    }

    btn.addEventListener("click", function(e){
      if (isMobile()) return;
      e.preventDefault();
      e.stopPropagation();
      if (win.classList.contains("isopen")) closeWin(false);
      else openWin();
    });

    if (closeBtn){
      closeBtn.addEventListener("click", function(e){
        e.stopPropagation();
        closeWin(true);
      });
    }

    document.addEventListener("keydown", function(e){
      if (e.key === "Escape" && win.classList.contains("isopen")) closeWin(true);
    });

    document.addEventListener("click", function(e){
      if (!win.classList.contains("isopen")) return;
      var t = e.target;
      var inBtn = btn.contains(t) || (t && t.closest && t.closest("#emailBtn"));
      if (!win.contains(t) && !inBtn) closeWin(false);
    });
  }

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", initQuickEmail);
  } else {
    initQuickEmail();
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
    link.as = "document";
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
    if (!reduced) document.body.classList.add("leaving");

    requestAnimationFrame(function(){
      v.classList.add("on");
    });

    navTimer = setTimeout(function(){
      navTimer = null;
      try { sessionStorage.setItem(ENTER_KEY, "1"); } catch (err) {}
      window.location.assign(url.href);
    }, 300);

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
