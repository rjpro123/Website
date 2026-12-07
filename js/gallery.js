/* ==========================================================
   SOUWEST LAWN & GARDEN SERVICE - GALLERY MODULE
   Image preloader, photo slideshow, and before/after comparison slider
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
    var stageImgs = Array.prototype.slice.call(document.querySelectorAll(".beforeafterstage img"));
    stageImgs.forEach(trackImageReadiness);
  }

  window.galleryPreload = { preloadBatch: preloadBatch };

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

  var GALLERY_PHOTOS = [
    {
      src: "gallery/rosebed.webp",
      srcSet: "gallery/rosebed.webp 640w, gallery/rosebed.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/rosebed.webp",
      alt: "Mulched rose garden bed, trimmed front lawn and swept paved driveway in Adelaide",
      title: "Rose bed & driveway tidy",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/brightonbed.webp",
      srcSet: "gallery/brightonbed.webp 640w, gallery/brightonbed.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/brightonbed.webp",
      alt: "Garden bed refresh in Brighton, SA",
      title: "Garden bed refresh",
      sub: "Brighton, SA"
    },
    {
      src: "gallery/stirlinghedge.webp",
      srcSet: "gallery/stirlinghedge.webp 640w, gallery/stirlinghedge.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/stirlinghedge.webp",
      alt: "Hedge and prune in Stirling, SA",
      title: "Hedge & prune",
      sub: "Stirling, SA"
    },
    {
      src: "gallery/villahedge.webp",
      srcSet: "gallery/villahedge.webp 640w, gallery/villahedge.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/villahedge.webp",
      alt: "Boxed front hedge and edged lawn at a sandstone villa in Adelaide",
      title: "Hedge & lawn edge",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/courtyardhedge.webp",
      srcSet: "gallery/courtyardhedge.webp 640w, gallery/courtyardhedge.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/courtyardhedge.webp",
      alt: "Mowed courtyard lawn, trimmed boundary hedges and potted citrus in Adelaide",
      title: "Hedge trim & mow",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/adelaidelawn.webp",
      srcSet: "gallery/adelaidelawn.webp 640w, gallery/adelaidelawn.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/adelaidelawn.webp",
      alt: "Mowed front lawn, trimmed hedges and swept unit driveway in Adelaide",
      title: "Driveway lawn & hedges",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/riversidelawn.webp",
      srcSet: "gallery/riversidelawn.webp 640w, gallery/riversidelawn.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/riversidelawn.webp",
      alt: "Freshly mowed waterfront lawn sloping to the river with mulched palm bed",
      title: "Waterfront lawn mow",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo1.webp",
      srcSet: "gallery/photo1.webp 640w, gallery/photo1.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/photo1.webp",
      alt: "Yard photo 1 from a recent lawn and garden job",
      title: "Job 1",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo2.webp",
      srcSet: "gallery/photo2.webp 640w, gallery/photo2.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/photo2.webp",
      alt: "Yard photo 2 from a recent lawn and garden job",
      title: "Job 2",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo3.webp",
      srcSet: "gallery/photo3.webp 640w, gallery/photo3.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/photo3.webp",
      alt: "Yard photo 3 from a recent lawn and garden job",
      title: "Job 3",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo4.webp",
      srcSet: "gallery/photo4.webp 640w, gallery/photo4.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/photo4.webp",
      alt: "Yard photo 4 from a recent lawn and garden job",
      title: "Job 4",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo5.webp",
      srcSet: "gallery/photo5.webp 640w, gallery/photo5.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/photo5.webp",
      alt: "Yard photo 5 from a recent lawn and garden job",
      title: "Job 5",
      sub: "Adelaide, SA"
    },
    {
      src: "gallery/photo6.webp",
      srcSet: "gallery/photo6.webp 640w, gallery/photo6.webp 1200w",
      sizes: "100vw",
      thumb: "gallery/photo6.webp",
      alt: "Yard photo 6 from a recent lawn and garden job",
      title: "Job 6",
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
      img.loading = i <= 1 ? "eager" : "lazy";
      img.decoding = "async";
      img.draggable = false;
      img.src = item.src;
      img.srcSet = item.srcSet;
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
        tImg.srcSet = item.srcSet;
        tImg.sizes = item.sizes || "100vw";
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
    if (manualPaused || document.hidden || photos.length < 2) return;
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

  viewport.addEventListener("click", function(e){
    if (movedDrag){
      movedDrag = false;
      return;
    }
    if (e.target && e.target.closest && e.target.closest("button,a,.showthumbs")) return;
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
    else startAuto();
  });

  syncPlayButton();
  syncUI();
  startAuto();
})();

(function(){
  "use strict";

  var PAIR_MS = 5000;

  function clamp(val){
    var num = Number(val);
    if (isNaN(num)) return 50;
    if (num < 0) return 0;
    if (num > 100) return 100;
    return num;
  }

  function decodeImg(img){
    if (img && typeof img.decode === "function"){
      img.decode().catch(function(){});
    }
  }

  function initSlider(slider){
    var stage = slider.querySelector(".beforeafterstage");
    var range = slider.querySelector(".beforeafterrange");
    var pairs = Array.prototype.slice.call(slider.querySelectorAll(".beforeafterpair"));
    var dotsWrap = slider.querySelector(".beforeafterdots");
    var progressEl = slider.querySelector(".beforeafterprogressfill");
    if (!stage || !range) return;

    var currentPercent = clamp(range.value || 50);
    var dragging = false;
    var pendingTouch = false;
    var touchStartX = 0;
    var touchStartY = 0;
    var activePointerId = null;
    var pairIndex = 0;
    var prevPairIndex = -1;
    var pairTimer = null;
    var dots = [];

    function applyPercent(pct){
      currentPercent = clamp(pct);
      slider.style.setProperty("--split", currentPercent.toFixed(1) + "%");
      range.value = currentPercent;
      range.setAttribute("aria-valuenow", Math.round(currentPercent));
    }

    function resetProgress(animate){
      if (!progressEl) return;
      progressEl.style.transition = "none";
      progressEl.style.transform = "scaleX(0)";
      if (!animate || pairs.length < 2) return;
      void progressEl.offsetWidth;
      progressEl.style.transition = "transform " + PAIR_MS + "ms linear";
      progressEl.style.transform = "scaleX(1)";
    }

    function syncPairs(){
      pairs.forEach(function(pair, i){
        var active = i === pairIndex;
        var prev = i === prevPairIndex && i !== pairIndex;
        pair.classList.toggle("isprev", prev);
        pair.classList.toggle("isactive", active);
        pair.setAttribute("aria-hidden", active ? "false" : "true");
      });

      dots.forEach(function(dot, i){
        var active = i === pairIndex;
        dot.classList.toggle("isactive", active);
        dot.setAttribute("aria-pressed", active ? "true" : "false");
      });

      if (window.galleryPreload && pairs.length > 1){
        var nextPair = pairs[(pairIndex + 1) % pairs.length];
        var nextImgs = Array.prototype.slice.call(nextPair.querySelectorAll("img"));
        window.galleryPreload.preloadBatch(nextImgs.map(function(im){ return im.getAttribute("src"); }));
      }
    }

    function stopPairCycle(){
      if (pairTimer){
        clearInterval(pairTimer);
        pairTimer = null;
      }
      resetProgress(false);
    }

    function startPairCycle(){
      stopPairCycle();
      if (pairs.length < 2 || document.hidden || dragging) return;
      resetProgress(true);
      pairTimer = setInterval(function(){
        if (!dragging){
          goToPair(pairIndex + 1, false);
        }
      }, PAIR_MS);
    }

    function goToPair(nextIdx, userAction){
      var count = pairs.length;
      if (!count) return;
      var target = ((nextIdx % count) + count) % count;
      if (target !== pairIndex){
        prevPairIndex = pairIndex;
        pairIndex = target;
      } else {
        prevPairIndex = -1;
      }
      syncPairs();
      if (userAction){
        startPairCycle();
      } else if (!document.hidden && !dragging){
        resetProgress(true);
      }
    }

    if (pairs.length){
      Array.prototype.slice.call(pairs[0].querySelectorAll("img")).forEach(decodeImg);
    }

    if (dotsWrap && pairs.length > 1){
      dotsWrap.innerHTML = "";
      pairs.forEach(function(pair, i){
        var title = pair.getAttribute("datapairtitle") || ("Example " + (i + 1));
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "beforeafterdot" + (i === 0 ? " isactive" : "");
        dot.setAttribute("aria-label", "View " + title);
        dot.setAttribute("aria-pressed", i === 0 ? "true" : "false");
        dot.addEventListener("click", function(e){
          if (e.detail > 0 && dot.blur) dot.blur();
          goToPair(i, true);
        });
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
      dotsWrap.addEventListener("keydown", function(e){
        if (e.key === "ArrowLeft"){
          e.preventDefault();
          goToPair(pairIndex - 1, true);
          if (dots[pairIndex]) dots[pairIndex].focus();
        } else if (e.key === "ArrowRight"){
          e.preventDefault();
          goToPair(pairIndex + 1, true);
          if (dots[pairIndex]) dots[pairIndex].focus();
        }
      });
    }

    range.addEventListener("input", function(){
      applyPercent(range.value);
      if (!dragging) startPairCycle();
    });

    range.addEventListener("change", function(){
      var nextVal = clamp(range.value);
      if (nextVal === currentPercent) return;
      applyPercent(nextVal);
      if (!dragging) startPairCycle();
    });

    function percentFromEvent(e){
      var rect = stage.getBoundingClientRect();
      if (!rect.width) return 50;
      return ((e.clientX - rect.left) / rect.width) * 100;
    }

    if (window.PointerEvent){
      stage.addEventListener("pointerdown", function(e){
        if (dragging || pendingTouch) return;
        if (e.button !== 0 && e.pointerType === "mouse") return;
        if (e.target && e.target.closest && e.target.closest("button,a")) return;
        if (e.target === range) e.preventDefault();
        activePointerId = e.pointerId;
        if (e.pointerType === "touch"){
          pendingTouch = true;
          touchStartX = e.clientX;
          touchStartY = e.clientY;
          return;
        }
        dragging = true;
        stopPairCycle();
        stage.classList.add("isdragging");
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        applyPercent(percentFromEvent(e));
      });

      window.addEventListener("pointermove", function(e){
        if (!dragging && !pendingTouch) return;
        if (activePointerId !== null && e.pointerId !== activePointerId) return;
        if (pendingTouch){
          var dx = e.clientX - touchStartX;
          var dy = e.clientY - touchStartY;
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          if (Math.abs(dy) > Math.abs(dx)){
            pendingTouch = false;
            activePointerId = null;
            return;
          }
          pendingTouch = false;
          dragging = true;
          stopPairCycle();
          stage.classList.add("isdragging");
          try { stage.setPointerCapture(e.pointerId); } catch (err) {}
          applyPercent(percentFromEvent(e));
          return;
        }
        applyPercent(percentFromEvent(e));
      });

      function onPointerEnd(e){
        if (!dragging && !pendingTouch) return;
        if (e && e.pointerId !== undefined && activePointerId !== null && e.pointerId !== activePointerId) return;
        if (pendingTouch){
          pendingTouch = false;
          activePointerId = null;
          if (e && e.type === "pointerup"){
            applyPercent(percentFromEvent(e));
            startPairCycle();
          }
          return;
        }
        var pid = activePointerId;
        dragging = false;
        activePointerId = null;
        stage.classList.remove("isdragging");
        if (pid !== null){
          try { stage.releasePointerCapture(pid); } catch (err) {}
        }
        startPairCycle();
      }

      window.addEventListener("pointerup", onPointerEnd);
      window.addEventListener("pointercancel", onPointerEnd);
      stage.addEventListener("lostpointercapture", onPointerEnd);
      window.addEventListener("blur", function(){
        if (dragging || pendingTouch) onPointerEnd();
      });
    }

    document.addEventListener("visibilitychange", function(){
      if (document.hidden) stopPairCycle();
      else startPairCycle();
    });

    applyPercent(currentPercent);
    syncPairs();
    startPairCycle();
  }

  function initBeforeAfter(){
    var sliders = document.querySelectorAll(".beforeafterslider");
    Array.prototype.forEach.call(sliders, initSlider);
  }

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", initBeforeAfter);
  } else {
    initBeforeAfter();
  }
})();
