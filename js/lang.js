/* Selettore lingua (tendina in alto a destra), pallini delle varianti e applicazione delle traduzioni.
   La scelta viene salvata nel browser; alla prima visita la lingua è quella di default (inglese americano).
   Nella tendina c'è una voce per lingua (gruppo). Le lingue con più varianti (inglese, spagnolo, cinese)
   mostrano a sinistra della tendina un pallino per variante. */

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

  function loadSaved() {
    var saved = readStorage(STORAGE_KEY);
    return isValid(saved) ? saved : null;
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

  // Bandiera: una sola, oppure metà e metà per le lingue con varianti (a sinistra una metà della prima bandiera,
  // a destra una metà della seconda; quale metà si mostra lo decide `crops` in i18n.js)
  function fillFlag(box, group) {
    box.textContent = "";
    var flags = group.variants.slice(0, 2).map(function (c) { return findLang(c).flag; });
    var crops = group.crops || ["left", "right"];
    flags.forEach(function (src, i) {
      var img = document.createElement("img");
      img.className = "lang__flag";
      img.src = src;
      img.alt = "";
      if (flags.length === 1) {
        box.appendChild(img);
        return;
      }
      var half = document.createElement("span");
      half.className = "lang__half lang__half--" + (i === 0 ? "first" : "second");
      img.className += " lang__flag--" + crops[i];
      half.appendChild(img);
      box.appendChild(half);
    });
  }

  function makeFlagBox(group) {
    var box = document.createElement("span");
    box.className = "lang__flagbox";
    fillFlag(box, group);
    return box;
  }

  var current = loadSaved() || I18N.defaultLang;

  // Pallini delle varianti (visibili solo se la lingua attuale ne ha più di una)
  function renderVariants(code) {
    var group = groupOf(code);
    variantsBox.textContent = "";
    if (group.variants.length < 2) {
      variantsBox.hidden = true;
      return;
    }
    group.variants.forEach(function (c) {
      var l = findLang(c);
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "lang__variant";
      dot.setAttribute("role", "radio");
      dot.setAttribute("aria-checked", c === code ? "true" : "false");
      dot.setAttribute("aria-label", l.name);
      dot.setAttribute("data-lang", c);
      dot.title = l.name;
      var img = document.createElement("img");
      img.src = l.flag;
      img.alt = "";
      dot.appendChild(img);
      variantsBox.appendChild(dot);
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
    fillFlag(currentFlag, group);
    button.title = findLang(code).name;

    Array.prototype.forEach.call(list.children, function (li) {
      li.setAttribute("aria-selected", li.getAttribute("data-group") === group.id ? "true" : "false");
    });

    renderVariants(code);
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

    li.appendChild(makeFlagBox(g));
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

  function choose(code) {
    apply(code);
    save(code);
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
    choose(dot.getAttribute("data-lang"));
    // il pallino viene ricostruito: la tastiera resta sul pallino scelto
    var again = variantsBox.querySelector('[data-lang="' + dot.getAttribute("data-lang") + '"]');
    if (again && document.activeElement === document.body) again.focus();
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

  apply(current);
})();
