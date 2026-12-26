/* Personalizzazione, come nel Generatore di mappe: colore della pagina (ventaglio) e freccia che scambia le due colonne. */
(function () {
  "use strict";
  var page = document.getElementById("page");
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function store(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* niente */ } }

  var side = document.getElementById("cm-side");
  var sideName = document.getElementById("cm-side-name");
  var colors = Array.prototype.slice.call(document.querySelectorAll(".cm__color"));
  var look = document.querySelector(".cm__look");
  var palette = document.getElementById("cm-palette");
  var fan = document.getElementById("cm-fancolor");

  // sotto la riga: il nome del pulsante sotto il mouse, altrimenti quello del colore scelto
  var over = null;
  function lookText() {
    var b = over && over !== fan ? over : look.querySelector('[aria-checked="true"]');
    sideName.textContent = !b ? "" : b === side ? side.getAttribute("aria-label") : t(b.getAttribute("data-i18n-label"));
  }
  function nameLook(e) {
    over = e.type === "mouseout" || e.type === "focusout" ? null : e.target.closest("button");
    lookText();
  }
  ["mouseover", "mouseout", "focusin", "focusout"].forEach(function (type) { look.addEventListener(type, nameLook); });

  // il ventaglio si apre e si chiude col pallino; si chiude scegliendo un colore, cliccando altrove o con Esc
  function openFan(v) {
    palette.classList.toggle("is-open", v);
    fan.setAttribute("aria-expanded", v ? "true" : "false");
    colors.forEach(function (b) { b.tabIndex = v ? 0 : -1; });
    if (v) window.TFS_VEIL.open(fan, { keep: [palette], close: function () { openFan(false); } });
    else window.TFS_VEIL.close(fan);
  }
  fan.addEventListener("click", function () { openFan(!palette.classList.contains("is-open")); });
  document.addEventListener("click", function (e) { if (!palette.contains(e.target)) openFan(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && palette.classList.contains("is-open")) { openFan(false); fan.focus(); }
  });

  // bianco di base, avorio (data-theme="white"), oro (senza data-theme) o bronzo
  var THEME_KEY = "tfs.cm.theme";
  // lo stesso colore va a nuvolette, scritte, linee e insiemi sulla lavagna
  var INKS = { pure: "#ffffff", ivory: "#eae2ce", gold: "#d9c58a", bronze: "#bf9f7a" };
  function setTheme(id) {
    if (id === "gold") document.body.removeAttribute("data-theme");
    else document.body.setAttribute("data-theme", id === "ivory" ? "white" : id);
    colors.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-color") === id ? "true" : "false"); });
    fan.setAttribute("data-color", id);
    window.TFS_CM_DRAW.setInk(INKS[id]);
    page.style.setProperty("--cm-ink", INKS[id]);
    document.dispatchEvent(new CustomEvent("cm:ink"));
    lookText();
  }
  colors.forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-color");
      store(THEME_KEY, id);
      setTheme(id);
      openFan(false);
    });
  });

  // lati delle due colonne
  var SIDE_KEY = "tfs.cm.side";
  var side2 = document.getElementById("cm-side2"); // lo stesso scambio, dal banco
  function sideText() {
    side.setAttribute("aria-label", t(page.classList.contains("is-flipped") ? "cm.editToRight" : "cm.editToLeft"));
    lookText();
  }
  function setSide(flipped) {
    page.classList.toggle("is-flipped", flipped);
    sideText();
  }
  // le colonne svaniscono dove sono (mezzo secondo) e ricompaiono dall'altra parte
  var flipping = false;
  function flip() {
    if (flipping) return;
    var flipped = !page.classList.contains("is-flipped");
    store(SIDE_KEY, flipped ? "1" : "0");
    var cols = Array.prototype.slice.call(document.querySelectorAll(".cm__opts, .cm__col"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !cols[0].animate) return setSide(flipped);
    flipping = true;
    var out = cols.map(function (el) { return el.animate({ opacity: 0 }, { duration: 500, fill: "forwards" }); });
    out[0].onfinish = function () {
      setSide(flipped);
      cols.forEach(function (el, i) {
        out[i].cancel();
        var back = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
        if (!i) back.onfinish = function () { flipping = false; };
      });
    };
  }
  side.addEventListener("click", flip);
  side2.addEventListener("click", flip);
  document.addEventListener("tfs:lang", function () { window.setTimeout(sideText, 0); });

  var saved = load(THEME_KEY);
  setSide(load(SIDE_KEY) === "1");
  setTheme(["ivory", "gold", "bronze"].indexOf(saved) >= 0 ? saved : "pure");
})();
