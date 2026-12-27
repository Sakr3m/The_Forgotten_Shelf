/* Logica della pagina "Ruota della Live" (controllo dispositivo e titolo della scheda sono in ../js/page.js; il disegno in wheel.js).
   Nomi, estratti e scelte restano salvati nel browser di chi la usa. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var MAX = 1000;
  var TIMES = { short: [5000, 5], medium: [10000, 8], long: [15000, 14] }; // durata (ms) e giri
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(id) { return document.getElementById(id); }
  function t(key) { return window.TFS_T(key) || ""; }

  var page = $("page"), input = $("rl-input"), list = $("rl-list"), history = $("rl-history");
  var canvas = $("rl-canvas"), winner = $("rl-winner"), removeBtn = $("rl-remove"), showBtn = $("rl-show");

  function load(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem("tfs.rl." + key));
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem("tfs.rl." + key, JSON.stringify(value)); } catch (e) { /* senza memoria si va avanti lo stesso */ }
  }
  function strings(v) {
    return Array.isArray(v) ? v.filter(function (s) { return typeof s === "string" && s; }).slice(0, MAX) : [];
  }

  var names = strings(load("names", []));
  var drawn = strings(load("drawn", []));
  var time = TIMES[load("time", "short")] ? load("time", "short") : "short";
  var autoRemove = load("autoRemove", false) === true;
  var sound = load("sound", false) === true;

  var entered = false, spinning = false, turn = 0;
  var last = -1; // posizione, nella lista, dell'ultimo estratto ancora nella ruota
  var shown = ""; // nome scritto sotto la ruota

  /* ---------- ingresso ---------- */

  function enter() {
    if (entered) return;
    entered = true;
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    redraw();
  }
  page.addEventListener("click", enter);

  /* ---------- lista dei nomi ---------- */

  function redraw() { window.TFS_WHEEL.draw(canvas, names, t("rl.empty")); }

  function say(text) {
    shown = text;
    winner.textContent = text;
    winner.title = text;
  }

  function forgetWinner() {
    last = -1;
    removeBtn.hidden = true;
    say("");
  }

  function counts() {
    $("rl-count").textContent = t("rl.count").replace("{n}", names.length);
    $("rl-add").disabled = spinning || names.length >= MAX;
    $("rl-spin").disabled = !names.length;
  }

  function renderList() {
    list.textContent = "";
    var box = document.createDocumentFragment();
    names.forEach(function (name, i) {
      var li = document.createElement("li");
      li.className = "rl__row";
      var num = document.createElement("span");
      num.className = "rl__num";
      num.textContent = i + 1;
      var field = document.createElement("input");
      field.className = "rl__name";
      field.value = name;
      field.spellcheck = false;
      field.setAttribute("aria-label", String(i + 1));
      field.addEventListener("change", function () {
        var v = field.value.trim();
        if (v) names[i] = v;
        else names.splice(i, 1);
        changed();
      });
      var x = document.createElement("button");
      x.type = "button";
      x.className = "rl__x";
      x.setAttribute("aria-label", t("rl.delete"));
      x.innerHTML = '<svg class="x-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      x.addEventListener("click", function () {
        if (spinning) return;
        names.splice(i, 1);
        changed();
      });
      li.append(num, field, x);
      box.appendChild(li);
    });
    list.appendChild(box);
  }

  // dopo ogni modifica alla lista
  function changed() {
    save("names", names);
    forgetWinner();
    var top = list.scrollTop;
    renderList();
    list.scrollTop = top;
    redraw();
    counts();
  }

  function add() {
    if (spinning) return;
    var fresh = input.value.split(/\r?\n/).map(function (s) { return s.trim().slice(0, 100); }).filter(Boolean);
    if (!fresh.length) return;
    names = names.concat(fresh).slice(0, MAX);
    input.value = "";
    changed();
    list.scrollTop = list.scrollHeight;
  }
  $("rl-add").addEventListener("click", add);

  // "Svuota" chiede conferma con un secondo clic
  var clearBtn = $("rl-clear"), armed = 0;
  function clearLabel() { clearBtn.textContent = t(armed ? "rl.clearAgain" : "rl.clear"); }
  function disarm() {
    window.clearTimeout(armed);
    armed = 0;
    clearLabel();
  }
  clearBtn.addEventListener("click", function () {
    if (spinning || !names.length) return;
    if (!armed) {
      armed = window.setTimeout(disarm, 3000);
      clearLabel();
      return;
    }
    disarm();
    names = [];
    changed();
  });

  $("rl-shuffle").addEventListener("click", function () {
    if (spinning) return;
    for (var i = names.length - 1; i > 0; i--) {
      var j = random(i + 1), keep = names[i];
      names[i] = names[j];
      names[j] = keep;
    }
    changed();
  });
  $("rl-sort").addEventListener("click", function () {
    if (spinning) return;
    names.sort(function (a, b) { return a.localeCompare(b, document.documentElement.lang, { numeric: true }); });
    changed();
  });

  /* ---------- estratti ---------- */

  function renderDrawn() {
    history.textContent = "";
    drawn.forEach(function (name) {
      var li = document.createElement("li");
      li.textContent = name;
      li.title = name;
      history.appendChild(li);
    });
    history.setAttribute("data-empty", t("rl.none"));
  }
  $("rl-forget").addEventListener("click", function () {
    drawn = [];
    save("drawn", drawn);
    renderDrawn();
  });

  function removeWinner() {
    if (last < 0) return;
    names.splice(last, 1);
    changed();
  }
  removeBtn.addEventListener("click", removeWinner);

  /* ---------- suono (sintetizzato: niente file e niente musiche) ---------- */

  var audio = null, lastTick = 0;
  function beep(freq, length, volume) {
    if (!sound) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio = audio || new Ctx();
    if (audio.state === "suspended") audio.resume();
    var o = audio.createOscillator(), v = audio.createGain(), now = audio.currentTime;
    o.type = "triangle";
    o.frequency.value = freq;
    v.gain.setValueAtTime(volume, now);
    v.gain.exponentialRampToValueAtTime(0.001, now + length);
    o.connect(v);
    v.connect(audio.destination);
    o.start(now);
    o.stop(now + length);
  }

  /* ---------- il giro ---------- */

  // numero a caso fra 0 e n-1, senza preferenze
  function random(n) {
    var a = new Uint32Array(1), limit = Math.floor(4294967296 / n) * n;
    do { window.crypto.getRandomValues(a); } while (a[0] >= limit);
    return a[0] % n;
  }

  function under(angle) { // quale spicchio sta sotto la freccia
    var n = names.length;
    return Math.floor((((360 - angle % 360) % 360) / 360) * n) % n;
  }

  function lock(v) {
    spinning = v;
    page.classList.toggle("is-spinning", v);
    input.disabled = v;
    Array.prototype.forEach.call(page.querySelectorAll(".rl__name, .rl__x, #rl-clear, #rl-shuffle, #rl-sort, #rl-forget"), function (el) { el.disabled = v; });
    counts();
  }

  function spin() {
    if (spinning || !entered) return;
    if (autoRemove) removeWinner();
    var n = names.length;
    if (!n) return;
    forgetWinner();
    var win = random(n);
    var target = (win + 0.1 + 0.8 * random(1000) / 1000) * 360 / n; // un punto dentro lo spicchio, mai sulla riga
    var from = turn % 360;
    var length = reduceMotion ? 500 : TIMES[time][0];
    var to = from + (reduceMotion ? 1 : TIMES[time][1]) * 360 + ((360 - target - from) % 360 + 360) % 360;
    var start = null, at = -1;
    lock(true);
    function frame(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / length);
      turn = from + (to - from) * (1 - Math.pow(1 - p, 4));
      canvas.style.transform = "rotate(" + turn + "deg)";
      var i = p < 1 ? under(turn) : win;
      if (i !== at) {
        at = i;
        say(names[i]);
        if (now - lastTick > 50) {
          lastTick = now;
          beep(700, 0.04, 0.08);
        }
      }
      if (p < 1) return window.requestAnimationFrame(frame);
      lock(false);
      last = win;
      page.classList.add("has-winner");
      removeBtn.hidden = autoRemove;
      drawn.unshift(names[win]);
      drawn = drawn.slice(0, 100);
      save("drawn", drawn);
      renderDrawn();
      beep(523, 0.6, 0.15);
      window.setTimeout(function () { beep(784, 0.9, 0.15); }, 150);
    }
    page.classList.remove("has-winner");
    window.requestAnimationFrame(frame);
  }
  $("rl-spin").addEventListener("click", spin);
  canvas.addEventListener("click", spin);

  /* ---------- opzioni ---------- */

  var groups = {
    wheel: { el: $("rl-wheel-caption"), dots: ["rl-shuffle", "rl-sort", "rl-auto", "rl-sound"] },
    time: { el: $("rl-time-caption") },
    view: { el: $("rl-view-caption"), dots: ["rl-hide"] }
  };

  // sotto i pallini: il nome di quello sotto il mouse, altrimenti lo stato
  function captions() {
    groups.wheel.el.textContent = t(autoRemove ? "rl.autoRemove" : "rl.keep");
    groups.time.el.textContent = t("rl." + time);
    groups.view.el.textContent = t("rl.all");
  }

  function options() {
    $("rl-auto").setAttribute("aria-pressed", String(autoRemove));
    $("rl-sound").setAttribute("aria-pressed", String(sound));
    Array.prototype.forEach.call(page.querySelectorAll("[data-time]"), function (b) {
      b.setAttribute("aria-checked", String(b.getAttribute("data-time") === time));
    });
    captions();
  }

  Array.prototype.forEach.call(page.querySelectorAll(".rl__right .rl__dot"), function (b) {
    var caption = b.closest(".rl__dots").nextElementSibling;
    function name() {
      var key = b.getAttribute("data-caption");
      if (b.id === "rl-sound" && !sound) key = "rl.soundOff";
      if (b.id === "rl-auto" && !autoRemove) key = "rl.keep";
      caption.textContent = t(key);
    }
    ["mouseenter", "focus", "click"].forEach(function (type) { b.addEventListener(type, name); });
    ["mouseleave", "blur"].forEach(function (type) { b.addEventListener(type, captions); });
  });

  $("rl-auto").addEventListener("click", function () {
    autoRemove = !autoRemove;
    save("autoRemove", autoRemove);
    removeBtn.hidden = autoRemove || last < 0;
    options();
    captions();
  });
  $("rl-sound").addEventListener("click", function () {
    sound = !sound;
    save("sound", sound);
    options();
    beep(700, 0.1, 0.1);
  });
  Array.prototype.forEach.call(page.querySelectorAll("[data-time]"), function (b) {
    b.addEventListener("click", function () {
      time = b.getAttribute("data-time");
      save("time", time);
      options();
    });
  });

  /* ---------- solo la ruota ---------- */

  var idle = 0;
  function wake() {
    window.clearTimeout(idle);
    showBtn.classList.remove("is-idle");
    idle = window.setTimeout(function () { showBtn.classList.add("is-idle"); }, 2000);
  }
  function quiet(v) {
    document.body.classList.toggle("rl-quiet", v);
    showBtn.hidden = !v;
    if (document.activeElement) document.activeElement.blur();
    if (v) wake();
    window.setTimeout(redraw, 0); // la ruota cambia grandezza
  }
  $("rl-hide").addEventListener("click", function () { quiet(true); });
  showBtn.addEventListener("click", function () { quiet(false); });
  document.addEventListener("mousemove", function () { if (!showBtn.hidden) wake(); });

  /* ---------- tastiera ---------- */

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !showBtn.hidden && !document.body.classList.contains("has-window")) return quiet(false);
    if (e.key !== "Enter" || e.repeat || document.body.classList.contains("has-window")) return;
    var busy = e.target.closest && e.target.closest(".lang, .music, .round-link, .ks, button, a, input, textarea, select, [role=slider]");
    if (!entered) {
      if (!busy) { e.preventDefault(); enter(); }
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      spin();
    } else if (e.target.classList && e.target.classList.contains("rl__name")) {
      e.target.blur(); // conferma il nome corretto
    } else if (!busy) {
      e.preventDefault();
      spin();
    }
  });

  /* ---------- avvio, lingua, finestra ---------- */

  function words() {
    input.placeholder = t("rl.placeholder");
    clearLabel();
    counts();
    renderList();
    renderDrawn();
    captions();
    if (entered) redraw();
  }
  document.addEventListener("tfs:lang", function () { window.setTimeout(words, 0); });
  window.addEventListener("resize", redraw);
  if (document.fonts) {
    document.fonts.load('700 20px "Cormorant Garamond"').then(redraw, redraw);
    document.fonts.addEventListener("loadingdone", function () { if (!spinning) redraw(); });
  }

  options();
  words();
  redraw();
})();
