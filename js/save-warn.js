/* Avviso di salvataggio non riuscito, comune agli strumenti (Agenda, mappe, Impaginatore Manga, Schemi, editor di immagini).
   TFS_SAVE_WARN(true) quando il browser non riesce a scrivere, TFS_SAVE_WARN(false) a ogni salvataggio andato a buon fine.
   Chiuso con la X resta chiuso finché un salvataggio non riesce di nuovo (testi: save.fail e info.saveWarn). */
(function () {
  var box = null, closed = false;

  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }

  function build() {
    box = document.createElement("div");
    box.className = "save-warn";
    box.setAttribute("role", "alert");
    var text = document.createElement("p");
    text.setAttribute("data-i18n", "save.fail");
    text.textContent = t("save.fail");
    var x = document.createElement("button");
    x.type = "button";
    x.className = "save-warn__x";
    x.setAttribute("data-i18n-label", "ag.close");
    x.setAttribute("aria-label", t("ag.close"));
    x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>';
    x.addEventListener("click", function (e) {
      e.stopPropagation();
      closed = true;
      box.hidden = true;
    });
    box.appendChild(text);
    box.appendChild(x);
    document.body.appendChild(box);
  }

  window.TFS_SAVE_WARN = function (failed) {
    if (!failed) {
      closed = false;
      if (box) box.hidden = true;
      return;
    }
    if (closed) return;
    if (!box) build();
    box.hidden = false;
  };
})();
