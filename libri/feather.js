/* La piuma: su ogni riga del racconto, nel margine esterno della pagina, si può lasciare un richiamo a dove si è
   arrivati. Col mouse sul margine la riga si sottolinea a tratti; premendo, dal bordo esce una piumina. Si salva nel
   browser (una per pagina, per libro e per lingua) e, quando si torna su quella pagina, si vede un momento e poi se ne va.
   `o`: keys() libro e capitolo, lang(), pageOf(punto), start(numero) punto da cui parte la pagina, rows(numero) righe. */
window.TFS_FEATHERS = function (book, o) {
  var KEY = "tfs.bk.feather"; // { "it": { "menu.keeper": [ { chapter, at, row } ] } }
  var STAY = 2500;            // quanto resta in vista quando si ritorna
  var LIFT = 600;             // e quanto ci mette ad andarsene (come in feather.css)
  var all = {};
  var seen = {};              // le pagine in vista adesso
  var timers = {};
  try { all = JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { all = {}; }

  var ART = '<svg viewBox="0 0 60 16" aria-hidden="true">' +
    '<path class="bk__vane" d="M15 10C22 3 39 0 59 2L52 5.500L56 6C54 8 52 9 49 9.500L51 11C44 15 27 15 15 10Z"/>' +
    '<path class="bk__quill" d="M1 11.500C18 11 36 8.500 55 3.500M28 9.500l6-4M37 8.500l6-4M30 10l7 2.500"/></svg>';

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function list() {
    var mine = all[o.lang()] || (all[o.lang()] = {}), name = o.keys()[0];
    return mine[name] || (mine[name] = []);
  }
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* ignora */ }
  }
  function id(number) { return o.keys().join("|") + "|" + number; }
  // la piuma di una pagina, se c'è
  function find(number) {
    var chapter = o.keys()[1];
    return list().filter(function (f) { return f.chapter === chapter && o.pageOf(f) === number; })[0];
  }
  function drop(number) {
    var found = find(number), items = list();
    if (found) items.splice(items.indexOf(found), 1);
    window.clearTimeout(timers[id(number)]);
    save();
  }
  function rowsOf(number) {
    return book.querySelectorAll('#bk-left .bk__row[data-page="' + number + '"], #bk-right .bk__row[data-page="' + number + '"]');
  }

  // le righe premibili di una pagina (reader.js)
  function render(node, number, left) {
    var found = find(number), count = o.rows(number);
    var box = document.createElement("div");
    box.className = "bk__rows " + (left ? "is-left" : "is-right");
    for (var row = 0; row < count; row++) {
      var b = document.createElement("button");
      b.type = "button";
      b.tabIndex = -1;
      b.className = "bk__row" + (found && Math.min(found.row, count - 1) === row ? " is-set" : "");
      b.setAttribute("data-page", String(number));
      b.setAttribute("data-row", String(row));
      b.setAttribute("data-i18n-label", "bk.feather");
      b.setAttribute("aria-label", tr("bk.feather"));
      b.innerHTML = ART;
      box.appendChild(b);
    }
    node.appendChild(box);
  }

  // premuta una riga: ci va la piuma; premuta quella che ce l'ha, si leva
  function press(button) {
    var number = Number(button.getAttribute("data-page"));
    var remove = button.classList.contains("is-set");
    drop(number);
    if (!remove) {
      list().push({ chapter: o.keys()[1], at: o.start(number), row: Number(button.getAttribute("data-row")) });
      save();
    }
    Array.prototype.forEach.call(rowsOf(number), function (b) {
      b.classList.remove("is-set", "is-new", "is-lifting");
    });
    if (!remove) button.classList.add("is-set", "is-new");
  }

  function lift(number) {
    var key = id(number);
    timers[key] = window.setTimeout(function () {
      if (!seen[key]) return; // si è già voltato pagina: resta per la prossima volta
      Array.prototype.forEach.call(rowsOf(number), function (b) {
        if (b.classList.contains("is-set")) b.classList.add("is-lifting");
      });
      timers[key] = window.setTimeout(function () {
        if (id(number) !== key) return; // cambiato capitolo
        drop(number);
        Array.prototype.forEach.call(rowsOf(number), function (b) { b.classList.remove("is-set", "is-lifting"); });
      }, LIFT);
    }, STAY);
  }

  // le pagine in vista, a ogni ridisegno: chi arriva adesso e ha già la piuma la perde dopo un momento
  function view(numbers) {
    var now = {};
    numbers.forEach(function (number) {
      var key = id(number);
      now[key] = true;
      if (!seen[key] && find(number)) {
        window.clearTimeout(timers[key]);
        lift(number);
      }
    });
    seen = now;
  }

  return { render: render, press: press, view: view };
};
