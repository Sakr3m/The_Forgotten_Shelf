/* Agenda: salva i promemoria in un file e li ricarica. Il file resta sul dispositivo di chi usa il sito. */
(function () {
  if (window.TFS_DEVICE.isMobile && !window.TFS_DEVICE.isPhone) return; // PC e versione verticale (phone.js)

  var A = window.TFS_AGENDA;
  function el(id) { return document.getElementById(id); }
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  var file = el("ag-file"), name = el("ag-file-name");

  // sotto i pallini il nome di quello su cui si passa; "File non valido" resta finché non si passa su un altro
  [el("ag-export"), el("ag-import")].forEach(function (b) {
    function show() { name.textContent = b.getAttribute("aria-label") || ""; }
    function hide() { if (name.textContent === b.getAttribute("aria-label")) name.textContent = ""; }
    b.addEventListener("mouseenter", show);
    b.addEventListener("focus", show);
    b.addEventListener("mouseleave", hide);
    b.addEventListener("blur", hide);
  });

  el("ag-export").addEventListener("click", function () {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "tfs-agenda", v: 1, items: A.items() })], { type: "application/json" }));
    a.download = "agenda.json";
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  // Un file scelto dal visitatore si ricostruisce campo per campo: passa solo quello che ha la forma giusta
  var DAY = /^\d{4}-\d{2}-\d{2}$/;
  function check(d) {
    if (!d || d.app !== "tfs-agenda" || !Array.isArray(d.items) || d.items.length > 20000) throw new Error("file");
    return d.items.map(function (it) {
      if (!it || !/^[a-z0-9]+$/.test(it.id) || typeof it.text !== "string" || !it.text.trim() || !DAY.test(it.date)) throw new Error("file");
      var out = {
        id: it.id,
        text: it.text.slice(0, 500),
        date: it.date,
        time: /^\d{2}:\d{2}$/.test(it.time) ? it.time : "",
        part: ["m", "p", "s"].indexOf(it.part) >= 0 ? it.part : "",
        done: it.done === true
      };
      if (["obiettivi", "orari", "fasce"].indexOf(it.view) >= 0) out.view = it.view;
      if (/^[a-z0-9]+$/.test(it.g)) out.g = it.g;
      if (it.rep === true) {
        out.rep = true;
        if ([2, 3, 4, 5, 6, 7].indexOf(it.every) >= 0) out.every = it.every;
        out.until = DAY.test(it.until) ? it.until : null;
        out.dd = {};
        Object.keys(it.dd || {}).forEach(function (k) { if (DAY.test(k) && it.dd[k] === true) out.dd[k] = true; });
      }
      return out;
    });
  }

  el("ag-import").addEventListener("click", function () { file.value = ""; file.click(); });
  file.addEventListener("change", function () {
    var f = file.files[0];
    if (!f) return;
    function bad() { name.textContent = t("mm.badFile"); }
    if (f.size > 5 * 1024 * 1024) return bad();
    f.text().then(function (s) {
      var items = check(JSON.parse(s));
      name.textContent = "";
      if (!A.items().length) return A.replace(items); // agenda vuota: non c'è niente da perdere
      A.confirm({ question: t("ag.importAsk"), note: t("ag.importNote"), yesText: t("ag.importYes"), yes: function () { A.replace(items); } }, el("ag-import"));
    }).catch(bad);
  });
})();
