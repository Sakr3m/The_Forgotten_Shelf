/* Generatore di mappe: i regni. Si colorano a pennello oppure nascono da soli attorno a città e castelli,
   con i confini che seguono monti e fiumi. world.realm tiene, cella per cella, di quale regno è la terra (0 nessuno). */

(function (M) {
  "use strict";
  var TINT = [null, [190, 52, 44], [52, 92, 190], [222, 172, 40], [58, 140, 66], [128, 66, 166], [224, 112, 36], [30, 156, 160], [212, 84, 140], [124, 84, 48], [112, 122, 138], [126, 31, 58], [150, 186, 40], [70, 165, 225], [70, 58, 158], [44, 42, 50]];
  var cache = { world: null, rev: -1, seen: -1, canvas: null }, pad = null;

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

  // la terra a maglie di STEP, con quanto costa attraversarla: monti e fiumi costano fatica, così diventano confini
  var STEP = 8;
  function terrain(w) {
    var cols = Math.floor(w.W / STEP) + 1, rows = Math.floor(w.H / STEP) + 1, n = cols * rows;
    var rock = new Float32Array(n), land = new Uint8Array(n), i;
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
    return { cols: cols, rows: rows, n: n, land: land, rock: rock, noise: M.noiseMaker(w.seed + 41) };
  }
  // ogni seme si allarga per la terra: vince chi arriva con meno fatica
  function spread(T, owner, seeds) {
    var cols = T.cols, rows = T.rows, cost = new Float64Array(T.n).fill(Infinity), queue = [];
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
    seeds.forEach(function (at) { cost[at] = 0; push(0, at); });
    while (queue.length) {
      var item = pop(), c = item[1];
      if (item[0] > cost[c]) continue;
      var cx = c % cols, cy = (c - cx) / cols;
      for (var d = 0; d < 4; d++) {
        var nx = cx + [1, -1, 0, 0][d], ny = cy + [0, 0, 1, -1][d];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        var k = ny * cols + nx;
        if (!T.land[k]) continue;
        var bend = T.noise(nx / 7, ny / 7, 3);
        var next = cost[c] + 0.5 + bend * bend * 7 + T.rock[k];
        if (next < cost[k]) { cost[k] = next; owner[k] = owner[c]; push(next, k); }
      }
    }
  }
  // la cella del mondo sotto una maglia, e la maglia sotto una cella del mondo
  function cellOf(w, T, j) {
    var C = M.CELL;
    return Math.min(w.rows - 1, Math.round(Math.floor(j / T.cols) * STEP / C)) * w.cols + Math.min(w.cols - 1, Math.round((j % T.cols) * STEP / C));
  }
  function meshOf(w, T, i) {
    var C = M.CELL;
    return Math.min(T.rows - 1, Math.round(Math.floor(i / w.cols) * C / STEP)) * T.cols + Math.min(T.cols - 1, Math.round((i % w.cols) * C / STEP));
  }

  // i regni fatti da sé: ognuno si allarga dalla sua capitale
  M.autoRealms = function (w) {
    ensure(w);
    var T = terrain(w), cols = T.cols, rows = T.rows, n = T.n, land = T.land, owner = new Uint8Array(n);
    var i, x, y;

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

    spread(T, owner, capitals.map(function (c, k) {
      var at = Math.min(rows - 1, Math.round(c[1] / STEP)) * cols + Math.min(cols - 1, Math.round(c[0] / STEP));
      owner[at] = k + 1;
      return at;
    }));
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
    for (i = 0; i < w.realm.length; i++) w.realm[i] = w.h[i] >= M.SEA ? owner[meshOf(w, T, i)] : 0;
    touched(w);
  };

  // distanza in maglie dalle sorgenti (a passi in croce)
  function distance(T, source) {
    var d = new Int32Array(T.n).fill(1e6), queue = [], k;
    for (k = 0; k < T.n; k++) if (source(k)) { d[k] = 0; queue.push(k); }
    for (var h = 0; h < queue.length; h++) {
      var c = queue[h], cx = c % T.cols;
      [cx ? c - 1 : -1, cx < T.cols - 1 ? c + 1 : -1, c - T.cols, c + T.cols].forEach(function (m) {
        if (m >= 0 && m < T.n && d[m] > d[c] + 1) { d[m] = d[c] + 1; queue.push(m); }
      });
    }
    return d;
  }

  // Confini intelligenti: la passata dice all'incirca dove sta il regno n; il confine vero si cerca nella fascia attorno
  // al bordo della passata, dove chi sta dentro e chi sta fuori si allargano e si incontrano su monti, fiumi e coste.
  // before è la mappa dei regni com'era prima della passata.
  M.realmSmart = function (w, before, n) {
    if (!w.realm) return;
    var BAND = 6, T = terrain(w), land = T.land, cols = T.cols;
    var painted = new Uint8Array(T.n), was = new Uint8Array(T.n), any = false, i, k;
    for (k = 0; k < T.n; k++) {
      i = cellOf(w, T, k);
      was[k] = land[k] && before[i] === n ? 1 : 0;
      painted[k] = land[k] && !was[k] && w.realm[i] === n ? 1 : 0;
      any = any || !!painted[k];
    }
    if (!any) return;
    var deep = distance(T, function (j) { return land[j] && !painted[j] && !was[j]; });
    var near = distance(T, function (j) { return painted[j]; });
    var owner = new Uint8Array(T.n), seeds = [];
    for (k = 0; k < T.n; k++) {
      if (!land[k]) continue;
      var core = painted[k] && (deep[k] >= BAND || (deep[k] >= 2 && [-1, 1, -cols, cols, -cols - 1, -cols + 1, cols - 1, cols + 1].every(function (o) {
        return !(deep[k + o] > deep[k] && painted[k + o]); // nei tratti sottili fa da cuore la mezzeria
      })));
      if (core || was[k]) owner[k] = 1;
      else if (!painted[k] && near[k] > BAND) owner[k] = 2;
      if (owner[k]) seeds.push(k);
    }
    spread(T, owner, seeds);
    for (i = 0; i < w.realm.length; i++) {
      if (w.h[i] < M.SEA) continue;
      k = meshOf(w, T, i);
      var inside = owner[k] === 1 ? near[k] <= BAND : !owner[k] && painted[k];
      w.realm[i] = inside ? n : before[i];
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
      var C = M.CELL, cols = w.cols, rows = w.rows, W = cols + 1;
      // gli appunti si tengono da un giro all'altro (stessa griglia): mentre si dipinge si ricalcola a ogni movimento
      if (!pad || pad.n !== cols * rows) {
        var small = document.createElement("canvas");
        small.width = cols; small.height = rows;
        var V = W * rows;
        pad = { n: cols * rows, small: small, img: small.getContext("2d").createImageData(cols, rows), deg: new Uint8Array(V), near: new Int32Array(V * 4),
          x: new Float32Array(V), y: new Float32Array(V), nx: new Float32Array(V), ny: new Float32Array(V) };
      }
      var img = pad.img, data = img.data, any = false, land = w.h, SEA = M.SEA, realm = w.realm;
      data.fill(0);
      function at(i) { return land[i] >= SEA ? realm[i] : 0; }
      for (var i = 0; i < cols * rows; i++) {
        var v = at(i);
        if (!v) continue;
        any = true;
        var o = i * 4, tint = TINT[v];
        data[o] = tint[0]; data[o + 1] = tint[1]; data[o + 2] = tint[2]; data[o + 3] = 78;
      }
      if (!any) { cache.canvas = null; return; }
      pad.small.getContext("2d").putImageData(img, 0, 0);
      var out = cache.canvas || document.createElement("canvas");
      if (out.width !== w.W || out.height !== w.H) { out.width = w.W; out.height = w.H; }
      var og = out.getContext("2d");
      og.clearRect(0, 0, w.W, w.H);
      og.imageSmoothingEnabled = true;
      og.drawImage(pad.small, -C / 2, -C / 2, cols * C, rows * C);
      // i tratti di confine tra una cella e l'altra, raccolti con i loro estremi
      var edges = [], points = [], deg = pad.deg, near = pad.near;
      deg.fill(0);
      function link(a1, b1) {
        if (!deg[a1]) points.push(a1);
        near[a1 * 4 + deg[a1]++] = b1;
      }
      function edge(v1, v2, n) { edges.push(v1, v2, n); link(v1, v2); link(v2, v1); }
      for (var y = 0; y < rows - 1; y++) {
        for (var x = 0; x < cols - 1; x++) {
          i = y * cols + x;
          var a = at(i), right = at(i + 1), down = at(i + cols);
          // si traccia solo dove si toccano due terre (la costa fa già da confine)
          if (a !== right && land[i] >= SEA && land[i + 1] >= SEA) edge(y * W + x + 1, (y + 1) * W + x + 1, a || right);
          if (a !== down && land[i] >= SEA && land[i + cols] >= SEA) edge((y + 1) * W + x, (y + 1) * W + x + 1, a || down);
        }
      }
      // le scalette si addolciscono: ogni spigolo va verso la media dei suoi vicini, più volte
      var px = pad.x, py = pad.y, nx = pad.nx, ny = pad.ny, j, p;
      for (j = 0; j < points.length; j++) { p = points[j]; px[p] = (p % W - 0.5) * C; py[p] = (Math.floor(p / W) - 0.5) * C; }
      for (var round = 0; round < 6; round++) {
        for (j = 0; j < points.length; j++) {
          p = points[j];
          var d = deg[p];
          if (d < 2) { nx[p] = px[p]; ny[p] = py[p]; continue; }
          var sx = 0, sy = 0;
          for (var m = 0; m < d; m++) { var q = near[p * 4 + m]; sx += px[q]; sy += py[q]; }
          nx[p] = px[p] * 0.4 + sx / d * 0.6;
          ny[p] = py[p] * 0.4 + sy / d * 0.6;
        }
        var tx = px, ty = py; px = nx; py = ny; nx = tx; ny = ty;
      }
      var borders = TINT.map(function (t) { return t && new Path2D(); });
      for (j = 0; j < edges.length; j += 3) {
        borders[edges[j + 2]].moveTo(px[edges[j]], py[edges[j]]);
        borders[edges[j + 2]].lineTo(px[edges[j + 1]], py[edges[j + 1]]);
      }
      og.lineCap = "round";
      og.lineJoin = "round";
      og.strokeStyle = "rgba(40,20,10,0.75)";
      og.lineWidth = 4;
      borders.forEach(function (path) { if (path) og.stroke(path); });
      for (var n = 1; n < TINT.length; n++) {
        og.strokeStyle = "rgb(" + TINT[n].join(",") + ")";
        og.lineWidth = 2;
        og.stroke(borders[n]);
      }
      cache.canvas = out;
    }
    if (cache.canvas) g.drawImage(cache.canvas, 0, 0);
  };
})(window.TFS_MAP);
