/* L'orologio dell'Agenda: nei campi dell'orario si scelgono ore e minuti con un clic, senza scrivere
   (chi preferisce può ancora battere "930" o "9:30"). Vale per tutti i campi con la classe .ag__time-in. */
(function () {
  "use strict";

  var page = document.getElementById("page");
  var OK = /^([01]\d|2[0-3]):[0-5]\d$/;
  var box = null, input = null; // il riquadro aperto e il campo che sta riempiendo

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function two(n) { return (n < 10 ? "0" : "") + n; }

  // "9", "930", "9.30", "9:30" diventano "09:00" o "09:30"; il resto non è un orario
  function tidy(text) {
    var m = /^\s*(\d{1,2})(?:\s*[:.h]?\s*(\d{2}))?\s*$/.exec(text);
    if (!m) return "";
    var value = two(+m[1]) + ":" + (m[2] || "00");
    return OK.test(value) ? value : "";
  }

  function parts() {
    var v = tidy(input.value);
    return v ? { h: +v.slice(0, 2), m: +v.slice(3) } : null;
  }
  function write(h, m) {
    input.value = two(h) + ":" + two(m);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    paint();
  }
  function paint() {
    var now = parts();
    Array.prototype.forEach.call(box.querySelectorAll("[data-h]"), function (b) { b.setAttribute("aria-pressed", now && now.h === +b.getAttribute("data-h") ? "true" : "false"); });
    Array.prototype.forEach.call(box.querySelectorAll("[data-m]"), function (b) { b.setAttribute("aria-pressed", now && now.m === +b.getAttribute("data-m") ? "true" : "false"); });
    box.querySelector(".ag__clock-min").textContent = now ? two(now.m) : "--";
  }

  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (tag === "button") e.type = "button";
    parent.appendChild(e);
    return e;
  }
  function choice(parent, attr, n) {
    var b = el("button", "ag__clock-b", parent, two(n));
    b.setAttribute(attr, n);
  }

  function build() {
    var b = document.createElement("div");
    b.className = "ag__clock";
    b.setAttribute("role", "dialog");
    b.setAttribute("aria-label", t("ag.timeLabel"));
    var hours = el("div", "ag__clock-col ag__clock-col--h", b);
    el("p", "ag__clock-title", hours, t("ag.clockH"));
    var grid = el("div", "ag__clock-grid", hours);
    for (var h = 0; h < 24; h++) choice(grid, "data-h", h);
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
      var now = parts() || { h: 9, m: 0 };
      if (hit.hasAttribute("data-h")) write(+hit.getAttribute("data-h"), parts() ? now.m : 0);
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
    box.style.left = Math.min(Math.max(gap, r.left + r.width / 2 - w / 2), window.innerWidth - w - gap) + "px";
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
    var value = tidy(e.target.value);
    if (value !== e.target.value) {
      e.target.value = value;
      e.target.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, true);
  window.addEventListener("keydown", function (e) {
    if (isTime(e.target) && e.key === "ArrowDown") { e.preventDefault(); open(e.target); return; }
    if (!box) return;
    if (e.key === "Escape") {
      // nella correzione sul posto Esc deve anche annullare: lo lascia arrivare al campo
      var through = input.classList.contains("ag__tmin");
      close();
      if (!through) e.stopImmediatePropagation();
    } else if (e.key === "Enter" && e.target === input) close();
  }, true);
  window.addEventListener("resize", close);
  document.addEventListener("scroll", close, true);
  new MutationObserver(close).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  window.TFS_CLOCK = {
    close: close,
    valid: function (value) { return OK.test(value); },
    // il campo di testo con l'aspetto e il comportamento dell'orario
    dress: function (field) {
      field.type = "text";
      field.classList.add("ag__time-in");
      field.setAttribute("inputmode", "none");
      field.setAttribute("maxlength", "5");
      field.setAttribute("autocomplete", "off");
      field.placeholder = "--:--";
      return field;
    }
  };
})();
