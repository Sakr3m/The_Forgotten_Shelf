/* Scheda di benvenuto del link da condividere ("?ciao" in fondo all'indirizzo). Senza "?ciao" non fa niente.
   Da PC compare dopo l'ingresso nella pagina; da telefono sta al posto dell'avviso "solo desktop".
   Si chiude con la X, con Esc o cliccando fuori. Aspetto in css/welcome.css: segue il colore scelto per la pagina.
   Va caricato dopo info-tips.js e prima di info.js (le nuvolette Info dei suoi pulsanti). */

(function () {
  if (!/[?&]ciao(&|=|$)/.test(window.location.search)) return;

  window.TFS_INFO_TIPS = (window.TFS_INFO_TIPS || []).concat([
    ["#wc-copy", "wcCopy"],
    ["#wc-coffee", "wcCoffee"],
    ["#wc-close", "wcClose"]
  ]);

  // La pagina può avere testi suoi: window.TFS_WELCOME = "bk" (Libri) o "mm" (Impaginatore Manga). Senza, quelli delle mappe.
  var page = window.TFS_WELCOME || "";
  var own = page ? page + "." : "";
  // la riga sugli usi delle creazioni: nei Libri non c'è (non è roba che il visitatore crea)
  var use = page === "bk" ? "" : '<span data-i18n="wc.' + own + 'use"></span>';

  if (window.TFS_DEVICE.isPhone) return; // in verticale non c'è
  var mobile = window.TFS_DEVICE.isMobile;
  // Da PC la scheda compare solo la prima volta (su telefono resta: al suo posto ci sarebbe solo l'avviso "solo desktop")
  var SEEN = "tfs.welcome2" + (page ? "." + page : ""); // una volta per pagina; cambiare il nome fa rivedere la scheda a tutti
  try {
    if (!mobile && window.localStorage.getItem(SEEN)) return;
  } catch (e) { /* niente memoria: si mostra ogni volta */ }
  var link = window.location.origin + window.location.pathname + "?ciao";
  var fadeMs = window.TFS_CONFIG.transition.fadeMs;

  var root = document.createElement("div");
  root.className = "wc";
  root.hidden = true;
  root.innerHTML = [
    '<div class="wc__card" role="dialog" aria-modal="true" aria-labelledby="wc-title" tabindex="-1">',
    '<button class="wc__close" id="wc-close" type="button" data-i18n-label="wc.close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>',
    '<h2 class="wc__title" id="wc-title" data-i18n="wc.title"></h2>',
    '<p class="wc__text" data-i18n="wc.' + own + 'line1"></p>',
    // uso commerciale per tutti; "solo PC" solo da computer (su telefono lo dice già wc.pc)
    '<p class="wc__text">' + use + (mobile ? "" : ' <span data-i18n="wc.onlypc"></span>') + '</p>',
    mobile ? '<p class="wc__text wc__text--pc" data-i18n="wc.pc"></p>' : "",
    '<p class="wc__text" data-i18n="wc.' + own + 'line2"></p>',
    '<p class="wc__text" data-i18n="wc.more"></p>',
    mobile ? "" : '<p class="wc__temp" data-i18n="wc.temp"></p>',
    '<div class="wc__actions">',
    '<button class="wc__btn" id="wc-copy" type="button" data-i18n="wc.copy"></button>',
    '<a class="wc__btn" id="wc-coffee" target="_blank" rel="noopener noreferrer" data-i18n="wc.coffee"></a>',
    '</div>',
    '<input class="wc__link" type="text" readonly hidden>',
    '</div>'
  ].join("");
  document.body.appendChild(root);

  var card = root.querySelector(".wc__card");
  var copy = root.querySelector("#wc-copy");
  var field = root.querySelector(".wc__link");
  root.querySelector("#wc-coffee").href = window.TFS_CONFIG.links.coffee;
  field.value = link;

  function render() {
    Array.prototype.forEach.call(root.querySelectorAll("[data-i18n]"), function (el) {
      el.textContent = window.TFS_T(el.getAttribute("data-i18n"));
    });
    var x = root.querySelector("#wc-close");
    x.setAttribute("aria-label", window.TFS_T("wc.close"));
  }
  render();
  document.addEventListener("tfs:lang", render);

  var frozen = [];
  var open = false;

  function show() {
    open = true;
    try { window.localStorage.setItem(SEEN, "1"); } catch (e) { /* ignora */ }
    // il resto della pagina è fermo; restano usabili la tendina lingue e il pulsante Info
    frozen = Array.prototype.filter.call(document.body.children, function (el) {
      return el !== root && !el.inert && !el.matches(".lang, #info, .info-pop, .info-tip, script");
    });
    frozen.forEach(function (el) { el.inert = true; });
    document.body.classList.add("has-welcome");
    root.hidden = false;
    void root.offsetWidth; // fa partire la dissolvenza
    root.classList.add("is-shown");
    card.focus();
  }

  function close() {
    if (!open) return;
    open = false;
    root.classList.remove("is-shown");
    frozen.forEach(function (el) { el.inert = false; });
    window.setTimeout(function () {
      root.hidden = true;
      document.body.classList.remove("has-welcome");
    }, 500);
  }

  root.querySelector("#wc-close").addEventListener("click", close);
  root.addEventListener("click", function (e) {
    if (e.target === root && !mobile) close();
  });
  // Esc chiude; gli altri tasti premuti sulla scheda non arrivano alle scorciatoie della pagina sotto
  root.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close();
    e.stopPropagation();
  });
  document.addEventListener("keydown", function (e) {
    if (open && e.key === "Escape") close();
  });

  // Se il browser non lascia copiare (capita dentro le app), si mostra l'indirizzo già selezionato
  function manual() {
    field.hidden = false;
    field.select();
  }
  function done() {
    copy.textContent = window.TFS_T("wc.copied");
    window.setTimeout(function () { copy.textContent = window.TFS_T("wc.copy"); }, 2000);
  }
  copy.addEventListener("click", function () {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, manual);
    else manual();
  });

  if (mobile) {
    // al posto dell'avviso di js/page.js
    document.getElementById("device-error").hidden = true;
    show();
    return;
  }

  function whenEntered() {
    if (!document.body.classList.contains("is-entered")) return false;
    window.setTimeout(show, fadeMs * 2); // prima finisce il passaggio dal benvenuto alla pagina
    return true;
  }
  if (!whenEntered()) {
    var watch = new MutationObserver(function () { if (whenEntered()) watch.disconnect(); });
    watch.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
})();
