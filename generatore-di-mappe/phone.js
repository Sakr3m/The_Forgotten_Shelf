/* Generatore di mappe in verticale (telefono e tablet; la parte comune è ../js/phone.js). La mappa, la generazione e il
   salvataggio sono gli stessi del PC (editor.js e compagni): qui si spostano soltanto i loro pezzi. Sotto la mappa
   "Genera" e il pallino che apre le impostazioni;
   le scelte valgono dalla "Genera" successiva (editor.js). Solo la rosa dei venti cambia subito. Il banco di modifica in verticale non c'è. */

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
  // le due frasi a turno (privacy e uso delle mappe) stanno sopra i pulsanti, non nel riquadro
  page.appendChild(page.querySelector(".mg__note"));

  // in Personalizzazione finisce tutto in fondo: Scarica immagine si apre sotto File, le Regole sotto Personalizzazione
  var right = sheet.querySelector(".mg__opts--right"), side = document.getElementById("mg-side-name");
  var rest = side.nextElementSibling, look = document.getElementById("mg-compass").parentNode;
  var rules = document.getElementById("mg-page-rules"), image = document.getElementById("mg-page-export");
  [image, rest, look.previousElementSibling, look, side, rules].forEach(function (n) { right.appendChild(n); });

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
  // aperte le Regole o Scarica immagine, il riquadro scorre fin lì
  document.addEventListener("mg:page", function () {
    var open = !rules.hidden ? rules : !image.hidden ? image : null;
    if (open) sheet.scrollTo({ top: sheet.scrollTop + open.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 10, behavior: "smooth" });
  });
  // Rifare la mappa sul telefono richiede un attimo: prima si vede che sta lavorando, poi si esegue il clic
  var replay = false;
  window.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("#mg-generate");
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
})();
