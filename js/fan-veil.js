/* Ventagli: finché uno è aperto, il resto della sua colonna si scurisce e non risponde.
   Il filtro è lo stesso velo nero della Modalità zoom dell'Agenda (resta il 6% della luce, niente sfocatura), steso però sui
   singoli pezzi della colonna: così il pallino e il suo ventaglio restano fuori senza giochi di livelli.
   Si esce scegliendo, ripremendo il pallino, cliccando altrove (i pezzi scuri valgono come nero) o con Esc.
   TFS_VEIL.open(pallino, { keep: [cosa resta acceso], close: funzione, clear: [alto, basso] }) / TFS_VEIL.close(pallino) per chi ha il suo ventaglio;
   TFS_VEIL.fan(contenitore) per i ventagli che si aprono solo con la classe is-open (grandezza del testo, pagine, numero). */

(function () {
  "use strict";

  var MS = 250, DIM = "brightness(0.25)";
  var COLUMN = ".rb__opts, .tv__opts, .ag__opts, .bk__opts, .bk__ui, .cm__opts, .mg__opts, .ie__opts, .im__opts, .im__col, .cm__col";
  var cur = null; // il velo steso: { head, keep, close, parts }
  var held = false, waiting = []; // tasto del mouse premuto: i pezzi tornano attivi solo al rilascio

  // la colonna del pallino; al banco del generatore è fatta di più binari dallo stesso lato
  function columns(head) {
    var rail = head.closest(".mg__rail");
    if (rail) return Array.prototype.slice.call(document.querySelectorAll(rail.classList.contains("mg__rail--right") ? ".mg__rail--right" : ".mg__rail--left"));
    var one = head.closest(COLUMN);
    return one ? [one] : [];
  }

  // si scurisce ciò che si vede (pulsanti, scritte, righe, riquadri). Un contenitore che non disegna niente non si tocca:
  // il filtro sposterebbe i suoi figli a posizione fissa, quindi si scende dentro
  function paints(el) {
    if (!el.firstElementChild || /^(button|a|input|select|textarea|label|p|h[1-6]|svg|canvas|img)$/i.test(el.tagName)) return true;
    var s = window.getComputedStyle(el);
    return s.backgroundImage !== "none" || s.backgroundColor !== "rgba(0, 0, 0, 0)" || parseFloat(s.borderTopWidth) > 0 || parseFloat(s.borderLeftWidth) > 0;
  }
  function collect(el, keep, out) {
    Array.prototype.forEach.call(el.children, function (child) {
      if (keep.some(function (k) { return k.contains(child); })) return;
      if (!keep.some(function (k) { return child.contains(k); }) && paints(child)) out.push(child);
      else collect(child, keep, out);
    });
  }

  function dim(el) {
    var from = window.getComputedStyle(el).filter;
    if (el.tfsVeil) el.tfsVeil.cancel(); // stava ancora schiarendo: si riparte da dove si trova
    var base = window.getComputedStyle(el).filter;
    var a = { filter: from }, z = { filter: (base === "none" ? "" : base + " ") + DIM };
    var box = cur.clear && el.getBoundingClientRect(); // sotto i pallini liberi (clear: [alto, basso]) sparisce del tutto
    if (box && box.height && box.bottom > cur.clear[0] && box.top < cur.clear[1]) { a.opacity = window.getComputedStyle(el).opacity; z.opacity = 0; }
    el.tfsVeil = el.animate([a, z], { duration: MS, easing: "ease", fill: "forwards" });
    el.tfsInert = el.tfsInert === undefined ? el.inert : el.tfsInert;
    el.inert = true;
  }
  function wake(el) {
    if (el.tfsInert === undefined || (cur && cur.parts.indexOf(el) >= 0)) return;
    el.inert = el.tfsInert;
    delete el.tfsInert;
  }
  function light(el) {
    var a = el.tfsVeil;
    if (held) waiting.push(el);
    else wake(el);
    if (!a) return;
    a.reverse();
    a.onfinish = function () { a.cancel(); if (el.tfsVeil === a) el.tfsVeil = null; };
  }

  function close(head) {
    if (!cur || (head && cur.head !== head)) return;
    var was = cur;
    cur = null;
    if (was.name) was.name.stop();
    was.parts.forEach(light);
  }

  /* Nome dell'opzione: a ventaglio aperto la riga sotto i pallini resta accesa e dice il petalo indicato (mouse o
     tastiera), a riposo quello scelto. Chi gestisce la riga può riscriverla: si tiene il suo testo e lo si rimette alla chiusura */
  var LINE = ".rb__opt-value, .tv__opt-value, .ag__opt-value, .bk__opt-value";
  var ZOOM_KEYS = { "1": "rb.fontSmall", "1.33": "rb.fontMid", "1.67": "rb.fontBig" };
  function namer(head) {
    var wrap = head.parentNode, group = wrap.querySelector(":scope > [role=radiogroup]"), line = null;
    if (!group) return null;
    for (var n = wrap; n && !line && !n.matches(COLUMN); n = n.parentNode) {
      for (var next = n.nextElementSibling; next && !line; next = next.nextElementSibling) if (next.matches(LINE)) line = next;
    }
    if (!line) return null;
    var petals = Array.prototype.slice.call(group.querySelectorAll("[role=radio]"));
    function nameOf(petal) {
      var zoom = petal.getAttribute("data-zoom");
      if (!zoom) return petal.getAttribute("aria-label") || "";
      // con due sole grandezze (Agenda) la seconda è quella grande
      var key = petals.length === 2 && zoom === "1.33" ? "rb.fontBig" : ZOOM_KEYS[zoom];
      return window.TFS_T(key) || "";
    }
    var own = line.textContent, shown = "";
    function write(petal) {
      petal = petal || group.querySelector('[aria-checked="true"]');
      shown = petal ? nameOf(petal) : own;
      if (line.textContent !== shown) line.textContent = shown;
    }
    var watch = new MutationObserver(function () {
      if (line.textContent === shown) return;
      own = line.textContent;
      line.textContent = shown;
    });
    function point(e) { write(e.target.closest("[role=radio]")); }
    function leave() { write(null); }
    write(null);
    watch.observe(line, { childList: true, characterData: true, subtree: true });
    group.addEventListener("pointerover", point);
    group.addEventListener("pointerout", leave);
    group.addEventListener("focusin", point);
    return {
      line: line,
      stop: function () {
        watch.disconnect();
        group.removeEventListener("pointerover", point);
        group.removeEventListener("pointerout", leave);
        group.removeEventListener("focusin", point);
        line.textContent = own;
      }
    };
  }

  /* Nei tool la riga dei nomi la scrive già la pagina (anche passando sui petali): basta che non finisca sotto il velo */
  var BENCH_LINE = ".mg__cap, .mg__value, .im__name, .im__value, .cm__name, .cm__value, .ie__value";
  function benchLine(head) {
    for (var n = head; n && !n.matches(COLUMN + ", .mg__rail"); n = n.parentNode) {
      for (var next = n.nextElementSibling; next; next = next.nextElementSibling) if (next.matches(BENCH_LINE)) return next;
    }
    return null;
  }

  // chiude il ventaglio aperto passando da chi lo gestisce, così fa anche la sua animazione
  function dismiss() {
    var was = cur;
    if (!was) return;
    was.close();
    close(was.head);
  }

  function open(head, o) {
    if (cur && cur.head === head) return;
    dismiss();
    var keep = [head].concat(o.keep || []), parts = [];
    var name = namer(head), line = name ? name.line : benchLine(head);
    var lit = line ? keep.concat(line) : keep; // la riga del nome resta accesa
    columns(head).forEach(function (col) { collect(col, lit, parts); });
    cur = { head: head, keep: keep, close: o.close, parts: parts, name: name, clear: o.clear };
    parts.forEach(dim);
  }

  document.addEventListener("pointerdown", function (e) {
    held = true;
    if (cur && !cur.keep.some(function (k) { return k.contains(e.target); })) dismiss();
  }, true);
  ["pointerup", "pointercancel"].forEach(function (type) {
    window.addEventListener(type, function () {
      held = false;
      window.setTimeout(function () { waiting.splice(0).forEach(wake); }, 0);
    }, true);
  });
  document.addEventListener("keydown", function (e) {
    if (!cur) return;
    if (e.key === "Escape") {
      // Esc chiude solo il ventaglio: non deve arrivare anche a chi sta sotto (es. le opzioni del segnalibro)
      var head = cur.head;
      e.preventDefault();
      e.stopPropagation();
      dismiss();
      head.focus({ preventScroll: true });
      return;
    }
    // una scorciatoia può aver tolto il pallino dallo schermo (altro strumento): il velo non deve restare
    window.setTimeout(function () { if (cur && !cur.head.getClientRects().length) dismiss(); }, 0);
  }, true);
  window.addEventListener("resize", dismiss);

  // il punto dello schermo è su un pezzo scuro? (js/info.js: lì nessun fumetto). Ciò che sta acceso e ci passa sopra non conta
  function covers(x, y) {
    if (!cur) return false;
    var top = document.elementFromPoint(x, y);
    if (cur.keep.some(function (k) { return k.contains(top); })) return false;
    return cur.parts.some(function (el) {
      var r = el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  }

  function fan(wrap) {
    var head = wrap.firstElementChild;
    function set(v) {
      wrap.classList.toggle("is-open", v);
      head.setAttribute("aria-expanded", String(v));
      if (v) open(head, { keep: [wrap], close: function () { set(false); } });
      else close(head);
    }
    head.setAttribute("aria-expanded", "false");
    head.addEventListener("click", function () { set(!wrap.classList.contains("is-open")); });
    wrap.addEventListener("click", function (e) {
      var petal = e.target.closest('[role="radio"]');
      if (!petal) return;
      if (petal.contains(document.activeElement)) head.focus({ preventScroll: true });
      set(false);
    });
  }

  window.TFS_VEIL = { open: open, close: close, covers: covers, fan: fan };
  Array.prototype.forEach.call(document.querySelectorAll("#rb-zoom, #tv-zoom, #ag-zoom, #bk-paper, #bk-pn"), fan);
})();
