/* Selettore lingua (tendina in alto a destra) e applicazione delle traduzioni.
   La scelta viene salvata nel browser; alla prima visita la lingua è quella di default (inglese). */

(function () {
  var I18N = window.TFS_I18N;
  var STORAGE_KEY = "tfs.lang";

  var root = document.getElementById("lang");
  var button = document.getElementById("lang-button");
  var currentLabel = document.getElementById("lang-current");
  var currentFlag = document.getElementById("lang-flag");
  var list = document.getElementById("lang-list");

  function isValid(code) {
    return I18N.languages.some(function (l) { return l.code === code; });
  }

  function findLang(code) {
    return I18N.languages.filter(function (l) { return l.code === code; })[0];
  }

  // Testo di una chiave per una lingua, risalendo ai fallback (es. en-GB -> en-US)
  function translate(code, key) {
    var text = (I18N.strings[code] || {})[key];
    var fallback = findLang(code).fallback;
    if (text === undefined && fallback) return translate(fallback, key);
    return text;
  }

  function loadSaved() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      return isValid(saved) ? saved : null;
    } catch (e) {
      return null; // storage non disponibile: si resta sulla lingua di default
    }
  }

  function save(code) {
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch (e) { /* ignora */ }
  }

  var current = loadSaved() || I18N.defaultLang;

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

    var lang = findLang(code);
    currentLabel.textContent = lang.code.toUpperCase();
    currentFlag.src = lang.flag;
    button.title = lang.name;

    Array.prototype.forEach.call(list.children, function (li) {
      li.setAttribute("aria-selected", li.getAttribute("data-lang") === code ? "true" : "false");
    });
  }

  // Costruisce le voci della tendina dall'elenco lingue
  I18N.languages.forEach(function (l) {
    var li = document.createElement("li");
    li.setAttribute("role", "option");
    li.setAttribute("tabindex", "-1");
    li.setAttribute("data-lang", l.code);
    li.className = "lang__option";
    li.title = l.name;

    var flag = document.createElement("img");
    flag.className = "lang__flag";
    flag.src = l.flag;
    flag.alt = "";

    var code = document.createElement("span");
    code.textContent = l.code.toUpperCase();

    li.appendChild(flag);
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
    if (li) choose(li.getAttribute("data-lang"));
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
      choose(li.getAttribute("data-lang"));
    } else if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab") {
      close(false);
    }
  });

  // Click fuori dalla tendina: si chiude
  document.addEventListener("click", function (e) {
    if (isOpen() && !root.contains(e.target)) close(false);
  });

  apply(current);
})();
