/* Carbon Receipt: UI layer. The estimates come from engine.js (window.CarbonEngine). */
(function () {
  "use strict";

  /* ---------- Engine (with a stub fallback until engine.js exists) ---------- */

  var STUB_ENGINE = {
    examples: [
      "Drove 20 km to work, beef burger for lunch, 2 coffees",
      "Took the bus, vegetarian lunch, 1 hour of Netflix",
      "Flew 300 km, hotel night, steak dinner, went juggling"
    ],
    analyze: function () {
      return {
        items: [
          { label: "Car (petrol)", qty: 20, unit: "km", kg: 3.84, swap: { label: "Take the bus", savedKg: 2.1 } },
          { label: "Beef burger", qty: 1, unit: "burger", kg: 3.2, swap: { label: "Bean burger", savedKg: 2.7 } },
          { label: "Coffee with milk", qty: 2, unit: "cups", kg: 0.42, swap: null }
        ],
        unknown: ["juggling"],
        totalKg: 7.46,
        comparison: { carKm: 39, treeDays: 124 }
      };
    }
  };

  function engine() {
    var e = window.CarbonEngine;
    return e && typeof e.analyze === "function" ? e : STUB_ENGINE;
  }

  if (engine() === STUB_ENGINE) {
    console.info("[Carbon Receipt] window.CarbonEngine not found: using stub data.");
  }

  // About 2.3 t CO2e per person per year: the 1.5°C-aligned lifestyle target for 2030.
  function dailyBudget() {
    var b = Number(engine().dailyBudgetKg);
    return isFinite(b) && b > 0 ? b : 6.3;
  }

  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : fallback;
  }

  function normalize(r) {
    r = r || {};
    var items = Array.isArray(r.items) ? r.items : [];
    items = items.map(function (it) {
      it = it || {};
      var swap = it.swap && it.swap.label ? { label: String(it.swap.label), savedKg: num(it.swap.savedKg, 0) } : null;
      return {
        label: String(it.label || "Item"),
        qty: it.qty == null ? null : it.qty,
        unit: it.unit ? String(it.unit) : "",
        kg: num(it.kg, 0),
        swap: swap
      };
    });
    var total = num(r.totalKg, items.reduce(function (s, it) { return s + it.kg; }, 0));
    var cmp = r.comparison || {};
    return {
      items: items,
      unknown: (Array.isArray(r.unknown) ? r.unknown : []).map(String).filter(Boolean),
      totalKg: total,
      comparison: { carKm: num(cmp.carKm, 0), treeDays: num(cmp.treeDays, 0) }
    };
  }

  /* ---------- Formatting ---------- */

  function fmtKg(n) {
    var a = Math.abs(n);
    if (a >= 100) return n.toFixed(0);
    if (a >= 10) return n.toFixed(1);
    return n.toFixed(2);
  }

  function fmtQty(q) {
    var n = Number(q);
    if (!isFinite(n)) return String(q);
    return String(Math.round(n * 100) / 100);
  }

  // "3 portion" -> "3 portions"; abbreviations (km, min, kg) stay as they are.
  function unitLabel(unit, qty) {
    if (!unit || Number(qty) === 1 || /^(km|min|kg|g|ml|l|h)$/i.test(unit) || /s$/i.test(unit)) return unit;
    return unit + "s";
  }

  function fmtInt(n) {
    return Math.round(n).toLocaleString("en-US");
  }

  var MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  function pad(n, w) { n = String(n); while (n.length < w) n = "0" + n; return n; }

  function nextReceiptNo() {
    var n;
    try {
      n = parseInt(localStorage.getItem("cr-receipt-no"), 10);
    } catch (e) { /* storage unavailable */ }
    if (!isFinite(n)) n = 1000 + Math.floor(Math.random() * 8000);
    n += 1;
    try { localStorage.setItem("cr-receipt-no", String(n)); } catch (e) { /* ignore */ }
    return pad(n, 6);
  }

  /* ---------- DOM helpers ---------- */

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function row(left, right, cls) {
    var d = el("div", "ln" + (cls ? " " + cls : ""));
    d.appendChild(el("span", "l", left));
    if (right != null) d.appendChild(el("span", "r", right));
    return d;
  }

  function center(text, cls) {
    return el("div", "ln center" + (cls ? " " + cls : ""), text);
  }

  function sep(ch) {
    return el("div", "ln sep", new Array(81).join(ch || "-"));
  }

  function gap() { return el("div", "ln gap"); }

  // Deterministic pseudo-random bars from the receipt number.
  function barcode(seedStr) {
    var seed = 0;
    for (var i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    var wrap = el("div", "ln barcode");
    var guards = [2, 1, 2];
    // Bars and gaps share the width by flex-grow, so the code always fits the paper.
    function bar(w, gapW) {
      var s = el("span");
      s.style.flex = w + " 0 0";
      wrap.appendChild(s);
      if (gapW) {
        var g = el("i");
        g.style.flex = gapW + " 0 0";
        wrap.appendChild(g);
      }
    }
    guards.forEach(function (w) { bar(w, 2); });
    for (var b = 0; b < 46; b++) bar(1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 3));
    guards.forEach(function (w, idx) { bar(w, idx === guards.length - 1 ? 0 : 2); });
    return wrap;
  }

  /* ---------- Receipt builder ---------- */

  function buildReceipt(target, r, receiptNo) {
    target.textContent = "";
    var now = new Date();
    var date = pad(now.getDate(), 2) + " " + MONTHS[now.getMonth()] + " " + now.getFullYear();
    var time = pad(now.getHours(), 2) + ":" + pad(now.getMinutes(), 2);
    var add = function (node) { target.appendChild(node); };

    add(center("CARBON RECEIPT", "title"));
    add(center("~ your day, itemised ~", "tagline"));
    add(gap());
    add(row(date, time, "small"));
    add(row("RECEIPT #" + receiptNo, "TILL 01", "small"));
    add(row("SERVED BY", "PLANET EARTH", "small"));
    add(sep("-"));
    add(row("ITEM", "KG CO2e", "small muted"));
    add(sep("-"));

    if (r.items.length === 0) {
      add(center("NOTHING WE COULD COUNT", "muted"));
    }
    r.items.forEach(function (it) {
      add(row(it.label.toUpperCase(), fmtKg(it.kg), "item"));
      if (it.qty != null || it.unit) {
        add(row((it.qty != null ? fmtQty(it.qty) + " " : "") + unitLabel(it.unit, it.qty), null, "sub"));
      }
    });

    add(sep("-"));
    add(row(r.items.length + (r.items.length === 1 ? " ITEM" : " ITEMS"), null, "small muted"));
    add(row("TOTAL", fmtKg(r.totalKg) + " kg", "total"));
    add(sep("="));

    // Daily budget, paid like a till: under budget gives "change", over budget is owed.
    var budget = dailyBudget();
    var diff = budget - r.totalKg;
    var under = diff >= 0;
    add(row("DAILY 1.5°C BUDGET", fmtKg(budget) + " kg"));
    var budgetRow = row(under ? "CHANGE DUE" : "OVER BUDGET", fmtKg(Math.abs(diff)) + " kg", "bold budget " + (under ? "under" : "over"));
    var stamp = el("span", "stamp " + (under ? "ok" : "bad"), under ? "WITHIN BUDGET" : "OVER BUDGET");
    stamp.setAttribute("aria-hidden", "true");
    budgetRow.appendChild(stamp);
    add(budgetRow);
    add(center(under
      ? "You stayed inside a fair share for the planet."
      : "That's " + (r.totalKg / budget).toFixed(1) + "x a fair daily share.", "small muted budget-note"));
    add(sep("-"));

    add(center("THAT'S EQUAL TO", "heading"));
    add(row("Driving a car", fmtInt(r.comparison.carKm) + " km"));
    add(row("One tree's work", fmtInt(r.comparison.treeDays) + (Math.round(r.comparison.treeDays) === 1 ? " day" : " days")));
    add(sep("-"));

    var swaps = r.items.filter(function (it) { return it.swap && it.swap.savedKg > 0; });
    add(center("SWAPS YOU COULD MAKE", "heading"));
    if (swaps.length === 0) {
      add(center("Nothing to swap. Nice work!", "muted"));
    } else {
      var saved = 0;
      swaps.forEach(function (it) {
        saved += it.swap.savedKg;
        add(row("> " + it.swap.label, "-" + fmtKg(it.swap.savedKg)));
        add(row("instead of " + it.label.toLowerCase(), null, "sub"));
      });
      var pct = r.totalKg > 0 ? Math.round((saved / r.totalKg) * 100) : 0;
      add(row("YOU COULD SAVE", fmtKg(saved) + " kg", "save"));
      if (pct > 0) add(center("that's " + Math.min(pct, 100) + "% of today", "small muted"));
    }

    if (r.unknown.length) {
      add(sep("-"));
      add(center("NOT COUNTED", "heading"));
      r.unknown.forEach(function (u) {
        add(row("* " + u, "--", "muted"));
      });
    }

    add(sep("-"));
    add(barcode(receiptNo));
    add(center("CR" + receiptNo + date.replace(/\D/g, "").slice(0, 4), "code"));
    add(center("THANK YOU FOR CARING", "thanks"));
    add(center("Estimates in kg CO2e. Keep this receipt.", "small muted"));
  }

  /* ---------- App ---------- */

  var input = document.getElementById("day");
  var chips = document.getElementById("chips");
  var printBtn = document.getElementById("print");
  var dlBtn = document.getElementById("download");
  var feed = document.getElementById("feed");
  var shot = document.getElementById("shot");
  var receipt = document.getElementById("receipt");
  var led = document.getElementById("led");
  var idle = document.getElementById("idle");
  var stage = document.getElementById("stage");

  var printing = false;
  var currentNo = null;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function sleep(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  // Examples
  var examples = Array.isArray(engine().examples) ? engine().examples : [];
  examples.forEach(function (ex) {
    var b = el("button", "chip", ex);
    b.type = "button";
    b.title = ex;
    b.addEventListener("click", function () {
      if (printing) return;
      input.value = ex;
      printReceipt();
    });
    chips.appendChild(b);
  });
  if (!examples.length) document.getElementById("chips-label").hidden = true;

  function nudgeInput() {
    input.classList.remove("shake");
    void input.offsetWidth;
    input.classList.add("shake");
    input.focus();
  }
  input.addEventListener("animationend", function () { input.classList.remove("shake"); });

  /* ---------- Printer sound (Web Audio, no files) ---------- */

  var muteBtn = document.getElementById("mute");
  var shareBtn = document.getElementById("share");
  var shareNote = document.getElementById("share-note");
  var audioCtx = null;
  var noiseBuf = null;
  var muted = false;
  try { muted = localStorage.getItem("cr-muted") === "1"; } catch (e) { /* ignore */ }

  function syncMute() {
    muteBtn.setAttribute("aria-pressed", String(muted));
    muteBtn.setAttribute("aria-label", muted ? "Turn printer sound on" : "Turn printer sound off");
    muteBtn.classList.toggle("is-muted", muted);
  }
  syncMute();
  muteBtn.addEventListener("click", function () {
    muted = !muted;
    try { localStorage.setItem("cr-muted", muted ? "1" : "0"); } catch (e) { /* ignore */ }
    syncMute();
  });

  function audio() {
    if (muted) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      audioCtx = new AC();
      noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.5, audioCtx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  // One burst of filtered noise = one line of thermal printing.
  function buzz(duration, freq, gainValue) {
    var ctx = audio();
    if (!ctx) return;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = 1.4;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainValue, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start(t, Math.random() * 0.3, duration + 0.02);
  }

  /* ---------- Share link ---------- */

  function shareUrl(text) {
    return location.href.split("#")[0] + "#day=" + encodeURIComponent(text);
  }

  function readSharedDay() {
    var m = /[#&]day=([^&]*)/.exec(location.hash);
    if (!m) return "";
    try { return decodeURIComponent(m[1]).slice(0, 2000); } catch (e) { return ""; }
  }

  var noteTimer = null;
  function flashNote(msg) {
    shareNote.textContent = msg;
    shareNote.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { shareNote.hidden = true; }, 2600);
  }

  shareBtn.addEventListener("click", async function () {
    var url = shareUrl(input.value.trim());
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "My Carbon Receipt", text: "Here's the carbon receipt for my day.", url: url });
        return;
      }
      await navigator.clipboard.writeText(url);
      flashNote("Link copied. It reprints this exact receipt.");
    } catch (err) {
      if (err && err.name === "AbortError") return;
      window.prompt("Copy this link:", url);
    }
  });

  async function printReceipt() {
    if (printing) return;
    var text = input.value.trim();
    if (!text) { nudgeInput(); return; }

    var result;
    try {
      result = normalize(engine().analyze(text));
    } catch (err) {
      console.error("[Carbon Receipt] analyze failed:", err);
      result = normalize({ items: [], unknown: [text], totalKg: 0, comparison: { carKm: 0, treeDays: 0 } });
    }

    printing = true;
    printBtn.disabled = true;
    dlBtn.hidden = true;
    shareBtn.hidden = true;
    idle.hidden = true;
    led.className = "led on";

    currentNo = nextReceiptNo();
    feed.classList.remove("done");
    feed.style.height = "0px";
    buildReceipt(receipt, result, currentNo);

    // Bring the printer into view on small screens.
    var top = stage.getBoundingClientRect().top;
    if (top > window.innerHeight * 0.5 || top < 0) {
      stage.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }

    if (!reduceMotion) {
      // The shot is anchored to the bottom of the feed, so growing the feed's height
      // pushes the paper down out of the slot, one printed line at a time
      // (like a real printer, the end of the receipt leaves the slot first).
      var H = shot.offsetHeight;
      var lines = receipt.querySelectorAll(".ln");
      var base = receipt.offsetTop;
      for (var i = lines.length - 1; i >= 0; i--) {
        var lineTop = Math.max(0, base + lines[i].offsetTop - 2);
        feed.style.height = (H - lineTop) + "px";
        var quick = lines[i].classList.contains("sep") || lines[i].classList.contains("gap");
        buzz(quick ? 0.035 : 0.06, quick ? 2600 : 1800 + Math.random() * 500, quick ? 0.05 : 0.09);
        await sleep(quick ? 45 : 70 + Math.random() * 40);
      }
      feed.style.height = H + "px";
      await sleep(160);
      buzz(0.22, 900, 0.12); // the tear
    }

    feed.classList.add("done");
    feed.style.height = "";
    led.className = "led ready";
    printing = false;
    printBtn.disabled = false;
    dlBtn.hidden = false;
    shareBtn.hidden = false;
    try { history.replaceState(null, "", "#day=" + encodeURIComponent(text)); } catch (e) { /* file:// may refuse */ }
  }

  async function downloadReceipt() {
    if (typeof window.html2canvas !== "function") {
      alert("Download needs html2canvas, which could not be loaded. Check your connection.");
      return;
    }
    dlBtn.disabled = true;
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      var canvas = await window.html2canvas(shot, {
        scale: Math.max(2, window.devicePixelRatio || 1),
        backgroundColor: "#0f2d1e",
        useCORS: true,
        logging: false,
        // html2canvas replays CSS animations from frame 0; capture the settled state.
        onclone: function (doc) {
          doc.querySelectorAll(".receipt, .stamp").forEach(function (n) { n.style.animation = "none"; });
        }
      });
      var name = "carbon-receipt-" + (currentNo || "000000") + ".png";
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) { save(URL.createObjectURL(blob), name, true); }, "image/png");
      } else {
        save(canvas.toDataURL("image/png"), name, false);
      }
    } catch (err) {
      console.error("[Carbon Receipt] download failed:", err);
      alert("Sorry, the receipt could not be saved as an image.");
    } finally {
      dlBtn.disabled = false;
    }
  }

  function save(href, name, revoke) {
    var a = document.createElement("a");
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke) setTimeout(function () { URL.revokeObjectURL(href); }, 2000);
  }

  var shared = readSharedDay();
  if (shared) {
    input.value = shared;
    setTimeout(printReceipt, 400);
  }

  printBtn.addEventListener("click", printReceipt);
  dlBtn.addEventListener("click", downloadReceipt);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      printReceipt();
    }
  });
})();
