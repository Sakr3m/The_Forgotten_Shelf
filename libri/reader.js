/* Il libro della pagina "Libri": si sfoglia.
   Posizioni: 0 = copertina chiusa; 1 = prima apertura (a destra il frontespizio); 2, 3... = il racconto, due pagine per volta
   (1-2, 3-4...); l'ultima + 1 = libro finito, si vede il retro. Clic a destra: avanti. Clic a sinistra: indietro.

   Le pagine si dividono (a fine frase, e sempre agli stacchi) con il testo alla grandezza MASSIMA, così cambiando grandezza ogni pagina tiene le stesse parole.
   Testi in testi/<file>.json: { "lingua": "it", "testi": { "it": [...], ... } }, "---" = stacco. Senza traduzione resta l'originale. */

window.TFS_BOOK = function (o) {
  // un file per capitolo; chi manca qui non è ancora scritto (si vede solo il frontespizio)
  var FILES = { "menu.keeper": { "bk.ch1": "testi/custode-del-vuoto-1.json" } };
  var TURN_MS = 800;

  var book = o.book;
  var leftSlot = document.getElementById("bk-left");
  var rightSlot = document.getElementById("bk-right");
  var rearBoard = book.querySelector(".bk__rear-board");
  var buttons = {
    open: document.getElementById("bk-open"),
    prev: document.getElementById("bk-close"),
    next: document.getElementById("bk-next"),
    rear: document.getElementById("bk-rear-open")
  };

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var pos = 0;
  var pages = []; // ogni pagina: elenco di pezzi { i: paragrafo, text, rest: continua dalla pagina prima, hr }
  var data = null;
  var loaded = null; // file del capitolo aperto
  var busy = false;

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function translated(tag, className, key) {
    var node = el(tag, className, tr(key));
    node.setAttribute("data-i18n", key);
    return node;
  }

  /* ---------- testo e pagine ---------- */

  function textLang() {
    var code = document.documentElement.lang || "";
    if (data.testi[code]) return code;
    var base = code.split("-")[0];
    return Object.keys(data.testi).filter(function (k) { return k.split("-")[0] === base; })[0] || data.lingua;
  }

  // parole con il loro spazio; cinese e giapponese non hanno spazi: si va a capo tra le parole (la punteggiatura resta attaccata)
  function words(text, lang) {
    if (/^(ja|zh)/.test(lang) && window.Intl && Intl.Segmenter) {
      var out = [];
      Array.from(new Intl.Segmenter(lang, { granularity: "word" }).segment(text)).forEach(function (s) {
        if (!s.isWordLike && out.length) out[out.length - 1] += s.segment;
        else out.push(s.segment);
      });
      return out;
    }
    return text.match(/\S+\s*/g) || [];
  }

  // frasi, ognuna con il suo spazio
  function sentences(text, lang) {
    if (window.Intl && Intl.Segmenter) {
      return Array.from(new Intl.Segmenter(lang, { granularity: "sentence" }).segment(text)).map(function (s) { return s.segment; });
    }
    return text.match(/[\s\S]+?(?:[.!?\u2026\u3002\uff01\uff1f]+["\u00bb\u201d\u300d]*[.]?\s*|$)/g) || [];
  }

  function piece(part, lang) {
    if (part.hr) return el("hr");
    var p = el("p", part.rest ? "is-rest" : "", part.text);
    p.lang = lang;
    return p;
  }

  // i pezzi di pagina formati dalle frasi da `from` a `to` (escluso): le frasi dello stesso paragrafo tornano insieme
  function join(atoms, from, to) {
    var parts = [];
    for (var k = from; k < to; k++) {
      var a = atoms[k];
      var tail = parts[parts.length - 1];
      if (tail && tail.i === a.i) tail.text += a.text;
      else parts.push({ i: a.i, rest: !a.first, text: a.text });
    }
    parts.forEach(function (part) { part.text = part.text.trim(); });
    return parts;
  }

  /* La "rilegatura". Il testo è diviso in sezioni dagli stacchi "---": a ogni stacco la pagina finisce.
     Dentro una sezione si va a capo pagina solo tra una frase e l'altra, e tra tutte le divisioni possibili si sceglie
     la migliore nel suo insieme: pagine piene, meglio a fine paragrafo, niente code di poche righe. */
  function paginate() {
    pages = [];
    if (!data) return;
    var lang = textLang();
    var box = el("div", "bk__text bk__text--measure");
    box.lang = lang;
    var inner = el("div"); // misura l'altezza vera del testo
    box.appendChild(inner);
    book.appendChild(box);
    var room = box.clientHeight;

    function height(parts) {
      inner.textContent = "";
      parts.forEach(function (part) { inner.appendChild(piece(part, lang)); });
      return inner.offsetHeight;
    }

    var sections = [[]];
    data.testi[lang].forEach(function (testo, i) {
      if (testo === "---") { sections.push([]); return; }
      var atoms = [];
      sentences(testo, lang).forEach(function (frase) {
        // una frase più lunga di una pagina intera (non capita quasi mai) si divide per parole
        if (height([{ i: i, text: frase }]) <= room) atoms.push({ i: i, text: frase });
        else words(frase, lang).forEach(function (w) { atoms.push({ i: i, text: w }); });
      });
      if (!atoms.length) return;
      atoms[0].first = true;
      atoms[atoms.length - 1].end = true;
      Array.prototype.push.apply(sections[sections.length - 1], atoms);
    });

    sections.forEach(function (atoms, n) {
      var count = atoms.length;
      if (!count) return;
      var cost = [], next = [];
      cost[count] = 0;
      for (var from = count - 1; from >= 0; from--) {
        cost[from] = Infinity;
        for (var to = from + 1; to <= count; to++) {
          var used = height(join(atoms, from, to));
          if (used > room && to > from + 1) break;
          var fill = Math.min(1, used / room);
          var c = 0.04; // ogni pagina in più costa qualcosa
          if (to < count) {
            c += (1 - fill) * (1 - fill);
            if (!atoms[to - 1].end) c += 0.03; // paragrafo spezzato tra due pagine
          } else if (fill < 0.35) {
            c += (0.35 - fill) * 2; // ultima pagina della sezione con due righe sole
          }
          if (c + cost[to] < cost[from]) { cost[from] = c + cost[to]; next[from] = to; }
        }
      }
      for (var k = 0; k < count; k = next[k]) pages.push(join(atoms, k, next[k]));
      // il segno dello stacco chiude la pagina, se ci sta
      var page = pages[pages.length - 1];
      var mark = { i: page[page.length - 1].i, hr: true };
      if (n < sections.length - 1 && height(page.concat(mark)) <= room) page.push(mark);
    });
    book.removeChild(box);
  }

  function last() { return 1 + Math.ceil(pages.length / 2); } // ultima apertura

  /* ---------- contenuto delle pagine ---------- */

  function textPage(number) { // numero da 1
    var node = el("div", "bk__page");
    var part = pages[number - 1];
    if (!part) return node; // pagina bianca in fondo
    var lang = textLang();
    var text = el("div", "bk__text");
    text.lang = lang;
    part.forEach(function (p) { text.appendChild(piece(p, lang)); });
    node.appendChild(text);
    node.appendChild(el("p", "bk__folio", String(number)));
    return node;
  }

  // frontespizio: titolo, capitolo e, sotto, il copyright come in Racconti brevi
  function frontPage() {
    var keys = o.current();
    var node = el("div", "bk__page bk__front");
    node.appendChild(translated("p", "bk__leaf-title", keys[0]));
    node.appendChild(el("span", "bk__leaf-mark"));
    node.appendChild(translated("p", "bk__leaf-chapter", keys[1]));
    node.appendChild(el("span", "bk__leaf-mark"));
    var rights = el("p", "bk__rights", "\u00a9 2026 Sakrem \u2014 ");
    rights.appendChild(translated("span", "", "rb.rights"));
    node.appendChild(rights);
    return node;
  }

  function leftOf(s) {
    if (s > 1) return textPage(2 * s - 3);
    var node = el("div", "bk__page");
    node.appendChild(el("p", "bk__exlibris", "The Forgotten Shelf"));
    return node;
  }
  function rightOf(s) { return s > 1 ? textPage(2 * s - 2) : frontPage(); }

  function fill(slot, node) { slot.textContent = ""; slot.appendChild(node); }

  /* ---------- sfogliare ---------- */

  function show(next) {
    pos = next;
    var back = pos > last();
    var open = pos > 0;
    if (open) {
      var s = Math.min(pos, last());
      fill(leftSlot, leftOf(s));
      fill(rightSlot, rightOf(s));
    }
    book.classList.toggle("is-open", open);
    book.classList.toggle("is-back", back);
    buttons.open.tabIndex = open ? -1 : 0;
    buttons.prev.tabIndex = open && !back ? 0 : -1;
    buttons.next.tabIndex = open && !back ? 0 : -1;
    buttons.rear.tabIndex = back ? 0 : -1;
  }

  // un foglio che gira attorno alla costola: davanti `front`, dietro `behind`
  function sheet(front, behind, board, forward, done) {
    var node = el("div", "bk__turn" + (board ? " bk__turn--board" : ""));
    var a = el("div", "bk__face");
    var b = el("div", "bk__face bk__face--back");
    a.appendChild(front);
    b.appendChild(behind);
    node.appendChild(a);
    node.appendChild(b);
    book.appendChild(node);
    var frames = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }];
    busy = true;
    node.animate(forward ? frames : frames.reverse(), { duration: TURN_MS, easing: "ease-in-out", fill: "forwards" }).onfinish = function () {
      done();
      book.removeChild(node);
      busy = false;
    };
  }

  function go(next) {
    if (busy || next === pos || next < 0 || next > last() + 1) return;
    // aprire e chiudere la copertina ha la sua animazione in style.css
    if (!pos || !next || reduceMotion || !book.animate) { show(next); return; }
    var forward = next > pos;
    var low = Math.min(pos, next); // apertura da cui parte (o a cui torna) il foglio
    var board = low === last();
    var front = rightOf(low);
    var behind = board ? rearBoard.cloneNode(true) : leftOf(low + 1);
    if (behind.querySelector) Array.prototype.forEach.call(behind.querySelectorAll("button, [id]"), function (n) { n.remove(); });

    if (board) {
      // l'ultima pagina gira insieme al piatto posteriore
      if (!forward) show(next);
      book.classList.add("is-turning-back");
      sheet(front, behind, true, forward, function () {
        book.classList.remove("is-turning-back");
        if (forward) show(next);
      });
    } else if (forward) {
      fill(rightSlot, rightOf(next)); // sotto il foglio c'è già la pagina nuova
      sheet(front, behind, false, true, function () { show(next); });
    } else {
      fill(leftSlot, leftOf(next));
      sheet(front, behind, false, false, function () { show(next); });
    }
  }

  book.addEventListener("click", function (e) {
    if (!o.active()) return;
    var forward;
    if (!pos) forward = true;
    else if (pos > last()) forward = false;
    else if (e.detail === 0) forward = e.target === buttons.next; // da tastiera: dice il pulsante
    else forward = e.clientX >= window.innerWidth / 2;           // la costola sta al centro dello schermo
    go(pos + (forward ? 1 : -1));
    if (e.detail === 0) { // il fuoco segue il libro
      (pos > last() ? buttons.rear : !pos ? buttons.open : forward ? buttons.next : buttons.prev).focus();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (!o.active() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest("input, select, textarea, [role=slider], [role=radiogroup], .lang")) return;
    if (e.key === "ArrowRight") go(pos + 1);
    else if (e.key === "ArrowLeft") go(pos - 1);
    else if (e.key === "Escape" && pos && !busy) show(0);
    else return;
    e.preventDefault();
  });

  /* ---------- capitolo, lingua, finestra ---------- */

  // ridivide le pagine restando (circa) dove si era
  function rebuild() {
    if (busy) { window.setTimeout(rebuild, TURN_MS); return; }
    var back = pos > last();
    var first = pos > 1 && !back ? pages[2 * pos - 4] : null;
    var mark = first ? first[0].i : -1;
    paginate();
    var next = back ? last() + 1 : Math.min(pos, last());
    if (mark >= 0) {
      for (var n = 0; n < pages.length; n++) {
        if (pages[n][pages[n].length - 1].i >= mark) { next = 2 + Math.floor(n / 2); break; }
      }
    }
    show(next);
  }

  function refresh() {
    var keys = o.current();
    var file = (FILES[keys[0]] || {})[keys[1]] || "";
    if (file === loaded) { rebuild(); return; }
    loaded = file; // capitolo nuovo: si riparte dalla copertina
    data = null;
    pages = [];
    show(0);
    if (!file) return;
    fetch(file)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (json) {
        if (loaded !== file) return;
        data = json;
        // le misure valgono solo con il carattere già arrivato
        var ready = document.fonts && document.fonts.load
          ? document.fonts.load('1em Newsreader').then(function () { return document.fonts.ready; })
          : Promise.resolve();
        ready.then(rebuild, rebuild);
      })
      .catch(function () { loaded = null; });
  }

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(rebuild, 200);
  });
  document.addEventListener("tfs:lang", function () {
    rebuild();
    // i caratteri di un'altra lingua arrivano dopo: si rimisura
    if (document.fonts) window.setTimeout(function () { document.fonts.ready.then(rebuild); }, 100);
  });

  refresh();

  return { refresh: refresh, close: function () { if (!busy) show(0); } };
};
