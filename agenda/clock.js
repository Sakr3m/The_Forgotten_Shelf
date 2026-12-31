/* L'orologio dell'Agenda: nei campi dell'orario si scelgono ore e minuti con un clic, senza scrivere
   (chi preferisce può ancora battere "930" o "9:30"). Vale per tutti i campi con la classe .ag__time-in.
   Gli orari si salvano sempre in 24 ore ("15:30"); a 24 ore o con AM e PM è solo come si mostrano:
   di partenza decide la lingua del sito, poi vale la scelta di chi usa l'agenda. */
(function () {
  "use strict";

  var page = document.getElementById("page");
  var OK = /^([01]\d|2[0-3]):[0-5]\d$/;
  var STORE = "tfs.agenda.hours";
  var box = null, input = null; // il riquadro aperto e il campo che sta riempiendo
  var later = false;            // PM scelto prima dell'ora
  var chosen = "";              // "24" o "12", vuoto = secondo la lingua
  try { chosen = localStorage.getItem(STORE) || ""; } catch (e) { /* niente memoria: decide la lingua */ }

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function two(n) { return (n < 10 ? "0" : "") + n; }

  function half() { // si usano AM e PM?
    if (chosen === "12" || chosen === "24") return chosen === "12";
    try { return !!new Intl.DateTimeFormat(document.documentElement.lang || "en", { hour: "numeric" }).resolvedOptions().hour12; } catch (e) { return false; }
  }

  // "9", "930", "9.30", "3:30 pm" diventano "09:00", "09:30", "15:30"; il resto non è un orario
  function parse(text) {
    var m = /^\s*(\d{1,2})(?:\s*[:.h]?\s*(\d{2}))?\s*(?:([ap])\.?\s*(?:m\.?)?)?\s*$/i.exec(text || "");
    if (!m) return "";
    var h = +m[1];
    if (m[3]) {
      if (h < 1 || h > 12) return "";
      h = h % 12 + (m[3].toLowerCase() === "p" ? 12 : 0);
    }
    var value = two(h) + ":" + (m[2] || "00");
    return OK.test(value) ? value : "";
  }
  // da "15:30" a quello che si legge
  function format(value) {
    if (!OK.test(value) || !half()) return value;
    var h = +value.slice(0, 2);
    return (h % 12 || 12) + value.slice(2) + (h < 12 ? " AM" : " PM");
  }

  function parts() {
    var v = parse(input.value);
    return v ? { h: +v.slice(0, 2), m: +v.slice(3) } : null;
  }
  function write(h, m) {
    input.value = format(two(h) + ":" + two(m));
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    paint();
  }
  function press(selector, test) {
    Array.prototype.forEach.call(box.querySelectorAll(selector), function (b) { b.setAttribute("aria-pressed", test(b) ? "true" : "false"); });
  }
  function paint() {
    var now = parts(), pm = now ? now.h >= 12 : later;
    press("[data-h]", function (b) { return !!now && now.h === +b.getAttribute("data-h"); });
    press("[data-h12]", function (b) { return !!now && now.h % 12 === +b.getAttribute("data-h12"); });
    press("[data-pm]", function (b) { return pm === (b.getAttribute("data-pm") === "1"); });
    press("[data-m]", function (b) { return !!now && now.m === +b.getAttribute("data-m"); });
    press("[data-fmt]", function (b) { return half() === (b.getAttribute("data-fmt") === "12"); });
    box.querySelector(".ag__clock-min").textContent = now ? two(now.m) : "--";
  }

  // tutti gli orari sulla pagina passano all'altro modo di scriverli
  function reshow() {
    Array.prototype.forEach.call(document.querySelectorAll(".ag__time-in"), function (f) {
      var v = parse(f.value);
      if (v) f.value = format(v);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-t24]"), function (n) { n.textContent = format(n.getAttribute("data-t24")); });
  }
  function setFormat(value) {
    chosen = value;
    try { localStorage.setItem(STORE, value); } catch (e) { /* niente memoria: vale finché la pagina è aperta */ }
    var field = input;
    reshow();
    close();
    open(field); // le ore cambiano faccia: il riquadro si rifà
  }

  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (tag === "button") e.type = "button";
    parent.appendChild(e);
    return e;
  }
  function choice(parent, attr, n, text, cls) {
    var b = el("button", "ag__clock-b" + (cls ? " " + cls : ""), parent, text === undefined ? two(n) : text);
    b.setAttribute(attr, n);
  }

  function build() {
    var b = document.createElement("div");
    b.className = "ag__clock";
    b.setAttribute("role", "dialog");
    b.setAttribute("aria-label", t("ag.timeLabel"));
    // come si scrive l'ora: a 24 ore oppure AM e PM (due tasti, ne resta acceso uno)
    var formats = el("div", "ag__clock-fmt", b);
    choice(formats, "data-fmt", "24", t("ag.h24"));
    choice(formats, "data-fmt", "12", "AM/PM");
    var hours = el("div", "ag__clock-col ag__clock-col--h", b);
    el("p", "ag__clock-title", hours, t("ag.clockH"));
    var grid = el("div", "ag__clock-grid", hours);
    var h;
    if (half()) {
      for (h = 0; h < 12; h++) choice(grid, "data-h12", h, String(h || 12));
      choice(grid, "data-pm", 0, "AM", "ag__clock-ap");
      choice(grid, "data-pm", 1, "PM", "ag__clock-ap");
    } else for (h = 0; h < 24; h++) choice(grid, "data-h", h);
    var mins = el("div", "ag__clock-col ag__clock-col--m", b);
    el("p", "ag__clock-title", mins, t("ag.clockM"));
    grid = el("div", "ag__clock-grid", mins);
    for (var m = 0; m < 60; m += 5) choice(grid, "data-m", m);
    // i cinque minuti si scelgono al volo, quelli in mezzo con meno e più
    var step = el("div", "ag__clock-step", mins);
    var less = el("button", "ag__clock-b", step, "−");
    less.setAttribute("data-step", "-1");
    less.setAttribute("aria-label", t("ag.clockLess"));
    el("span", "ag__clock-min", step);
    var more = el("button", "ag__clock-b", step, "+");
    more.setAttribute("data-step", "1");
    more.setAttribute("aria-label", t("ag.clockMore"));
    el("button", "ag__clock-b ag__clock-ok", mins, t("ag.clockOk"));

    b.addEventListener("mousedown", function (e) { e.preventDefault(); }); // il fuoco resta nel campo
    b.addEventListener("click", function (e) {
      var hit = e.target.closest("button");
      if (!hit) return;
      var now = parts() || { h: later ? 21 : 9, m: 0 };
      if (hit.hasAttribute("data-fmt")) setFormat(hit.getAttribute("data-fmt"));
      else if (hit.hasAttribute("data-h")) write(+hit.getAttribute("data-h"), parts() ? now.m : 0);
      else if (hit.hasAttribute("data-h12")) write(+hit.getAttribute("data-h12") + (now.h >= 12 && parts() || later ? 12 : 0), parts() ? now.m : 0);
      else if (hit.hasAttribute("data-pm")) {
        later = hit.getAttribute("data-pm") === "1";
        if (parts()) write(now.h % 12 + (later ? 12 : 0), now.m); else paint();
      }
      else if (hit.hasAttribute("data-m")) write(now.h, +hit.getAttribute("data-m"));
      else if (hit.hasAttribute("data-step")) write(now.h, (now.m + +hit.getAttribute("data-step") + 60) % 60);
      else done();
    });
    return b;
  }

  // sotto il campo, o sopra se sotto non ci sta, sempre dentro la finestra
  function place() {
    var r = input.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, gap = 10;
    var top = r.bottom + gap;
    if (top + h > window.innerHeight - gap) top = Math.max(gap, r.top - h - gap);
    var page = window.TFS_DEVICE.box();
    box.style.left = Math.min(Math.max(gap, r.left - page.x + r.width / 2 - w / 2), page.w - w - gap) + "px";
    box.style.top = top + "px";
  }

  function close() {
    if (!box) return;
    box.parentNode.removeChild(box);
    box = input = null;
  }
  function open(field) {
    if (input === field) return;
    close();
    input = field;
    var now = parts();
    later = !!now && now.h >= 12;
    box = build();
    page.appendChild(box);
    paint();
    place();
  }
  // "Fatto" o Invio: si chiude; la correzione di un orario già scritto si conferma lasciando il campo
  function done() {
    var field = input;
    close();
    if (field && field.classList.contains("ag__tmin")) field.blur();
  }

  function isTime(node) { return node && node.classList && node.classList.contains("ag__time-in"); }

  document.addEventListener("click", function (e) { if (isTime(e.target) && !e.target.disabled) open(e.target); });
  document.addEventListener("focusin", function (e) { if (isTime(e.target) && e.target.classList.contains("ag__tmin")) open(e.target); });
  document.addEventListener("focusout", function (e) { if (e.target === input) close(); });
  document.addEventListener("pointerdown", function (e) {
    if (box && e.target !== input && !box.contains(e.target)) close();
  }, true);
  document.addEventListener("change", function (e) {
    if (!isTime(e.target) || !e.target.value) return;
    var value = format(parse(e.target.value));
    if (value !== e.target.value) {
      e.target.value = value;
      e.target.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, true);
  window.addEventListener("keydown", function (e) {
    if (isTime(e.target) && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); open(e.target); return; }
    if (!box) return;
    if (e.key === "Escape") {
      // nella correzione sul posto Esc deve anche annullare: lo lascia arrivare al campo
      var through = input.classList.contains("ag__tmin");
      close();
      if (!through) e.stopImmediatePropagation();
    } else if (e.key === "Enter" && e.target === input) close();
  }, true);
  window.addEventListener("resize", close);
  // se scorre la lista (anche solo perché il campo è appena comparso) l'orologio segue il suo campo
  document.addEventListener("scroll", function () { if (box) place(); }, true);
  // con un'altra lingua può cambiare anche il modo di partenza
  new MutationObserver(function () { close(); reshow(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  window.TFS_CLOCK = {
    close: close,
    format: format,
    get: function (field) { return parse(field.value); },               // sempre "15:30", o niente
    set: function (field, value) { field.value = format(value || ""); },
    // il campo di testo con l'aspetto e il comportamento dell'orario
    dress: function (field) {
      field.type = "text";
      field.classList.add("ag__time-in");
      field.setAttribute("inputmode", "none");
      field.setAttribute("maxlength", "8");
      field.setAttribute("autocomplete", "off");
      field.placeholder = "--:--";
      return field;
    }
  };
})();
