/* ==========================================================
   SOUWEST LAWN & GARDEN SERVICE - GALLERY MODULE
   Image preloader, photo slideshow
   ========================================================== */

(function(){
  "use strict";

  var cache = Object.create(null);

  function uniqueUrls(list){
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < list.length; i += 1){
      var raw = typeof list[i] === "string" ? list[i].trim() : "";
      if (!raw || seen[raw]) continue;
      seen[raw] = true;
      out.push(raw);
    }
    return out;
  }

  function decodeImage(img){
    if (typeof img.decode === "function"){
      return img.decode().catch(function(){});
    }
    return Promise.resolve();
  }

  function loadSingle(url){
    if (!url) return Promise.resolve();
    if (cache[url]) return cache[url];

    var promise = new Promise(function(resolve){
      var img = new Image();
      img.decoding = "async";
      if ("fetchPriority" in img){
        img.fetchPriority = "high";
      }

      var settled = false;
      function finish(ok){
        if (settled) return;
        settled = true;
        if (ok) decodeImage(img).then(resolve, resolve);
        else resolve();
      }

      img.onload = function(){ finish(true); };
      img.onerror = function(){ finish(false); };
      img.src = url;

      if (img.complete && img.naturalWidth > 0){
        finish(true);
      }
    });

    cache[url] = promise;
    return promise;
  }

  function preloadBatch(urls){
    var list = uniqueUrls(Array.isArray(urls) ? urls : []);
    return Promise.all(list.map(loadSingle));
  }

  function trackImageReadiness(img){
    if (!img) return;
    if (!img.decoding) img.decoding = "async";

    function markReady(){
      decodeImage(img).then(function(){
        img.classList.remove("gpending");
        img.classList.add("gloaded");
      });
    }

    if (img.complete){
      if (img.naturalWidth > 0){
        markReady();
      } else {
        img.classList.remove("gpending");
        img.classList.add("gloaded");
      }
      return;
    }

    img.classList.add("gpending");
    img.addEventListener("load", markReady, { once: true });
    img.addEventListener("error", function(){
      img.classList.remove("gpending");
      img.classList.add("gloaded");
    }, { once: true });
  }

  function initPreload(){
    var stageImgs = Array.prototype.slice.call(document.querySelectorAll(".showslide img"));
    stageImgs.forEach(trackImageReadiness);
  }

  window.galleryPreload = {
    preloadBatch: preloadBatch,
    init: initPreload
  };

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", initPreload);
  } else {
    initPreload();
  }
})();

(function(){
  "use strict";

  var show = document.getElementById("galleryShow");
  var viewport = document.getElementById("showViewport");
  var track = document.getElementById("showTrack");
  var captionEl = document.getElementById("showCaption");
  var thumbsWrap = document.getElementById("showThumbs");
  var countEl = document.getElementById("showCount");
  var playBtn = document.getElementById("showPlayBtn");
  var playLabel = document.getElementById("showPlayLabel");
  var prevBtn = document.getElementById("showPrevBtn");
  var nextBtn = document.getElementById("showNextBtn");
  var progressEl = document.getElementById("showProgress");
  var expandBtn = document.getElementById("showExpandBtn");
  var lb = document.getElementById("galleryLightbox");
  var lbBackdrop = document.getElementById("lightboxBackdrop");
  var lbImg = document.getElementById("lightboxImg");
  var lbCaption = document.getElementById("lightboxCaption");
  var lbCount = document.getElementById("lightboxCount");
  var lbClose = document.getElementById("lightboxClose");
  var lbPrev = document.getElementById("lightboxPrev");
  var lbNext = document.getElementById("lightboxNext");
  if (!show || !viewport || !track) return;

  var AUTO_MS = 4500;
  var photos = [];
  var slides = [];
  var thumbs = [];
  var index = 0;
  var prevIndex = -1;
  var autoTimer = null;
  var manualPaused = false;
  var controlsOpen = false;
  var dragging = false;
  var lockedAxis = "";
  var startX = 0;
  var startY = 0;
  var deltaX = 0;
  var movedDrag = false;
  var activePointerId = null;
  var lbOpen = false;
  var lbIndex = 0;
  var lbLastFocus = null;
  var hoverFine = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);

  var GALLERY_PHOTOS = [
    {
      src: "gallery/rosebed.webp",
      srcSet: "gallery/rosebed640.webp 482w, gallery/rosebed.webp 1200w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/rosebed320.webp",
      fit: "contain",
      alt: "Mulched rose garden bed, trimmed front lawn and swept paved driveway in Adelaide",
      title: "Rose bed & driveway tidy",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/brightonbed.webp",
      srcSet: "gallery/brightonbed640.webp 640w, gallery/brightonbed.webp 1200w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/brightonbed320.webp",
      alt: "Garden bed refresh in Brighton, SA",
      title: "Garden bed refresh",
      sub: "Brighton, SA"
    },
    {
      src: "gallery/stirlinghedge.webp",
      srcSet: "gallery/stirlinghedge640.webp 640w, gallery/stirlinghedge.webp 1200w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/stirlinghedge320.webp",
      alt: "Hedge and prune in Stirling, SA",
      title: "Hedge & prune",
      sub: "Stirling, SA"
    },
    {
      src: "gallery/villahedge.webp",
      srcSet: "gallery/villahedge640.webp 640w, gallery/villahedge.webp 1200w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/villahedge320.webp",
      alt: "Boxed front hedge and edged lawn at a sandstone villa in Adelaide",
      title: "Hedge & lawn edge",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/courtyardhedge.webp",
      srcSet: "gallery/courtyardhedge640.webp 640w, gallery/courtyardhedge.webp 1200w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/courtyardhedge320.webp",
      alt: "Mowed courtyard lawn, trimmed boundary hedges and potted citrus in Adelaide",
      title: "Hedge trim & mow",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/adelaidelawn.webp",
      srcSet: "gallery/adelaidelawn640.webp 640w, gallery/adelaidelawn.webp 1200w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/adelaidelawn320.webp",
      alt: "Mowed front lawn, trimmed hedges and swept unit driveway in Adelaide",
      title: "Driveway lawn & hedges",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/riversidelawn.webp",
      srcSet: "gallery/riversidelawn640.webp 480w, gallery/riversidelawn.webp 1200w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/riversidelawn320.webp",
      fit: "contain",
      alt: "Freshly mowed waterfront lawn sloping to the river with mulched palm bed",
      title: "Waterfront lawn mow",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo1.webp",
      srcSet: "gallery/photo1640.webp 481w, gallery/photo1.webp 901w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/photo1320.webp",
      fit: "contain",
      alt: "Recent lawn and garden maintenance work in Adelaide (photo 1)",
      title: "Recent lawn & garden work",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo2.webp",
      srcSet: "gallery/photo2640.webp 481w, gallery/photo2.webp 901w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/photo2320.webp",
      fit: "contain",
      alt: "Recent lawn and garden maintenance work in Adelaide (photo 2)",
      title: "Recent lawn & garden work",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo3.webp",
      srcSet: "gallery/photo3640.webp 481w, gallery/photo3.webp 901w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/photo3320.webp",
      fit: "contain",
      alt: "Recent lawn and garden maintenance work in Adelaide (photo 3)",
      title: "Recent lawn & garden work",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo4.webp",
      srcSet: "gallery/photo4640.webp 481w, gallery/photo4.webp 901w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/photo4320.webp",
      fit: "contain",
      alt: "Recent lawn and garden maintenance work in Adelaide (photo 4)",
      title: "Recent lawn & garden work",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo5.webp",
      srcSet: "gallery/photo5640.webp 481w, gallery/photo5.webp 901w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/photo5320.webp",
      fit: "contain",
      alt: "Recent lawn and garden maintenance work in Adelaide (photo 5)",
      title: "Recent lawn & garden work",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo6.webp",
      srcSet: "gallery/photo6640.webp 481w, gallery/photo6.webp 901w",
      sizes: "(min-width: 1240px) 1240px, 100vw",
      thumb: "gallery/photo6320.webp",
      fit: "contain",
      alt: "Recent lawn and garden maintenance work in Adelaide (photo 6)",
      title: "Recent lawn & garden work",
      sub: "Adelaide, SA"
    }
  ];

  function buildSlides(){
    track.innerHTML = "";
    if (thumbsWrap) thumbsWrap.innerHTML = "";
    slides = [];
    thumbs = [];

    photos.forEach(function(item, i){
      var slide = document.createElement("div");
      slide.className = "showslide";
      slide.setAttribute("aria-hidden", i === 0 ? "false" : "true");

      var img = document.createElement("img");
      img.className = "showimg";
      if (item.fit === "contain") img.classList.add("fitcontain");
      img.loading = i <= 1 ? "eager" : "lazy";
      img.decoding = "async";
      img.draggable = false;
      img.src = item.src;
      img.setAttribute("srcset", item.srcSet);
      img.sizes = item.sizes || "100vw";
      img.alt = item.alt;
      if (i === 0){
        if ("fetchPriority" in img) img.fetchPriority = "high";
        if (typeof img.decode === "function") img.decode().catch(function(){});
      }
      slide.appendChild(img);

      track.appendChild(slide);
      slides.push(slide);

      if (thumbsWrap){
        var thumbBtn = document.createElement("button");
        thumbBtn.type = "button";
        thumbBtn.className = "showthumb";
        thumbBtn.setAttribute("aria-label", "View " + item.title);
        thumbBtn.setAttribute("aria-pressed", i === 0 ? "true" : "false");

        var tImg = document.createElement("img");
        tImg.src = item.thumb;
        tImg.alt = "";
        tImg.loading = i <= 1 ? "eager" : "lazy";
        tImg.decoding = "async";
        tImg.draggable = false;
        thumbBtn.appendChild(tImg);

        thumbBtn.addEventListener("click", function(e){
          e.stopPropagation();
          if (e.detail > 0 && thumbBtn.blur) thumbBtn.blur();
          goTo(i, true);
        });
        thumbsWrap.appendChild(thumbBtn);
        thumbs.push(thumbBtn);
      }
    });
    if (window.galleryPreload && typeof window.galleryPreload.init === "function"){
      window.galleryPreload.init();
    }
  }

  function resetProgress(animate){
    if (!progressEl) return;
    progressEl.style.transition = "none";
    progressEl.style.transform = "scaleX(0)";
    if (!animate) return;
    void progressEl.offsetWidth;
    progressEl.style.transition = "transform " + AUTO_MS + "ms linear";
    progressEl.style.transform = "scaleX(1)";
  }

  function syncUI(){
    var count = photos.length;
    var activeItem = photos[index];
    if (countEl) countEl.textContent = (index + 1) + " of " + count;

    if (captionEl && activeItem){
      captionEl.innerHTML = "";
      var strong = document.createElement("strong");
      strong.textContent = activeItem.title;
      var span = document.createElement("span");
      span.textContent = activeItem.sub;
      captionEl.appendChild(strong);
      captionEl.appendChild(span);
    }

    slides.forEach(function(slide, i){
      var active = i === index;
      var prev = i === prevIndex && i !== index;
      slide.classList.toggle("isprev", prev);
      slide.classList.toggle("isactive", active);
      slide.setAttribute("aria-hidden", active ? "false" : "true");
    });

    thumbs.forEach(function(btn, i){
      var active = i === index;
      btn.classList.toggle("isactive", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    var activeThumb = thumbs[index];
    if (activeThumb && thumbsWrap && thumbsWrap.scrollWidth > thumbsWrap.clientWidth){
      var targetLeft = activeThumb.offsetLeft - (thumbsWrap.clientWidth / 2) + (activeThumb.offsetWidth / 2);
      if (thumbsWrap.scrollTo) thumbsWrap.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
      else thumbsWrap.scrollLeft = Math.max(0, targetLeft);
    }

    if (window.galleryPreload && count > 1){
      var nextItem = photos[(index + 1) % count];
      var prevItem = photos[(index - 1 + count) % count];
      window.galleryPreload.preloadBatch([nextItem.src, prevItem.src]);
    }
  }

  function stopAuto(){
    if (autoTimer){
      clearInterval(autoTimer);
      autoTimer = null;
    }
    resetProgress(false);
  }

  function startAuto(){
    stopAuto();
    if (lbOpen || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || manualPaused || document.hidden || photos.length < 2) return;
    resetProgress(true);
    autoTimer = setInterval(function(){
      if (!dragging){
        goTo(index + 1, false);
      }
    }, AUTO_MS);
  }

  function goTo(nextIndex, userAction){
    var count = photos.length;
    if (!count) return;
    var target = ((nextIndex % count) + count) % count;
    if (target !== index){
      prevIndex = index;
      index = target;
    } else {
      prevIndex = -1;
    }
    syncUI();
    if (userAction){
      startAuto();
    } else if (!manualPaused && !document.hidden){
      resetProgress(true);
    }
  }

  function syncPlayButton(){
    show.classList.toggle("ispaused", manualPaused);
    if (!playBtn) return;
    playBtn.classList.toggle("ispaused", manualPaused);
    playBtn.setAttribute("aria-pressed", manualPaused ? "true" : "false");
    playBtn.setAttribute("aria-label", manualPaused ? "Play slideshow" : "Stop playing slideshow");
    if (playLabel) playLabel.textContent = manualPaused ? "Play" : "Stop";
  }

  function renderLightbox(){
    if (!lb || !lbImg) return;
    var item = photos[lbIndex];
    if (!item) return;
    lbImg.removeAttribute("srcset");
    lbImg.removeAttribute("src");
    lbImg.sizes = "(min-width: 1280px) 1200px, 94vw";
    if (item.srcSet) lbImg.setAttribute("srcset", item.srcSet);
    lbImg.src = item.src;
    lbImg.alt = item.alt || "";
    if (lbCaption){
      lbCaption.innerHTML = "";
      var strong = document.createElement("strong");
      strong.textContent = item.title;
      var span = document.createElement("span");
      span.textContent = item.sub;
      lbCaption.appendChild(strong);
      lbCaption.appendChild(span);
    }
    if (lbCount) lbCount.textContent = (lbIndex + 1) + " of " + photos.length;
    if (window.galleryPreload && photos.length > 1){
      var nextItem = photos[(lbIndex + 1) % photos.length];
      var prevItem = photos[(lbIndex - 1 + photos.length) % photos.length];
      window.galleryPreload.preloadBatch([nextItem.src, prevItem.src]);
    }
  }

  function openLightbox(i){
    if (!lb || !photos.length) return;
    lbIndex = ((i % photos.length) + photos.length) % photos.length;
    renderLightbox();
    lbLastFocus = document.activeElement;
    lb.hidden = false;
    lbOpen = true;
    document.body.classList.add("lightboxopen");
    stopAuto();
    if (lbClose) lbClose.focus();
  }

  function closeLightbox(){
    if (!lbOpen) return;
    lbOpen = false;
    lb.hidden = true;
    document.body.classList.remove("lightboxopen");
    goTo(lbIndex, false);
    if (lbLastFocus && lbLastFocus.focus){
      try { lbLastFocus.focus({ preventScroll: true }); } catch (err) { lbLastFocus.focus(); }
    }
    lbLastFocus = null;
    startAuto();
  }

  function stepLightbox(dir){
    if (!lbOpen || photos.length < 2) return;
    lbIndex = (lbIndex + dir + photos.length) % photos.length;
    renderLightbox();
  }

  photos = GALLERY_PHOTOS.slice();
  if (!photos.length) return;

  buildSlides();

  if (prevBtn){
    prevBtn.addEventListener("click", function(e){
      e.stopPropagation();
      if (e.detail > 0 && prevBtn.blur) prevBtn.blur();
      goTo(index - 1, true);
    });
  }
  if (nextBtn){
    nextBtn.addEventListener("click", function(e){
      e.stopPropagation();
      if (e.detail > 0 && nextBtn.blur) nextBtn.blur();
      goTo(index + 1, true);
    });
  }

  if (playBtn){
    playBtn.addEventListener("click", function(e){
      e.stopPropagation();
      if (e.detail > 0 && playBtn.blur) playBtn.blur();
      manualPaused = !manualPaused;
      if (!manualPaused){
        controlsOpen = false;
        show.classList.remove("iscontrols");
      }
      syncPlayButton();
      if (manualPaused) stopAuto();
      else startAuto();
    });
  }

  if (expandBtn){
    expandBtn.addEventListener("click", function(e){
      e.stopPropagation();
      openLightbox(index);
    });
  }
  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbBackdrop) lbBackdrop.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", function(){ stepLightbox(-1); });
  if (lbNext) lbNext.addEventListener("click", function(){ stepLightbox(1); });

  document.addEventListener("keydown", function(e){
    if (!lbOpen) return;
    if (e.key === "Escape"){ e.preventDefault(); closeLightbox(); }
    else if (e.key === "ArrowLeft"){ e.preventDefault(); stepLightbox(-1); }
    else if (e.key === "ArrowRight"){ e.preventDefault(); stepLightbox(1); }
    else if (e.key === "Tab"){
      var focusables = [lbClose, lbPrev, lbNext].filter(function(el){ return !!el; });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (focusables.indexOf(document.activeElement) === -1){
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first){
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last){
        e.preventDefault();
        first.focus();
      }
    }
  });

  viewport.addEventListener("click", function(e){
    if (movedDrag){
      movedDrag = false;
      return;
    }
    if (e.target && e.target.closest && e.target.closest("button,a,.showthumbs")) return;
    if (hoverFine && e.target && e.target.closest && e.target.closest(".showimg")){
      openLightbox(index);
      return;
    }
    controlsOpen = !controlsOpen;
    show.classList.toggle("iscontrols", controlsOpen);
  });

  document.addEventListener("click", function(e){
    if (!controlsOpen) return;
    if (!show.contains(e.target)){
      controlsOpen = false;
      show.classList.remove("iscontrols");
    }
  });

  show.addEventListener("keydown", function(e){
    if (e.key === "ArrowLeft"){
      e.preventDefault();
      goTo(index - 1, true);
    } else if (e.key === "ArrowRight"){
      e.preventDefault();
      goTo(index + 1, true);
    }
  });

  function beginDrag(x, y, pointerId){
    dragging = true;
    movedDrag = false;
    lockedAxis = "";
    startX = x;
    startY = y;
    deltaX = 0;
    activePointerId = pointerId;
  }

  function moveDrag(x, y){
    if (!dragging) return;
    var dx = x - startX;
    var dy = y - startY;

    if (!lockedAxis){
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      lockedAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      if (lockedAxis === "y"){
        dragging = false;
        activePointerId = null;
        lockedAxis = "";
        return;
      }
      movedDrag = true;
      stopAuto();
      viewport.classList.add("isdragging");
    }

    if (lockedAxis === "x"){
      deltaX = dx;
    }
  }

  function endDrag(){
    if (!dragging){
      viewport.classList.remove("isdragging");
      return;
    }
    dragging = false;
    activePointerId = null;
    viewport.classList.remove("isdragging");

    var swiped = lockedAxis === "x" && Math.abs(deltaX) > 40;
    if (swiped){
      if (deltaX < 0) goTo(index + 1, true);
      else goTo(index - 1, true);
    } else if (movedDrag){
      startAuto();
    }
    deltaX = 0;
    lockedAxis = "";
    if (movedDrag){
      setTimeout(function(){ movedDrag = false; }, 0);
    }
  }

  if (window.PointerEvent){
    viewport.addEventListener("pointerdown", function(e){
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (e.target && e.target.closest && e.target.closest("button,a,.showthumbs")) return;
      beginDrag(e.clientX, e.clientY, e.pointerId);
    });

    window.addEventListener("pointermove", function(e){
      if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      moveDrag(e.clientX, e.clientY);
    });

    window.addEventListener("pointerup", function(e){
      if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      endDrag();
    });

    window.addEventListener("pointercancel", function(e){
      if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      endDrag();
    });
  } else {
    viewport.addEventListener("touchstart", function(e){
      if (!e.touches || e.touches.length !== 1) return;
      if (e.target && e.target.closest && e.target.closest("button,a,.showthumbs")) return;
      beginDrag(e.touches[0].clientX, e.touches[0].clientY, null);
    }, { passive: true });

    viewport.addEventListener("touchmove", function(e){
      if (!dragging || !e.touches || e.touches.length !== 1) return;
      moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    viewport.addEventListener("touchend", endDrag, { passive: true });
    viewport.addEventListener("touchcancel", endDrag, { passive: true });
  }

  window.addEventListener("blur", function(){
    if (dragging) endDrag();
  });

  document.addEventListener("visibilitychange", function(){
    if (document.hidden) stopAuto();
    else if (!lbOpen) startAuto();
  });

  syncPlayButton();
  syncUI();
  startAuto();
})();
