/* Impaginatore Manga: panoramica delle tavole (si riordinano trascinandole) e anteprima da sfogliare come un libro. */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var M = window.TFS_MANGA, ED = window.TFS_MANGA_ED, V = window.TFS_MANGA_VIEW;
  var box = document.getElementById("im-book"), list = document.getElementById("im-thumbs"), title = document.getElementById("im-book-title");
  var prev = document.getElementById("im-book-prev"), next = document.getElementById("im-book-next");
  var reading = false, at = 0;
  function t(key) { return (window.TFS_T && window.TFS_T(key)) || key; }

  function sheet(n, height) {
    var p = ED.project(), pg = p.pages[n], c = document.createElement("canvas");
    var unit = window.TFS_DEVICE.box().w / 1920, dpr = Math.min(window.TFS_DEVICE.isTablet ? 1.5 : 2, window.devicePixelRatio || 1);
    var h = height * unit, k = h / M.H;
    c.style.width = M.width(pg) * k + "px";
    c.style.height = h + "px";
    c.width = Math.round(M.width(pg) * k * dpr);
    c.height = Math.round(h * dpr);
    function draw() {
      var g = c.getContext("2d");
      g.setTransform(c.width / M.width(pg), 0, 0, c.height / M.H, 0, 0);
      M.gaps(p.gx === undefined ? 16 : p.gx, p.gy === undefined ? 16 : p.gy);
      M.page(g, pg, { images: ED.images, bw: p.bw, layers: p.layers });
    }
    draw();
    var wait = window.TFS_MANGA_FONTS.load(pg.balloons);
    if (wait) wait.then(draw);
    return c;
  }

  // le coppie di pagine come nel libro stampato: la prima da sola, poi a due a due; le doppie da sole
  function spreads() {
    var out = [], pages = ED.project().pages, i = 0;
    while (i < pages.length) {
      if (i === 0 || pages[i].wide || !pages[i + 1] || pages[i + 1].wide) { out.push([i]); i++; }
      else { out.push([i, i + 1]); i += 2; }
    }
    return out;
  }

  function show() {
    var p = ED.project();
    list.textContent = "";
    list.classList.toggle("is-reading", reading);
    title.textContent = t(reading ? "mm.preview" : "mm.overview");
    prev.hidden = next.hidden = !reading;
    if (reading) {
      var all = spreads();
      at = Math.max(0, Math.min(all.length - 1, at));
      var pair = p.rtl ? all[at].slice().reverse() : all[at];
      pair.forEach(function (n) { list.appendChild(sheet(n, 600)); });
      // col verso giapponese si va avanti verso sinistra
      (p.rtl ? next : prev).disabled = at === 0;
      (p.rtl ? prev : next).disabled = at === all.length - 1;
      return;
    }
    prev.disabled = next.disabled = false;
    var order = p.pages.map(function (pg, n) { return n; });
    if (p.rtl) list.style.direction = "rtl"; else list.style.direction = "";
    order.forEach(function (n) {
      var b = list.appendChild(document.createElement("button"));
      b.type = "button";
      b.className = "im__thumb";
      b.draggable = true;
      b.setAttribute("aria-current", n === p.page);
      b.appendChild(sheet(n, 225));
      b.appendChild(document.createElement("span")).textContent = n + 1;
      b.addEventListener("click", function () { go(n); close(); });
      b.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", n); });
      b.addEventListener("dragover", function (e) { e.preventDefault(); });
      b.addEventListener("drop", function (e) {
        e.preventDefault();
        var from = +e.dataTransfer.getData("text/plain");
        if (from === n || !p.pages[from]) return;
        ED.run({ op: "move", from: from, to: n });
        ED.changed();
        show();
      });
    });
  }
  function go(n) {
    ED.project().page = n;
    V.reset();
    ED.changed();
  }
  function close() { box.hidden = true; list.textContent = ""; list.style.direction = ""; }

  document.getElementById("im-overview").addEventListener("click", function () {
    if (!ED.project()) return;
    reading = false;
    box.hidden = false;
    show();
  });
  document.getElementById("im-preview").addEventListener("click", function () {
    if (!ED.project()) return;
    reading = true;
    at = 0;
    spreads().forEach(function (s, i) { if (s.indexOf(ED.project().page) >= 0) at = i; });
    list.style.direction = "";
    box.hidden = false;
    show();
  });
  function turn(d) { at += ED.project().rtl ? -d : d; show(); }
  prev.addEventListener("click", function () { turn(-1); });
  next.addEventListener("click", function () { turn(1); });
  document.getElementById("im-book-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (box.hidden) return;
    if (e.key === "Escape") { e.stopImmediatePropagation(); close(); }
    if (reading && e.key === "ArrowLeft" && !prev.disabled) turn(-1);
    if (reading && e.key === "ArrowRight" && !next.disabled) turn(1);
  }, true);
})();
