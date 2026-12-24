/* Generatore di mappe: la rete di strade che "Genera" traccia tra città, castelli, porti e villaggi.
   Ogni luogo si allaccia alla rete già fatta col percorso meno faticoso: mai in mare, alla larga da monti e riva,
   i fiumi si attraversano il meno possibile (e lì nasce un ponte), dove una strada c'è già conviene seguirla. */

(function (M) {
  "use strict";
  var STEP = 12;
  var ORDER = { city: 0, castle: 1, port: 2, village: 3 };

  M.roadNetwork = function (w, dist) {
    var cols = Math.floor(w.W / STEP) + 1, rows = Math.floor(w.H / STEP) + 1, n = cols * rows;
    var cost = new Float32Array(n), i;
    for (i = 0; i < n; i++) {
      var px = (i % cols) * STEP, py = Math.floor(i / cols) * STEP;
      if (M.heightAt(w, px, py) < M.SEA + 0.012) { cost[i] = Infinity; continue; }
      cost[i] = dist[Math.round(py / M.CELL) * w.cols + Math.round(px / M.CELL)] < 4 ? 2.5 : 1;
    }
    // quanto pesa passare vicino a un punto (per i fiumi e per gli elementi)
    function weigh(x, y, r, v) {
      for (var cy = Math.ceil((y - r) / STEP); cy <= (y + r) / STEP; cy++) {
        for (var cx = Math.ceil((x - r) / STEP); cx <= (x + r) / STEP; cx++) {
          if (cx >= 0 && cy >= 0 && cx < cols && cy < rows && Math.hypot(cx * STEP - x, cy * STEP - y) <= r) {
            extra[cy * cols + cx] = Math.max(extra[cy * cols + cx], v);
          }
        }
      }
    }
    var extra = new Float32Array(n);
    var HARD = { mountain: [32, 45], volcano: [85, 90], hill: [22, 4], swamp: [20, 4], forest: [18, 1], dunes: [20, 0.5] };
    w.stamps.forEach(function (s) { var h = HARD[s.t]; if (h) weigh(s.x, s.y - 6, h[0] * s.s, h[1]); });
    w.rivers.forEach(function (rv) {
      for (var k = 1; k < rv.length; k++) {
        for (var t = 0; t <= 4; t++) weigh(rv[k - 1][0] + (rv[k][0] - rv[k - 1][0]) * t / 4, rv[k - 1][1] + (rv[k][1] - rv[k - 1][1]) * t / 4, 10, 14);
      }
    });

    function dry(x, y) { return M.heightAt(w, x, y) >= M.SEA + 0.008; }

    var places = w.stamps.filter(function (s) { return ORDER[s.t] !== undefined; })
      .sort(function (a, b) { return ORDER[a.t] - ORDER[b.t]; });
    var joint = {}, paved = new Uint8Array(n); // joint: le celle dove ci si può allacciare, col loro punto esatto
    function cellOf(s) { // la cella di terra più vicina al luogo (un porto sta sulla riva)
      var best = -1, bd = 40;
      for (var cy = Math.round(s.y / STEP) - 3; cy <= Math.round(s.y / STEP) + 3; cy++) {
        for (var cx = Math.round(s.x / STEP) - 3; cx <= Math.round(s.x / STEP) + 3; cx++) {
          var d = Math.hypot(cx * STEP - s.x, cy * STEP - s.y);
          if (cx >= 0 && cy >= 0 && cx < cols && cy < rows && cost[cy * cols + cx] < Infinity && d < bd) { bd = d; best = cy * cols + cx; }
        }
      }
      return best;
    }

    // dal luogo alla cella allacciata più comoda (Dijkstra)
    function route(start) {
      var total = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), heap = [[0, start]];
      total[start] = 0;
      function push(e) {
        var j = heap.push(e) - 1;
        while (j) { var p = (j - 1) >> 1; if (heap[p][0] <= heap[j][0]) break; var t = heap[p]; heap[p] = heap[j]; heap[j] = t; j = p; }
      }
      function pop() {
        var top = heap[0], last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          for (var j = 0; ;) {
            var l = 2 * j + 1, m = j;
            if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
            if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1;
            if (m === j) break;
            var t = heap[m]; heap[m] = heap[j]; heap[j] = t; j = m;
          }
        }
        return top;
      }
      while (heap.length) {
        var e = pop(), c = e[1];
        if (e[0] > total[c]) continue;
        if (joint[c]) {
          var path = [c];
          while (from[path[0]] >= 0) path.unshift(from[path[0]]);
          return path;
        }
        var x = c % cols, y = Math.floor(c / cols);
        for (var dy = -1; dy <= 1; dy++) {
          for (var dx = -1; dx <= 1; dx++) {
            var nx = x + dx, ny = y + dy, k = ny * cols + nx;
            if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= cols || ny >= rows || cost[k] === Infinity) continue;
            if (dx && dy && (cost[y * cols + nx] === Infinity || cost[ny * cols + x] === Infinity)) continue;
            var step = (cost[k] + extra[k]) * (paved[k] ? 0.35 : 1) * (dx && dy ? 1.4142 : 1);
            if (total[c] + step < total[k]) { total[k] = total[c] + step; from[k] = c; push([total[k], k]); }
          }
        }
      }
      return null;
    }

    places.forEach(function (s) {
      var start = cellOf(s);
      if (start < 0) return;
      var path = joint[start] ? null : route(start);
      if (path && path.length > 2) {
        // un punto ogni due celle: la curva disegnata resta morbida e sulla terra
        // (dove saltarne uno taglierebbe sull'acqua, si tiene anche quello)
        var kept = path.filter(function (c, k) {
          if (k % 2 === 0 || k === path.length - 1) return true;
          var p = path[k - 1], q = path[k + 1];
          return !dry(((p % cols) + (q % cols)) / 2 * STEP, (Math.floor(p / cols) + Math.floor(q / cols)) / 2 * STEP);
        });
        var pts = kept.map(function (c) { return [(c % cols) * STEP, Math.floor(c / cols) * STEP]; });
        if (dry(s.x, s.y) && dry((s.x + pts[1][0]) / 2, (s.y + pts[1][1]) / 2)) pts[0] = [s.x, s.y]; // un porto sta sulla riva: la strada si ferma a terra
        pts[pts.length - 1] = joint[path[path.length - 1]].slice();
        w.roads.push(pts);
        path.forEach(function (c) { paved[c] = 1; });
        kept.forEach(function (c, k) { if (!joint[c]) joint[c] = pts[k]; });
      }
      if (!joint[start]) joint[start] = dry(s.x, s.y) ? [s.x, s.y] : [(start % cols) * STEP, Math.floor(start / cols) * STEP];
    });
  };

  // un ponte dove una strada scavalca un fiume, girato come la strada
  M.roadBridges = function (w, put) {
    function cross(a, b, c, d) {
      var rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
      if (!den) return null;
      var t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
      return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + ry * t] : null;
    }
    w.roads.forEach(function (road) {
      for (var i = 1; i < road.length; i++) {
        var a = road[i - 1], b = road[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        w.rivers.forEach(function (rv) {
          for (var k = 1; k < rv.length; k++) {
            var p = cross(a, b, rv[k - 1], rv[k]);
            // dentro una città il ponte non si vede: lo copre lei
            if (!p || w.stamps.some(function (s) { return (s.t === "bridge" && Math.hypot(s.x - p[0], s.y - p[1]) < 45) || ((s.t === "city" || s.t === "castle") && Math.hypot(s.x - p[0], s.y - p[1]) < 45); })) continue;
            put("bridge", p[0], p[1], 0.75);
            var bridge = w.stamps[w.stamps.length - 1];
            bridge.k = "wood"; // i fiumi sono stretti: una passerella di legno si legge meglio
            bridge.dx = Math.round((b[0] - a[0]) / l * 14);
            bridge.dy = Math.round((b[1] - a[1]) / l * 14);
          }
        });
      }
    });
  };
})(window.TFS_MAP);
