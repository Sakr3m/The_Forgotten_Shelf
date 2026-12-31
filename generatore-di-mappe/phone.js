/* Generatore di mappe in verticale (telefono e tablet; la parte comune è ../js/phone.js). La mappa, la generazione e il
   salvataggio sono gli stessi del PC (editor.js e compagni): qui si spostano soltanto i loro pezzi. Sotto la mappa
   "Genera" e il pallino che apre le impostazioni. Il banco di modifica in verticale non c'è. */

(function () {
  "use strict";

  var ui = window.TFS_PHONE_UI({
    welcome: "mg-welcome", hint: ".mg__hint-box",
    title: "menu.mapGenerator", store: "tfs.mg"
  });
  if (!ui) return;

  window.TFS_MAP.light = true; // disegni alleggeriti (painted-stamps.js)

  var page = document.getElementById("page");
  var intro = ui.root.querySelector(".ph-intro");
  intro.addEventListener("click", function () { document.dispatchEvent(new Event("mg:tap")); });

  var sheet = ui.el("div", { id: "mg-sheet" }, page);
  sheet.appendChild(page.querySelector(".mg__opts--left"));
  sheet.appendChild(page.querySelector(".mg__opts--right"));
  sheet.appendChild(page.querySelector(".mg__note"));

  var bar = ui.el("div", { id: "mg-bar" }, page);
  var generate = document.getElementById("mg-generate");
  bar.appendChild(generate);
  var cog = ui.el("button", { type: "button", "class": "mg__pal", id: "mg-cog", "aria-expanded": "false" }, bar);
  cog.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4"/></svg>';
  ui.named(cog, "rb.look");

  function show(open) {
    if (!open && window.TFS_MAP && window.TFS_MAP.closePops) window.TFS_MAP.closePops();
    page.classList.toggle("is-sheet", open);
    cog.setAttribute("aria-expanded", String(open));
  }
  // il ventaglio degli stili è fermo sullo schermo: se il riquadro scorre si richiude
  sheet.addEventListener("scroll", function () { if (window.TFS_MAP && window.TFS_MAP.closePops) window.TFS_MAP.closePops(); }, { passive: true });
  cog.addEventListener("click", function () { show(!page.classList.contains("is-sheet")); });
  generate.addEventListener("click", function () { show(false); });
  // Regole e Scarica immagine prendono il posto delle prime scelte: si torna in cima per vederle
  document.addEventListener("mg:page", function () { sheet.scrollTo({ top: 0, behavior: "smooth" }); });
  // Rifare la mappa sul telefono richiede un attimo: prima si vede che sta lavorando, poi si esegue il clic
  var replay = false;
  window.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("#mg-generate, [data-opt=shape] button");
    if (!btn || replay) return;
    e.preventDefault();
    e.stopPropagation();
    if (page.classList.contains("is-working")) return;
    page.classList.add("is-working");
    requestAnimationFrame(function () {
      setTimeout(function () {
        replay = true;
        try { btn.click(); } finally {
          replay = false;
          requestAnimationFrame(function () { page.classList.remove("is-working"); });
        }
      }, 30);
    });
  }, true);
  // chi torna al titolo ritrova la mappa
  document.getElementById("ph-title").addEventListener("click", function () { show(false); });
})();
