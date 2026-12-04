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
