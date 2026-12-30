/* Selettore lingua (tendina in alto a destra), pallini delle varianti e applicazione delle traduzioni.
   La scelta viene salvata nel browser; alla prima visita la lingua è quella di default (inglese americano).
   Nella tendina c'è una voce per lingua (gruppo). Le lingue con più varianti (inglese, spagnolo, cinese)
   mostrano a sinistra della tendina un pallino con bandiera e nome per ogni variante. Nell'elenco ogni lingua ha
   una sola bandiera: quella della variante scelta (la prima, es. Spagna o Stati Uniti, finché non se ne sceglie un'altra). */

(function () {
  var I18N = window.TFS_I18N;
  var STORAGE_KEY = "tfs.lang";         // ultima lingua/variante scelta, es. "en-GB"
  var VARIANTS_KEY = "tfs.variants";    // variante ricordata per ogni gruppo, es. {"en":"en-GB"}

  var root = document.getElementById("lang");
  var button = document.getElementById("lang-button");
  var currentLabel = document.getElementById("lang-current");
  var currentFlag = document.getElementById("lang-flag");
  var list = document.getElementById("lang-list");
  var variantsBox = document.getElementById("lang-variants");

  function findLang(code) {
    return I18N.languages.filter(function (l) { return l.code === code; })[0];
  }

  function isValid(code) {
    return !!findLang(code);
  }

  function groupOf(code) {
    return I18N.groups.filter(function (g) { return g.variants.indexOf(code) !== -1; })[0];
  }

  function findGroup(id) {
    return I18N.groups.filter(function (g) { return g.id === id; })[0];
  }

  // Testo di una chiave per una lingua, risalendo ai fallback (es. en-GB -> en-US)
  function translate(code, key) {
    var text = (I18N.strings[code] || {})[key];
    var fallback = findLang(code).fallback;
    if (text === undefined && fallback) return translate(fallback, key);
    return text;
  }

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null; // storage non disponibile: si resta sulla lingua di default
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) { /* ignora */ }
  }

  function remembered() {
    try {
      return JSON.parse(readStorage(VARIANTS_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function save(code) {
    writeStorage(STORAGE_KEY, code);
    var map = remembered();
    map[groupOf(code).id] = code;
    writeStorage(VARIANTS_KEY, JSON.stringify(map));
  }

  // Variante da usare quando si sceglie una lingua dalla tendina: l'ultima usata per quel gruppo, oppure la prima
  function variantFor(group) {
    var last = remembered()[group.id];
    return group.variants.indexOf(last) !== -1 ? last : group.variants[0];
  }

  // Bandierina (una sola, intera)
  function makeFlagBox(src) {
    var box = document.createElement("span");
    box.className = "lang__flagbox";
    var img = document.createElement("img");
    img.className = "lang__flag";
    img.src = src;
    img.alt = "";
    box.appendChild(img);
    return box;
  }

  // Nel riquadro: la bandiera della lingua/variante attuale
  function setCurrentFlag(code) {
    currentFlag.textContent = "";
    currentFlag.appendChild(makeFlagBox(findLang(code).flag).firstChild);
  }

  var current = I18N.initial; // la sceglie js/i18n.js, che ne scarica i testi

  // Pallini delle varianti (visibili solo se la lingua attuale ne ha più di una). Compaiono e spariscono in
  // dissolvenza (0,25 s, css/lang.css); passando da una lingua all'altra, prima esce la vecchia fila e poi entra la nuova.
  var FADE = 250;
  var fadeTimer = 0;
  var shownGroup = null; // lingua di cui si vedono i pallini (null = nessuno)
  var started = false;   // al caricamento la fila c'è già: niente dissolvenza

  function renderVariants(code) {
    var group = groupOf(code);
    var wanted = group.variants.length > 1 ? group.id : null;
    window.clearTimeout(fadeTimer);

    if (!started || wanted === shownGroup) { // stessa fila (o primo giro): si ridisegna subito
      started = true;
      fillVariants(code);
      variantsBox.classList.remove("is-off");
      return;
    }
    var swap = function () {
      fillVariants(current);
      if (variantsBox.hidden) return;
      variantsBox.classList.add("is-off");
      void variantsBox.offsetWidth; // così la dissolvenza in entrata parte davvero
      variantsBox.classList.remove("is-off");
    };
    if (variantsBox.hidden) return swap();
    variantsBox.classList.add("is-off");
    fadeTimer = window.setTimeout(swap, FADE);
  }

  function fillVariants(code) {
    var group = groupOf(code);
    variantsBox.textContent = "";
    shownGroup = null;
    if (group.variants.length < 2) {
      variantsBox.hidden = true;
      return;
    }
    shownGroup = group.id;
    group.variants.forEach(function (c) {
      var l = findLang(c);
      var item = document.createElement("button");
      item.type = "button";
      item.className = "lang__variant";
      item.setAttribute("role", "radio");
      item.setAttribute("aria-checked", c === code ? "true" : "false");
      item.setAttribute("aria-label", l.name);
      item.setAttribute("data-lang", c);
      item.title = l.name;

      var dot = document.createElement("span");
      dot.className = "lang__dot";
      var img = document.createElement("img");
      img.src = l.flag;
      img.alt = "";
      dot.appendChild(img);

      var name = document.createElement("span");
      name.className = "lang__variant-name";
      name.textContent = l.tag;

      item.appendChild(dot);
      item.appendChild(name);
      variantsBox.appendChild(item);
    });
    variantsBox.hidden = false;
  }

  // Applica i testi della lingua scelta a tutta la pagina
  function apply(code) {
    current = code;
    document.documentElement.lang = code;

    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
      var text = translate(code, el.getAttribute("data-i18n"));
      if (text !== undefined) el.textContent = text;
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-label]"), function (el) {
      var text = translate(code, el.getAttribute("data-i18n-label"));
      if (text !== undefined) el.setAttribute("aria-label", text);
    });

    var group = groupOf(code);
    currentLabel.textContent = group.code;
    setCurrentFlag(code);
    button.title = findLang(code).name;

    Array.prototype.forEach.call(list.children, function (li) {
      var g = findGroup(li.getAttribute("data-group"));
      li.setAttribute("aria-selected", g.id === group.id ? "true" : "false");
      // una sola bandiera per lingua: quella della variante scelta (o l'ultima usata, o la principale)
      var shown = g.id === group.id ? code : variantFor(g);
      li.querySelector("img").src = findLang(shown).flag;
    });

    renderVariants(code);
    document.dispatchEvent(new Event("tfs:lang")); // i testi creati dal gioco si aggiornano da soli
  }

  // Costruisce le voci della tendina: una per gruppo
  I18N.groups.forEach(function (g) {
    var li = document.createElement("li");
    li.setAttribute("role", "option");
    li.setAttribute("tabindex", "-1");
    li.setAttribute("data-group", g.id);
    li.className = "lang__option";
    li.title = g.variants.map(function (c) { return findLang(c).name; }).join(" / ");

    var code = document.createElement("span");
    code.textContent = g.code;

    li.appendChild(makeFlagBox(findLang(g.variants[0]).flag));
    li.appendChild(code);
    list.appendChild(li);
  });

  function isOpen() {
    return !list.hidden;
  }

  function open() {
    list.hidden = false;
    button.setAttribute("aria-expanded", "true");
    var selected = list.querySelector('[aria-selected="true"]') || list.firstChild;
    selected.focus();
  }

  function close(returnFocus) {
    list.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (returnFocus) button.focus();
  }

  var asked = current; // l'ultima scelta: se arrivano in ritardo i testi di una precedente, non contano
  function choose(code, after) {
    asked = code;
    I18N.load(code, function (ok) {
      if (!ok || asked !== code) return;
      save(code); // prima si salva: l'elenco usa la variante ricordata per mostrare la bandiera giusta
      if (code === current) { apply(code); if (after) after(); return; }
      fadeApply(code, after);
    });
  }

  // Cambio lingua: la pagina si nasconde, cambia i testi (e aspetta quelli da scaricare e i font, al massimo 3 s) e ricompare in 0,25 s
  function fadeApply(code, after) {
    var body = document.body;
    body.style.transition = "none";
    body.style.opacity = "0";
    window.TFS_PENDING = []; // le pagine ci mettono i testi che stanno scaricando
    apply(code);
    if (after) after();
    window.setTimeout(function () {
      void body.offsetHeight; // con i testi nuovi disegnati partono i download dei font che servono
      var ready = (window.TFS_PENDING || []).concat(document.fonts ? [document.fonts.ready] : []);
      var limit = new Promise(function (resolve) { window.setTimeout(resolve, 3000); });
      var show = function () {
        if (asked !== code || body.style.opacity !== "0") return;
        body.style.opacity = "";
        if (!body.animate) { body.style.transition = ""; return; }
        body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: "ease" }).onfinish = function () { body.style.transition = ""; };
      };
      Promise.race([Promise.all(ready), limit]).then(show, show);
    }, 0);
  }

  function chooseGroup(id) {
    choose(variantFor(findGroup(id)));
    close(true);
  }

  button.addEventListener("click", function () {
    if (isOpen()) close(false); else open();
  });

  button.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen()) open();
    }
  });

  list.addEventListener("click", function (e) {
    var li = e.target.closest(".lang__option");
    if (li) chooseGroup(li.getAttribute("data-group"));
  });

  list.addEventListener("keydown", function (e) {
    var li = e.target.closest(".lang__option");
    if (!li) return;

    if (e.key === "ArrowDown" && li.nextElementSibling) {
      e.preventDefault();
      li.nextElementSibling.focus();
    } else if (e.key === "ArrowUp" && li.previousElementSibling) {
      e.preventDefault();
      li.previousElementSibling.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      chooseGroup(li.getAttribute("data-group"));
    } else if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab") {
      close(false);
    }
  });

  // Pallini delle varianti
  variantsBox.addEventListener("click", function (e) {
    var dot = e.target.closest(".lang__variant");
    if (!dot) return;
    var code = dot.getAttribute("data-lang");
    choose(code, function () {
      // il pallino viene ricostruito: la tastiera resta sul pallino scelto
      var again = variantsBox.querySelector('[data-lang="' + code + '"]');
      if (again && document.activeElement === document.body) again.focus();
    });
  });

  variantsBox.addEventListener("keydown", function (e) {
    var dot = e.target.closest(".lang__variant");
    if (!dot) return;
    var next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = dot.nextElementSibling;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = dot.previousElementSibling;
    if (next) {
      e.preventDefault();
      next.focus();
    }
  });

  // Click fuori dalla tendina: si chiude
  document.addEventListener("click", function (e) {
    if (isOpen() && !root.contains(e.target)) close(false);
  });

  // Per i testi creati dopo il caricamento (es. l'elenco dei racconti, che nasce da un file): le pagine chiedono la traduzione qui
  window.TFS_T = function (key) { return translate(current, key); };

  window.TFS_CHOOSE_LANG = function (code) { choose(code); }; // selettore della versione telefono

  apply(current);
})();
