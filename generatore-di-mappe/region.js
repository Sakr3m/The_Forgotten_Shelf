/* Generatore di mappe: lo zoom. Da un luogo della mappa principale nasce la carta della sua regione, coerente con quella:
   stesse coste (con più dettaglio), stessi monti, fiumi, strade e nomi, e in più quello che da lontano non si vedeva.
   La stessa mappa e lo stesso luogo danno sempre la stessa regione. */

(function (M) {
  "use strict";
  var F = 4; // quanto si ingrandisce

  M.zoomRegion = function (p, place) {
    var W = p.W, H = p.H, C = M.CELL, cols = p.cols, rows = p.rows;
    var seed = (Math.imul(p.seed | 0, 31) ^ Math.imul(Math.round(place.x), 73856093) ^ Math.imul(Math.round(place.y), 19349663)) >>> 1;
    var wx = Math.max(0, Math.min(W - W / F, place.x - W / F / 2)), wy = Math.max(0, Math.min(H - H / F, place.y - H / F / 2));
    var noise = M.noiseMaker(seed), r = M.rng(seed ^ 0x5bd1e995);
    function cell(px, py) { // la cella di partenza più vicina
      return Math.max(0, Math.min(rows - 1, Math.round(py / C))) * cols + Math.max(0, Math.min(cols - 1, Math.round(px / C)));
    }
    function height(px, py) {
      var x = Math.max(0, Math.min(cols - 1.001, px / C)), y = Math.max(0, Math.min(rows - 1.001, py / C));
      var i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, k = j * cols + i;
      return (p.h[k] * (1 - a) + p.h[k + 1] * a) * (1 - b) + (p.h[k + cols] * (1 - a) + p.h[k + cols + 1] * a) * b;
    }
    var h = new Float32Array(cols * rows);
    var layers = {};
    ["paint", "water", "coast", "realm"].forEach(function (k) { if (p[k]) layers[k] = new Uint8Array(cols * rows); });
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var i = y * cols + x, X = x * C, Y = y * C;
        // il punto di partenza è un po' "storto": le coste ingrandite si frastagliano invece di restare lisce
        var px = wx + X / F + (noise(X / 70, Y / 70, 4) - 0.5) * 11, py = wy + Y / F + (noise(X / 70 + 40, Y / 70 + 9, 4) - 0.5) * 11;
        var v = height(px, py), near = Math.max(0, 1 - Math.abs(v - M.SEA) / 0.14);
        h[i] = Math.max(0, Math.min(1, v + (noise(X / 38 + 5, Y / 38, 3) - 0.5) * 0.11 * near));
        for (var k in layers) layers[k][i] = p[k][cell(px, py)];
      }
    }
    var w = { seed: seed, shape: p.shape, type: p.type, content: p.content, gen: p.gen, W: W, H: H, cols: cols, rows: rows, h: h,
      paint: layers.paint || null, water: layers.water || null, coast: layers.coast || null, realm: layers.realm || null,
      stamps: [], rivers: [], roads: [], labels: [], time: p.time || null, layers: null, level: 1 };

    function move(x0, y0) { return [(x0 - wx) * F, (y0 - wy) * F]; }
    function land(x0, y0) { return M.heightAt(w, x0, y0) >= M.SEA; }
    function free(x0, y0, d) {
      return x0 > 20 && y0 > 30 && x0 < W - 20 && y0 < H - 20 && !w.stamps.some(function (s) { return Math.hypot(s.x - x0, s.y - y0) < d; });
    }
    function add(t, x0, y0, s, k) {
      var one = { t: t, x: Math.round(x0), y: Math.round(y0), s: s, v: Math.floor(r() * 1000) };
      if (k) one.k = k;
      w.stamps.push(one);
      return one;
    }
    var own = [];
    p.stamps.forEach(function (s) {
      var q = move(s.x, s.y);
      if (q[0] < -60 || q[1] < -60 || q[0] > W + 60 || q[1] > H + 60) return;
      var one = JSON.parse(JSON.stringify(s));
      one.x = Math.round(q[0]); one.y = Math.round(q[1]);
      one.s = Math.min(2.6, s.s * 1.5);
      if (one.dx !== undefined) { one.dx *= F; one.dy *= F; one.s = s.s * 1.5; }
      w.stamps.push(one);
      own.push(one);
    });
    // attorno a quello che c'era compaiono le cose piccole
    var MORE = { mountain: [7, 120, 0.8], hill: [5, 90, 0.8], forest: [8, 110, 0.85], tree: [6, 80, 0.8], swamp: [4, 80, 0.85], dunes: [5, 100, 0.85] };
    var AROUND = { city: ["village", "village", "mill", "village", "tower", "camp"], castle: ["village", "mill", "village", "belltower"], village: ["mill", "tree", "tree", "belltower"], port: ["village", "lighthouse"], mine: ["camp", "cave"], temple: ["stones", "village"] };
    own.forEach(function (s) {
      var m = MORE[s.t], n, a, d, tx, ty;
      if (m) for (n = 0; n < m[0]; n++) {
        a = r() * Math.PI * 2; d = 30 + r() * m[1];
        tx = s.x + Math.cos(a) * d; ty = s.y + Math.sin(a) * d * 0.7;
        if (land(tx, ty) && free(tx, ty, 26)) add(s.t, tx, ty, s.s * m[2] * (0.75 + r() * 0.4), s.k);
      }
      (AROUND[s.t] || []).forEach(function (t) {
        for (n = 0; n < 8; n++) {
          a = r() * Math.PI * 2; d = 90 + r() * 170;
          tx = s.x + Math.cos(a) * d; ty = s.y + Math.sin(a) * d * 0.75;
          if (land(tx, ty) && free(tx, ty, 60)) return add(t, tx, ty, t === "tree" ? 0.9 : 1);
        }
      });
    });
    // alberi e colline sparsi, dove il terreno è libero
    if (p.content !== "bare") for (var n = 0; n < 260; n++) {
      var tx = r() * W, ty = r() * H, ground = w.paint ? w.paint[Math.round(ty / C) * cols + Math.round(tx / C)] : 1;
      if (!land(tx, ty) || !free(tx, ty, 34) || ground === 3 || ground === 4 || ground === 6 || ground >= 9) continue;
      if (noise(tx / 150, ty / 150, 3) > 0.55) add("tree", tx, ty, 0.6 + r() * 0.35, ground === 2 ? "pine" : undefined);
    }
    // fiumi e strade: gli stessi, con le curve che da lontano non si vedevano
    function path(a, wiggle) {
      var out = [];
      for (var j = 1; j < a.length; j++) {
        var from = move(a[j - 1][0], a[j - 1][1]), to = move(a[j][0], a[j][1]);
        var dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1, steps = Math.max(1, Math.round(len / 18));
        for (var t = 0; t < steps; t++) {
          var u = t / steps, qx = from[0] + dx * u, qy = from[1] + dy * u;
          var off = (noise(qx / 45, qy / 45, 3) - 0.5) * wiggle * Math.sin(u * Math.PI);
          out.push([qx - dy / len * off, qy + dx / len * off]);
        }
      }
      out.push(move(a[a.length - 1][0], a[a.length - 1][1]));
      return out;
    }
    function seen(a) { return a.some(function (q) { return q[0] > -50 && q[1] > -50 && q[0] < W + 50 && q[1] < H + 50; }); }
    p.rivers.forEach(function (a) { var q = path(a, 60); M.widthMark(q, M.widthOf(a)); if (seen(q)) w.rivers.push(q); });
    p.roads.forEach(function (a) { var q = path(a, M.barrierOf(a) === "wall" ? 3 : 40); if (a[0][2]) q.forEach(function (o) { o[2] = a[0][2]; }); M.widthMark(q, M.widthOf(a)); if (seen(q)) w.roads.push(q); });
    p.labels.forEach(function (l) {
      var q = move(l.x, l.y);
      if (q[0] < 0 || q[1] < 0 || q[0] > W || q[1] > H) return;
      var one = { x: Math.round(q[0]), y: Math.round(q[1]), s: l.s, f: l.f, text: l.text };
      if (l.c) one.c = l.c;
      w.labels.push(one);
    });
    w.deco = { title: !!place.name, name: place.name || "", legend: false, scale: true, grid: (p.deco && p.deco.grid) || 0 };
    return w;
  };
})(window.TFS_MAP);
