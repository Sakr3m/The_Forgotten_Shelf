/* Mathemory: le due finestre della pagina, password d'ingresso e regole complete.
   La password si chiede a ogni ingresso: non si salva niente. È un lucchetto da cantiere,
   non una protezione vera (il codice di un sito statico è leggibile da chiunque). */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var PASS = "1324"; // la stessa della modalità creatore di Ni'Arh
  var FADE = 250;

  function modal(id) {
    var box = document.getElementById(id), timer = 0, opener = null;
    function close() {
      if (box.hidden) return;
      box.classList.remove("is-open");
      timer = window.setTimeout(function () { box.hidden = true; }, FADE);
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    }
    function open(from) {
      opener = from || null;
      window.clearTimeout(timer);
      box.hidden = false;
      void box.offsetWidth;
      box.classList.add("is-open");
    }
    box.addEventListener("click", function (e) {
      e.stopPropagation(); // il click nella finestra non è un "clicca per entrare"
      if (e.target === box || e.target.closest(".ma-modal__close")) close();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    return { box: box, open: open, close: close };
  }

  var gate = modal("ma-gate");
  var rules = modal("ma-rules");
  var input = document.getElementById("ma-gate-input");
  var wrong = document.getElementById("ma-gate-wrong");
  var onPass = null;

  gate.box.querySelector("form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (input.value.trim() !== PASS) {
      wrong.setAttribute("data-i18n", "ma.gateWrong");
      wrong.textContent = window.TFS_T("ma.gateWrong");
      input.value = "";
      input.focus();
      return;
    }
    input.value = "";
    gate.close();
    onPass();
  });

  window.TFS_MA_GATE = function (then) {
    if (!gate.box.hidden && gate.box.classList.contains("is-open")) return;
    onPass = then;
    input.value = "";
    wrong.removeAttribute("data-i18n");
    wrong.textContent = "";
    gate.open();
    input.focus({ preventScroll: true });
  };

  var shown = null;
  function fillRules() {
    if (!shown) return;
    var t = function (key) { return window.TFS_T("ma." + key); };
    document.getElementById("ma-rules-title").textContent = t("rulesTitle") + " · " + t(shown.id + "Name");
    document.getElementById("ma-rules-body").innerHTML =
      '<p class="ma-rules__intro">' + t(shown.id + "Desc") + "</p><ul class=\"ma-rules__list\">" +
      shown.modes.map(function (m) { return "<li><strong>" + m.name + "</strong><span>" + t(m.desc) + "</span></li>"; }).join("") +
      "</ul>";
  }

  window.TFS_MA_RULES = function (game, from) {
    shown = game;
    fillRules();
    rules.open(from);
    rules.box.querySelector(".ma-modal__close").focus({ preventScroll: true });
  };
  document.addEventListener("tfs:lang", fillRules);
})();
