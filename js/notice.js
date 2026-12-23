/* Finestra Avviso (solo schermata iniziale): si apre dal pallino con la campanella, sopra la pagina scurita.
   Si chiude solo ripremendo quel pallino (non con Esc né con un clic sullo sfondo): apertura e chiusura in js/overlay.js.
   Testi in js/i18n/ (chiavi notice.*), aspetto in css/notice.css. */

(function () {
  var els = {};

  function t(key) { return window.TFS_T(key) || ""; }

  function make(tag, className, parent) {
    var el = document.createElement(tag);
    el.className = className;
    parent.appendChild(el);
    return el;
  }

  window.TFS_OVERLAY({
    button: "notice",
    enabled: true,
    className: "nt",
    onlyButton: true,
    keep: ["coffee"], // il pallino Coffee resta acceso: è da lì che si sostiene il progetto
    build: function (root) {
      var box = make("div", "nt__box", root);
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-labelledby", "nt-title");
      box.tabIndex = -1;

      els.title = make("h2", "nt__title", box);
      els.title.id = "nt-title";
      els.body = make("div", "nt__body", box); // qui andranno le novità in arrivo
      els.text = make("p", "nt__text", box);

      return box;
    },
    render: function () {
      els.title.textContent = t("notice.label");
      els.text.textContent = t("notice.text");
    }
  });
})();
