/* Agenda: portare nell'organizzazione scelta i promemoria di oggi scritti in un'altra, e recuperare quelli saltati nei giorni passati.
   I dati e il disegno delle ante stanno in script.js (window.TFS_AGENDA). */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var A = window.TFS_AGENDA;
  var page = document.getElementById("page");
  function el(id) { return document.getElementById(id); }
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function todayKey() { return A.keyOf(new Date()); }
  function node(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(cls, text, fn) {
    var b = node("button", cls, text);
    if (text === null) cross(b);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }

  // la crocetta è un disegno: il carattere "×" non sta mai al centro del pallino
  function cross(b) { b.innerHTML = '<svg class="x-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg>'; return b; }

  // ---------- La finestra ----------
  var win = el("ag-win"), title = el("ag-win-title"), note = el("ag-win-note"), list = el("ag-win-list"), btns = el("ag-win-btns");
  var back = null; // chi aveva il fuoco prima

  function openWin(o) {
    if (win.hidden) back = document.activeElement;
    title.textContent = o.title;
    note.textContent = o.note || "";
    list.textContent = "";
    btns.textContent = "";
    win.hidden = false;
  }
  function closeWin() {
    if (win.hidden) return;
    window.TFS_CLOCK.close();
    win.hidden = true;
    if (back && back.isConnected) back.focus({ preventScroll: true });
    back = null;
  }
  win.addEventListener("click", function (e) { if (e.target === win) closeWin(); });
  document.addEventListener("keydown", function (e) {
    if (!win.hidden && e.key === "Escape" && el("ag-ask").hidden) closeWin();
  }, true); // prima della conferma: se è aperta lei, Esc chiude solo quella

  // il campo che serve nell'organizzazione di adesso: l'orario, la fase oppure niente
  function fieldFor(it) {
    var view = A.prefs.view, f = null;
    if (view === "orari") {
      f = window.TFS_CLOCK.dress(node("input", "ag__w-time"));
      window.TFS_CLOCK.set(f, it.time);
      f.setAttribute("aria-label", t("ag.timeLabel"));
    } else if (view === "fasce") {
      f = node("select", "ag__w-part");
      [["m", "ag.part.m"], ["p", "ag.part.p"], ["s", "ag.part.e"]].forEach(function (p) {
        var o = node("option", "", t(p[1]));
        o.value = p[0];
        f.appendChild(o);
      });
      f.value = A.partOf(it) || "m";
      f.setAttribute("aria-label", t("ag.partLabel"));
    }
    return f;
  }
  // un orario vale solo se è scritto per intero
  function filled(f) { return f.tagName === "SELECT" ? !!f.value : !!window.TFS_CLOCK.get(f); }
  // porta il promemoria nell'organizzazione di adesso: se la sua copia c'è già si aggiorna, altrimenti si crea (l'originale resta dov'è)
  function bring(it, field) {
    var view = A.prefs.view;
    var copy = A.family(it).filter(function (x) { return A.viewOf(x) === view; })[0];
    if (!copy) {
      copy = { id: A.uid(), g: it.g || it.id, view: view, text: it.text, date: it.date, time: "", part: "", done: it.done };
      it.g = copy.g;
      A.items().push(copy);
    }
    if (field && view === "orari") { copy.time = window.TFS_CLOCK.get(field); copy.part = ""; }
    if (field && view === "fasce") copy.part = field.value;
  }
  function answered(it) {
    it.seen = it.seen || {};
    it.seen[A.prefs.view] = todayKey();
  }

  // ---------- Promemoria di oggi scritti in un'altra organizzazione ----------
  function foreign() {
    var view = A.prefs.view, day = todayKey(), got = {};
    return A.items().filter(function (it) {
      var g = it.g || it.id;
      if (it.date !== day || it.rep || it.done || A.viewOf(it) === view || got[g]) return false;
      if (it.seen && it.seen[view] === day) return false;
      if (A.family(it).some(function (x) { return A.viewOf(x) === view; })) return false;
      return (got[g] = true);
    });
  }
  function check() {
    if (!page.classList.contains("is-entered") || !win.hidden || !el("ag-ask").hidden) return;
    var found = foreign();
    if (!found.length) return;
    openWin({ title: t("ag.carryAsk").replace("{n}", found.length), note: t("ag.carryNote") });
    var no = button("ag__askbtn", t("ag.no"), function () {
      found.forEach(answered);
      closeWin();
      A.save();
    });
    var yes = button("ag__askbtn ag__askbtn--yes", t("ag.yes"), function () {
      if (A.prefs.view !== "obiettivi") return settle(found);
      found.forEach(function (it) { answered(it); bring(it); }); // solo obiettivi: non c'è niente da impostare
      closeWin();
      A.save();
    });
    no.setAttribute("data-w", "no");
    yes.setAttribute("data-w", "yes");
    btns.appendChild(no);
    btns.appendChild(yes);
    no.focus();
  }
  // con orario o per fasi: uno per uno, con la X per lasciare fuori quelli che non si vogliono
  function settle(found) {
    openWin({ title: t("ag.carryTitle"), note: t("ag.carryNote") });
    var ok;
    var rows = found.map(function (it) {
      var row = { it: it, field: fieldFor(it), out: false };
      var li = node("li", "ag__w-row");
      li.appendChild(node("span", "ag__w-text", it.text));
      li.appendChild(row.field);
      var skip = button("ag__w-btn ag__w-skip", null, function () {
        row.out = !row.out;
        li.classList.toggle("is-out", row.out);
        row.field.disabled = row.out;
        skip.setAttribute("aria-pressed", row.out ? "true" : "false");
        ready();
      });
      skip.setAttribute("aria-label", t("ag.carrySkip"));
      skip.setAttribute("aria-pressed", "false");
      li.appendChild(skip);
      row.field.addEventListener("input", ready);
      list.appendChild(li);
      return row;
    });
    function ready() { ok.disabled = rows.some(function (r) { return !r.out && !filled(r.field); }); }
    btns.appendChild(button("ag__askbtn", t("ag.delNo"), closeWin)).setAttribute("data-w", "cancel");
    ok = btns.appendChild(button("ag__askbtn ag__askbtn--yes", t("ag.import"), function () {
      rows.forEach(function (r) {
        answered(r.it);
        if (!r.out) bring(r.it, r.field);
      });
      closeWin();
      A.save();
    }));
    ok.setAttribute("data-w", "import");
    ready();
    var first = list.querySelector("input, select");
    if (first) first.focus();
  }

  // ---------- Task saltate ----------
  // quelle non fatte dei giorni passati, di qualunque organizzazione, una volta sola (quelle che si ripetono no)
  function missed() {
    var day = todayKey(), got = {};
    return A.items().filter(function (it) {
      var g = it.g || it.id;
      if (it.date >= day || it.rep || got[g]) return false;
      // già fatta in un'altra organizzazione, o diventata una che si ripete: non è saltata
      if (A.family(it).some(function (x) { return x.done || x.rep; })) return false;
      return (got[g] = true);
    }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }
  function showMissed() {
    var found = missed();
    openWin({ title: t("ag.late"), note: found.length ? "" : t("ag.lateNone") });
    found.forEach(function (it) {
      var li = node("li", "ag__w-row ag__w-row--late");
      var head = li.appendChild(node("div", "ag__w-head"));
      head.appendChild(node("span", "ag__w-text", it.text));
      head.appendChild(node("span", "ag__w-date", A.format({ weekday: "short", day: "numeric", month: "short" }, A.dayOf(it.date))));
      var tools = li.appendChild(node("div", "ag__w-tools"));
      var day = node("input", "ag__w-day");
      day.type = "date";
      day.min = day.value = todayKey();
      day.setAttribute("aria-label", t("ag.lateDay"));
      tools.appendChild(day);
      var same = A.family(it).filter(function (x) { return A.viewOf(x) === A.prefs.view; })[0];
      var field = fieldFor(same || it);
      if (field) tools.appendChild(field);
      var move = button("ag__w-btn ag__w-move", t("ag.lateMove"), function () {
        var to = day.value;
        if (!to || to < todayKey()) return;
        A.family(it).forEach(function (x) { x.date = to; x.done = false; });
        bring(it, field); // arriva sempre nell'organizzazione che si sta guardando
        A.save();
        showMissed();
      });
      tools.appendChild(move);
      var ready = function () { move.disabled = !day.value || day.value < todayKey() || !!(field && !filled(field)); };
      day.addEventListener("input", ready);
      if (field) field.addEventListener("input", ready);
      ready();
      var del = button("ag__w-btn ag__w-del", null, function () {
        A.confirm({ question: t("ag.delAsk"), item: it.text, yesText: t("ag.delYes"), yes: function () {
          var all = A.family(it), items = A.items();
          all.forEach(function (x) { items.splice(items.indexOf(x), 1); });
          A.save();
          showMissed();
        } }, del);
      });
      del.setAttribute("aria-label", t("ag.delete"));
      tools.appendChild(del);
      list.appendChild(li);
    });
    var close = btns.appendChild(button("ag__askbtn", t("ag.close"), closeWin));
    close.setAttribute("data-w", "close");
    close.focus();
  }

  // il pulsante in un angolo di Oggi, con quante ce ne sono
  var lost = button("ag__lost", undefined, showMissed);
  lost.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 3.5V8h4.5M12 8v4.5l3 2"/></svg><span></span>';
  function paintLost() {
    var on = A.prefs.late, door = A.today();
    if (!on) { if (lost.parentNode) lost.parentNode.removeChild(lost); return; }
    if (lost.parentNode !== door) door.appendChild(lost);
    lost.setAttribute("data-side", on);
    lost.setAttribute("aria-label", t("ag.late"));
    var n = missed().length;
    lost.lastChild.textContent = n || "";
    lost.lastChild.hidden = !n;
  }

  // ---------- L'interruttore in Personalizzazione ----------
  var wrap = el("ag-late"), head = el("ag-late-btn"), petals = wrap.querySelectorAll(".ag__corner");
  function paintSwitch() {
    head.setAttribute("aria-pressed", A.prefs.late ? "true" : "false");
    Array.prototype.forEach.call(petals, function (p) { p.setAttribute("aria-checked", p.getAttribute("data-late") === A.prefs.late ? "true" : "false"); });
  }
  function fan(open) {
    wrap.classList.toggle("is-open", open);
    head.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) window.TFS_VEIL.open(head, { keep: [wrap], close: function () { fan(false); } });
    else window.TFS_VEIL.close(head);
  }
  function set(side) {
    A.prefs.late = side;
    A.savePrefs();
    paintSwitch();
    paintLost();
  }
  head.setAttribute("aria-expanded", "false");
  head.addEventListener("click", function () {
    if (wrap.classList.contains("is-open")) return fan(false);
    if (A.prefs.late) return set(""); // acceso: un clic lo spegne
    fan(true);
  });
  Array.prototype.forEach.call(petals, function (p) {
    p.addEventListener("click", function () {
      set(p.getAttribute("data-late"));
      head.focus({ preventScroll: true });
      fan(false);
    });
  });

  window.addEventListener("ag:render", function () { paintSwitch(); paintLost(); });
  window.addEventListener("ag:view", check);
  // all'ingresso si aspetta che le ante siano comparse
  window.addEventListener("ag:enter", function () { window.setTimeout(check, 2000); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) window.setTimeout(check, 0); });
  new MutationObserver(closeWin).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  paintSwitch();
  paintLost();
})();
