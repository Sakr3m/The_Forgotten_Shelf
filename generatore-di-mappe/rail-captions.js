/* Banco di lavoro: i pulsanti stanno in righe e sotto ogni riga si legge un nome solo,
   quello del pulsante sotto il mouse, altrimenti quello scelto (come nella pagina base) */

(function () {
  "use strict";
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  Array.prototype.forEach.call(document.querySelectorAll(".mg__rail .mg__set, .mg__rail .mg__level, #mg-xform"), function (row) {
    var cap = row.appendChild(document.createElement("p")), over = null;
    cap.className = "mg__cap";
    cap.setAttribute("aria-hidden", "true");
    function show() {
      // nelle file di interruttori (ornamenti, livelli) se ne accendono tanti: lì conta solo il mouse
      // con Ornamenti, Stagione o Livelli aperti il nome dello strumento in mano tace, come il suo pallino
      var chosen = row.closest("#mg-rail.has-menu") ? 'button[aria-expanded="true"]'
        : 'button[aria-expanded="true"], button[aria-checked="true"], button[aria-pressed="true"], button.is-on:not(#mg-layers)';
      // fiume e strada (data-heads): conta solo il loro pallino, non la versione scelta dentro il ventaglio
      if (row.hasAttribute("data-heads")) chosen = ".mg__bwrap > .mg__pal.is-on";
      // dipingi terra e mare: sotto ogni metà il nome del colore in mano
      if (row.hasAttribute("data-picked")) chosen = 'button[data-value][aria-pressed="true"]';
      var b = over || !row.closest(".mg__rail--info") && !row.hasAttribute("data-toggle") && row.querySelector(chosen);
      var name = b && b.querySelector(".mg__lbl"), text = name ? name.textContent : "";
      if (cap.textContent !== text) cap.textContent = text;
    }
    function point(e) { over = e.target.closest("button"); show(); }
    function leave() { over = null; show(); }
    row.addEventListener("mouseover", point);
    // il fuoco conta solo da tastiera: entrando nel banco "Fine" lo riceve da sé
    row.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) point(e); });
    row.addEventListener("mouseleave", leave);
    row.addEventListener("focusout", leave);
    // la scelta e la lingua cambiano da altri file: il nome li segue
    new MutationObserver(show).observe(row, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-expanded", "aria-checked", "aria-pressed", "class"] });
    var rail = row.closest("#mg-rail");
    if (rail) new MutationObserver(show).observe(rail, { attributes: true, attributeFilter: ["class"] });
    show();
  });
})();
