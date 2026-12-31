/* Logica solo della pagina "Agenda" (controllo dispositivo e titolo della scheda sono in ../js/page.js).
   Prima il benvenuto: il foglio di oggi al centro e "Clicca per entrare". Il click (o Invio) fa svanire
   "Clicca per entrare" e comparire lettore, pallini e barra (prima c'è solo la lingua); il foglio si strappa e compaiono le tre ante
   (ieri, oggi, domani) con i promemoria. */

(function () {
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var cfg = window.TFS_CONFIG;
  var page = document.getElementById("page");
  var S = window.TFS_AG_DATA;

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.style.setProperty("--fade-ms", (reduceMotion ? 0 : cfg.transition.fadeMs) + "ms");

  var STORE_KEY = S.STORE_KEY,
    keyOf = S.keyOf,
    startOfDay = S.startOfDay,
    addDays = S.addDays,
    dayDiff = S.dayDiff,
    uid = S.uid,
    load = S.load,
    save = S.save,
    itemsOf = S.itemsOf,
    dayOf = S.dayOf,
    doneOn = S.doneOn,
    repOn = S.repOn,
    ASPECTS = S.ASPECTS,
    VIEWS = S.VIEWS,
    PARTS = S.PARTS,
    prefs = S.prefs,
    savePrefs = S.savePrefs,
    pick = S.pick;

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
  // L'anta di mezzo è sempre oggi. Quelle laterali partono da ieri e domani: le frecce le spostano di un giorno alla volta
  // verso il passato (a sinistra) o verso il futuro (a destra), e il pulsante accanto le riporta a ieri e domani.
  var stage = document.getElementById("ag-stage");
  var ARROW_RESET = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.6-5.7"/><path d="M4 4v4.5h4.5"/></svg>';

  function makeDoor(role) {
    var side = role !== "center";
    var el = document.createElement("section");
    el.className = "ag__door " + (side ? "ag__door--side ag__door--" + role : "ag__door--center");
    var header =
      '<p class="ag__lab"></p><div class="ag__hd"><p class="ag__num"></p><div class="ag__hdtxt"><p class="ag__wd"></p><p class="ag__my"></p></div></div>';
    el.innerHTML =
      '<span class="ag__gem ag__gem--tl"></span><span class="ag__gem ag__gem--tr"></span><span class="ag__gem ag__gem--bl"></span><span class="ag__gem ag__gem--br"></span>' +
      '<span class="ag__orn" aria-hidden="true"><i></i><i></i><i></i><b></b><i></i><i></i><i></i></span>' +
      (side
        ? '<div class="ag__hdrow"><div class="ag__nav"><button class="ag__arr" type="button"></button>' +
          '<button class="ag__rst" type="button">' + ARROW_RESET + '</button></div><div class="ag__hdcol">' + header + '</div></div>'
        : header) +
      '<span class="ag__sep" aria-hidden="true"></span><p class="ag__todo"></p>' +
      '<ul class="ag__list"></ul>' +
      '<form class="ag__add" autocomplete="off"><span class="ag__fw"><input class="ag__field" type="text" maxlength="140" placeholder=" "><span class="ag__ph" aria-hidden="true"><span class="ag__phi"></span></span></span>' +
      '<button class="ag__go" type="submit"></button>' +
      // orario e fase, facoltativi: la riga compare quando si va a scrivere (edit.js)
      '<div class="ag__more"><input class="ag__at ag__time-in is-empty" type="text" inputmode="none" maxlength="8" autocomplete="off" placeholder="--:--">' +
      PARTS.slice(1).map(function (pt) { return '<button class="ag__pbtn" type="button" data-part="' + pt.id + '" aria-pressed="false"></button>'; }).join("") +
      '</div></form>';
    stage.insertBefore(el, stage.firstChild);
    return el;
  }

  // l'ordine nel DOM è sinistra, oggi, destra (le inserisco davanti alla nota, quindi al contrario)
  var doors = {};
  doors.next = makeDoor("next");
  doors.center = makeDoor("center");
  doors.prev = makeDoor("prev");

  var ROLES = ["prev", "center", "next"];
  var back = 1;    // quanti giorni indietro sta l'anta di sinistra (1 = ieri)
  var ahead = 1;   // quanti giorni avanti sta l'anta di destra (1 = domani)
  var days = {};   // la data mostrata da ogni anta
  var offset = 0;  // in verticale c'è solo l'anta di mezzo, che scorre i giorni (phone.js); sul PC resta su oggi

  function paintCount(el, d, items) {
    var dk = keyOf(d);
    var open = items.filter(function (it) { return !doneOn(it, dk); }).length;
    var c = el.querySelector(".ag__todo");
    var isToday = dayDiff(d, new Date()) === 0;
    if (!items.length) { c.textContent = t(isToday ? "ag.todayNone" : "ag.none"); return; }
    if (!open) { c.textContent = t("ag.allDone"); return; }
    c.innerHTML = t(isToday ? "ag.todayCount" : "ag.count").replace("{n}", '<span class="ag__n">' + open + "</span>");
  }

  function byTime(a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; }

  function paintList(el, d, role) {
    var items = itemsOf(d);
    var ul = el.querySelector(".ag__list");
    var scroll = ul.scrollTop;
    ul.textContent = "";

    function group(label, empty) {
      var g = document.createElement("li");
      g.className = "ag__grp";
      g.textContent = label;
      ul.appendChild(g);
      if (empty) {
        var n = document.createElement("li");
        n.className = "ag__none";
        n.textContent = t("ag.nothing");
        ul.appendChild(n);
      }
    }

    var dk = keyOf(d);
    // "+ orario" o "+ fase": solo dove l'organizzazione lo chiede e il promemoria non ce l'ha
    function plus(it, kind) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ag__plus";
      b.setAttribute(kind === "time" ? "data-tm" : "data-when", it.id);
      if (kind === "part") b.setAttribute("aria-expanded", "false");
      b.textContent = t(kind === "time" ? "ag.addTime" : "ag.addPart");
      return b;
    }
    function row(it) {
      var done = doneOn(it, dk);
      var li = document.createElement("li");
      li.className = "ag__it" + (done ? " is-done" : "");
      var chk = document.createElement("button");
      chk.className = "ag__chk";
      chk.type = "button";
      chk.setAttribute("aria-label", t(done ? "ag.markTodo" : "ag.markDone"));
      chk.setAttribute("data-id", it.id);
      li.appendChild(chk);
      if (prefs.view === "orari" && it.time) {
        var tm = document.createElement("span");
        tm.className = "ag__tm";
        tm.textContent = window.TFS_CLOCK.format(it.time);
        tm.setAttribute("data-t24", it.time);
        tm.setAttribute("data-tm", it.id); // un clic e si corregge sul posto
        tm.setAttribute("role", "button");
        tm.setAttribute("tabindex", "0");
        tm.setAttribute("aria-label", t("ag.editTime") + ": " + window.TFS_CLOCK.format(it.time));
        li.appendChild(tm);
      }
      var txt = document.createElement("span");
      txt.className = "ag__txt";
      txt.textContent = it.text;
      txt.setAttribute("data-id", it.id);
      var missing = prefs.view === "orari" && !it.time ? "time" : prefs.view === "fasce" && !it.part ? "part" : "";
      if (missing) { // il pulsante sta sotto il testo
        var body = document.createElement("span");
        body.className = "ag__body";
        body.appendChild(txt);
        body.appendChild(plus(it, missing));
        li.appendChild(body);
      } else li.appendChild(txt);
      // nella vista a fasi: il pulsante che cambia la fase
      if (prefs.view === "fasce" && it.part) {
        var wh = document.createElement("button");
        wh.type = "button";
        wh.className = "ag__when";
        wh.setAttribute("data-when", it.id);
        wh.setAttribute("aria-label", t("ag.editPart"));
        wh.setAttribute("aria-expanded", "false");
        wh.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17.5h17M7 17.5a5 5 0 0 1 10 0M12 5.5v3M5.5 9.5l2 2M18.5 9.5l-2 2"/></svg>';
        li.appendChild(wh);
      }
      // "Sposta al giorno dopo": solo per quelli non fatti e che non si ripetono
      if (!done && (!it.rep || it.until === it.date)) {
        var mv = document.createElement("button");
        mv.type = "button";
        mv.className = "ag__mv";
        mv.setAttribute("data-move", it.id);
        mv.setAttribute("aria-label", t("ag.move"));
        mv.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h11M10 7l5 5-5 5M20 5v14"/></svg>';
        li.appendChild(mv);
      }
      // frecce della ripetizione: accese = si ripete ogni giorno da questo in poi
      var on = repOn(it, dk);
      var rep = document.createElement("button");
      rep.type = "button";
      rep.className = "ag__rep" + (on ? " is-on" : "");
      rep.setAttribute("data-rep", it.id);
      rep.setAttribute("aria-pressed", on ? "true" : "false");
      rep.setAttribute("aria-label", t("ag.repeat"));
      rep.setAttribute("aria-expanded", "false");
      if (on && it.every > 1) rep.textContent = it.every;
      li.appendChild(rep);
      var del = document.createElement("button");
      del.type = "button";
      del.className = "ag__del";
      del.setAttribute("data-del", it.id);
      del.setAttribute("aria-label", t("ag.delete"));
      del.innerHTML = '<svg class="x-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>';
      li.appendChild(del);
      ul.appendChild(li);
    }

    if (prefs.view === "orari") {
      // con orari: prima quelli a orario (in ordine), poi quelli senza
      var timed = items.filter(function (it) { return it.time; }).sort(byTime);
      var plain = items.filter(function (it) { return !it.time; });
      if (timed.length) group(t("ag.timed"));
      timed.forEach(row);
      if (plain.length) group(t("ag.noTime"));
      plain.forEach(row);
    } else if (prefs.view === "obiettivi") {
      // solo obiettivi: solo il testo, nell'ordine in cui li scrivi
      items.forEach(row);
    } else {
      // mattina, pomeriggio, sera, poi quelli senza fase; l'orario qui non si vede.
      // Nell'anta di oggi si vedono sempre le tre fasi, nelle laterali solo quelle con qualcosa
      PARTS.slice(1).concat(PARTS[0]).forEach(function (pt) {
        var g = items.filter(function (it) { return (it.part || "") === pt.id; }).sort(byTime);
        if (!g.length && (role !== "center" || !pt.id)) return;
        group(t(pt.key), !g.length);
        g.forEach(row);
      });
    }

    if (!items.length && role === "center" && prefs.view !== "fasce") {
      var p = document.createElement("li");
      p.className = "ag__empty";
      p.textContent = t("ag.empty");
      ul.appendChild(p);
    }
    ul.scrollTop = scroll;
    paintCount(el, d, items);
  }

  function paintDoor(role) {
    var el = doors[role], d = days[role];
    el.querySelector(".ag__lab").textContent = relLabel(d);
    el.querySelector(".ag__num").textContent = d.getDate();
    el.querySelector(".ag__wd").textContent = format({ weekday: "long" }, d);
    el.querySelector(".ag__my").textContent = format({ month: "long", year: "numeric" }, d);
    paintList(el, d, role);
  }

  function fixTexts() {
    ROLES.forEach(function (role) {
      var el = doors[role];
      var inp = el.querySelector(".ag__field");
      el.querySelector(".ag__phi").textContent = t("ag.addPlaceholder"); // la scritta vera è sovrapposta al campo: sta al centro e, se è lunga, scorre al passaggio del mouse
      inp.setAttribute("aria-label", t("ag.addPlaceholder"));
      var at = el.querySelector(".ag__at");
      at.title = t("ag.timeLabel");
      at.setAttribute("aria-label", t("ag.timeLabel"));
      PARTS.slice(1).forEach(function (pt) {
        el.querySelector('.ag__pbtn[data-part="' + pt.id + '"]').textContent = t(pt.key);
      });
      el.querySelector(".ag__go").setAttribute("aria-label", t("ag.add"));
    });
    doors.prev.querySelector(".ag__arr").setAttribute("aria-label", t("ag.earlier"));
    doors.next.querySelector(".ag__arr").setAttribute("aria-label", t("ag.later"));
    var rp = doors.prev.querySelector(".ag__rst");
    var rn = doors.next.querySelector(".ag__rst");
    rp.setAttribute("aria-label", t("ag.resetPrev")); rp.title = t("ag.resetPrev");
    rn.setAttribute("aria-label", t("ag.resetNext")); rn.title = t("ag.resetNext");
  }

  // ---------- Opzioni ai lati (aspetto a sinistra, organizzazione a destra) ----------
  var aspectPals = [].slice.call(document.querySelectorAll(".ag__pal[data-aspect]"));
  var viewPals = [].slice.call(document.querySelectorAll(".ag__pal[data-view]"));
  var aspectName = document.getElementById("ag-aspect-name");
  var viewName = document.getElementById("ag-view-name");
  var zoomBox = document.getElementById("ag-zoom");
  var zoom = null; // zoom.js, avviato qui sotto
  var lookName = document.getElementById("ag-look-name");
  function zoomText(value) { return "\u00d7" + Number(value).toLocaleString(document.documentElement.lang || "en"); }

  function paintOptions() {
    var asp = pick(ASPECTS, prefs.aspect), vw = pick(VIEWS, prefs.view);
    stage.setAttribute("data-aspect", asp.id);
    stage.setAttribute("data-view", vw.id);
    if (page.classList.contains("is-zoomed")) zoom.fitZoom(); // cambiando stile le ante cambiano altezza
    if (asp.theme) document.body.setAttribute("data-theme", asp.theme);
    else document.body.removeAttribute("data-theme");
    aspectName.textContent = t(asp.key);
    viewName.textContent = t(vw.key);
    aspectPals.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-aspect") === asp.id ? "true" : "false"); });
    viewPals.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-view") === vw.id ? "true" : "false"); });
    // personalizzazione: grandezza del testo e lati
    stage.style.setProperty("--ag-zoom", prefs.zoom === "1.33" ? "calc(4 / 3)" : prefs.zoom); // 4/3 esatto: 20 px
    page.classList.toggle("is-flipped", prefs.flip);
    Array.prototype.forEach.call(zoomBox.querySelectorAll(".ag__size"), function (b) {
      var z = b.getAttribute("data-zoom");
      b.setAttribute("aria-label", zoomText(z));
      b.setAttribute("aria-checked", z === prefs.zoom ? "true" : "false");
    });
    var fanBtn = zoomBox.querySelector(".ag__fan");
    fanBtn.textContent = "A";
    fanBtn.setAttribute("data-zoom", prefs.zoom);
    zoom.zBtn.setAttribute("aria-pressed", prefs.zm ? "true" : "false");
    zoom.zBtn.setAttribute("aria-label", t(prefs.zm ? "ag.zoomOn" : "ag.zoomOff"));
    zoom.zName.textContent = t(prefs.zm ? "ag.zoomOn" : "ag.zoomOff");
    paintLookName();
  }
  // come in Racconti brevi: a riposo la grandezza del testo; dove andrà la colonna si legge solo sulla freccia
  var sideBtn = document.getElementById("ag-side");
  var lateBtn = document.getElementById("ag-late-btn");
  function paintLookName() {
    lookName.textContent = sideBtn.matches(":hover, :focus-visible")
      ? t(prefs.flip ? "ag.styleToLeft" : "ag.styleToRight")
      : lateBtn.matches(":hover, :focus-visible") ? t("ag.late")
      : t(prefs.zoom === "1" ? "rb.fontSmall" : "rb.fontBig");
  }
  ["pointerenter", "pointerleave", "focus", "blur"].forEach(function (type) {
    [sideBtn, lateBtn].forEach(function (b) { b.addEventListener(type, function () { window.setTimeout(paintLookName, 0); }); });
  });

  aspectPals.forEach(function (b) {
    b.addEventListener("click", function () {
      prefs.aspect = b.getAttribute("data-aspect");
      savePrefs();
      paintOptions();
    });
  });

  viewPals.forEach(function (b) {
    b.addEventListener("click", function () {
      prefs.view = b.getAttribute("data-view");
      savePrefs();
      paintOptions();
      render();
    });
  });

  function render() {
    var today = startOfDay(new Date());
    days = { prev: addDays(today, -back), center: addDays(today, offset), next: addDays(today, ahead) };
    fixTexts();
    paintOptions();
    ROLES.forEach(paintDoor);
    doors.prev.querySelector(".ag__rst").disabled = back === 1;
    doors.next.querySelector(".ag__rst").disabled = ahead === 1;
    ROLES.forEach(updateAdd);
    window.requestAnimationFrame(measurePh);
    tell("ag:render");
  }
  function tell(name) { window.dispatchEvent(new CustomEvent(name)); } // per carry.js

  // "Aggiungi un promemoria": se non sta nella riga resta a sinistra e scorre solo quando ci passa il mouse
  function measurePh() {
    ROLES.forEach(function (role) {
      var ph = doors[role].querySelector(".ag__ph"), inner = ph.firstChild;
      var over = inner.offsetWidth - ph.clientWidth;
      ph.classList.toggle("is-long", over > 1);
      ph.style.setProperty("--sh", over > 1 ? -Math.ceil(over) + "px" : "0px");
      ph.style.setProperty("--dur", Math.max(1, Math.ceil(over) / 40) + "s");
    });
  }
  window.addEventListener("resize", measurePh);
  stage.addEventListener("transitionend", function (e) { if (e.propertyName === "grid-template-columns") measurePh(); }); // le ante cambiano larghezza
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measurePh);

  // il + resta spento finché non c'è il testo (orario e fase sono facoltativi)
  function updateAdd(role) {
    var el = doors[role];
    var ok = el.querySelector(".ag__field").value.trim() !== "";
    el.querySelector(".ag__go").disabled = !ok;
    return ok;
  }

  zoom = window.TFS_AG_ZOOM({ page: page, stage: stage, reduceMotion: reduceMotion, t: t, paintOptions: paintOptions, zoomBox: zoomBox });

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
    var n = itemsOf(d).filter(function (it) { return !doneOn(it, keyOf(d)); }).length;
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
    S.data = load();
    renderAll();
  });
  // l'agenda aperta in un'altra scheda: si aggiorna anche questa
  window.addEventListener("storage", function (e) {
    if (e.key !== STORE_KEY) return;
    S.data = load();
    renderAll();
  });
  (function scheduleMidnight() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    setTimeout(function () { renderAll(); scheduleMidnight(); }, next - now);
  })();

  // ---------- Frecce e ripristino delle ante laterali ----------
  function swap(role) {
    var el = doors[role];
    el.classList.remove("is-swap");
    void el.offsetWidth; // fa ripartire la dissolvenza
    el.classList.add("is-swap");
  }

  function shift(role, n) {
    if (role === "prev") back = Math.max(1, back + n);
    else ahead = Math.max(1, ahead + n);
    render();
    swap(role);
  }

  doors.prev.querySelector(".ag__arr").addEventListener("click", function () { shift("prev", 1); });
  doors.next.querySelector(".ag__arr").addEventListener("click", function () { shift("next", 1); });
  doors.prev.querySelector(".ag__rst").addEventListener("click", function () { shift("prev", 1 - back); });
  doors.next.querySelector(".ag__rst").addEventListener("click", function () { shift("next", 1 - ahead); });

  var edit = window.TFS_AG_EDIT({ stage: stage, doors: doors, ROLES: ROLES, days: function () { return days; }, t: t, render: render, updateAdd: updateAdd });

  // quello che serve a file.js (salva e ricarica) e a carry.js (task saltate)
  window.TFS_AGENDA = {
    items: function () { return S.data.items; },
    confirm: edit.confirm,
    replace: function (items) {
      S.data = { v: 1, items: S.unify(items) };
      save(S.data);
      renderAll();
    },
    prefs: prefs, savePrefs: savePrefs, paintOptions: paintOptions,
    save: function () { save(S.data); renderAll(); },
    keyOf: keyOf, dayOf: dayOf, format: format, uid: uid,
    today: function () { return doors.center; },
    // versione verticale
    enter: function () { enter(); },
    offset: function () { return offset; },
    go: function (n) { offset = n ? offset + n : 0; render(); swap("center"); } // 0: torna a oggi
  };

  // ---------- Ingresso ----------
  var entered = false;

  function enter() {
    if (entered) return;
    entered = true;
    // giorno dispari: il foglio scivola verso destra; giorno pari: verso sinistra
    leafEl.classList.add(new Date().getDate() % 2 === 0 ? "tear-left" : "tear-right");
    page.classList.add("is-entered");
    document.body.classList.add("is-entered");
    // il foglio caduto resta spostato in basso: tolto, la pagina non può più scorrere sotto il bordo
    leafEl.addEventListener("animationend", function () { leafEl.hidden = true; });
  }

  // Vale tutta la pagina (come nella home e in Racconti brevi). Lingua, lettore, pallini e barra stanno fuori da #page.
  page.addEventListener("click", enter);

  var IGNORE = ".lang, .music, .round-link, .wall, button, a, input, select, textarea, [role=slider]";

  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest(IGNORE)) return;
    if (entered) return;
    if (e.key !== "Enter") return;
    e.preventDefault();
    enter();
  });
})();
