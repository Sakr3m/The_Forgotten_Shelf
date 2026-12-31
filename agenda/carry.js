/* Agenda: recuperare le cose non fatte dei giorni passati.
   I dati e il disegno delle ante stanno in script.js (window.TFS_AGENDA). */
(function () {
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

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

  // il campo che serve nell'organizzazione di adesso: l'orario, la fase oppure niente (tutti e due facoltativi)
  function fieldFor(it) {
    var view = A.prefs.view, f = null;
    if (view === "orari") {
      f = window.TFS_CLOCK.dress(node("input", "ag__w-time"));
      window.TFS_CLOCK.set(f, it.time);
      f.setAttribute("aria-label", t("ag.timeLabel"));
    } else if (view === "fasce") {
      f = node("select", "ag__w-part");
      [["", "ag.noPart"], ["m", "ag.part.m"], ["p", "ag.part.p"], ["s", "ag.part.e"]].forEach(function (p) {
        var o = node("option", "", t(p[1]));
        o.value = p[0];
        f.appendChild(o);
      });
      f.value = it.part || "";
      f.setAttribute("aria-label", t("ag.partLabel"));
    }
    return f;
  }
  // scrive nel promemoria quello che si è scelto; un orario scritto a metà non cancella quello di prima
  function take(it, field) {
    if (!field) return;
    if (field.tagName === "SELECT") { it.part = field.value; return; }
    var value = window.TFS_CLOCK.get(field);
    if (value || !field.value.trim()) it.time = value;
  }

  // ---------- Task saltate ----------
  // quelle non fatte dei giorni passati (quelle che si ripetono no)
  function missed() {
    var day = todayKey();
    return A.items().filter(function (it) { return it.date < day && !it.rep && !it.done; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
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
      var field = fieldFor(it);
      if (field) tools.appendChild(field);
      var move = button("ag__w-btn ag__w-move", t("ag.lateMove"), function () {
        var to = day.value;
        if (!to || to < todayKey()) return;
        it.date = to;
        it.done = false;
        take(it, field);
        A.save();
        showMissed();
      });
      tools.appendChild(move);
      var ready = function () { move.disabled = !day.value || day.value < todayKey(); };
      day.addEventListener("input", ready);
      ready();
      var del = button("ag__w-btn ag__w-del", null, function () {
        A.confirm({ question: t("ag.delAsk"), item: it.text, yesText: t("ag.delYes"), yes: function () {
          var items = A.items();
          items.splice(items.indexOf(it), 1);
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
  // in verticale c'è sempre, in alto a destra: spento finché non c'è niente di saltato
  var phone = document.documentElement.classList.contains("is-phone");
  function paintLost() {
    var on = phone ? "right" : A.prefs.late, door = A.today();
    if (!on) { if (lost.parentNode) lost.parentNode.removeChild(lost); return; }
    if (lost.parentNode !== door) door.appendChild(lost);
    lost.setAttribute("data-side", on);
    lost.setAttribute("aria-label", t("ag.late"));
    var n = missed().length;
    lost.lastChild.textContent = n || "";
    lost.lastChild.hidden = !n;
    lost.disabled = phone && !n;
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
  new MutationObserver(closeWin).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  paintSwitch();
  paintLost();
})();
