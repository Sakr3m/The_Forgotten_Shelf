/* Il libro della pagina "Libri": si sfoglia.
   Posizioni: 0 = copertina chiusa; 1 = prima apertura (a destra il frontespizio); 2, 3... = il racconto, due pagine per volta
   (1-2, 3-4...); l'ultima + 1 = libro finito, si vede il retro. Clic a destra: avanti. Clic a sinistra: indietro.

   La grandezza del testo è una sola. L'altezza del libro segue la finestra: se cambia, le pagine si ridividono.
   Testi in testi/<file>.json: { "lingua": "it", "testi": { "it": [...], ... } }, "---" = stacco. Senza traduzione resta l'originale.
   "respiri": [paragrafi] che cominciano dopo una riga vuota (dentro lo stesso turno la scena cambia passo). */

window.TFS_BOOK = function (o) {
  // un file per capitolo; chi manca qui non è ancora scritto (si vede solo il frontespizio)
  var FILES = { "menu.keeper": { "bk.ch1": "testi/custode-del-vuoto-1.json", "bk.ch2": "testi/custode-del-vuoto-2.json", "bk.ch3": "testi/custode-del-vuoto-3.json" } };
  var TURN_MS = 950;
  var MARK_KEY = "tfs.bk.mark"; // segnalibri, uno per libro e per lingua: { "it": { "menu.keeper": { chapter, at } } }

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
  var endPage = 0; // pagina di mi piace e capitolo successivo
  var data = null;
  var loaded = null; // file del capitolo aperto
  var busy = false;
  var turning = null; // le animazioni del foglio in movimento
  var queued = null;  // clic arrivato mentre il foglio gira: si sfoglia subito dopo
  var heading = 0;    // apertura verso cui sta andando il foglio
  var jump = false;   // si sta andando al segnalibro di un altro capitolo
  var ribbon = document.getElementById("bk-mark");
  var tag = document.getElementById("bk-mark-page"); // il numero di pagina accanto alla punta
  var ask = document.getElementById("bk-ask"); // "sposto il segnalibro?"
  var pending = null; // segnalibro in attesa di conferma
  var marks = {};
  try { marks = JSON.parse(window.localStorage.getItem(MARK_KEY)) || {}; } catch (e) { marks = {}; }
  // la lingua del segnalibro è quella scelta nel menu: le varianti (USA/GBR, ESP/LAT, CHN/TWN) sono la stessa lingua
  function markLang() { return (document.documentElement.lang || "en").split("-")[0]; }
  function myMarks() { return marks[markLang()] || (marks[markLang()] = {}); }
  // quelli salvati prima (senza lingua) passano alla lingua di adesso
  Object.keys(marks).forEach(function (book) {
    if (!marks[book].chapter) return;
    myMarks()[book] = marks[book];
    delete marks[book];
    saveMarks();
  });
  var ribbons = window.TFS_RIBBONS(book); // forme, colori, opacità (ribbons.js)
  ribbons.onChange(function () { show(pos); });

  var feathers = window.TFS_FEATHERS(book, { // la piuma sulle righe (feather.js)
    keys: function () { return o.current(); },
    lang: function () { return markLang(); },
    pageOf: function (mark) { return pageOf(mark); },
    start: function (number) { return pages[number - 1][0].at; },
    rows: function (number) { return pages[number - 1].rows; },
    ask: function (then) { // c'è già: la stessa domanda del segnalibro
      if (!ask.showModal) { then(); return; }
      pending = { then: then };
      confirm("bk.featherAsk", "bk.markYes");
    }
  });

  var finish = window.TFS_CHAPTER_END(book); // fine capitolo: mi piace e capitolo successivo (chapter-end.js)
  var openNext = false; // si è passati al capitolo successivo: il libro si apre sul frontespizio

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function mirrored() { return book.classList.contains("is-mirrored"); } // il libro al contrario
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
    var p = el("p", [part.breath && "is-breath", part.first && "is-first", part.rest && "is-rest", part.cut && "is-cut"].filter(Boolean).join(" "), part.text);
    p.lang = lang;
    return p;
  }

  /* La "rilegatura": pagine piene, come in un libro. Un paragrafo può continuare nella pagina dopo, ma non si lascia mai
     una riga da sola in fondo o in cima. A ogni stacco "---" la pagina finisce, con un fregio. */
  function paginate() {
    pages = [];
    endPage = 0;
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

    function prepared(testo) { return words(noRunt(window.TFS_READING.quotes(testo, lang, o.quotes())), lang); }
    function breathes(n) { return (data.respiri || []).indexOf(n) >= 0; }
    // passaggi che non si spezzano ("blocchi": [primo, ultimo] paragrafo): se non stanno in quel che resta, pagina nuova
    function blockFits(from, scene, index) {
      var block = (data.blocchi || []).filter(function (b) { return b[0] === from; })[0];
      if (!block) return true;
      return fits(scene.slice(index, index + block[1] - block[0] + 1).map(function (testo, i) {
        return { breath: breathes(from + i), first: index + i === 0, text: prepared(testo).join("").trim() };
      }));
    }

    // nessun blocco diviso tra due di queste pagine (i ritocchi qui sotto accorciano una pagina e non devono romperne)
    function whole(list) {
      return (data.blocchi || []).every(function (b) {
        return list.filter(function (parts) {
          return parts.some(function (x) { return !x.end && Math.floor(x.at + 1e-9) >= b[0] && Math.floor(x.at + 1e-9) <= b[1]; });
        }).length < 2;
      });
    }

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
        if (page.length && !blockFits(scene.base + index, scene, index)) turn();
        var list = prepared(testo);
        var total = list.length || 1;
        function at() { return scene.base + index + (total - list.length) / total; } // punto del testo da cui parte il pezzo
        var rest = false;
        var breath = breathes(scene.base + index);
        var first = index === 0; // il primo paragrafo del capitolo e di ogni scena non ha il rientro
        function head(k) { return { at: at(), breath: breath && !rest, first: first && !rest, rest: rest, cut: true, text: list.slice(0, k).join("").trim() }; }
        function tail(k) { return { at: at() + k / total, breath: breath && !k && !rest, first: !k && first && !rest, rest: k ? true : rest, text: list.slice(k).join("").trim() }; }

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

    // una scena non finisce con una pagina quasi vuota: se l'ultima ha poche righe, la pagina prima gliene cede qualcuna
    function set(scene, end) {
      if (!scene.length) return;
      var done = lay(scene, end, -1, 0);
      var missing = done.length > 1 ? 5 - filled(done[done.length - 1]) : 0;
      for (var less = missing; missing > 0 && less < missing + 5; less++) {
        var again = lay(scene, end, done.length - 2, less);
        var kept = filled(done[done.length - 2]) - 6; // ma non a costo di lasciarla mezza vuota
        if (again.length === done.length && filled(again[again.length - 1]) >= 5 && filled(again[again.length - 2]) >= kept && whole(again)) { done = again; break; }
      }
      pages = pages.concat(done);
    }

    var scene = [];
    data.testi[lang].forEach(function (testo, n) {
      if (testo !== "---") { if (!scene.length) scene.base = n; scene.push(testo); return; }
      set(scene, true);
      scene = [];
    });
    set(scene, false);
    // dove vanno mi piace e capitolo successivo. Il testo non si tocca: se finisce su una pagina dispari, in quella di
    // fronte; se finisce su una pari, sotto il testo quando sta entro metà pagina, se no da soli nella pagina dopo
    var px = window.TFS_DEVICE.box().w / 1920;
    // il posto che serve sotto il testo si misura sul fine capitolo vero (l'invito è lungo diversamente in ogni lingua)
    var sample = chapterEnd(false);
    inner.textContent = "";
    inner.appendChild(sample);
    var tail = sample.offsetHeight + parseFloat(getComputedStyle(sample).marginTop);
    inner.textContent = "";
    var most = Math.min(room / 2 + 12 * px, room - tail); // metà pagina, e comunque il posto per cuore, invito e pulsante
    endPage = pages.length + pages.length % 2;
    if (pages.length && endPage === pages.length && height(pages[pages.length - 1]) > most) endPage++;
    pages.forEach(function (p) { p.rows = filled(p); }); // per la piuma, una per riga
    book.removeChild(box);
  }

  function last() { return 1 + Math.ceil(Math.max(pages.length, endPage) / 2); } // ultima apertura

  /* ---------- contenuto delle pagine ---------- */

  // i pallini piccoli di ogni pagina numerata: disegni nel riquadro 24×24
  var ICONS = {
    add: '<path d="M12 5v14M5 12h14"/>',
    first: '<path d="M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/>',
    cover: '<path d="M5 5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1-2-2zM5 19a2 2 0 0 1 2-2h12M12 6.500l2.500 3.500-2.500 3.500-2.500-3.500z"/>'
  };
  function dot(className, icon, key) {
    var b = el("button", className);
    b.type = "button";
    b.setAttribute("data-i18n-label", key);
    b.setAttribute("aria-label", tr(key));
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[icon] + "</svg>";
    return b;
  }

  // numero da 1. Dopo l'ultima pagina scritta ce n'è una bianca, se serve a chiudere il foglio: ha numero e pallini anche lei
  function textPage(number) {
    var left = number % 2 === 1;
    var side = left ? " is-left" : " is-right";
    var node = el("div", "bk__page");
    var part = pages[number - 1];
    if (!pages.length) return node;
    var ending = number === endPage; // fine capitolo (paginate decide quale pagina)
    if (part) {
      var lang = textLang();
      var text = el("div", "bk__text");
      text.lang = lang;
      part.forEach(function (p) { text.appendChild(piece(p, lang)); });
      if (ending) text.appendChild(chapterEnd(false));
      node.appendChild(text);
      feathers.render(node, number, left);
    } else if (ending) node.appendChild(chapterEnd(true));
    node.appendChild(el("p", "bk__folio", String(number)));
    // ai lati del numero: verso la costola si torna al frontespizio, verso il bordo alla copertina
    node.appendChild(dot("bk__nav bk__nav--first" + side, "first", "bk.first"));
    node.appendChild(dot("bk__nav bk__nav--cover" + side, "cover", "bk.cover"));
    if (marked() === number) {
      node.appendChild(pageRibbon(number));
      node.appendChild(ribbons.removeButton(left)); // la X alla base
    } else {
      var add = dot("bk__add" + side, "add", "bk.markAdd"); // il "+", in alto verso la costola
      add.setAttribute("data-page", String(number));
      if (myMarks()[o.current()[0]]) add.classList.add("has-mark"); // la nuvoletta Info cambia (info-tips.js)
      node.appendChild(add);
    }
    return node;
  }

  // ID del mi piace: "ch-<libro>-<numero>", accettato dal Worker (LIKE_IDS)
  function chapterEnd(alone) {
    var keys = o.current();
    var order = Object.keys(FILES[keys[0]] || {});
    var at = order.indexOf(keys[1]);
    return finish.build("ch-" + keys[0].split(".")[1] + "-" + (at + 1), order[at + 1] || "", alone);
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
    node.appendChild(window.TFS_HANDLING.tools()); // specchia, sposta, al centro (handling.js)
    return node;
  }

  function leftOf(s) {
    if (s > 1) return textPage(2 * s - 3);
    var node = el("div", "bk__page");
    node.appendChild(el("p", "bk__exlibris", "The Forgotten Shelf"));
    return node;
  }
  function rightOf(s) { return s > 1 ? textPage(2 * s - 2) : frontPage(); }

  // anche sul retro, a libro finito: "prima pagina" verso la costola (lì a destra), "copertina" verso il bordo
  rearBoard.appendChild(dot("bk__nav bk__nav--first", "first", "bk.first"));
  rearBoard.appendChild(dot("bk__nav bk__nav--cover", "cover", "bk.cover"));

  function fill(slot, node) { slot.textContent = ""; slot.appendChild(node); }

  /* ---------- segnalibro ---------- */

  function spreadOf(number) { return Math.floor((number + 1) / 2) + 1; } // apertura in cui sta la pagina
  // la pagina che contiene il punto segnato (con la lingua e la finestra di adesso). `blank`: è la pagina bianca in
  // fondo; se con questa finestra non c'è, vale l'ultima scritta
  function pageOf(mark) {
    if (mark.blank && (pages.length % 2 || endPage > pages.length)) return pages.length + 1;
    for (var n = pages.length - 1; n >= 0; n--) {
      if (pages[n][0] && pages[n][0].at <= mark.at + 1e-6) return n + 1;
    }
    return pages.length ? 1 : 0;
  }

  // la pagina segnata, se è di questo capitolo (0 = nessuna)
  function marked() {
    var keys = o.current(), mark = myMarks()[keys[0]];
    return mark && mark.chapter === keys[1] ? pageOf(mark) : 0;
  }

  // il segnalibro fa parte della pagina, come le scritte: c'è già quando la pagina compare, e gira con lei
  function pageRibbon(number) {
    var b = el("button", "bk__ribbon" + (number % 2 ? " bk__ribbon--left" : ""));
    b.type = "button";
    b.setAttribute("data-i18n-label", "bk.markRemove");
    b.setAttribute("aria-label", tr("bk.markRemove"));
    ribbons.paint(b);
    return b;
  }

  // quando la pagina segnata non è in vista se ne vede solo la punta: a destra se è più avanti, a sinistra se è passata.
  // `open`: le aperture in vista (due mentre un foglio gira)
  function placeMark(open) {
    var keys = o.current();
    var mark = myMarks()[keys[0]];
    var s = open[open.length - 1];
    var seen = false, left = false;
    if (mark && mark.chapter !== keys[1]) {
      var order = Object.keys(FILES[keys[0]] || {});
      left = s > 0 && order.indexOf(mark.chapter) < order.indexOf(keys[1]);
    } else if (mark && s > 0) {
      var number = pageOf(mark);
      if (number) {
        seen = s <= last() && open.indexOf(spreadOf(number)) >= 0;
        left = s > spreadOf(number);
      }
    }
    ribbon.hidden = !mark || seen;
    ribbon.classList.toggle("is-left", left);
    ribbons.stubs(ribbon);
    nameMark(mark);
  }

  // Accanto alla punta: «Pagina 6», o «Capitolo 2, pagina 6» se il segno è in un altro capitolo. Il numero di quelli di
  // un altro capitolo è quello tenuto col segnalibro (i più vecchi non ce l'hanno: si dice solo il capitolo).
  // La scritta sta sempre a 15 px dal punto più largo della punta, a destra (a libro specchiato si vede a sinistra)
  function nameMark(mark) {
    tag.hidden = true;
    if (!mark || ribbon.hidden) return;
    var here = mark.chapter === o.current()[1];
    var number = here ? pageOf(mark) : mark.page;
    if (here && !number) return; // il capitolo non è ancora impaginato
    if (here && mark.page !== number) { mark.page = number; saveMarks(); }
    var text = here ? tr("bk.page") : number ? tr("bk.chapterPage") : tr(mark.chapter);
    tag.textContent = text.replace("{c}", tr(mark.chapter)).replace("{n}", number);
    tag.hidden = false;
    var art = ribbon.querySelector("svg").getBBox(); // in px di progetto: il nastro è largo 20
    var edge = mirrored() ? 20 - art.x : art.x + art.width;
    tag.style.left = ribbon.offsetLeft + (edge + 1) * ribbon.offsetWidth / 20 + "px"; // +1: il filetto
  }

  function saveMarks() {
    try { window.localStorage.setItem(MARK_KEY, JSON.stringify(marks)); } catch (e) { /* ignora */ }
  }

  function goToMark() {
    var mark = myMarks()[o.current()[0]];
    var number = mark ? pageOf(mark) : 0;
    if (number) go(spreadOf(number));
  }

  // il "+" di una pagina
  function placeHere(number, focus) {
    var part = pages[number - 1];
    if (busy) return;
    var keys = o.current();
    var mark = { chapter: keys[1], at: part ? part[0].at : 1e9, page: number };
    if (!part) mark.blank = true;
    pending = { lang: markLang(), book: keys[0], mark: mark };
    if (myMarks()[keys[0]] && ask.showModal) confirm("bk.markAsk", "bk.markYes"); // c'è già altrove: si chiede
    else putMark(focus);
  }

  // la stessa domanda per spostare il segnalibro e per toglierlo: cambiano le parole
  function confirm(question, yes) {
    [[document.getElementById("bk-ask-text"), question], [document.getElementById("bk-ask-yes"), yes]].forEach(function (x) {
      x[0].setAttribute("data-i18n", x[1]);
      x[0].textContent = tr(x[1]);
    });
    ask.setAttribute("data-kind", question); // per il fumetto Info
    ask.returnValue = "";
    ask.showModal();
  }

  function removeMark() {
    delete marks[pending.lang][pending.book];
    saveMarks();
    show(pos);
  }

  // dalla X alla base o dalla punta che sporge
  function askRemove() {
    if (busy) return;
    pending = { lang: markLang(), book: o.current()[0], mark: null };
    if (ask.showModal) confirm("bk.removeAsk", "bk.removeYes");
    else removeMark();
  }

  function putMark(focus) {
    (marks[pending.lang] || (marks[pending.lang] = {}))[pending.book] = pending.mark;
    saveMarks();
    show(pos);
    if (focus) book.querySelector("#bk-left .bk__ribbon, #bk-right .bk__ribbon").focus();
  }

  ask.addEventListener("close", function () {
    if (ask.returnValue !== "yes") return;
    if (pending.then) pending.then();
    else if (pending.mark) putMark(false);
    else removeMark();
  });
  ask.addEventListener("click", function (e) {
    e.stopPropagation();
    if (e.target === ask) ask.close(); // clic fuori dal riquadro: si annulla
  });

  // la punta che sporge quando la pagina è altrove: porta lì
  function useMark(e) {
    e.stopPropagation();
    if (busy || !o.active()) return;
    var keys = o.current();
    var mark = myMarks()[keys[0]];
    if (!mark) return;
    if (mark.chapter !== keys[1]) {
      if (o.closed(mark.chapter)) return; // il segnalibro sta in un capitolo spento per ora
      jump = true;
      o.chapter(mark.chapter);
    } else goToMark();
  }
  ribbon.addEventListener("click", useMark);

  /* ---------- sfogliare ---------- */

  // a giro finito una delle due pagine c'è già (messa sotto il foglio prima di partire): non si ridisegna
  function show(next, keep) {
    pos = next;
    var back = pos > last();
    var open = pos > 0;
    if (open) {
      var s = Math.min(pos, last());
      if (keep !== leftSlot) fill(leftSlot, leftOf(s));
      if (keep !== rightSlot) fill(rightSlot, rightOf(s));
    }
    book.classList.toggle("is-open", open);
    book.classList.toggle("is-back", back);
    placeMark([pos]);
    var s2 = Math.min(pos, last());
    feathers.view(open && !back ? [2 * s2 - 3, 2 * s2 - 2].filter(function (n) { return n > 0 && pages[n - 1]; }) : []);
    buttons.open.tabIndex = open ? -1 : 0;
    buttons.prev.tabIndex = open && !back ? 0 : -1;
    buttons.next.tabIndex = open && !back ? 0 : -1;
    buttons.rear.tabIndex = back ? 0 : -1;
  }

  var STRIPS = 8;   // il foglio è fatto di strisce incernierate, così girando si piega (ognuna è una copia delle due pagine: poche = più fluido)
  var BEND = 55;    // gradi di cui il bordo resta indietro a metà giro
  var SAMPLES = 36;

  // un foglio che gira attorno alla costola: davanti `front`, dietro `behind`. Si muovono solo rotazioni e trasparenze
  // (le fa la scheda grafica, senza ridisegnare le pagine). Il piatto posteriore (`board`) è rigido, la carta si piega
  function sheet(front, behind, board, forward, done) {
    var node = el("div", board ? "bk__turn bk__turn--board" : "bk__turn");
    book.appendChild(node);
    var timing = { duration: TURN_MS, easing: "linear", fill: "both" };
    var anims = [];

    function ease(t) { return 0.5 - 0.5 * Math.cos(Math.PI * t); }
    function frames(fn) {
      var list = [];
      for (var k = 0; k <= SAMPLES; k++) list.push(fn(ease(k / SAMPLES)));
      return list;
    }
    // angolo del foglio al cardine e piega tra una striscia e l'altra: il bordo resta indietro rispetto al verso del giro
    function hinge(e) { return forward ? -180 * e : -180 * (1 - e); }
    function bend(e) { return (forward ? 1 : -1) * BEND * Math.sin(Math.PI * e) / (board ? 1 : STRIPS - 1); }

    function face(page, back) {
      var f = el("div", "bk__face" + (back ? " bk__face--back" : ""));
      var wrap = el("div", "bk__wrap");
      var shades = [el("div", "bk__shade"), el("div", "bk__shade bk__shade--right")];
      wrap.appendChild(page);
      f.appendChild(wrap);
      shades.forEach(function (x) { f.appendChild(x); });
      return { node: f, wrap: wrap, shades: shades };
    }
    function darken(shade, angle) {
      anims.push(shade.animate(frames(function (e) { return { opacity: Math.abs(Math.sin(angle(e) * Math.PI / 180)) }; }), timing));
    }

    if (board) {
      var a = face(front, false), b = face(behind, true);
      node.appendChild(a.node);
      node.appendChild(b.node);
      anims.push(node.animate(frames(function (e) { return { transform: "rotateY(" + hinge(e) + "deg)" }; }), timing));
      a.shades.concat(b.shades).forEach(function (x) { darken(x, hinge); });
    } else {
      // strisce larghe un numero intero di pixel (l'ultima prende il resto), se no a fine giro il testo si sposta di un pixel o due
      var width = node.offsetWidth, w = Math.floor(width / STRIPS), parent = node;
      for (var i = 0; i < STRIPS; i++) {
        (function (i) {
          var strip = el("div", "bk__strip" + (i === STRIPS - 1 ? " bk__strip--edge" : ""));
          strip.style.left = (i ? w : 0) + "px";
          var edge = i === STRIPS - 1, own = edge ? width - i * w : w;
          strip.style.width = own + "px";
          var a = face(front.cloneNode(true), false), b = face(behind.cloneNode(true), true);
          a.wrap.style.width = b.wrap.style.width = width + "px";
          a.wrap.style.left = -i * w + "px";
          b.wrap.style.left = -(width - i * w - own - (edge ? 0 : 1)) + "px"; // il retro si legge dall'altra parte
          strip.appendChild(a.node);
          strip.appendChild(b.node);
          parent.appendChild(strip);
          parent = strip;
          anims.push(strip.animate(frames(function (e) { return { transform: "rotateY(" + (i ? bend(e) : hinge(e)) + "deg)" }; }), timing));
          // l'ombra ai due bordi della striscia, a metà strada con le vicine; sul retro i bordi si scambiano
          var inner = function (e) { return hinge(e) + Math.max(0, i - 0.5) * bend(e); };
          var outer = function (e) { return hinge(e) + Math.min(STRIPS - 1, i + 0.5) * bend(e); };
          darken(a.shades[0], inner);
          darken(a.shades[1], outer);
          darken(b.shades[0], outer);
          darken(b.shades[1], inner);
        })(i);
      }
    }

    busy = true;
    var chapter = loaded;
    turning = anims;
    // si parte quando il foglio è già disegnato, se no i primi istanti saltano
    anims.forEach(function (x) { x.pause(); });
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { anims.forEach(function (x) { if (x.playState === "paused") x.play(); }); });
    });
    anims[0].onfinish = function () {
      busy = false;
      turning = null;
      if (loaded === chapter) done(); // cambiato capitolo a metà giro: non c'è più niente da mostrare
      else book.classList.remove("is-turning-back");
      book.removeChild(node);
      var next = queued;
      queued = null;
      if (next !== null) go(next);
    };
  }

  // l'apertura da cui contare il prossimo passo (anche mentre il foglio gira)
  function aim() { return queued !== null ? queued : busy ? heading : pos; }

  function go(next) {
    if (next < 0 || next > last() + 1) return;
    if (busy) { // clic ravvicinati: il foglio in volo si affretta e il prossimo parte subito dopo
      queued = next;
      (turning || []).forEach(function (x) {
        if (x.updatePlaybackRate) x.updatePlaybackRate(2.5); else x.playbackRate = 2.5; // accelera senza fare uno scatto
      });
      return;
    }
    if (next === pos) return;
    // aprire e chiudere la copertina ha la sua animazione in style.css; dal retro a una pagina lontana si va diretti
    if (!pos || !next || reduceMotion || !book.animate || (pos > last() && next < last())) { show(next); return; }
    var forward = next > pos;
    heading = next;
    var low = Math.min(pos, next); // apertura da cui parte (o a cui torna) il foglio
    var high = Math.max(pos, next);
    var board = high > last() && low === last();
    if (high > last() && !board) { show(next); return; }
    var front = rightOf(low);
    var behind = board ? rearBoard.cloneNode(true) : leftOf(high);
    if (behind.querySelector) Array.prototype.forEach.call(behind.querySelectorAll("button:not(.bk__like):not(.bk__goto):not(.bk__ribbon):not(.bk__knob):not(.bk__add):not(.bk__nav):not(.bk__row), [id]"), function (n) { n.remove(); });

    if (board) {
      // l'ultima pagina gira insieme al piatto posteriore
      if (!forward) show(next);
      book.classList.add("is-turning-back");
      placeMark(forward ? [low, high] : [low]);
      sheet(front, behind, true, forward, function () {
        book.classList.remove("is-turning-back");
        if (forward) show(next); else placeMark([pos]);
      });
    } else {
      if (forward) fill(rightSlot, rightOf(next)); // sotto il foglio c'è già la pagina nuova
      else fill(leftSlot, leftOf(next));
      placeMark(forward ? [low, high] : [high, low]);
      sheet(front, behind, false, forward, function () { show(next, forward ? rightSlot : leftSlot); });
    }
  }

  book.addEventListener("click", function (e) {
    if (!o.active() || e.target.closest(".bk__tools")) return;
    // la X, oppure la parte del nastro che sporge (il resto sta sotto)
    if (e.target.closest(".bk__knob, .bk__ribbon")) { askRemove(); return; }
    var heart = e.target.closest(".bk__like");
    if (heart) { finish.toggle(heart); return; }
    var onward = e.target.closest(".bk__goto");
    if (onward) {
      if (!busy) { openNext = true; o.chapter(onward.getAttribute("data-chapter")); }
      return;
    }
    var row = e.target.closest(".bk__row");
    if (row) { if (!busy) feathers.press(row); return; }
    var dotted = e.target.closest(".bk__add, .bk__nav");
    if (dotted) {
      if (dotted.classList.contains("bk__add")) placeHere(Number(dotted.getAttribute("data-page")), e.detail === 0);
      else go(dotted.classList.contains("bk__nav--first") ? 1 : 0);
      return;
    }
    var forward;
    if (!pos) forward = true;
    else if (pos > last()) forward = false;
    else if (e.detail === 0) forward = e.target === buttons.next; // da tastiera: dice il pulsante
    // la costola: al centro, o dove il libro è stato spostato. Specchiato, si va avanti dalla parte sinistra
    else forward = (e.clientX >= window.innerWidth / 2 + (parseFloat(book.style.getPropertyValue("--bk-dx")) || 0)) !== mirrored();
    go(aim() + (forward ? 1 : -1));
    if (e.detail === 0) { // il fuoco segue il libro
      (pos > last() ? buttons.rear : !pos ? buttons.open : forward ? buttons.next : buttons.prev).focus();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (!o.active() || ask.open || book.classList.contains("is-shaping") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest("input, select, textarea, [role=slider], [role=radiogroup], .lang")) return;
    if (e.key === (mirrored() ? "ArrowLeft" : "ArrowRight")) go(aim() + 1);
    else if (e.key === (mirrored() ? "ArrowRight" : "ArrowLeft")) go(aim() - 1);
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
    if (jump) { jump = false; goToMark(); }
    else if (openNext) show(1);
    openNext = false;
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
    queued = null;
    data = null;
    pages = [];
    show(0);
    finish.load();
    if (!file) return;
    fetch((window.TFS_DIR || "") + file)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (json) {
        if (loaded !== file) return;
        data = json;
        // le misure valgono solo con il carattere già arrivato
        function show() {
          rebuild();
          document.dispatchEvent(new Event("tfs:work-ready")); // link diretto: ora si può mostrare (js/fonts.js)
        }
        fontsReady().then(show, show);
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

  // la grana della pelle e della carta è un disegno che il browser ricalcola ogni volta (e il foglio scatta):
  // si fa una volta sola un'immagine pronta
  (function () {
    var source = getComputedStyle(book).getPropertyValue("--leather").trim().replace(/^url\("/, "").replace(/"\)$/, "");
    if (source.indexOf("data:image/svg") !== 0) return;
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement("canvas");
      canvas.width = canvas.height = 240;
      try {
        canvas.getContext("2d").drawImage(img, 0, 0, 240, 240);
        book.style.setProperty("--leather", 'url("' + canvas.toDataURL("image/png") + '")');
        bakePaper(canvas);
      } catch (e) { /* resta il disegno */ }
    };
    img.src = source;
  })();

  // anche la fusione tra grana e colore della carta si rifarebbe su ogni copia del foglio che gira:
  // si fonde una volta sola, un'immagine per tipo di carta (quella nera non ha grana)
  function bakePaper(grain) {
    var was = book.getAttribute("data-paper");
    ["white", "old"].forEach(function (name) {
      var tile = document.createElement("canvas");
      tile.width = tile.height = 240;
      var pen = tile.getContext("2d");
      book.setAttribute("data-paper", name);
      pen.fillStyle = getComputedStyle(book).getPropertyValue("--paper").trim();
      pen.fillRect(0, 0, 240, 240);
      pen.globalCompositeOperation = "soft-light";
      pen.drawImage(grain, 0, 0);
      book.style.setProperty("--tile-" + name, 'url("' + tile.toDataURL("image/png") + '")');
    });
    if (was) book.setAttribute("data-paper", was); else book.removeAttribute("data-paper");
    book.classList.add("is-baked");
  }

  refresh();

  return { lang: function () { return data ? textLang() : document.documentElement.lang; }, refresh: refresh, close: function () { if (!busy) show(0); } };
};
