/* Caricamento dei font all'avvio.
   Si scaricano subito tutti i font del sito (latino, cirillico e quelli per giapponese, cinese e coreano),
   così cambiare lingua o aprire il menu non mostra mai un attimo col font sbagliato. La pagina, nascosta
   dalla classe "fonts-loading" messa in index.html, compare appena sono pronti o dopo al massimo 3 secondi, con una dissolvenza di --fade-ms (1 secondo). */

(function () {
  var root = document.documentElement;
  // In verticale (telefono, tablet dritto) l'intro aspetta di più: con la rete del telefono non deve comparire a metà
  var upright = window.TFS_PHONE && navigator.maxTouchPoints > 0 && window.innerHeight >= window.innerWidth;
  var MAX_WAIT_MS = upright ? 12000 : 3000;

  // Link diretto a un racconto o a un capitolo: niente intro, la dissolvenza (0,5 s) parte a caricamento finito, testo compreso
  function revealWork() {
    var body = document.body;
    body.style.transition = "none";
    root.classList.remove("fonts-loading");
    if (document.getAnimations && window.CSSTransition) { // ciò che stava comparendo sotto va subito al suo posto
      document.getAnimations().forEach(function (a) { if (a instanceof window.CSSTransition) a.finish(); });
    }
    if (!body.animate) { body.style.transition = ""; return; }
    body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease" }).onfinish = function () { body.style.transition = ""; };
  }

  // La classe si toglie dopo che il browser ha disegnato almeno un fotogramma con la pagina ancora trasparente:
  // così la dissolvenza (css/base.css, --fade-ms) parte sempre, anche se i font sono già in cache
  function reveal() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (window.TFS_WORK) { revealWork(); return; }
        root.classList.remove("fonts-loading");
      });
    });
  }

  if (!document.fonts || !document.fonts.load) {
    reveal();
    return;
  }

  // un carattere di esempio per ogni sottoinsieme, così il browser scarica il file giusto
  var latin = '700 20px "Cormorant Garamond"';
  var loads = ["A", "\u0142", "\u042f"].map(function (sample) {
    // A, ł (latino esteso: polacco), Я (cirillico)
    return document.fonts.load(latin, sample);
  });
  // il corsivo serve solo alle pagine con un elemento data-font-italic: le altre non lo scaricano
  if (document.querySelector("[data-font-italic]")) {
    ["A", "\u0142", "\u042f", "\u0460"].forEach(function (sample) {
      loads.push(document.fonts.load('italic 700 20px "Cormorant Garamond"', sample));
    });
  }
  // EB Garamond (testo dei racconti e scritte piccole) solo nelle pagine che lo chiedono con data-font-ebg
  if (document.querySelector("[data-font-ebg]")) {
    ["A", "\u0142", "\u042f"].forEach(function (sample) {
      loads.push(document.fonts.load('400 20px "EB Garamond"', sample));
      loads.push(document.fonts.load('italic 400 20px "EB Garamond"', sample));
      loads.push(document.fonts.load('500 20px "EB Garamond"', sample));
      loads.push(document.fonts.load('400 20px "Newsreader"', sample));
      loads.push(document.fonts.load('400 20px "Source Sans 3"', sample));
      loads.push(document.fonts.load('italic 400 20px "Newsreader"', sample));
    });
  }
  // TFS Stencil (menu di Ni'Arh) solo nelle pagine che lo chiedono con data-font-stencil
  if (document.querySelector("[data-font-stencil]")) {
    ["A", "\u0142", "\u0430"].forEach(function (sample) {
      loads.push(document.fonts.load('700 20px "TFS Stencil"', sample));
    });
  }
  // Playfair Display grassetto (cifre del giorno in Agenda) solo nelle pagine che lo chiedono con data-font-numerals
  if (document.querySelector("[data-font-numerals]")) {
    loads.push(document.fonts.load('700 20px "Playfair Display"', "0"));
  }
  // Font dei titoli delle singole pagine: l'elemento chiede quelli che servono con data-font-extra="Famiglia|peso|stile" (separati da ;)
  document.querySelectorAll("[data-font-extra]").forEach(function (el) {
    el.getAttribute("data-font-extra").split(";").forEach(function (spec) {
      var p = spec.split("|");
      if (p.length < 3) return;
      ["A", "\u0142", "\u042f"].forEach(function (sample) {
        loads.push(document.fonts.load(p[2] + " " + p[1] + " 20px \"" + p[0] + "\"", sample));
      });
    });
  });
  // Giapponese, cinese e coreano: l'intro aspetta solo quello della lingua in uso, gli altri contano nella barretta
  var lang = window.TFS_WORK && window.TFS_WORK.lang;
  try { lang = lang || window.localStorage.getItem("tfs.lang"); } catch (e) { /* niente memoria */ }
  var own = { ja: "JP", "zh-CN": "SC", "zh-TW": "TC", ko: "KR" }[lang];
  var later = [];
  ["JP", "SC", "TC", "KR"].forEach(function (id) {
    (id === own ? loads : later).push(document.fonts.load('700 20px "TFS Serif ' + id + '"', "\u56fd"));
  });
  if (window.TFS_LOAD) loads.concat(later).forEach(window.TFS_LOAD.add);

  var done = Promise.all(loads).catch(function () {});
  if (window.TFS_WORK) {
    var text = new Promise(function (resolve) { document.addEventListener("tfs:work-ready", resolve, { once: true }); });
    done = Promise.all([done, text]);
  }
  var timeout = new Promise(function (resolve) {
    setTimeout(resolve, MAX_WAIT_MS);
  });
  // e mai prima che siano partiti tutti gli script: sono loro a comporre l'intro (rune, versione verticale)
  var built = new Promise(function (resolve) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", resolve, { once: true });
    else resolve();
  });
  Promise.all([Promise.race([done, timeout]), built]).then(reveal);

  // Almendra (la storia scritta di Ni'Arh) non serve alla prima schermata: l'intro non la aspetta, ma conta nella barretta
  if (document.querySelector("[data-font-almendra]")) {
    ["A", "\u0142"].forEach(function (sample) {
      var almendra = document.fonts.load('400 25px "Almendra"', sample).catch(function () {});
      if (window.TFS_LOAD) window.TFS_LOAD.add(almendra);
    });
  }
})();
