/* Il libro della pagina "Libri": si sfoglia.
   Posizioni: 0 = copertina chiusa; 1 = prima apertura (a destra il frontespizio); 2, 3... = il racconto, due pagine per volta
   (1-2, 3-4...); l'ultima + 1 = libro finito, si vede il retro. Clic a destra: avanti. Clic a sinistra: indietro.

   La grandezza del testo è una sola. L'altezza del libro segue la finestra: se cambia, le pagine si ridividono.
   Testi in testi/<file>.json: { "lingua": "it", "testi": { "it": [...], ... } }, "---" = stacco. Senza traduzione resta l'originale. */

window.TFS_BOOK = function (o) {
  // un file per capitolo; chi manca qui non è ancora scritto (si vede solo il frontespizio)
  var FILES = { "menu.keeper": { "bk.ch1": "testi/custode-del-vuoto-1.json", "bk.ch2": "testi/custode-del-vuoto-2.json", "bk.ch3": "testi/custode-del-vuoto-3.json" } };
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
  var pages = []; // ogni pagina: elenco di pezzi { text, first: apre una scena, rest: continua dalla pagina prima, cut: continua dopo } o { end: fregio }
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
    return text.match(/[^ \t\n]+[ \t\n]*/g) || []; // gli spazi che non vanno a capo restano nella parola
  }

  // l'ultima parola, se è corta, resta attaccata alla penultima: niente "più." da solo su una riga
  function noRunt(text) {
    return /(\S+ ){3}/.test(text) ? text.replace(/ (\S{1,5})$/, "\u00a0$1") : text;
  }

  function piece(part, lang) {
    if (part.end) return el("span", "bk__end"); // fregio dello stacco
    var p = el("p", [part.first && "is-first", part.rest && "is-rest", part.cut && "is-cut"].filter(Boolean).join(" "), part.text);
    p.lang = lang;
    return p;
  }

  /* La "rilegatura": pagine piene, come in un libro. Un paragrafo può continuare nella pagina dopo, ma non si lascia mai
     una riga da sola in fondo o in cima. A ogni stacco "---" la pagina finisce, con un fregio. */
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
    var line = parseFloat(getComputedStyle(box).lineHeight);
    var page = [];
    var limit = room; // altezza concessa alla pagina che si sta riempiendo

    // righe di un paragrafo preso da solo
    function lines(part) {
      var node = piece(part, lang);
      inner.textContent = "";
      inner.appendChild(node);
      return Math.round(node.offsetHeight / line);
    }
    // il pezzo che resta in questa pagina finisce con una riga giustificata: dev'essere piena, senza buchi tra le parole
    function tight(part) {
      if (/^(ja|zh)/.test(lang)) return true; // senza spazi: non si creano buchi
      var node = piece(part, lang);
      inner.textContent = "";
      inner.appendChild(node);
      var text = node.firstChild, range = document.createRange(), word = /[^ \u00a0\u202f]+/g, found, spots = [];
      while ((found = word.exec(text.data))) {
        range.setStart(text, found.index);
        range.setEnd(text, found.index + found[0].length);
        Array.prototype.push.apply(spots, range.getClientRects());
      }
      var bottom = Math.max.apply(null, spots.map(function (r) { return r.top; }));
      var row = spots.filter(function (r) { return r.top > bottom - line / 2; });
      var size = parseFloat(getComputedStyle(node).fontSize), box = node.getBoundingClientRect();
      var wide = row.some(function (r, i) { return i && r.left - row[i - 1].right > size * 0.8; });
      return !wide && row[row.length - 1].right > box.right - box.width * 0.15;
    }
    // altezza di una pagina intera
    function height(parts) {
      inner.textContent = "";
      parts.forEach(function (x) { inner.appendChild(piece(x, lang)); });
      return inner.offsetHeight;
    }
    function fits(part) { return height(page.concat(part)) <= limit; }

    // le pagine di una scena. La pagina numero `shortAt` (da 0) si ferma `less` righe prima
    function lay(scene, end, shortAt, less) {
      var done = [];
      page = [];
      function room4() { limit = room - (done.length === shortAt ? less * line : 0); }
      function turn() {
        if (page.length) done.push(page);
        page = [];
        room4();
      }
      room4();
      scene.forEach(function (testo, index) {
        var list = words(noRunt(window.TFS_READING.quotes(testo, lang, o.quotes())), lang);
        var rest = false;
        var first = index === 0; // il primo paragrafo del capitolo e di ogni scena non ha il rientro
        function head(k) { return { first: first && !rest, rest: rest, cut: true, text: list.slice(0, k).join("").trim() }; }
        function tail(k) { return { first: !k && first && !rest, rest: k ? true : rest, text: list.slice(k).join("").trim() }; }

        while (list.length) {
          if (fits(tail(0))) { page.push(tail(0)); return; }
          // quante parole entrano ancora in questa pagina
          var low = 0, high = list.length - 1;
          while (low < high) {
            var mid = Math.ceil((low + high) / 2);
            if (fits(head(mid))) low = mid; else high = mid - 1;
          }
          while (low && lines(tail(low)) < 2) low--; // in cima alla pagina dopo almeno due righe
          // se si sono tolte parole, anche l'ultima riga rimasta qui deve essere piena (se no si allarga a buchi)
          while (low && (lines(head(low + 1)) === lines(head(low)) || !tight(head(low)))) low--;
          if (low && lines(head(low)) < 2) low = 0;  // e in fondo a questa anche
          if (low) {
            page.push(head(low));
            list = list.slice(low);
            rest = true;
          } else if (!page.length) { // riquadro troppo basso: si mette comunque
            page.push(tail(0));
            list = [];
          }
          turn();
        }
      });
      if (end && page.length) {
        var mark = { end: true };
        if (fits(mark)) page.push(mark);
      }
      turn();
      return done;
    }

    // righe di testo di una pagina (senza il fregio)
    function filled(parts) { return Math.round(height(parts.filter(function (x) { return !x.end; })) / line); }

    // una scena non finisce con una pagina quasi vuota: se l'ultima ha poche righe, la pagina prima gliene cede
    function set(scene, end) {
      if (!scene.length) return;
      var done = lay(scene, end, -1, 0);
      var missing = done.length > 1 ? 5 - filled(done[done.length - 1]) : 0;
      for (var less = missing; missing > 0 && less < missing + 5; less++) {
        var again = lay(scene, end, done.length - 2, less);
        if (again.length === done.length && filled(again[again.length - 1]) >= 5) { done = again; break; }
      }
      pages = pages.concat(done);
    }

    var scene = [];
    data.testi[lang].forEach(function (testo) {
      if (testo !== "---") { scene.push(testo); return; }
      set(scene, true);
      scene = [];
    });
    set(scene, false);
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

  // lettere di testo nelle prime n pagine
  function letters(n) {
    return pages.slice(0, n).reduce(function (sum, page) {
      return page.reduce(function (t, part) { return t + (part.text || "").length; }, sum);
    }, 0);
  }

  // ridivide le pagine restando (circa) dove si era
  function rebuild() {
    if (busy) { window.setTimeout(rebuild, TURN_MS); return; }
    var back = pos > last();
    var seen = pos > 1 && !back ? letters(2 * pos - 4) / (letters(pages.length) || 1) : -1;
    paginate();
    var next = back ? last() + 1 : Math.min(pos, last());
    if (seen >= 0) {
      var mark = seen * letters(pages.length);
      for (var n = 0; n < pages.length; n++) {
        if (letters(n + 1) > mark) { next = 2 + Math.floor(n / 2); break; }
      }
    }
    show(next);
    o.painted();
  }

  // il carattere arrivato davvero, anche per gli alfabeti che Newsreader non ha (il cirillico lo dà EB Garamond):
  // si chiede con il testo stesso, così il browser scarica i file che servono a quelle lettere
  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var text = data.testi[textLang()].join(" ");
    return Promise.all(['1em "Newsreader"', '1em "EB Garamond"'].map(function (font) { return document.fonts.load(font, text); }))
      .then(function () { return document.fonts.ready; });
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
        fontsReady().then(rebuild, rebuild);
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
    if (data) fontsReady().then(rebuild, rebuild);
  });

  refresh();

  return { lang: function () { return data ? textLang() : document.documentElement.lang; }, refresh: refresh, close: function () { if (!busy) show(0); } };
};
