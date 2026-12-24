/* Generatore di mappe: i fiumi che si fanno da sé. Un clic in un punto della terra e il fiume trova la strada fino al mare
   (o confluisce in un altro), girando attorno ai monti; si può far nascere da un lago o farlo finire in un delta. */

(function (M) {
  "use strict";
  var STEP = 16; // il passo della ricerca, in unità della mappa

  function land(w, x, y) { return M.heightAt(w, x, y) >= M.SEA; }

  // coda con priorità (mucchio binario) per la ricerca della strada più facile
  function heap() {
    var a = [];
    return {
      push: function (k, v) {
        var i = a.push([k, v]) - 1;
        while (i) {
          var p = (i - 1) >> 1;
          if (a[p][0] <= a[i][0]) break;
          var t = a[p]; a[p] = a[i]; a[i] = t; i = p;
        }
      },
      pop: function () {
        if (!a.length) return null;
        var top = a[0], last = a.pop();
        if (a.length) {
          a[0] = last;
          for (var i = 0; ;) {
            var l = 2 * i + 1, r = l + 1, m = i;
            if (l < a.length && a[l][0] < a[m][0]) m = l;
            if (r < a.length && a[r][0] < a[m][0]) m = r;
            if (m === i) break;
            var t = a[m]; a[m] = a[i]; a[i] = t; i = m;
          }
        }
        return top[1];
      }
    };
  }

  // la via dal punto fino al mare o a un fiume già tracciato; [] se non c'è
  M.autoRiver = function (w, from, own) {
    if (!land(w, from[0], from[1])) return [];
    var cols = Math.floor(w.W / STEP) + 1, rows = Math.floor(w.H / STEP) + 1, n = cols * rows;
    var noise = M.noiseMaker(w.seed + Math.round(from[0]) * 7 + Math.round(from[1]));
    var cost = new Float64Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), queue = heap();
    var rock = new Float32Array(n), joins = new Uint8Array(n);
    function cell(x, y) { return Math.max(0, Math.min(rows - 1, Math.round(y / STEP))) * cols + Math.max(0, Math.min(cols - 1, Math.round(x / STEP))); }
    w.stamps.forEach(function (s) { // i monti si aggirano, le colline un poco
      var heavy = { mountain: 9, volcano: 9, city: 6, castle: 6, village: 5, hill: 3 }[s.t];
      if (heavy) [[0, 0], [-1, 0], [1, 0], [0, -1]].forEach(function (d) { var c = cell(s.x + d[0] * STEP, s.y + d[1] * STEP); rock[c] = Math.max(rock[c], heavy * s.s); });
    });
    w.rivers.forEach(function (p) {
      if (p === own) return;
      for (var i = 1; i < p.length; i++) {
        var a = p[i - 1], b = p[i], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP);
        for (var j = 0; j <= k; j++) joins[cell(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k)] = 1;
      }
    });
    var start = cell(from[0], from[1]), end = -1;
    cost[start] = 0;
    queue.push(0, start);
    for (var c = queue.pop(); c !== null; c = queue.pop()) {
      var x = c % cols, y = (c - x) / cols;
      if (c !== start && (!land(w, x * STEP, y * STEP) || (joins[c] && Math.hypot(x * STEP - from[0], y * STEP - from[1]) > 70))) { end = c; break; }
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          var nx = x + dx, ny = y + dy;
          if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          var k = ny * cols + nx;
          // il rumore fa serpeggiare: le zone "facili" cambiano da un punto all'altro
          var bend = noise(nx / 5, ny / 5, 2);
          var next = cost[c] + (dx && dy ? 1.414 : 1) * (0.4 + bend * bend * 9 + rock[k]);
          if (next < cost[k]) {
            cost[k] = next;
            back[k] = c;
            queue.push(next, k);
          }
        }
      }
    }
    if (end < 0) return [];
    var pts = [];
    for (var i = end; i >= 0; i = back[i]) pts.push([(i % cols) * STEP, Math.floor(i / cols) * STEP]);
    pts.reverse();
    pts[0] = [from[0], from[1]];
    if (pts.length < 3) return [];
    // si addolcisce e si dirada
    for (var t = 0; t < 3; t++) {
      pts = pts.map(function (q, j) {
        if (!j || j === pts.length - 1) return q;
        return [(pts[j - 1][0] + 2 * q[0] + pts[j + 1][0]) / 4, (pts[j - 1][1] + 2 * q[1] + pts[j + 1][1]) / 4];
      });
    }
    pts = pts.filter(function (_, j) { return j % 2 === 0 || j === pts.length - 1; });
    // le anse: ogni punto si scosta di lato, di più dove il rumore lo dice
    return pts.map(function (q, j) {
      if (!j || j === pts.length - 1) return [Math.round(q[0]), Math.round(q[1])];
      var a = pts[j - 1], b = pts[j + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      var side = (j % 2 ? 1 : -1) * (4 + noise(j * 1.3, 7.7, 2) * 14);
      var x = q[0] - (b[1] - a[1]) / l * side, y = q[1] + (b[0] - a[0]) / l * side;
      return land(w, x, y) ? [Math.round(x), Math.round(y)] : [Math.round(q[0]), Math.round(q[1])];
    });
  };

  // il delta: poco prima della foce il fiume si apre in due rami che raggiungono il mare
  M.delta = function (w, river) {
    var end = river[river.length - 1];
    if (river.length < 5 || land(w, end[0], end[1])) return [];
    var at = river[river.length - 4], heading = Math.atan2(end[1] - at[1], end[0] - at[0]), out = [];
    [-0.6, 0.6].forEach(function (turn) {
      var a = heading + turn, pts = [at.slice()];
      for (var d = 12; d <= 240; d += 12) {
        var wob = Math.sin(d / 17 + turn * 4) * 5;
        var q = [Math.round(at[0] + Math.cos(a) * d - Math.sin(a) * wob), Math.round(at[1] + Math.sin(a) * d + Math.cos(a) * wob)];
        pts.push(q);
        if (!land(w, q[0], q[1])) { out.push(pts); break; }
      }
    });
    return out;
  };

  // un lago: si scava nella terra, con la riva irregolare
  M.lake = function (w, p, R) {
    var C = M.CELL, noise = M.noiseMaker(w.seed + 5);
    for (var y = Math.max(0, Math.floor((p[1] - R * 1.6) / C)); y <= Math.min(w.rows - 1, Math.ceil((p[1] + R * 1.6) / C)); y++) {
      for (var x = Math.max(0, Math.floor((p[0] - R * 1.6) / C)); x <= Math.min(w.cols - 1, Math.ceil((p[0] + R * 1.6) / C)); x++) {
        var i = y * w.cols + x;
        if (Math.hypot(x * C - p[0], (y * C - p[1]) * 1.3) < R * (0.6 + noise(x / 6, y / 6, 3) * 0.8) && w.h[i] >= M.SEA) {
          w.h[i] = 0.46;
          if (w.water) w.water[i] = 2;
        }
      }
    }
  };
})(window.TFS_MAP);
