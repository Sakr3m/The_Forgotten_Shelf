/* Agenda: modificare i promemoria (aggiungere, spuntare, correggere, spostare, ripetere, eliminare con conferma).
   La avvia script.js passando quello che serve (A). */

window.TFS_AG_EDIT = function (A) {
  var S = window.TFS_AG_DATA;
  var keyOf = S.keyOf,
    addDays = S.addDays,
    uid = S.uid,
    save = S.save,
    dayOf = S.dayOf,
    doneOn = S.doneOn,
    repOn = S.repOn,
    PARTS = S.PARTS,
    prefs = S.prefs,
    stage = A.stage,
    doors = A.doors,
    ROLES = A.ROLES,
    t = A.t,
    render = A.render,
    updateAdd = A.updateAdd;

  // ---------- Modifiche ai promemoria (in tutte e tre le ante) ----------
  function find(id) { return S.data.items.filter(function (it) { return it.id === id; })[0]; }

  // Conferma (eliminare un promemoria, caricare un file): domanda, di che cosa si tratta, e due pulsanti
  var ask = document.getElementById("ag-ask");
  var askItem = document.getElementById("ag-ask-item");
  var askNo = document.getElementById("ag-ask-no");
  var askYes = document.getElementById("ag-ask-yes");
  var askDo = null, askFrom = null;
  function askConfirm(o, from) {
    askDo = o.yes;
    askFrom = from;
    document.getElementById("ag-ask-q").textContent = o.question;
    askItem.textContent = o.item || "";
    askItem.hidden = !o.item;
    document.getElementById("ag-ask-note").textContent = o.note || "";
    askNo.textContent = t("ag.delNo");
    askYes.textContent = o.yesText;
    ask.hidden = false;
    askNo.focus(); // il tasto sicuro è quello selezionato
  }
  function askDelete(id, from) {
    var it = find(id);
    if (!it) return;
    askConfirm({
      question: t("ag.delAsk"), item: it.text, note: it.rep ? t("ag.delRepNote") : "", yesText: t("ag.delYes"),
      yes: function () {
        S.data.items = S.data.items.filter(function (x) { return x.id !== id; });
        save(S.data);
        render();
      }
    }, from);
  }
  function closeAsk() {
    ask.hidden = true;
    askDo = null;
    if (askFrom && document.body.contains(askFrom)) askFrom.focus();
    askFrom = null;
  }
  askNo.addEventListener("click", closeAsk);
  askYes.addEventListener("click", function () {
    var go = askDo;
    closeAsk();
    if (go) go();
  });
  ask.addEventListener("click", function (e) { if (e.target === ask) closeAsk(); });
  document.addEventListener("keydown", function (e) { if (!ask.hidden && e.key === "Escape") closeAsk(); });

  // ---------- Modificare un promemoria: clic sul testo, si scrive sul posto ----------
  // Invio o clic altrove salvano, Esc annulla; se si svuota tutto resta il testo di prima. Non si ridisegna la lista,
  // così il clic che chiude la modifica (su una casella, una X...) arriva comunque a destinazione.
  function editText(el) {
    if (el.isContentEditable) return;
    var id = el.getAttribute("data-id"), before = el.textContent, cancelled = false;
    try { el.contentEditable = "plaintext-only"; } catch (err) { el.contentEditable = "true"; }
    el.focus();
    var range = document.createRange(), sel = window.getSelection();
    range.selectNodeContents(el);
    range.collapse(false); // il cursore parte in fondo al testo
    sel.removeAllRanges();
    sel.addRange(range);

    function keys(e) {
      e.stopPropagation(); // Esc e Invio qui valgono solo per la modifica
      if (e.isComposing) return; // Invio che conferma i caratteri in giapponese, cinese, coreano
      if (e.key !== "Enter" && e.key !== "Escape") return;
      e.preventDefault();
      cancelled = e.key === "Escape";
      el.blur();
    }
    function done() {
      el.removeEventListener("keydown", keys);
      el.removeEventListener("blur", done);
      el.removeAttribute("contenteditable");
      var it = find(id);
      var text = el.textContent.replace(/\s+/g, " ").trim();
      if (cancelled || !text || !it) { el.textContent = before; return; }
      it.text = text;
      save(S.data);
      // un promemoria ripetuto compare in più ante: il testo nuovo va in tutte
      Array.prototype.forEach.call(stage.querySelectorAll(".ag__txt"), function (other) {
        var o = find(other.getAttribute("data-id"));
        if (o === it) other.textContent = text;
      });
    }
    el.addEventListener("keydown", keys);
    el.addEventListener("blur", done);
  }

  // ---------- Correggere orario e fase: il promemoria va subito al suo nuovo posto ----------
  var pressing = false; // il clic che chiude la modifica deve arrivare a destinazione prima che la lista si ridisegni
  document.addEventListener("pointerdown", function () { pressing = true; }, true);
  ["pointerup", "pointercancel"].forEach(function (type) { document.addEventListener(type, function () { pressing = false; }, true); });
  function afterPress(fn) {
    if (!pressing) { fn(); return; }
    document.addEventListener("pointerup", function () { window.setTimeout(fn, 0); }, { once: true });
  }

  // ridisegna e mette in vista (con un breve lampo) il promemoria spostato
  function moved(id, role) {
    render();
    var chk = doors[role].querySelector('.ag__chk[data-id="' + id + '"]');
    if (!chk) return;
    var li = chk.parentNode, ul = li.parentNode;
    li.classList.add("is-moved");
    var a = li.getBoundingClientRect(), b = ul.getBoundingClientRect();
    if (a.top < b.top) ul.scrollTop -= b.top - a.top;
    else if (a.bottom > b.bottom) ul.scrollTop += a.bottom - b.bottom;
  }

  function editTime(el, role) {
    var id = el.getAttribute("data-tm"), it = find(id);
    if (!it) return;
    var inp = document.createElement("input");
    inp.className = "ag__tmin";
    window.TFS_CLOCK.dress(inp);
    window.TFS_CLOCK.set(inp, it.time);
    inp.setAttribute("aria-label", t("ag.editTime"));
    el.parentNode.replaceChild(inp, el);
    inp.focus();
    var cancelled = false;
    inp.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key !== "Enter" && e.key !== "Escape") return;
      e.preventDefault();
      cancelled = e.key === "Escape";
      inp.blur();
    });
    inp.addEventListener("blur", function () {
      var value = window.TFS_CLOCK.get(inp);
      if (cancelled || !value || value === it.time) { // niente di nuovo: torna la scritta, senza ridisegnare
        if (inp.parentNode) inp.parentNode.replaceChild(el, inp);
        return;
      }
      it.time = value;
      save(S.data);
      afterPress(function () { moved(id, role); });
    });
  }

  function closePick() {
    Array.prototype.forEach.call(stage.querySelectorAll(".ag__pick"), function (p) { p.parentNode.removeChild(p); });
    Array.prototype.forEach.call(stage.querySelectorAll(".ag__when, .ag__rep, .ag__plus[aria-expanded]"), function (b) { b.setAttribute("aria-expanded", "false"); });
  }
  // il riquadro delle scelte va sotto la riga del promemoria, e si mette in vista
  function openPick(btn, box) {
    btn.setAttribute("aria-expanded", "true");
    var row = btn.closest(".ag__it");
    row.parentNode.insertBefore(box, row.nextSibling);
    var a = box.getBoundingClientRect(), b = row.parentNode.getBoundingClientRect();
    if (a.bottom > b.bottom) row.parentNode.scrollTop += a.bottom - b.bottom;
  }
  // ogni quanti giorni: da 1 a 7, oppure mai (in file da 4)
  function toggleEvery(btn, k) {
    var open = btn.getAttribute("aria-expanded") === "true";
    closePick();
    var it = find(btn.getAttribute("data-rep"));
    if (open || !it) return;
    var li = document.createElement("li"), title = document.createElement("p"), cur = repOn(it, k) ? it.every || 1 : 0;
    li.className = "ag__pick ag__every";
    title.textContent = t("ag.every");
    li.appendChild(title);
    [1, 2, 3, 4, 5, 6, 7, 0].forEach(function (n) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-every", n);
      b.setAttribute("data-for", it.id);
      b.setAttribute("aria-pressed", cur === n ? "true" : "false");
      b.textContent = n || t("ag.never");
      li.appendChild(b);
    });
    openPick(btn, li);
  }
  function setEvery(it, n, k) {
    if (!n) { // mai più: questo è l'ultimo giorno
      if (repOn(it, k)) it.until = k;
      return;
    }
    if (it.rep && k > it.date && n !== (it.every || 1)) { // cambia il passo da qui in avanti: i giorni prima restano com'erano
      var next = JSON.parse(JSON.stringify(it));
      next.id = uid();
      next.date = k;
      it.until = keyOf(addDays(dayOf(k), -1));
      S.data.items.splice(S.data.items.indexOf(it) + 1, 0, next);
      it = next;
    } else if (!it.rep) {
      it.dd = {};
      if (it.done) it.dd[it.date] = true;
    }
    it.rep = true;
    it.until = null;
    if (n > 1) it.every = n; else delete it.every;
  }
  function togglePick(btn) {
    var open = btn.getAttribute("aria-expanded") === "true";
    closePick();
    var it = find(btn.getAttribute("data-when"));
    if (open || !it) return;
    var li = document.createElement("li");
    li.className = "ag__pick";
    PARTS.slice(1).forEach(function (pt) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-set", pt.id);
      b.setAttribute("data-for", it.id);
      b.setAttribute("aria-pressed", it.part === pt.id ? "true" : "false");
      b.textContent = t(pt.key);
      li.appendChild(b);
    });
    openPick(btn, li);
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".ag__when, .ag__rep, .ag__pick, .ag__plus")) closePick();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePick(); });

  ROLES.forEach(function (role) {
    var el = doors[role];
    var input = el.querySelector(".ag__field");
    var timeInput = el.querySelector(".ag__at");
    var form = el.querySelector(".ag__add");
    var partBtns = Array.prototype.slice.call(form.querySelectorAll(".ag__pbtn"));
    var part = ""; // la fase scelta per quello che si sta scrivendo

    function pickPart(id) {
      part = id;
      partBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-part") === id ? "true" : "false"); });
    }
    partBtns.forEach(function (b) {
      b.addEventListener("mousedown", function (e) { e.preventDefault(); }); // il cursore resta dov'era
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-part");
        pickPart(part === id ? "" : id);
      });
    });
    // orario e fase compaiono andando a scrivere, e restano finché c'è qualcosa di non aggiunto
    form.addEventListener("focusin", function () { form.classList.add("is-open"); });
    form.addEventListener("focusout", function (e) {
      if (form.contains(e.relatedTarget) || input.value.trim() || timeInput.value || part) return;
      form.classList.remove("is-open");
    });

    el.querySelector(".ag__list").addEventListener("click", function (e) {
      var del = e.target.closest("[data-del]");
      if (del) {
        askDelete(del.getAttribute("data-del"), del);
        return;
      }
      var k = keyOf(A.days()[role]);
      var mv = e.target.closest("[data-move]");
      if (mv) { // al giorno dopo quello in cui sta
        var m = find(mv.getAttribute("data-move"));
        if (!m) return;
        var to = keyOf(addDays(A.days()[role], 1));
        m.date = to;
        m.done = false;
        delete m.rep;
        delete m.every;
        delete m.until;
        delete m.dd;
        save(S.data);
        render();
        return;
      }
      var rp = e.target.closest("[data-rep]");
      if (rp) { toggleEvery(rp, k); return; }
      var ev = e.target.closest("[data-every]");
      if (ev) {
        var r = find(ev.getAttribute("data-for"));
        if (!r) return;
        e.stopPropagation();
        setEvery(r, +ev.getAttribute("data-every"), k);
        save(S.data);
        render();
        return;
      }
      var tm = e.target.closest("[data-tm]");
      if (tm) { editTime(tm, role); return; }
      var wh = e.target.closest("[data-when]");
      if (wh) { togglePick(wh); return; }
      var set = e.target.closest("[data-set]");
      if (set) {
        var p = find(set.getAttribute("data-for"));
        if (!p) return;
        e.stopPropagation();
        if (p.part === set.getAttribute("data-set")) { closePick(); return; }
        p.part = set.getAttribute("data-set");
        save(S.data);
        moved(p.id, role);
        return;
      }
      var txt = e.target.closest(".ag__txt");
      if (txt) { editText(txt); return; }
      var hit = e.target.closest(".ag__chk");
      if (!hit) return;
      var it = find(hit.getAttribute("data-id"));
      if (!it) return;
      var done = !doneOn(it, k);
      if (it.rep) {
        it.dd = it.dd || {};
        if (done) it.dd[k] = true; else delete it.dd[k];
      } else it.done = done;
      save(S.data);
      render();
    });

    el.querySelector(".ag__list").addEventListener("keydown", function (e) {
      var tm = e.target.closest("[data-tm]");
      if (!tm || e.key !== "Enter") return;
      e.preventDefault();
      editTime(tm, role);
    });

    timeInput.addEventListener("input", function () { timeInput.classList.toggle("is-empty", !timeInput.value); updateAdd(role); });
    timeInput.addEventListener("change", function () { updateAdd(role); });
    input.addEventListener("input", function () { updateAdd(role); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text || !updateAdd(role)) return;
      S.data.items.push({
        id: uid(),
        text: text,
        date: keyOf(A.days()[role]),
        time: window.TFS_CLOCK.get(timeInput),
        part: part,
        done: false
      });
      input.value = "";
      timeInput.value = "";
      timeInput.classList.add("is-empty");
      pickPart("");
      save(S.data);
      render();
      var ul = el.querySelector(".ag__list");
      ul.scrollTop = ul.scrollHeight;
    });
  });

  return { confirm: askConfirm };
};
