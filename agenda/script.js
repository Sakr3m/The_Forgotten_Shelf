/* Logica solo della pagina "Agenda" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Prima il benvenuto: il foglio di oggi al centro e "Clicca per entrare". Il click (o Invio/Spazio) fa svanire
   "Clicca per entrare" e comparire lettore, pallini e barra (prima c'è solo la lingua); il foglio si strappa e compaiono le tre ante
   (ieri, oggi, domani) con i promemoria. */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  // ---------- Dati ----------
  // I promemoria stanno solo nel browser dell'utente (localStorage, chiave STORE_KEY), mai sul sito, come
  // { "v": 1, "items": [ { "id": "...", "text": "...", "date": "AAAA-MM-GG", "time": "HH:MM" oppure "", "done": false } ] }
  var STORE_KEY = "tfs.agenda";
  var memory = null; // se il browser non permette di salvare, si resta in memoria finché la pagina è aperta

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function keyOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dayDiff(a, b) { return Math.round((startOfDay(a) - startOfDay(b)) / 86400000); }
  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }

  function load() {
    try {
      var d = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
      if (d && Array.isArray(d.items)) return d;
    } catch (e) { /* memoria del browser non disponibile o dati illeggibili */ }
    return memory || { v: 1, items: [] };
  }

  function save(d) {
    memory = d;
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) { /* si resta in memoria */ }
  }

  var data = load();

  function itemsOf(d) {
    var k = keyOf(d);
    return data.items.filter(function (it) { return it && it.date === k; });
  }

  // ---------- Testi nella lingua scelta ----------
  function t(key) { return window.TFS_T(key) || ""; }

  function locale() { return document.documentElement.lang || "en-US"; }

  // Caratteri dei giorni e dei mesi in giapponese, cinese e coreano (li scrive Intl): 年月日曜火水木金土星期一二三四五六년월일요화수목금토
  // Stanno qui perché gli strumenti che preparano i font (tools/) leggono anche i .js e li tengono nel sottoinsieme.
  function format(options, d) {
    try {
      return new Intl.DateTimeFormat(locale(), options).format(d);
    } catch (e) {
      return new Intl.DateTimeFormat("en-US", options).format(d);
    }
  }

  // "oggi", "ieri", "domani", "tra 3 giorni", "3 giorni fa"... nella lingua scelta (lo scrive Intl, che conosce anche i plurali)
  function relLabel(d) {
    var n = dayDiff(d, new Date());
    try {
      return new Intl.RelativeTimeFormat(locale(), { numeric: "auto" }).format(n, "day");
    } catch (e) {
      return "";
    }
  }

  // ---------- Le tre ante ----------
  var stage = document.getElementById("ag-stage");

  function makeDoor(role) {
    var el = document.createElement("section");
    el.className = "ag__door " + (role === "center" ? "ag__door--center" : "ag__door--side ag__door--" + role);
    el.innerHTML =
      '<span class="ag__gem ag__gem--tl"></span><span class="ag__gem ag__gem--tr"></span><span class="ag__gem ag__gem--bl"></span><span class="ag__gem ag__gem--br"></span>' +
      '<span class="ag__orn" aria-hidden="true"><i></i><i></i><i></i><b></b><i></i><i></i><i></i></span>' +
      '<p class="ag__lab"></p><div class="ag__hd"><p class="ag__num"></p><div class="ag__hdtxt"><p class="ag__wd"></p><p class="ag__my"></p></div></div>' +
      '<span class="ag__sep" aria-hidden="true"></span><p class="ag__todo"></p>' +
      '<ul class="ag__list"></ul>' +
      (role === "center"
        ? '<button class="ag__today" type="button"></button>' +
          '<form class="ag__add" autocomplete="off"><input class="ag__field" type="text" maxlength="140">' +
          '<input class="ag__at is-empty" type="time"><button type="submit"></button></form>'
        : '<span class="ag__go" aria-hidden="true"></span>');
    stage.insertBefore(el, stage.firstChild);
    return el;
  }

  // l'ordine nel DOM è ieri, oggi, domani (le inserisco davanti alla nota, quindi al contrario)
  var doors = {};
  doors.next = makeDoor("next");
  doors.center = makeDoor("center");
  doors.prev = makeDoor("prev");

  var centerEl = doors.center;
  var input = centerEl.querySelector(".ag__field");
  var timeInput = centerEl.querySelector(".ag__at");
  var addBtn = centerEl.querySelector(".ag__add button");
  var todayBtn = centerEl.querySelector(".ag__today");

  var focusDay = startOfDay(new Date());

  function paintCount(el, d, items) {
    var open = items.filter(function (it) { return !it.done; }).length;
    var c = el.querySelector(".ag__todo");
    var isToday = dayDiff(d, new Date()) === 0;
    if (!items.length) { c.textContent = t(isToday ? "ag.todayNone" : "ag.none"); return; }
    if (!open) { c.textContent = t("ag.allDone"); return; }
    c.innerHTML = t(isToday ? "ag.todayCount" : "ag.count").replace("{n}", '<span class="ag__n">' + open + "</span>");
  }

  function byTime(a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; }

  function paintList(el, d, editable) {
    var items = itemsOf(d);
    var timed = items.filter(function (it) { return it.time; }).sort(byTime);
    var plain = items.filter(function (it) { return !it.time; });
    var ul = el.querySelector(".ag__list");
    var scroll = ul.scrollTop;
    ul.textContent = "";

    function group(label) {
      var g = document.createElement("li");
      g.className = "ag__grp";
      g.textContent = label;
      ul.appendChild(g);
    }

    function row(it) {
      var li = document.createElement("li");
      li.className = "ag__it" + (it.done ? " is-done" : "");
      var chk = document.createElement(editable ? "button" : "span");
      chk.className = "ag__chk";
      if (editable) {
        chk.type = "button";
        chk.setAttribute("aria-label", t(it.done ? "ag.markTodo" : "ag.markDone"));
        chk.setAttribute("data-id", it.id);
      }
      li.appendChild(chk);
      if (it.time) {
        var tm = document.createElement("span");
        tm.className = "ag__tm";
        tm.textContent = it.time;
        li.appendChild(tm);
      }
      var txt = document.createElement("span");
      txt.className = "ag__txt";
      txt.textContent = it.text;
      if (editable) txt.setAttribute("data-id", it.id);
      li.appendChild(txt);
      if (editable) {
        var del = document.createElement("button");
        del.type = "button";
        del.className = "ag__del";
        del.setAttribute("data-del", it.id);
        del.setAttribute("aria-label", t("ag.delete"));
        del.textContent = "×";
        li.appendChild(del);
      }
      ul.appendChild(li);
    }

    // Nell'anta centrale, se ci sono promemoria a orario, due gruppi con il loro titolo; nelle laterali un elenco solo
    var grouped = editable && timed.length > 0;
    if (grouped) group(t("ag.timed"));
    timed.forEach(row);
    if (grouped && plain.length) group(t("ag.allDay"));
    plain.forEach(row);

    if (!items.length && editable) {
      var p = document.createElement("li");
      p.className = "ag__empty";
      p.textContent = t("ag.empty");
      ul.appendChild(p);
    }
    ul.scrollTop = scroll;
    paintCount(el, d, items);
  }

  function paintDoor(el, d, editable) {
    var wd = format({ weekday: "long" }, d);
    el.querySelector(".ag__lab").textContent = relLabel(d);
    el.querySelector(".ag__num").textContent = d.getDate();
    el.querySelector(".ag__wd").textContent = wd;
    el.querySelector(".ag__my").textContent = format({ month: "long", year: "numeric" }, d);
    if (!editable) {
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", wd + " " + d.getDate());
    }
    paintList(el, d, editable);
  }

  function fixTexts() {
    input.placeholder = t("ag.addPlaceholder");
    input.setAttribute("aria-label", t("ag.addPlaceholder"));
    timeInput.title = t("ag.timeLabel");
    timeInput.setAttribute("aria-label", t("ag.timeLabel"));
    addBtn.setAttribute("aria-label", t("ag.add"));
    todayBtn.textContent = t("ag.backToday");
  }

  function render() {
    fixTexts();
    paintDoor(doors.prev, addDays(focusDay, -1), false);
    paintDoor(doors.center, focusDay, true);
    paintDoor(doors.next, addDays(focusDay, 1), false);
    todayBtn.classList.toggle("is-on", dayDiff(focusDay, new Date()) !== 0);
  }

  // ---------- Il foglio di oggi (benvenuto) ----------
  var dayEl = document.getElementById("ag-day");
  var weekdayEl = document.getElementById("ag-weekday");
  var monthEl = document.getElementById("ag-month");
  var countEl = document.getElementById("ag-count");
  var leafEl = document.getElementById("ag-leaf");

  function renderLeaf() {
    var d = new Date();
    dayEl.textContent = d.getDate();
    weekdayEl.textContent = format({ weekday: "long" }, d);
    monthEl.textContent = format({ month: "long", year: "numeric" }, d);
    var n = itemsOf(d).filter(function (it) { return !it.done; }).length;
    if (n > 0) {
      countEl.innerHTML = t("ag.todayCount").replace("{n}", '<span class="ag__n">' + n + "</span>");
    } else {
      countEl.textContent = t("ag.todayNone");
    }
  }

  function renderAll() {
    renderLeaf();
    render();
  }

  renderAll();
  // cambio lingua (lang.js aggiorna l'attributo lang di <html>), ritorno sulla scheda e cambio di giorno a mezzanotte
  new MutationObserver(renderAll).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    data = load();
    renderAll();
  });
  // l'agenda aperta in un'altra scheda: si aggiorna anche questa
  window.addEventListener("storage", function (e) {
    if (e.key !== STORE_KEY) return;
    data = load();
    renderAll();
  });
  (function scheduleMidnight() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    setTimeout(function () { renderAll(); scheduleMidnight(); }, next - now);
  })();

  // ---------- Cambio di giorno ----------
  var busy = false;

  function go(delta) {
    if (busy || !delta) return;
    busy = true;
    stage.style.setProperty("--dir", delta > 0 ? 1 : -1);
    stage.classList.add("is-leaving");
    setTimeout(function () {
      focusDay = addDays(focusDay, delta);
      render();
      stage.classList.remove("is-leaving");
      stage.classList.add("is-snap");
      void stage.offsetWidth; // le ante ripartono dal lato opposto, senza transizione
      stage.classList.remove("is-snap");
      setTimeout(function () { busy = false; }, 240);
    }, reduceMotion ? 0 : 230);
  }

  function sideKey(e, delta) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    go(delta);
  }

  doors.prev.addEventListener("click", function () { go(-1); });
  doors.next.addEventListener("click", function () { go(1); });
  doors.prev.addEventListener("keydown", function (e) { sideKey(e, -1); });
  doors.next.addEventListener("keydown", function (e) { sideKey(e, 1); });
  todayBtn.addEventListener("click", function () { go(dayDiff(new Date(), focusDay)); });

  // ---------- Modifiche ai promemoria (solo anta centrale) ----------
  function find(id) { return data.items.filter(function (it) { return it.id === id; })[0]; }

  centerEl.querySelector(".ag__list").addEventListener("click", function (e) {
    var del = e.target.closest("[data-del]");
    if (del) {
      data.items = data.items.filter(function (it) { return it.id !== del.getAttribute("data-del"); });
      save(data);
      render();
      return;
    }
    var hit = e.target.closest("[data-id]");
    if (!hit) return;
    var it = find(hit.getAttribute("data-id"));
    if (!it) return;
    it.done = !it.done;
    save(data);
    render();
  });

  timeInput.addEventListener("input", function () { timeInput.classList.toggle("is-empty", !timeInput.value); });

  centerEl.querySelector(".ag__add").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    data.items.push({ id: uid(), text: text, date: keyOf(focusDay), time: timeInput.value || "", done: false });
    input.value = "";
    timeInput.value = "";
    timeInput.classList.add("is-empty");
    save(data);
    render();
    var ul = centerEl.querySelector(".ag__list");
    ul.scrollTop = ul.scrollHeight;
  });

  // ---------- Ingresso ----------
  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    // giorno dispari: il foglio scivola verso destra; giorno pari: verso sinistra
    leafEl.classList.add(new Date().getDate() % 2 === 0 ? "tear-left" : "tear-right");
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
  }

  // Vale tutta la pagina (come nella home e in Racconti brevi). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);

  var IGNORE = ".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]";

  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest(IGNORE)) return;
    if (!entered) {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      enter();
      return;
    }
    // dopo l'ingresso le frecce cambiano giorno (non mentre si scrive o si usano lingua e lettore)
    if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "ArrowRight") go(1);
  });
})();
