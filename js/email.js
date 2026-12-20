(function(){
  "use strict";

  var MAX_FILES = 10;
  var MAX_BYTES = 10 * 1024 * 1024; // FormSubmit total attachment cap (10MB)
  var MAX_DIM = 1024;               // Max width or height for fast upload
  var JPEG_QUALITY = 0.65;
  var COMPRESS_MIN_BYTES = 70 * 1024;
  var TARGET_PHOTO_BYTES = 140 * 1024;

  var DRAFT_KEY = "swquotedraft";

  /* ---------------- Service prefill from URL or chips ---------------- */
  var subjectInput = document.getElementById("mailSubject");
  var servicesInput = document.getElementById("mailServices");
  var chipWrap = document.getElementById("serviceChips");
  var lastAutoSubject = "";

  function readDraft(){
    try {
      var raw = sessionStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveDraft(){
    var f = document.getElementById("mailForm");
    if (!f) return;
    try {
      var data = {
        name: (document.getElementById("mailName") || {}).value || "",
        email: (document.getElementById("mailEmail") || {}).value || "",
        phone: (document.getElementById("mailPhone") || {}).value || "",
        suburb: (document.getElementById("mailSuburb") || {}).value || "",
        services: servicesInput ? servicesInput.value : "",
        size: (document.getElementById("mailYardSize") || {}).value || "",
        freq: (document.getElementById("mailFrequency") || {}).value || "",
        waste: (document.getElementById("mailGreenWaste") || {}).value || "",
        timing: (document.getElementById("mailTiming") || {}).value || "",
        subject: subjectInput ? subjectInput.value : "",
        message: (document.getElementById("mailMessage") || {}).value || ""
      };
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function applyDraft(){
    var draft = readDraft();
    if (!draft) return;
    var map = [
      ["mailName", draft.name],
      ["mailEmail", draft.email],
      ["mailPhone", draft.phone],
      ["mailSuburb", draft.suburb],
      ["mailYardSize", draft.size],
      ["mailFrequency", draft.freq],
      ["mailGreenWaste", draft.waste],
      ["mailTiming", draft.timing],
      ["mailMessage", draft.message]
    ];
    map.forEach(function(pair){
      var el = document.getElementById(pair[0]);
      if (el && !el.value && pair[1]) el.value = pair[1];
    });
    if (!hasServiceQuery){
      if (servicesInput && !servicesInput.value && draft.services) servicesInput.value = draft.services;
      if (subjectInput && !subjectInput.value && draft.subject) subjectInput.value = draft.subject;
    }
  }

  function syncServicesField(){
    if (!chipWrap) return [];
    var active = Array.prototype.slice.call(chipWrap.querySelectorAll(".svcchip.isselected"))
      .map(function(b){ return b.getAttribute("dataservice"); });
    if (servicesInput) servicesInput.value = active.join(", ");
    return active;
  }

  function updateSubjectFromChips(){
    var active = syncServicesField();
    if (!subjectInput) return;
    var current = subjectInput.value.trim();
    var canOverwrite = !current || current === lastAutoSubject;
    if (!canOverwrite) return;
    if (active.length){
      lastAutoSubject = "Quote for " + active.join(", ");
      subjectInput.value = lastAutoSubject;
    } else if (current === lastAutoSubject){
      lastAutoSubject = "";
      subjectInput.value = "";
    }
  }

  function restoreServiceChipsFromField(){
    if (!chipWrap || !servicesInput) return;
    var raw = servicesInput.value.trim();
    var chosen = raw ? raw.split(",").map(function(s){ return s.trim().toLowerCase(); }).filter(Boolean) : [];
    var matchedAny = false;
    Array.prototype.forEach.call(chipWrap.querySelectorAll(".svcchip"), function(btn){
      var label = (btn.getAttribute("dataservice") || "").toLowerCase();
      var on = !!label && chosen.indexOf(label) !== -1;
      if (on) matchedAny = true;
      btn.classList.toggle("isselected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (!raw || matchedAny){
      var active = syncServicesField();
      if (subjectInput && active.length){
        var autoText = "Quote for " + active.join(", ");
        if (subjectInput.value.trim() === autoText){
          lastAutoSubject = autoText;
        }
      }
    }
  }

  if (chipWrap){
    chipWrap.addEventListener("click", function(e){
      var btn = e.target && e.target.closest ? e.target.closest(".svcchip") : null;
      if (!btn) return;
      var selected = btn.classList.toggle("isselected");
      btn.setAttribute("aria-pressed", selected ? "true" : "false");
      updateSubjectFromChips();
      saveDraft();
    });
  }

  function svcMatchesKey(lower, key){
    var escaped = String(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('(^|[^a-z])' + escaped, 'i');
    return re.test(String(lower));
  }

  var SERVICE_MAP = [
    { chip: "Lawn Mowing", keys: ["lawn mowing", "mowing", "edging"] },
    { chip: "Hedging", keys: ["hedg"] },
    { chip: "Tree Work", keys: ["tree", "stump", "branch"] },
    { chip: "Spraying", keys: ["spray", "weed"] },
    { chip: "Garden Cleanup", keys: ["cleanup", "clean up", "sale", "tidy"] },
    { chip: "Mulching", keys: ["mulch", "soil", "planting", "garden beds"] },
    { chip: "Turf", keys: ["turf", "aeration", "overseeding"] }
  ];

  var hasServiceQuery = false;
  try {
    var params = new URLSearchParams(window.location.search);
    var svc = params.get("service");
    if (svc){
      hasServiceQuery = true;
      if (subjectInput){
        lastAutoSubject = "Quote for " + svc;
        subjectInput.value = lastAutoSubject;
      }
      if (chipWrap){
        var lower = svc.toLowerCase();
        var matchedChips = [];
        SERVICE_MAP.forEach(function(entry){
          if (entry.keys.some(function(k){ return svcMatchesKey(lower, k); })){
            matchedChips.push(entry.chip.toLowerCase());
          }
        });
        Array.prototype.forEach.call(chipWrap.querySelectorAll(".svcchip"), function(btn){
          var label = (btn.getAttribute("dataservice") || "").toLowerCase();
          if (label && (svcMatchesKey(lower, label) || matchedChips.indexOf(label) !== -1)){
            btn.classList.add("isselected");
            btn.setAttribute("aria-pressed", "true");
          }
        });
        var synced = syncServicesField();
        if (servicesInput && !synced.length) servicesInput.value = svc;
      }
    }
  } catch (e) {}

  applyDraft();
  if (!hasServiceQuery) restoreServiceChipsFromField();

  /* ---------------- Yard size, frequency & green waste single-select chips ---------------- */
  var singleChipSyncers = [];
  function bindSingleChipGroup(wrapId, hiddenId){
    var wrap = document.getElementById(wrapId);
    var hidden = document.getElementById(hiddenId);
    if (!wrap || !hidden) return;
    function syncGroup(){
      var val = hidden.value.trim().toLowerCase();
      Array.prototype.forEach.call(wrap.querySelectorAll(".svcchip"), function(b){
        var bVal = (b.getAttribute("datavalue") || b.textContent.trim()).toLowerCase();
        var on = !!val && bVal === val;
        b.classList.toggle("isselected", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    wrap.addEventListener("click", function(e){
      var btn = e.target && e.target.closest ? e.target.closest(".svcchip") : null;
      if (!btn) return;
      var wasSelected = btn.classList.contains("isselected");
      Array.prototype.forEach.call(wrap.querySelectorAll(".svcchip"), function(b){
        b.classList.remove("isselected");
        b.setAttribute("aria-pressed", "false");
      });
      if (wasSelected){
        hidden.value = "";
      } else {
        btn.classList.add("isselected");
        btn.setAttribute("aria-pressed", "true");
        hidden.value = btn.getAttribute("datavalue") || btn.textContent.trim();
      }
      saveDraft();
    });
    syncGroup();
    singleChipSyncers.push(syncGroup);
  }
  var serviceOpts = document.getElementById("serviceOpts");
  var moreOpts = document.getElementById("moreOpts");
  var optHiddenIds = ["mailYardSize", "mailFrequency", "mailGreenWaste", "mailTiming"];
  function syncMoreOpts(){
    if (serviceOpts && servicesInput && servicesInput.value.trim()){
      serviceOpts.open = true;
    }
    if (!moreOpts) return;
    var hasValue = optHiddenIds.some(function(id){
      var el = document.getElementById(id);
      return el && el.value.trim();
    });
    if (hasValue) moreOpts.open = true;
  }
  bindSingleChipGroup("sizeChips", "mailYardSize");
  bindSingleChipGroup("freqChips", "mailFrequency");
  bindSingleChipGroup("wasteChips", "mailGreenWaste");
  bindSingleChipGroup("timingChips", "mailTiming");
  syncMoreOpts();

  function prefersReducedMotion(){
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* ---------------- Interactive suburb pills ---------------- */
  var areasList = document.getElementById("areasList");
  var suburbInput = document.getElementById("mailSuburb");
  var nameInput = document.getElementById("mailName");
  var msgInput = document.getElementById("mailMessage");
  var mailFormEl = document.getElementById("mailForm");
  var syncSuburbPills = function(){};

  if (areasList && suburbInput){
    syncSuburbPills = function(){
      var val = suburbInput.value.trim().toLowerCase();
      Array.prototype.forEach.call(areasList.querySelectorAll(".areapill"), function(p){
        var ps = (p.getAttribute("datasuburb") || p.textContent.trim()).toLowerCase();
        p.classList.toggle("isselected", !!val && ps === val);
      });
    };

    suburbInput.addEventListener("input", syncSuburbPills);
    suburbInput.addEventListener("change", syncSuburbPills);
    syncSuburbPills();

    areasList.addEventListener("click", function(e){
      var pill = e.target && e.target.closest ? e.target.closest(".areapill") : null;
      if (!pill) return;
      var suburb = pill.getAttribute("datasuburb") || pill.textContent.trim();
      suburbInput.value = suburb;
      syncSuburbPills();
      saveDraft();

      if (mailFormEl && mailFormEl.scrollIntoView){
        mailFormEl.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      }
      setTimeout(function(){
        if (nameInput && !nameInput.value.trim()) nameInput.focus({ preventScroll: true });
        else if (msgInput) msgInput.focus({ preventScroll: true });
      }, 350);
    });
  }

  /* ---------------- Photo upload queue + compression ---------------- */
  var input = document.getElementById("photos");
  var dropZone = document.getElementById("uploadZone");
  var thumbs = document.getElementById("thumbs");
  var photoFields = document.getElementById("photoFields");
  var statusEl = document.getElementById("uploadStatus");
  var form = document.getElementById("mailForm");
  var submitBtn = form ? form.querySelector(".btnsubmit") : null;
  var errEl = document.querySelector('[dataerrfor="photos"]');
  var submitErrEl = document.querySelector('[dataerrfor="submit"]');

  var queue = [];
  var objectUrls = [];
  var activeBatches = 0;
  var pendingFiles = 0;
  var inFlightKeys = {};
  var processing = false;
  var submitting = false;
  var sendNoticeTimer = null;
  var submitResetTimer = null;

  function showError(msgText){
    if (!errEl) return;
    errEl.textContent = msgText || "";
    errEl.classList.toggle("show", !!msgText);
  }

  function showSubmitError(msgText){
    if (!submitErrEl) return;
    submitErrEl.textContent = msgText || "";
    submitErrEl.classList.toggle("show", !!msgText);
  }

  function formatSize(bytes){
    if (bytes < 1024 * 1024){
      return Math.max(1, Math.round(bytes / 1024)) + " KB";
    }
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function totalBytes(list){
    return list.reduce(function(sum, f){ return sum + f.size; }, 0);
  }

  function filesOk(list){
    if (list.length > MAX_FILES) return "Please attach up to " + MAX_FILES + " photos.";
    var total = totalBytes(list);
    if (total > MAX_BYTES){
      return "Those photos add up to " + (total / 1048576).toFixed(1) +
             " MB. Please remove one or keep the total under 10 MB.";
    }
    return "";
  }

  function syncInput(){
    if (!input || typeof DataTransfer === "undefined") return;
    if (photoFields){
      // FormSubmit overwrites files that share the same field name, so each
      // queued photo is placed in its own uniquely named file input.
      input.removeAttribute("name");
      photoFields.innerHTML = "";
      queue.slice(0, MAX_FILES).forEach(function(f, idx){
        var field = document.createElement("input");
        field.type = "file";
        field.name = "photo" + (idx + 1);
        var dt = new DataTransfer();
        dt.items.add(f);
        field.files = dt.files;
        photoFields.appendChild(field);
      });
    } else {
      var dtAll = new DataTransfer();
      queue.forEach(function(f){ dtAll.items.add(f); });
      input.files = dtAll.files;
    }
  }

  function revokeUrls(){
    objectUrls.forEach(function(u){
      try { URL.revokeObjectURL(u); } catch (e) {}
    });
    objectUrls = [];
  }

  function renderQueue(extraNotice){
    if (!thumbs) return;
    revokeUrls();
    thumbs.innerHTML = "";

    var total = totalBytes(queue);
    var overTotal = total > MAX_BYTES;

    queue.forEach(function(f, idx){
      var box = document.createElement("div");
      box.className = "thumb";
      if (overTotal || idx >= MAX_FILES){
        box.classList.add("isbad");
      }

      if (isImageFile(f)){
        var url = URL.createObjectURL(f);
        objectUrls.push(url);
        var img = document.createElement("img");
        img.src = url;
        img.alt = f.name;
        img.onerror = function(){
          if (img.parentNode !== box) return;
          var fallbackBadge = document.createElement("div");
          fallbackBadge.className = "thumbfile";
          fallbackBadge.textContent = (f.name.split(".").pop() || "IMG").toUpperCase();
          box.replaceChild(fallbackBadge, img);
        };
        box.appendChild(img);
      } else {
        var badge = document.createElement("div");
        badge.className = "thumbfile";
        badge.textContent = (f.name.split(".").pop() || "FILE").toUpperCase();
        box.appendChild(badge);
      }

      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "thumbremove";
      rm.setAttribute("aria-label", "Remove " + f.name);
      rm.textContent = "\u00d7";
      rm.addEventListener("click", function(){
        queue.splice(idx, 1);
        syncInput();
        renderQueue();
      });
      box.appendChild(rm);

      var cap = document.createElement("span");
      cap.textContent = formatSize(f.size);
      box.appendChild(cap);

      thumbs.appendChild(box);
    });

    if (statusEl){
      if (processing){
        statusEl.textContent = "Preparing photos...";
        statusEl.hidden = false;
      } else if (queue.length){
        statusEl.textContent = queue.length + " of " + MAX_FILES + " photo" + (queue.length === 1 ? "" : "s") + " \u00b7 " + formatSize(total) + " of 10 MB";
        statusEl.hidden = false;
      } else {
        statusEl.textContent = "";
        statusEl.hidden = true;
      }
    }

    var queueErr = filesOk(queue);
    if (extraNotice) {
      queueErr = queueErr ? (extraNotice + " | " + queueErr) : extraNotice;
    }
    showError(queueErr);
  }

  function encodeJpeg(img, w, h, maxDim, quality){
    return new Promise(function(resolve){
      var scale = Math.min(1, maxDim / Math.max(w, h));
      var tw = Math.max(1, Math.round(w * scale));
      var th = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement("canvas");
      canvas.width = tw;
      canvas.height = th;
      var ctx = canvas.getContext("2d");
      if (!ctx){
        resolve(null);
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, tw, th);
      ctx.drawImage(img, 0, 0, tw, th);
      canvas.toBlob(function(blob){
        canvas.width = 0;
        canvas.height = 0;
        resolve(blob);
      }, "image/jpeg", quality);
    });
  }

  function compressImage(file){
    return new Promise(function(resolve){
      if (!isImageFile(file) || file.type === "image/gif" || /\.gif$/i.test(file.name || "") || file.size < COMPRESS_MIN_BYTES){
        resolve(file);
        return;
      }

      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function(){
        URL.revokeObjectURL(url);
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        if (!w || !h){
          resolve(file);
          return;
        }
        encodeJpeg(img, w, h, MAX_DIM, JPEG_QUALITY).then(function(firstBlob){
          if (firstBlob && firstBlob.size > TARGET_PHOTO_BYTES){
            return encodeJpeg(img, w, h, 800, 0.55).then(function(secondBlob){
              return (secondBlob && secondBlob.size < firstBlob.size) ? secondBlob : firstBlob;
            });
          }
          return firstBlob;
        }).then(function(blob){
          if (!blob || blob.size >= file.size){
            resolve(file);
            return;
          }
          var baseName = (file.name || "photo").replace(/\.[^.]+$/, "") || "photo";
          var newFile = new File([blob], baseName + ".jpg", {
            type: "image/jpeg",
            lastModified: file.lastModified || Date.now()
          });
          resolve(newFile);
        });
      };
      img.onerror = function(){
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  }

  function fileKey(f){
    return (f.name || "") + "|" + (f.size || 0) + "|" + (f.lastModified || 0);
  }

  function isImageFile(f){
    var t = (f.type || "").toLowerCase();
    var typeOk = t.indexOf("image/") === 0 && t.indexOf("image/heic") !== 0 && t.indexOf("image/heif") !== 0;
    var nameOk = /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name || "");
    return typeOk || nameOk;
  }

  function addFiles(incoming){
    var files = Array.prototype.slice.call(incoming || []);
    if (!files.length) return;

    var skipped = 0;
    var rejectedType = 0;
    var candidates = [];

    files.forEach(function(f){
      if (!isImageFile(f)){
        rejectedType += 1;
        return;
      }
      var key = fileKey(f);
      var duplicate = !!inFlightKeys[key] || queue.some(function(existing){
        return existing._origKey === key || fileKey(existing) === key;
      }) || candidates.some(function(c){
        return fileKey(c) === key;
      });
      if (duplicate) return;

      if (queue.length + pendingFiles + candidates.length >= MAX_FILES){
        skipped += 1;
        return;
      }
      candidates.push(f);
    });

    if (!candidates.length){
      if (rejectedType > 0){
        renderQueue("Please attach image files only (JPG, PNG or WEBP).");
      } else if (skipped > 0){
        renderQueue("You can attach up to " + MAX_FILES + " photos. Remove one to add another.");
      }
      return;
    }

    activeBatches += 1;
    pendingFiles += candidates.length;
    processing = true;
    candidates.forEach(function(f){ inFlightKeys[fileKey(f)] = true; });

    if (statusEl){
      statusEl.textContent = "Preparing photos...";
      statusEl.hidden = false;
    }

    function mapWithConcurrency(items, limit, fn){
      var results = new Array(items.length);
      var nextIdx = 0;
      function worker(){
        if (nextIdx >= items.length) return Promise.resolve();
        var i = nextIdx++;
        return Promise.resolve(fn(items[i], i)).then(function(res){
          results[i] = res;
          return worker();
        });
      }
      var workers = [];
      for (var w = 0; w < Math.min(limit, items.length); w += 1){
        workers.push(worker());
      }
      return Promise.all(workers).then(function(){ return results; });
    }

    var batchKeys = candidates.map(fileKey);
    mapWithConcurrency(candidates, 3, function(orig){
      var key = fileKey(orig);
      return compressImage(orig).then(function(out){
        out._origKey = key;
        return out;
      });
    }).then(function(processed){
      processed.forEach(function(f){
        if (queue.length < MAX_FILES) queue.push(f);
      });
      batchKeys.forEach(function(k){ delete inFlightKeys[k]; });
      pendingFiles = Math.max(0, pendingFiles - candidates.length);
      activeBatches = Math.max(0, activeBatches - 1);
      processing = activeBatches > 0;
      syncInput();
      var notices = [];
      if (rejectedType > 0) notices.push("Only image files were added (non image files skipped).");
      if (skipped > 0) notices.push("You can attach up to " + MAX_FILES + " photos. Extra photos were skipped.");
      renderQueue(notices.join(" "));
    }).catch(function(){
      batchKeys.forEach(function(k){ delete inFlightKeys[k]; });
      pendingFiles = Math.max(0, pendingFiles - candidates.length);
      activeBatches = Math.max(0, activeBatches - 1);
      processing = activeBatches > 0;
      renderQueue("Could not process one of the selected photos. Please try again.");
    });
  }

  if (input && thumbs){
    input.addEventListener("change", function(){
      var picked = Array.prototype.slice.call(input.files || []);
      if (typeof DataTransfer !== "undefined"){
        input.value = "";
        addFiles(picked);
      } else {
        var validPicked = picked.filter(isImageFile).slice(0, MAX_FILES);
        queue = validPicked;
        if (validPicked.length !== picked.length){
          input.value = "";
          queue = [];
          renderQueue("Please select up to " + MAX_FILES + " image files (JPG, PNG or WEBP).");
        } else {
          renderQueue();
        }
      }
    });
  }

  if (dropZone){
    ["dragenter", "dragover"].forEach(function(evt){
      dropZone.addEventListener(evt, function(e){
        e.preventDefault();
        dropZone.classList.add("isdrag");
      });
    });
    ["dragleave", "drop"].forEach(function(evt){
      dropZone.addEventListener(evt, function(e){
        e.preventDefault();
        dropZone.classList.remove("isdrag");
      });
    });
    dropZone.addEventListener("drop", function(e){
      var dtFiles = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files : [];
      addFiles(dtFiles);
    });
  }

  /* ---------------- Draft save, Reply-To sync & submit lock ---------------- */
  if (form){
    form.addEventListener("input", saveDraft);
    form.addEventListener("change", saveDraft);

    form.addEventListener("submit", function(e){
      if (submitting){
        e.preventDefault();
        return;
      }
      showSubmitError("");

      if (nameInput) nameInput.value = nameInput.value.trim();
      if (msgInput) msgInput.value = msgInput.value.trim();
      if (suburbInput) suburbInput.value = suburbInput.value.trim();
      if (subjectInput) subjectInput.value = subjectInput.value.trim();
      var phoneInput = document.getElementById("mailPhone");
      if (phoneInput) phoneInput.value = phoneInput.value.trim();
      var emailInput = document.getElementById("mailEmail");
      if (emailInput) emailInput.value = emailInput.value.trim();

      if (form.checkValidity && !form.checkValidity()){
        e.preventDefault();
        if (form.reportValidity) form.reportValidity();
        return;
      }
      if (processing){
        e.preventDefault();
        showError("Still preparing your photos. Please try again in a second.");
        return;
      }
      if (subjectInput && !subjectInput.value.trim()){
        var sub = suburbInput && suburbInput.value.trim();
        subjectInput.value = sub ? ("Quote enquiry for " + sub) : "Website quote enquiry";
      }
      var hiddenSubject = form.querySelector('input[name="_subject"]');
      if (hiddenSubject && subjectInput && subjectInput.value.trim()){
        hiddenSubject.value = subjectInput.value.trim() + " | Souwest Lawn & Garden";
      }
      var problem = filesOk(queue);
      if (problem){
        e.preventDefault();
        showError(problem);
        if (dropZone || input){
          (dropZone || input).scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
        }
        return;
      }
      if (emailInput && emailInput.value){
        var replyInput = form.querySelector('input[name="_replyto"]');
        if (!replyInput){
          replyInput = document.createElement("input");
          replyInput.type = "hidden";
          replyInput.name = "_replyto";
          form.appendChild(replyInput);
        }
        replyInput.value = emailInput.value;
      }
      saveDraft();
      if (sendNoticeTimer){
        clearTimeout(sendNoticeTimer);
        sendNoticeTimer = null;
      }
      if (submitResetTimer){
        clearTimeout(submitResetTimer);
        submitResetTimer = null;
      }

      function restoreSubmitUI(){
        submitting = false;
        if (sendNoticeTimer){
          clearTimeout(sendNoticeTimer);
          sendNoticeTimer = null;
        }
        if (submitResetTimer){
          clearTimeout(submitResetTimer);
          submitResetTimer = null;
        }
        if (submitBtn){
          submitBtn.disabled = false;
          submitBtn.textContent = "Send Message";
        }
        if (statusEl){
          if (queue.length){
            statusEl.textContent = queue.length + " of " + MAX_FILES + " photo" + (queue.length === 1 ? "" : "s") + " \u00b7 " + formatSize(totalBytes(queue)) + " of 10 MB";
            statusEl.hidden = false;
          } else {
            statusEl.textContent = "";
            statusEl.hidden = true;
          }
        }
      }

      if (submitBtn){
        submitBtn.disabled = true;
        if (queue.length){
          submitBtn.textContent = "Sending " + queue.length + " photo" + (queue.length === 1 ? "" : "s") + " (" + formatSize(totalBytes(queue)) + ")...";
          if (statusEl){
            statusEl.textContent = "Uploading photos... 0%";
            statusEl.hidden = false;
          }
        } else {
          submitBtn.textContent = "Sending...";
        }
      }

      var rawAction = form.getAttribute("action") || "";
      var canAjax = typeof window.FormData === "function" && (typeof window.XMLHttpRequest === "function" || typeof window.fetch === "function") && /formsubmit\.co/i.test(rawAction);
      if (!canAjax){
        if (submitBtn){
          submitResetTimer = setTimeout(restoreSubmitUI, 30000);
        }
        return;
      }

      e.preventDefault();
      submitting = true;

      var fd = new FormData();
      Array.prototype.forEach.call(form.elements, function(el){
        if (!el.name || el.disabled || el.type === "file" || el.name === "_next") return;
        if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
        fd.append(el.name, el.value);
      });
      queue.slice(0, MAX_FILES).forEach(function(f, idx){
        fd.append("photo" + (idx + 1), f, f.name || ("photo" + (idx + 1) + ".jpg"));
      });

      var ajaxAction = rawAction.replace(/^(https:\/\/formsubmit\.co\/)(?!ajax\/)/i, "$1ajax/");

      function handleAjaxSuccess(resOk, data){
        var ok = resOk && data && (data.success === true || data.success === "true");
        if (!ok){
          var rawMsg = (data && data.message) ? String(data.message) : "";
          var isActivation = /needs?\s+activation|activate\s+form/i.test(rawMsg);
          var msg = isActivation
            ? "Our quote form is temporarily unavailable right now. Please try again shortly."
            : (rawMsg || "Could not send your quote right now. Please try again.");
          restoreSubmitUI();
          showSubmitError(msg);
          return;
        }
        if (sendNoticeTimer){ clearTimeout(sendNoticeTimer); sendNoticeTimer = null; }
        if (submitResetTimer){ clearTimeout(submitResetTimer); submitResetTimer = null; }
        try { sessionStorage.removeItem(DRAFT_KEY); } catch (err) {}
        try { sessionStorage.setItem("swpageenter", "1"); } catch (err) {}
        window.location.assign("thanks.html");
      }

      if (typeof window.XMLHttpRequest === "function"){
        var xhr = new XMLHttpRequest();
        xhr.open("POST", ajaxAction, true);
        xhr.setRequestHeader("Accept", "application/json");
        xhr.timeout = 90000;

        if (xhr.upload && queue.length && statusEl){
          xhr.upload.addEventListener("progress", function(evt){
            if (!evt.lengthComputable) return;
            var pct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
            statusEl.textContent = pct < 100 ? ("Uploading photos... " + pct + "%") : "Almost done, sending email...";
            statusEl.hidden = false;
          });
          xhr.upload.addEventListener("load", function(){
            statusEl.textContent = "Almost done, sending email...";
            statusEl.hidden = false;
          });
        }

        xhr.onload = function(){
          var data = {};
          try { data = xhr.responseText ? JSON.parse(xhr.responseText) : {}; } catch (err) {}
          handleAjaxSuccess(xhr.status >= 200 && xhr.status < 300, data);
        };
        xhr.onerror = function(){
          restoreSubmitUI();
          showSubmitError("Could not send your quote. Please check your internet connection and try again.");
        };
        xhr.ontimeout = function(){
          restoreSubmitUI();
          showSubmitError("Sending took too long. Please check your connection or attach fewer photos and try again.");
        };
        xhr.send(fd);
        return;
      }

      var controller = typeof AbortController === "function" ? new AbortController() : null;
      if (controller){
        submitResetTimer = setTimeout(function(){
          controller.abort();
        }, 90000);
      }

      fetch(ajaxAction, {
        method: "POST",
        body: fd,
        headers: { "Accept": "application/json" },
        signal: controller ? controller.signal : undefined
      }).then(function(res){
        return res.json().catch(function(){ return {}; }).then(function(data){
          return { ok: res.ok, data: data };
        });
      }).then(function(result){
        handleAjaxSuccess(result.ok, result.data);
      }).catch(function(err){
        var isTimeout = err && err.name === "AbortError";
        restoreSubmitUI();
        showSubmitError(isTimeout
          ? "Sending took too long. Please check your connection or attach fewer photos and try again."
          : "Could not send your quote. Please check your internet connection and try again.");
      });
    });

    window.addEventListener("pagehide", function(){
      if (sendNoticeTimer){
        clearTimeout(sendNoticeTimer);
        sendNoticeTimer = null;
      }
      if (submitResetTimer){
        clearTimeout(submitResetTimer);
        submitResetTimer = null;
      }
    });

    window.addEventListener("pageshow", function(e){
      submitting = false;
      if (sendNoticeTimer){
        clearTimeout(sendNoticeTimer);
        sendNoticeTimer = null;
      }
      if (submitResetTimer){
        clearTimeout(submitResetTimer);
        submitResetTimer = null;
      }
      if (submitBtn){
        submitBtn.disabled = false;
        submitBtn.textContent = "Send Message";
      }
      if (e && e.persisted){
        restoreServiceChipsFromField();
        singleChipSyncers.forEach(function(fn){ fn(); });
        syncMoreOpts();
        syncSuburbPills();
        if (queue.length || (photoFields && photoFields.children.length)) syncInput();
        renderQueue();
      }
    });
  }
})();
