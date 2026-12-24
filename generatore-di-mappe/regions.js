/* Generatore di mappe: i regni. Si colorano a pennello oppure nascono da soli attorno a città e castelli,
   con i confini che seguono monti e fiumi. world.realm tiene, cella per cella, di quale regno è la terra (0 nessuno). */

(function (M) {
  "use strict";
  var TINT = [null, [190, 52, 44], [52, 92, 190], [222, 172, 40], [58, 140, 66], [128, 66, 166], [224, 112, 36]];
  M.REALM_TINTS = TINT;
  var cache = { world: null, rev: -1, seen: -1, canvas: null };

  function ensure(w) { if (!w.realm) w.realm = new Uint8Array(w.h.length); }
  function touched(w) { w.realmRev = (w.realmRev || 0) + 1; }

  M.realmDab = function (w, p, R, n, rough) {
    ensure(w);
    var C = M.CELL;
    for (var y = Math.max(0, Math.floor((p.y - R * 1.3) / C)); y <= Math.min(w.rows - 1, Math.ceil((p.y + R * 1.3) / C)); y++) {
      for (var x = Math.max(0, Math.floor((p.x - R * 1.3) / C)); x <= Math.min(w.cols - 1, Math.ceil((p.x + R * 1.3) / C)); x++) {
        var i = y * w.cols + x;
        if (w.h[i] >= M.SEA && Math.hypot(x * C - p.x, y * C - p.y) < R * (1 + rough(x, y, i) * 0.4)) w.realm[i] = n;
      }
    }
    touched(w);
  };

  // i regni fatti da sé: ognuno si allarga dalla sua capitale; monti e fiumi costano fatica, così diventano confini
  M.autoRealms = function (w) {
    ensure(w);
    var STEP = 8, cols = Math.floor(w.W / STEP) + 1, rows = Math.floor(w.H / STEP) + 1, n = cols * rows;
    var noise = M.noiseMaker(w.seed + 41), rock = new Float32Array(n), land = new Uint8Array(n), owner = new Uint8Array(n);
    var i, x, y;
    for (i = 0; i < n; i++) land[i] = M.heightAt(w, (i % cols) * STEP, Math.floor(i / cols) * STEP) >= M.SEA ? 1 : 0;
    function mark(px, py, r, v) {
      for (var yy = Math.floor((py - r) / STEP); yy <= (py + r) / STEP; yy++) {
        for (var xx = Math.floor((px - r) / STEP); xx <= (px + r) / STEP; xx++) {
          if (xx >= 0 && yy >= 0 && xx < cols && yy < rows) rock[yy * cols + xx] = Math.max(rock[yy * cols + xx], v);
        }
      }
    }
    w.stamps.forEach(function (s) { if (s.t === "mountain" || s.t === "volcano") mark(s.x, s.y - 8, 18 * s.s, 7); });
    w.rivers.forEach(function (rv) {
      for (var k = 1; k < rv.length; k++) for (var t = 0; t <= 4; t++) mark(rv[k - 1][0] + (rv[k][0] - rv[k - 1][0]) * t / 4, rv[k - 1][1] + (rv[k][1] - rv[k - 1][1]) * t / 4, 4, 5);
    });

    // le capitali: città e castelli lontani fra loro; se non bastano, punti di terra qualsiasi
    var capitals = [];
    function far(px, py, d) { return capitals.every(function (c) { return Math.hypot(c[0] - px, c[1] - py) > d; }); }
    w.stamps.filter(function (s) { return s.t === "city" || s.t === "castle"; }).forEach(function (s) {
      if (capitals.length < 6 && far(s.x, s.y, 230)) capitals.push([s.x, s.y]);
    });
    var r = M.rng(w.seed + 97);
    for (i = 0; i < 2000 && capitals.length < 5; i++) {
      x = r() * w.W; y = r() * w.H;
      if (M.heightAt(w, x, y) >= M.SEA && far(x, y, i < 1000 ? 280 : 150)) capitals.push([x, y]);
    }

    var cost = new Float64Array(n).fill(Infinity), queue = [];
    function push(k, v) {
      var j = queue.push([k, v]) - 1;
      while (j) { var p = (j - 1) >> 1; if (queue[p][0] <= queue[j][0]) break; var t = queue[p]; queue[p] = queue[j]; queue[j] = t; j = p; }
    }
    function pop() {
      var top = queue[0], last = queue.pop();
      if (queue.length) {
        queue[0] = last;
        for (var j = 0; ;) {
          var l = 2 * j + 1, m = j;
          if (l < queue.length && queue[l][0] < queue[m][0]) m = l;
          if (l + 1 < queue.length && queue[l + 1][0] < queue[m][0]) m = l + 1;
          if (m === j) break;
          var t = queue[m]; queue[m] = queue[j]; queue[j] = t; j = m;
        }
      }
      return top;
    }
    capitals.forEach(function (c, k) {
      var at = Math.min(rows - 1, Math.round(c[1] / STEP)) * cols + Math.min(cols - 1, Math.round(c[0] / STEP));
      cost[at] = 0;
      owner[at] = k + 1;
      push(0, at);
    });
    while (queue.length) {
      var item = pop(), c = item[1];
      if (item[0] > cost[c]) continue;
      var cx = c % cols, cy = (c - cx) / cols;
      for (var d = 0; d < 4; d++) {
        var nx = cx + [1, -1, 0, 0][d], ny = cy + [0, 0, 1, -1][d];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        var k = ny * cols + nx;
        if (!land[k]) continue;
        var bend = noise(nx / 7, ny / 7, 3);
        var next = cost[c] + 0.5 + bend * bend * 7 + rock[k];
        if (next < cost[k]) { cost[k] = next; owner[k] = owner[c]; push(next, k); }
      }
    }
    // le isole non raggiunte vanno alla capitale più vicina
    for (i = 0; i < n; i++) {
      if (!land[i] || owner[i]) continue;
      var best = 0, dist = Infinity;
      capitals.forEach(function (c, k) {
        var h = Math.hypot(c[0] - (i % cols) * STEP, c[1] - Math.floor(i / cols) * STEP);
        if (h < dist) { dist = h; best = k + 1; }
      });
      owner[i] = best;
    }
    var C = M.CELL;
    for (i = 0; i < w.realm.length; i++) {
      x = (i % w.cols) * C; y = Math.floor(i / w.cols) * C;
      var j = Math.min(rows - 1, Math.round(y / STEP)) * cols + Math.min(cols - 1, Math.round(x / STEP));
      w.realm[i] = w.h[i] >= M.SEA ? owner[j] : 0;
    }
    touched(w);
  };

  // il colore dei regni e i confini, preparati una volta e rifatti solo quando qualcosa cambia
  M.drawRealms = function (g, w, rev) {
    if (!w.realm) return;
    var seen = w.realmRev || 0;
    // mentre si dipinge terra o mare i confini non si ricalcolano a ogni movimento: si rifanno appena si lascia il pennello
    if (M.stroking && cache.world === w && cache.seen === seen && cache.canvas) return g.drawImage(cache.canvas, 0, 0);
    if (cache.world !== w || cache.rev !== rev || cache.seen !== seen) {
      cache.world = w; cache.rev = rev; cache.seen = seen;
      var C = M.CELL, cols = w.cols, rows = w.rows;
      var small = document.createElement("canvas");
      small.width = cols; small.height = rows;
      var sg = small.getContext("2d"), img = sg.createImageData(cols, rows), any = false;
      function at(i) { return w.h[i] >= M.SEA ? w.realm[i] : 0; }
      for (var i = 0; i < cols * rows; i++) {
        var v = at(i);
        if (!v) continue;
        any = true;
        img.data.set([TINT[v][0], TINT[v][1], TINT[v][2], 78], i * 4);
      }
      if (!any) { cache.canvas = null; return; }
      sg.putImageData(img, 0, 0);
      var out = cache.canvas || document.createElement("canvas");
      out.width = w.W; out.height = w.H;
      var og = out.getContext("2d");
      og.imageSmoothingEnabled = true;
      og.drawImage(small, -C / 2, -C / 2, cols * C, rows * C);
      // i tratti di confine tra una cella e l'altra, raccolti con i loro estremi
      var edges = [], near = new Map(), W = cols + 1;
      function link(a1, b1) {
        if (!near.has(a1)) near.set(a1, []);
        near.get(a1).push(b1);
      }
      function edge(v1, v2, n) { edges.push([v1, v2, n]); link(v1, v2); link(v2, v1); }
      for (var y = 0; y < rows - 1; y++) {
        for (var x = 0; x < cols - 1; x++) {
          i = y * cols + x;
          var a = at(i), right = at(i + 1), down = at(i + cols);
          // si traccia solo dove si toccano due terre (la costa fa già da confine)
          if (a !== right && w.h[i] >= M.SEA && w.h[i + 1] >= M.SEA) edge(y * W + x + 1, (y + 1) * W + x + 1, a || right);
          if (a !== down && w.h[i] >= M.SEA && w.h[i + cols] >= M.SEA) edge((y + 1) * W + x, (y + 1) * W + x + 1, a || down);
        }
      }
      // le scalette si addolciscono: ogni spigolo va verso la media dei suoi vicini, più volte
      var spot = new Map();
      near.forEach(function (_, v) { spot.set(v, [(v % W - 0.5) * C, (Math.floor(v / W) - 0.5) * C]); });
      for (var round = 0; round < 6; round++) {
        var next = new Map();
        near.forEach(function (list, v) {
          var p = spot.get(v);
          if (list.length < 2) return next.set(v, p);
          var sx = 0, sy = 0;
          list.forEach(function (n) { var q = spot.get(n); sx += q[0]; sy += q[1]; });
          next.set(v, [p[0] * 0.4 + sx / list.length * 0.6, p[1] * 0.4 + sy / list.length * 0.6]);
        });
        spot = next;
      }
      var borders = [null, new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      edges.forEach(function (e) {
        var p = spot.get(e[0]), q = spot.get(e[1]);
        borders[e[2]].moveTo(p[0], p[1]);
        borders[e[2]].lineTo(q[0], q[1]);
      });
      og.lineCap = "round";
      og.lineJoin = "round";
      og.strokeStyle = "rgba(40,20,10,0.75)";
      og.lineWidth = 4;
      borders.forEach(function (path) { if (path) og.stroke(path); });
      for (var n = 1; n < 7; n++) {
        og.strokeStyle = "rgb(" + TINT[n].join(",") + ")";
        og.lineWidth = 2;
        og.stroke(borders[n]);
      }
      cache.canvas = out;
    }
    if (cache.canvas) g.drawImage(cache.canvas, 0, 0);
  };
})(window.TFS_MAP);
