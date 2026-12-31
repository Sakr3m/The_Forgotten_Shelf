/* Generatore di mappe: il disegno della mappa su un canvas, in unità del mondo. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  M.STYLES = {
    // inchiostro: nero su bianco, senza tinte né grana, da stampare e da colorare a mano
    ink: { sea: "#ffffff", land: "#ffffff", ink: "#111111", ripple: "17,17,17", fill: "#ffffff", shade: "#c4c4c4",
      leaf: "#ffffff", roof: "#8a8a8a", river: "#111111", road: "#333333", text: "#000000", halo: "#ffffff", grain: "" },
    parch: { sea: "#d9c79c", land: "#efe2bd", ink: "#4a3117", ripple: "74,49,23", fill: "#f3e8c8", shade: "#b99c6b",
      leaf: "#a8a066", roof: "#a9633f", river: "#6d7f86", road: "#7a4a26", text: "#2e1c0a", halo: "#efe2bd", grain: "120,85,35" },
    night: { sea: "#0d0f16", land: "#1c1a17", ink: "#d9c58a", ripple: "217,197,138", fill: "#242119", shade: "#4c4430",
      leaf: "#2f3324", roof: "#6b5327", river: "#7f9cb0", road: "#b89a5c", text: "#f4e7bd", halo: "#15130f", grain: "217,197,138" },
    color: { sea: "#6f9fb5", land: "#a9bf78", ink: "#2c2a1e", ripple: "235,245,240", fill: "#e9e2cf", shade: "#9a9382",
      leaf: "#4f7a45", roof: "#b4553a", river: "#4d87ad", road: "#7b5a34", text: "#1d1a10", halo: "#e9e2cf", grain: "60,60,30", biomes: true }
  };

  // Linea di costa (marching squares): restituisce anelli chiusi
  function coast(w) {
    var cols = w.cols, rows = w.rows, h = w.h, SEA = M.SEA, C = M.CELL;
    var next = new Map(), pts = new Map();
    // gli anelli si chiudono un passo fuori dal riquadro: la terra che arriva al bordo continua oltre, senza costa
    function val(x, y) { return x < 0 || y < 0 || x >= cols || y >= rows ? 0 : h[y * cols + x]; }
    function id(x, y) { return (y + 1) * (cols + 2) + x + 1; }
    function point(key, ax, ay, av, bx, by, bv) {
      if (!pts.has(key)) {
        var t = (SEA - av) / (bv - av);
        pts.set(key, [(ax + (bx - ax) * t) * C, (ay + (by - ay) * t) * C]);
      }
      return key;
    }
    function link(a, b) {
      if (!next.has(a)) next.set(a, []);
      if (!next.has(b)) next.set(b, []);
      next.get(a).push(b);
      next.get(b).push(a);
    }
    for (var y = -1; y < rows; y++) {
      for (var x = -1; x < cols; x++) {
        var a = val(x, y), b = val(x + 1, y), c = val(x + 1, y + 1), d = val(x, y + 1);
        var m = (a >= SEA ? 8 : 0) | (b >= SEA ? 4 : 0) | (c >= SEA ? 2 : 0) | (d >= SEA ? 1 : 0);
        if (m === 0 || m === 15) continue;
        var cut = [];
        if ((a >= SEA) !== (b >= SEA)) cut.push(point(id(x, y) * 2, x, y, a, x + 1, y, b));
        if ((b >= SEA) !== (c >= SEA)) cut.push(point(id(x + 1, y) * 2 + 1, x + 1, y, b, x + 1, y + 1, c));
        if ((d >= SEA) !== (c >= SEA)) cut.push(point(id(x, y + 1) * 2, x, y + 1, d, x + 1, y + 1, c));
        if ((a >= SEA) !== (d >= SEA)) cut.push(point(id(x, y) * 2 + 1, x, y, a, x, y + 1, d));
        link(cut[0], cut[1]);
        if (cut.length === 4) link(cut[2], cut[3]);
      }
    }
    var path = new Path2D(), seen = new Set();
    next.forEach(function (_, start) {
      if (seen.has(start)) return;
      var prev = -1, cur = start, first = true;
      while (cur !== undefined && !seen.has(cur)) {
        seen.add(cur);
        var p = pts.get(cur);
        if (first) path.moveTo(p[0], p[1]);
        else path.lineTo(p[0], p[1]);
        first = false;
        var n = next.get(cur), to = n[0] === prev || seen.has(n[0]) ? n[1] : n[0];
        prev = cur;
        cur = to;
      }
      path.closePath();
    });
    return path;
  }

  function compass(g, c, x, y) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = c.compass || c.ink;
    g.fillStyle = c.compass || c.ink;
    g.lineWidth = 1.2;
    g.globalAlpha = 0.8;
    g.beginPath();
    g.arc(0, 0, 34, 0, Math.PI * 2);
    g.stroke();
    for (var i = 0; i < 8; i++) {
      var long = i % 2 === 0;
      g.save();
      g.rotate(i * Math.PI / 4);
      g.beginPath();
      g.moveTo(0, long ? -52 : -30);
      g.lineTo(long ? 8 : 5, -7);
      g.lineTo(0, 0);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(0, long ? -52 : -30);
      g.lineTo(long ? -8 : -5, -7);
      g.lineTo(0, 0);
      g.closePath();
      g.stroke();
      g.restore();
    }
    g.restore();
  }

  var grainCache = {};
  function grain(color) {
    if (grainCache[color]) return grainCache[color];
    var c = document.createElement("canvas");
    c.width = c.height = 256;
    var g = c.getContext("2d"), r = M.rng(5);
    for (var i = 0; i < 2600; i++) {
      g.fillStyle = "rgba(" + color + "," + (0.03 + r() * 0.09).toFixed(3) + ")";
      var s = 0.6 + r() * 1.8;
      g.fillRect(r() * 256, r() * 256, s, s);
    }
    grainCache[color] = c;
    return c;
  }

  // nomi, rosa dei venti, grana e cornice
  function finish(g, w, c) {
    var seen = M.shown(w);
    if (M.drawRealms && seen.realms) M.drawRealms(g, w, cache.rev2);
    if (M.drawGrid) M.drawGrid(g, w);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    seen.labels.forEach(function (l) { M.drawLabel(g, l, c); });
    // i nomi dati ai luoghi stanno sotto di loro
    if (M.state(w, "names") !== 2) seen.stamps.forEach(function (s) {
      if (s.name) M.drawLabel(g, { x: s.x, y: s.y + 9 * s.s + 12, s: 18, f: window.TFS_MAP_FONTS.DEFAULT, text: s.name }, c);
    });
    if (M.drawDecor) M.drawDecor(g, w);

    if (M.showCompass !== false) {
      var rose = M.ornShift(w, "rose");
      compass(g, c, w.W - 92 + rose.x, w.H - 92 + rose.y);
    }
    if (c.grain) {
      g.fillStyle = g.createPattern(grain(c.grain), "repeat");
      g.fillRect(0, 0, w.W, w.H);
    }
    if (c.noFrame) return; // la mappa dipinta arriva fino al bordo
    g.lineWidth = 3;
    g.strokeStyle = c.ink;
    g.strokeRect(14, 14, w.W - 28, w.H - 28);
    g.lineWidth = 1;
    g.strokeRect(22, 22, w.W - 44, w.H - 44);
  }

  var cache = { world: null, rev: -1, path: null };

  // Mentre si dipinge il terreno o si tira un fiume, una strada o una fila di elementi, nomi, ornamenti, rosa e grana non cambiano: si disegnano una volta su un velo
  // trasparente e a ogni movimento si ricopia quello
  var kept = { world: null, key: "", veil: null };
  function over(g, w, look) {
    var at = g.getTransform(), key = [at.a, at.e, at.f, g.canvas.width, g.canvas.height, M.art].join();
    if (kept.world !== w || kept.key !== key) {
      var veil = kept.veil || (kept.veil = document.createElement("canvas"));
      veil.width = g.canvas.width;
      veil.height = g.canvas.height;
      var pen = veil.getContext("2d");
      pen.setTransform(at);
      finish(pen, w, look);
      kept.world = w;
      kept.key = key;
    }
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(kept.veil, 0, 0);
    g.restore();
  }

  // Disegna tutta la mappa. g è già scalato in unità del mondo; rev cambia quando cambia il terreno.
  M.render = function (g, w, styleName, rev) {
    cache.rev2 = rev;
    var c = M.STYLES[styleName];
    // "A colori" è dipinta (painted.js): se la scheda grafica non ce la fa, resta la versione piatta qui sotto
    if (c.biomes && M.paintGround) {
      var zoom = g.getTransform().a;
      // tanti punti quanti ne mostra lo schermo (a scatti di un quarto, così ingrandendo non si ridipinge a ogni tacca)
      // per l'immagine da scaricare (M.exportK) il terreno si dipinge a tasselli, alla grandezza chiesta
      var ground = M.exportK ? M.paintLarge(w, rev, M.exportK) : M.paintGround(w, rev, Math.max(0.75, Math.min(M.light ? 1.5 : 2, Math.ceil(zoom * 4 - 0.2) / 4)));
      if (ground) {
        g.save();
        g.beginPath();
        g.rect(0, 0, w.W, w.H);
        g.clip();
        g.drawImage(ground, 0, 0, w.W, w.H);
        if (M.exportK && M.light) ground.width = ground.height = 0; // l'immagine grande di passaggio non serve più
        M.paintThings(g, w);
        // sulla carta chiara la rosa dei venti si disegna scura
        var look = M.art === "atlas" || M.art === "engrave" ? Object.assign({}, M.PAINTED, { compass: "#4a3318" }) : M.PAINTED;
        if ((M.stroking || M.steady) && !M.exportK) over(g, w, look);
        else { kept.world = null; finish(g, w, look); }
        g.restore();
        return;
      }
    }
    var view = M.visualGround(w, rev); // con gli estuari alle foci (water.js)
    if (cache.world !== w || cache.rev !== rev || cache.mouths !== view.key) {
      cache = { world: w, rev: rev, mouths: view.key, path: coast(Object.assign({}, w, { h: view.h })) };
    }
    var land = cache.path;

    g.save();
    g.beginPath();
    g.rect(0, 0, w.W, w.H);
    g.clip();
    g.fillStyle = c.sea;
    g.fillRect(0, 0, w.W, w.H);

    // onde concentriche attorno alle coste (le antiche carte): anelli alternati, poi la terra copre la metà interna
    g.lineJoin = "round";
    [[38, 0.14], [27, 0.26], [15, 0.45]].forEach(function (ring) {
      g.lineWidth = ring[0];
      g.strokeStyle = "rgba(" + c.ripple + "," + ring[1] + ")";
      g.stroke(land);
      g.lineWidth = ring[0] - 3;
      g.strokeStyle = c.sea;
      g.stroke(land);
    });
    g.fillStyle = c.land;
    g.fill(land, "evenodd");
    if (c.biomes) M.drawBiomes(g, w, land); // prato, boschi, neve, sabbia e terra arida (biomes.js)
    g.lineWidth = 2.2;
    g.strokeStyle = c.ink;
    g.stroke(land);

    g.lineCap = "round";
    var seen = M.shown(w);
    seen.rivers.forEach(function (whole) {
      // il fiume si ferma alla riva, dentro il suo estuario
      var pts = whole;
      view.mouths.forEach(function (m) {
        if (m.river === whole && m.end) pts = whole.slice(0, m.i + 1).concat([[m.at[0] + m.dir[0] * 3, m.at[1] + m.dir[1] * 3]]);
      });
      if (pts.length < 2) return;
      // il fiume si allarga scendendo
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1];
        g.beginPath();
        if (i === 0) g.moveTo(b[0], b[1]);
        else {
          g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        }
        var last = i === pts.length - 2;
        g.quadraticCurveTo(b[0], b[1], last ? d[0] : (b[0] + d[0]) / 2, last ? d[1] : (b[1] + d[1]) / 2);
        g.lineWidth = (1.2 + 3.8 * (i / pts.length)) * M.widthOf(whole);
        g.strokeStyle = c.river;
        g.stroke();
      }
    });

    M.byDepth(seen.roads).forEach(function (pts) { M.drawRoad(g, pts, c.road, false); });
    M.drawGates(g, seen.roads, false, c.ink);

    seen.stamps.slice().sort(function (a, b) { return (a.t === "marker" ? 1 : 0) - (b.t === "marker" ? 1 : 0) || a.y - b.y; }).forEach(function (s) { M.drawStamp(g, c, s); });

    finish(g, w, c);
    g.restore();
  };
})(window.TFS_MAP);
