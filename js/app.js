/* ==========================================================
   SOUWEST LAWN & GARDEN SERVICE - SHARED SITE APP
   Nav highlighting, button glow, FormSubmit helpers, page transitions
   ========================================================== */

(function(){
  "use strict";

  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

(function(){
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
  var centerActiveTab = function(){
    if (active && nav && nav.scrollWidth > nav.clientWidth){
      var navRect = nav.getBoundingClientRect();
      var tabRect = active.getBoundingClientRect();
      var offset = (tabRect.left - navRect.left) + nav.scrollLeft - (nav.clientWidth / 2) + (tabRect.width / 2);
      nav.scrollLeft = Math.max(0, offset);
    }
  };
  centerActiveTab();
  if (document.fonts && document.fonts.ready){
    document.fonts.ready.then(centerActiveTab, function(){});
  }

  // Hover glow tracking for desktop pointers (throttled per animation frame)
  var GLOW_SELECTOR = ".tab,.svcchip,.areapill,.uploadbtn,.btnprimary,.showplaybtn,.showexpandbtn,.shownav,.mailform,.priceguide,.whattoexpect,.serviceareas,.faqsection,.svc,.staffcard,.ctaband";
  var glowTarget = null;
  var glowX = 0;
  var glowY = 0;
  var glowTick = false;
  var flushButtonGlow = function(){
    glowTick = false;
    if (!glowTarget) return;
    var rect = glowTarget.getBoundingClientRect();
    glowTarget.style.setProperty("--mx", (glowX - rect.left).toFixed(1) + "px");
    glowTarget.style.setProperty("--my", (glowY - rect.top).toFixed(1) + "px");
  };
  var updateButtonGlow = function(e){
    if (e.pointerType === "touch") return;
    var btn = e.target && e.target.closest ? e.target.closest(GLOW_SELECTOR) : null;
    if (!btn) return;
    glowTarget = btn;
    glowX = e.clientX;
    glowY = e.clientY;
    if (glowTick) return;
    glowTick = true;
    if (typeof window.requestAnimationFrame === "function"){
      window.requestAnimationFrame(flushButtonGlow);
    } else {
      flushButtonGlow();
    }
  };
  if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches){
    document.addEventListener("pointerover", updateButtonGlow);
    document.addEventListener("pointermove", updateButtonGlow);
  }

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
    var target = e.target;
    if (!target || !target.closest) return;
    if (e.type === "pointerenter" && target.tagName !== "A") return;
    var anchor = target.tagName === "A" ? target : target.closest("a");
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

(function(){
  /* ---------------- Top eucalyptus scroll progress hairline ---------------- */
  var bar = document.createElement("div");
  bar.className = "scrollline ishidden";
  bar.setAttribute("aria-hidden", "true");
  var fill = document.createElement("div");
  fill.className = "scrolllinefill";
  bar.appendChild(fill);
  document.body.appendChild(bar);

  var scrollTick = false;
  function updateScrollLine(){
    scrollTick = false;
    var doc = document.documentElement;
    var scrollTop = window.pageYOffset || doc.scrollTop || 0;
    var maxScroll = Math.max(0, (doc.scrollHeight || 0) - (window.innerHeight || doc.clientHeight || 0));
    if (maxScroll < 40){
      bar.classList.add("ishidden");
      fill.style.transform = "scaleX(0)";
      return;
    }
    bar.classList.remove("ishidden");
    var ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    fill.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
  }
  function queueScrollLine(){
    if (scrollTick) return;
    scrollTick = true;
    if (typeof window.requestAnimationFrame === "function"){
      window.requestAnimationFrame(updateScrollLine);
    } else {
      updateScrollLine();
    }
  }
  window.addEventListener("scroll", queueScrollLine, { passive: true });
  window.addEventListener("resize", queueScrollLine, { passive: true });
  window.addEventListener("orientationchange", queueScrollLine, { passive: true });
  window.addEventListener("load", queueScrollLine);
  window.addEventListener("pageshow", queueScrollLine);
  queueScrollLine();

  /* ---------------- Soft one-shot scroll reveals ---------------- */
  if (reduceMQ.matches || typeof window.IntersectionObserver !== "function") return;

  var REVEAL_SELECTOR = ".priceguide,.whattoexpect,.serviceareas,.faqsection,.svc,.staffcard,.ctaband";
  var items = Array.prototype.slice.call(document.querySelectorAll(REVEAL_SELECTOR));
  if (!items.length) return;

  var vh = window.innerHeight || document.documentElement.clientHeight || 800;
  var pending = [];

  items.forEach(function(el, idx){
    var rect = el.getBoundingClientRect();
    el.classList.add("revealitem");
    if (rect.top < vh * 0.96){
      el.classList.add("isvisible");
    } else {
      var parent = el.parentElement;
      var sibIdx = parent ? Array.prototype.indexOf.call(parent.children, el) : idx;
      var step = Math.max(0, sibIdx % 3) * 55;
      if (step > 0) el.style.setProperty("--rdelay", step + "ms");
      pending.push(el);
    }
  });

  if (!pending.length) return;
  document.documentElement.classList.add("revealready");

  var observer = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if (!entry.isIntersecting) return;
      entry.target.classList.add("isvisible");
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.01,
    rootMargin: "0px 0px -12px 0px"
  });

  pending.forEach(function(el){
    observer.observe(el);
  });

  window.addEventListener("pageshow", function(e){
    if (e && e.persisted){
      pending.forEach(function(el){
        if (el.classList.contains("isvisible")) return;
        var r = el.getBoundingClientRect();
        if (r.top < (window.innerHeight || 800) * 0.98){
          el.classList.add("isvisible");
          observer.unobserve(el);
        }
      });
    }
  });
})();

(function(){
  /* ---------------- Smooth FAQ & quote-option accordions ---------------- */
  var ACCORDION_SELECTOR = "details.faqitem, details.moreopts";
  var accordions = document.querySelectorAll(ACCORDION_SELECTOR);
  if (!accordions.length || typeof Element.prototype.animate !== "function") return;

  function finishAccordion(details, isOpen){
    details._swAnim = null;
    details._swBodyAnim = null;
    details._swState = "";
    details.style.height = "";
    details.classList.remove("isanimating", "isclosing");
    if (!isOpen) details.open = false;
  }

  function cancelAccordion(details){
    if (details._swAnim){
      details._swAnim.onfinish = null;
      details._swAnim.cancel();
      details._swAnim = null;
    }
    if (details._swBodyAnim){
      details._swBodyAnim.cancel();
      details._swBodyAnim = null;
    }
  }

  Array.prototype.forEach.call(accordions, function(details){
    var summary = details.querySelector("summary");
    if (!summary) return;
    var body = details.querySelector(".moreoptsbody, p");

    summary.addEventListener("click", function(e){
      if (reduceMQ.matches) return;
      e.preventDefault();

      var currentlyClosing = details._swState === "closing";
      var shouldOpen = !details.open || currentlyClosing;
      var startH = details.getBoundingClientRect().height;
      var startOpacity = 0;

      if (body && currentlyClosing){
        var curOp = parseFloat(window.getComputedStyle(body).opacity);
        if (!isNaN(curOp)) startOpacity = curOp;
      }

      cancelAccordion(details);
      details.classList.add("isanimating");

      if (shouldOpen){
        details.classList.remove("isclosing");
        details._swState = "opening";
        details.style.height = "";
        details.open = true;
        var endH = details.getBoundingClientRect().height;

        var openAnim = details.animate(
          [{ height: startH + "px" }, { height: endH + "px" }],
          { duration: 240, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
        );
        details._swAnim = openAnim;
        if (body){
          details._swBodyAnim = body.animate(
            [
              { opacity: startOpacity, transform: "translateY(-4px)" },
              { opacity: 1, transform: "translateY(0)" }
            ],
            { duration: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
          );
        }
        openAnim.onfinish = function(){ finishAccordion(details, true); };
      } else {
        details.classList.add("isclosing");
        details._swState = "closing";
        var cs = window.getComputedStyle(details);
        var vertExtras =
          (parseFloat(cs.paddingTop) || 0) +
          (parseFloat(cs.paddingBottom) || 0) +
          (parseFloat(cs.borderTopWidth) || 0) +
          (parseFloat(cs.borderBottomWidth) || 0);
        var closedH = summary.getBoundingClientRect().height + vertExtras;
        var parsedOp = body ? parseFloat(window.getComputedStyle(body).opacity) : NaN;
        var bodyStartOp = isNaN(parsedOp) ? 1 : parsedOp;
        details.style.height = closedH + "px";

        var closeAnim = details.animate(
          [{ height: startH + "px" }, { height: closedH + "px" }],
          { duration: 210, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
        );
        details._swAnim = closeAnim;
        if (body){
          details._swBodyAnim = body.animate(
            [
              { opacity: bodyStartOp, transform: "translateY(0)" },
              { opacity: 0, transform: "translateY(-3px)" }
            ],
            { duration: 170, easing: "ease-out" }
          );
        }
        closeAnim.onfinish = function(){ finishAccordion(details, false); };
      }
    });
  });
})();

(function(){
  /* ---------------- Randomized green circle pulse opacities (desktop only) ---------------- */
  if (!window.matchMedia) return;
  var desktopMQ = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 768px)");
  var root = document.documentElement;
  var timers = [null, null, null];
  var goingUp = [true, false, true];
  var fromOp = [0.62, 0.52, 0.46];
  var targets = [0.62, 0.52, 0.46];
  var startedAt = [0, 0, 0];
  var durs = [1, 1, 1];
  var running = false;

  function rand(min, max){
    return min + Math.random() * (max - min);
  }

  function currentOp(idx){
    var elapsed = Date.now() - startedAt[idx];
    var dur = durs[idx] || 1;
    var t = Math.min(1, Math.max(0, elapsed / dur));
    var eased = t * t * (3 - 2 * t);
    return fromOp[idx] + (targets[idx] - fromOp[idx]) * eased;
  }

  function clearAllTimers(){
    for (var i = 0; i < timers.length; i += 1){
      if (timers[i]){
        clearTimeout(timers[i]);
        timers[i] = null;
      }
    }
  }

  function stepCircle(idx){
    if (!running) return;
    var n = idx + 1;
    var otherHigh = 0;
    var otherLow = 0;
    for (var j = 0; j < targets.length; j += 1){
      if (j === idx) continue;
      var cur = currentOp(j);
      if (Math.max(targets[j], cur) >= 0.38) otherHigh += 1;
      else if (Math.min(targets[j], cur) < 0.25) otherLow += 1;
    }

    var up = goingUp[idx];
    if (otherHigh >= 2) up = false;
    else if (otherLow >= 2) up = true;
    goingUp[idx] = !up;

    var targetOpacity = up
      ? rand(otherLow >= 2 ? 0.46 : 0.38, 1)
      : rand(0, otherHigh >= 2 ? 0.16 : 0.18);
    var targetScale = up ? rand(0.98, 1.14) : rand(0.82, 0.96);
    var targetX = rand(-5, 5);
    var targetY = rand(-4.5, 4.5);
    var durMs = Math.round(rand(3200, 7800));
    var pauseMs = up ? 0 : Math.round(rand(0, 1200));

    fromOp[idx] = currentOp(idx);
    targets[idx] = targetOpacity;
    startedAt[idx] = Date.now();
    durs[idx] = durMs;
    root.style.setProperty("--d" + n, (durMs / 1000).toFixed(2) + "s");
    root.style.setProperty("--p" + n, targetOpacity.toFixed(3));
    root.style.setProperty("--s" + n, targetScale.toFixed(3));
    root.style.setProperty("--x" + n, targetX.toFixed(2) + "vw");
    root.style.setProperty("--y" + n, targetY.toFixed(2) + "vh");

    timers[idx] = setTimeout(function(){
      timers[idx] = null;
      stepCircle(idx);
    }, durMs + pauseMs);
  }

  function resetVars(){
    fromOp = [0.62, 0.52, 0.46];
    targets = [0.62, 0.52, 0.46];
    startedAt = [0, 0, 0];
    durs = [1, 1, 1];
    for (var n = 1; n <= 3; n += 1){
      root.style.removeProperty("--p" + n);
      root.style.removeProperty("--s" + n);
      root.style.removeProperty("--x" + n);
      root.style.removeProperty("--y" + n);
      root.style.removeProperty("--d" + n);
    }
  }

  function syncPulses(){
    var shouldRun = desktopMQ.matches && !reduceMQ.matches && !document.hidden;
    if (!shouldRun){
      running = false;
      clearAllTimers();
      if (!desktopMQ.matches || reduceMQ.matches) resetVars();
      return;
    }
    if (running) return;
    running = true;
    for (var i = 0; i < 3; i += 1){
      (function(idx){
        timers[idx] = setTimeout(function(){
          timers[idx] = null;
          stepCircle(idx);
        }, Math.round(idx * 900 + rand(60, 650)));
      })(i);
    }
  }

  if (desktopMQ.addEventListener) desktopMQ.addEventListener("change", syncPulses);
  if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", syncPulses);
  document.addEventListener("visibilitychange", syncPulses);
  window.addEventListener("pagehide", function(){
    running = false;
    clearAllTimers();
  });
  window.addEventListener("pageshow", syncPulses);

  syncPulses();
})();
})();

