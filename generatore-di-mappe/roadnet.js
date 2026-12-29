/* Generatore di mappe: la rete di strade che "Genera" traccia tra i luoghi abitati (città, castelli, porti, villaggi),
   e i sentierini che da lì portano a fari, chiese, mulini, torri, templi e rovine. Meglio un collegamento in meno che uno
   fatto male: un percorso troppo tortuoso non si traccia. Una strada non va mai in acqua e non attraversa boschi, monti, paludi o altri luoghi: li aggira. I fiumi si passano solo
   su un ponte, messo dove il fiume corre dritto, di traverso, con le due teste all'asciutto e libere. */

(function (M) {
  "use strict";
  var STEP = 8;
  var ORDER = { city: 0, castle: 1, port: 2, village: 3, fort: 4, monastery: 5 };
  var AWAY = { temple: 0, belltower: 1, mill: 2, lighthouse: 3, tower: 4, ruins: 5, colossus: 6, obelisk: 7, tumulus: 8, cemetery: 9, oasis: 10, portal: 11, waterfall: 12, battlefield: 13 }; // qui nessuno abita: ci arriva un sentiero
  var TRAIL_MAX = 300; // oltre, il sentiero non vale la strada che fa
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  M.roadNetwork = function (w) {
    var C = M.CELL, ground = M.visualGround(w).h;
    var lines = w.rivers.map(function (rv) { return M.curve(rv); });
    var mouths = M.mouths(w);

    // ---------- dove non si passa (una maschera fitta come il terreno) ----------
    var mw = w.cols, mh = w.rows;
    var solid = new Uint8Array(mw * mh), soft = new Uint8Array(mw * mh), water = new Uint8Array(mw * mh), near = new Float32Array(mw * mh);
    function each(x0, y0, x1, y1, fn) {
      for (var y = Math.max(0, Math.ceil(y0 / C)); y <= Math.min(mh - 1, Math.floor(y1 / C)); y++) {
        for (var x = Math.max(0, Math.ceil(x0 / C)); x <= Math.min(mw - 1, Math.floor(x1 / C)); x++) fn(y * mw + x, x * C, y * C);
      }
    }
    for (var y = 0; y < mh; y++) {
      for (var x = 0; x < mw; x++) {
        var i = y * mw + x, sea = ground[i] < M.SEA + 0.006;
        if (!sea) continue;
        solid[i] = 1;
        each(x * C - 14, y * C - 14, x * C + 14, y * C + 14, function (k, px, py) {
          var d = Math.hypot(px - x * C, py - y * C);
          if (d <= C * 1.5) solid[k] = 1;
          else if (d < 14) near[k] = Math.max(near[k], 0.8);
        });
      }
    }
    function block(box) { each(box[0], box[1], box[2], box[3], function (k) { solid[k] = 1; }); }
    var stamps = w.stamps.filter(function (s) { return s.t !== "bridge" && !M.SEA_ONLY[s.t]; });
    // il disegno vero, non il suo riquadro: monti a triangolo, boschi e paludi a ovale (gli angoli restano liberi)
    var SPARE = { tree: 1, hill: 1, dunes: 1 };
    var PEAKS = { mountain: 1, hill: 1, volcano: 1 }, ROUND = { forest: 1, tree: 1, swamp: 1, dunes: 1 };
    function hits(s, px, py, grow) {
      var q = M.footBox(s, grow);
      if (px < q[0] || px > q[2] || py < q[1] || py > q[3]) return false;
      if (PEAKS[s.t]) return Math.abs(px - (q[0] + q[2]) / 2) <= (q[2] - q[0]) / 2 * Math.min(1, 0.2 + (py - q[1]) / (q[3] - q[1]));
      if (ROUND[s.t]) return Math.hypot((px - (q[0] + q[2]) / 2) / (q[2] - q[0]), (py - (q[1] + q[3]) / 2) / (q[3] - q[1])) <= 0.56;
      return true;
    }
    stamps.forEach(function (s) {
      var q = M.footBox(s, 2), layer = SPARE[s.t] ? soft : solid; // alberi, colline e dune sparsi: all'occorrenza si spostano
      each(q[0] - 14, q[1] - 14, q[2] + 14, q[3] + 14, function (k, px, py) {
        if (hits(s, px, py, 2)) layer[k] = 1;
        else {
          var d = Math.hypot(Math.max(q[0] - px, 0, px - q[2]), Math.max(q[1] - py, 0, py - q[3]));
          if (d < 14) near[k] = Math.max(near[k], 1.6 * (1 - d / 14));
        }
      });
      // i massi e i pini ai piedi dei monti si disegnano sopra le strade
      if ((s.t === "mountain" || s.t === "volcano") && M.footSpots) {
        M.footSpots(w, s).forEach(function (q) { block([q.x - 8 * q.size, q.y - 10 * q.size, q.x + 8 * q.size, q.y + 2 * q.size]); });
      }
    });
    lines.forEach(function (line) {
      line.forEach(function (p, k) {
        var wide = (3.4 + 6.2 * k / line.length) / 2 + 5;
        each(p[0] - wide - 12, p[1] - wide - 12, p[0] + wide + 12, p[1] + wide + 12, function (c, px, py) {
          var d = Math.hypot(px - p[0], py - p[1]);
          if (d <= wide) water[c] = 1;
          else if (d < wide + 12) near[c] = Math.max(near[c], 1.5); // le strade non costeggiano i fiumi appiccicate
        });
      });
    });

    function at(x, y) { return Math.round(y / C) * mw + Math.round(x / C); }
    function inside(x, y) { return x >= 8 && y >= 8 && x <= w.W - 8 && y <= w.H - 8; }
    function open(x, y) { var k = at(x, y); return inside(x, y) && !solid[k] && !soft[k] && !water[k]; }
    function clear(a, b) {
      var n = Math.max(1, Math.ceil(dist(a, b) / 3));
      for (var j = 0; j <= n; j++) if (!open(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n)) return false;
      return true;
    }

    // ---------- la griglia delle ricerche ----------
    var cols = Math.floor(w.W / STEP) + 1, rows = Math.floor(w.H / STEP) + 1, n = cols * rows;
    var free = new Uint8Array(n), thin = new Uint8Array(n), price = new Float32Array(n), links = [];
    for (var c = 0; c < n; c++) {
      var px = (c % cols) * STEP, py = Math.floor(c / cols) * STEP;
      free[c] = open(px, py) ? 1 : 0;
      thin[c] = !free[c] && inside(px, py) && !solid[at(px, py)] && !water[at(px, py)] ? 1 : 0; // occupata solo da roba che si può spostare
      price[c] = free[c] ? 1 + near[at(px, py)] : thin[c] ? 30 : Infinity;
    }
    function spot(c) { return [(c % cols) * STEP, Math.floor(c / cols) * STEP]; }
    // la casella libera più comoda da cui si va dritti a un punto
    function dock(p) {
      var best = -1, bd = 30;
      for (var cy = Math.round(p[1] / STEP) - 2; cy <= Math.round(p[1] / STEP) + 2; cy++) {
        for (var cx = Math.round(p[0] / STEP) - 2; cx <= Math.round(p[0] / STEP) + 2; cx++) {
          if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
          var k = cy * cols + cx, d = dist(spot(k), p);
          if (free[k] && d < bd && clear(spot(k), p)) { bd = d; best = k; }
        }
      }
      return best;
    }

    // ---------- dove si può mettere un ponte ----------
    lines.forEach(function (line) {
      var run = [0], k;
      for (k = 1; k < line.length; k++) run.push(run[k - 1] + dist(line[k - 1], line[k]));
      var total = run[run.length - 1];
      function point(s) {
        var j = 1;
        while (j < line.length - 1 && run[j] < s) j++;
        var u = (s - run[j - 1]) / (run[j] - run[j - 1] || 1);
        return [line[j - 1][0] + (line[j][0] - line[j - 1][0]) * u, line[j - 1][1] + (line[j][1] - line[j - 1][1]) * u];
      }
      for (var s = 22; s < total - 22; s += 6) {
        var mid = point(s), a0 = point(s - 14), b0 = point(s + 14);
        var t1 = Math.atan2(mid[1] - a0[1], mid[0] - a0[0]), t2 = Math.atan2(b0[1] - mid[1], b0[0] - mid[0]);
        var bend = Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1)));
        if (bend > 0.95) continue; // in un'ansa il ponte viene storto
        if (mouths.some(function (m) { return dist(m.at, mid) < 30; })) continue;
        var l = dist(a0, b0) || 1, nx = -(b0[1] - a0[1]) / l, ny = (b0[0] - a0[0]) / l;
        var half = (3.4 + 6.2 * s / total) / 2 + 10;
        var A = [mid[0] - nx * half, mid[1] - ny * half], B = [mid[0] + nx * half, mid[1] + ny * half];
        var A2 = [A[0] - nx * 10, A[1] - ny * 10], B2 = [B[0] + nx * 10, B[1] + ny * 10];
        // teste all'asciutto, niente altro sotto né un secondo ramo di fiume
        var ok = true;
        for (var u = -half - 10; u <= half + 10 && ok; u += 3) {
          var q = [mid[0] + nx * u, mid[1] + ny * u], cell = at(q[0], q[1]);
          if (!inside(q[0], q[1]) || solid[cell] || (Math.abs(u) > half - 3 && water[cell])) ok = false;
        }
        for (u = -half - 4; u <= half + 4 && ok; u += 4) {
          var bx = mid[0] + nx * u, by = mid[1] + ny * u;
          ok = !stamps.some(function (o) { return hits(o, bx, by, 9); });
        }
        if (!ok) continue;
        var a = dock(A2), b = dock(B2);
        if (a < 0 || b < 0 || a === b) continue;
        var link = { cells: [a, b], way: [A2, A, B, B2], mid: mid, n: [nx, ny], half: half, wide: s / total, cost: 6 + bend * 18, used: false };
        links.push(link);
      }
    });
    var hop = {};
    links.forEach(function (link) {
      [0, 1].forEach(function (side) {
        var from = link.cells[side];
        (hop[from] = hop[from] || []).push({ to: link.cells[1 - side], link: link, side: side });
      });
    });

    // ---------- la ricerca ----------
    var joint = new Array(n), paved = new Uint8Array(n), beside = new Uint8Array(n);
    // dalle caselle di partenza alla prima casella che va bene (Dijkstra)
    function route(starts, goal, force) {
      function go(k) { return free[k] || (force && thin[k]); }
      var total = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), via = new Array(n), heap = [];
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
      starts.forEach(function (c) {
        var cost = c.cell === undefined ? 0 : c.extra, k = c.cell === undefined ? c : c.cell;
        total[k] = cost;
        push([cost, k]);
      });
      function relax(c, k, step, link) {
        if (total[c] + step < total[k]) { total[k] = total[c] + step; from[k] = c; via[k] = link; push([total[k], k]); }
      }
      while (heap.length) {
        var e = pop(), c = e[1];
        if (e[0] > total[c]) continue;
        if (goal(c)) {
          var path = [{ c: c, via: via[c] }];
          while (from[path[0].c] >= 0) { var p = from[path[0].c]; path.unshift({ c: p, via: via[p] }); }
          return path;
        }
        var x = c % cols, y = Math.floor(c / cols);
        for (var dy = -1; dy <= 1; dy++) {
          for (var dx = -1; dx <= 1; dx++) {
            var nx = x + dx, ny = y + dy, k = ny * cols + nx;
            if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= cols || ny >= rows || !go(k)) continue;
            if (dx && dy && (!go(y * cols + nx) || !go(ny * cols + x))) continue;
            var cost = price[k] * (paved[k] ? 0.4 : beside[k] ? 2.6 : 1) * (dx && dy ? 1.4142 : 1); // niente strade gemelle
            relax(c, k, cost, null);
          }
        }
        (hop[c] || []).forEach(function (h) {
          relax(c, h.to, h.link.used ? h.link.half / 4 : h.link.half / 2 + h.link.cost, h);
        });
      }
      return null;
    }

    // ---------- dal percorso a gradini alla strada ----------
    // tratti dritti dove si può, poi punti vicini e un filo di serpeggio
    function ease(pts) {
      var out = [pts[0]], i = 0;
      while (i < pts.length - 1) {
        var j = Math.min(pts.length - 1, i + 14);
        for (; j > i + 1; j--) if (straight(pts, i, j)) break;
        out.push(pts[j]);
        i = j;
      }
      return out;
    }
    function straight(pts, i, j) {
      if (!clear(pts[i], pts[j])) return false;
      function weigh(a, b) {
        var m = Math.max(1, Math.ceil(dist(a, b) / 8)), sum = 0;
        for (var k = 0; k < m; k++) sum += 1 + near[at(a[0] + (b[0] - a[0]) * (k + 0.5) / m, a[1] + (b[1] - a[1]) * (k + 0.5) / m)];
        return sum / m * dist(a, b);
      }
      var was = 0;
      for (var k = i; k < j; k++) was += weigh(pts[k], pts[k + 1]);
      return weigh(pts[i], pts[j]) <= was * 1.04;
    }
    function dense(pts) {
      var out = [pts[0]];
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], l = dist(a, b), m = Math.ceil(l / 22);
        for (var j = 1; j <= m; j++) {
          var q = [a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m];
          if (j < m) {
            var wob = Math.sin((q[0] + q[1]) / 23) * 2.5, s = [q[0] - (b[1] - a[1]) / l * wob, q[1] + (b[0] - a[0]) / l * wob];
            if (clear(out[out.length - 1], s) && clear(s, [a[0] + (b[0] - a[0]) * (j + 1) / m, a[1] + (b[1] - a[1]) * (j + 1) / m])) q = s;
          }
          out.push(q);
        }
      }
      return out;
    }

    // ---------- i luoghi ----------
    // nei canyon non si passa; lungo le mura le strade non corrono (le attraversano, e lì si apre la porta)
    w.roads.forEach(function (road) {
      var kind = M.barrierOf(road);
      if (!kind) return;
      M.curve(road).forEach(function (p, k, all) {
        var a = all[Math.max(0, k - 1)];
        for (var u = 0; u <= 1; u += 0.25) {
          var x = a[0] + (p[0] - a[0]) * u, y = a[1] + (p[1] - a[1]) * u;
          each(x - 16, y - 16, x + 16, y + 16, function (c, px, py) {
            var d = Math.hypot(px - x, py - y);
            if (kind === "canyon" && d < 13) solid[c] = 1;
            else if (kind === "wall" && d < 15) near[c] = Math.max(near[c], 2.5);
          });
        }
      });
    });
    var places = stamps.filter(function (s) { return ORDER[s.t] !== undefined; })
      .sort(function (a, b) { return ORDER[a.t] - ORDER[b.t]; });
    function dry(x, y) { var k = at(x, y); return M.heightAt(w, x, y) >= M.SEA && M.heightAt(w, x - 4, y) >= M.SEA && M.heightAt(w, x + 4, y) >= M.SEA &&
      M.heightAt(w, x, y - 4) >= M.SEA && M.heightAt(w, x, y + 4) >= M.SEA && ground[k] >= M.SEA; }
    // il tratto dalla porta fino a dentro il disegno: all'asciutto, senza passare su altro
    // (un fiume solo se resta coperto dalla città, cioè nel mezzo del disegno)
    function walk(s, p) {
      var others = stamps.filter(function (o) { return o !== s; }).map(function (o) { return M.footBox(o, 2); });
      var own = M.footBox(s, -12), m = Math.ceil(dist([s.x, s.y], p) / 3);
      for (var j = 1; j <= m; j++) {
        var x = s.x + (p[0] - s.x) * j / m, y = s.y + (p[1] - s.y) * j / m;
        var hidden = x > own[0] && x < own[2] && y > own[1] && y < own[3];
        if (!dry(x, y) || (water[at(x, y)] && !(hidden && s.t === "city"))) return false;
        if (others.some(function (q) { return x > q[0] && x < q[2] && y > q[1] && y < q[3]; })) return false;
      }
      return true;
    }
    // le porte di un luogo: sotto, ai lati, sopra, appena fuori dal suo disegno
    function gates(s) {
      var q = M.footBox(s, 3);
      s.gates = [];
      var doors = [];
      [5, 16].forEach(function (far) {
        var l = q[0] - far, r = q[2] + far, t = q[1] - far, b = q[3] + far;
        doors.push([s.x, b], [l, s.y], [r, s.y], [s.x, t], [l, b], [r, b], [l, t], [r, t]);
      });
      doors.forEach(function (p) {
        var cell = dock(p), extra = p[1] > s.y && p[0] === s.x ? 0 : p[1] === s.y ? 6 : p[1] > s.y ? 9 : 14;
        if (cell >= 0 && walk(s, p) && !s.gates.some(function (g) { return g.cell === cell; })) s.gates.push({ cell: cell, p: p, extra: extra });
      });
    }
    places.forEach(gates);
    var nets = 0;
    function register(c, p, net) { if (!joint[c]) joint[c] = { p: p, net: net }; }

    // la strada lungo un percorso; head e tail: da dove comincia e finisce (la base di un luogo, un punto di un'altra strada)
    function lay(path, head, tail, net, mark) {
      var pieces = [[]], crossings = [];
      path.forEach(function (step) {
        if (step.via) {
          var way = step.via.side ? step.via.link.way.slice().reverse() : step.via.link.way;
          crossings.push({ way: way, link: step.via.link });
          pieces.push([]);
        }
        pieces[pieces.length - 1].push(spot(step.c));
      });
      var out = head.slice();
      pieces.forEach(function (piece, k) {
        var run = piece.slice();
        if (k) run.unshift(crossings[k - 1].way[3]);
        if (crossings[k]) run.push(crossings[k].way[0]);
        Array.prototype.push.apply(out, dense(ease(run)));
        if (crossings[k]) out.push(crossings[k].way[1], crossings[k].way[2]);
      });
      Array.prototype.push.apply(out, tail);
      out = out.filter(function (p, k) { return !k || dist(p, out[k - 1]) > 1.5; });
      if (out.length < 2) return;
      crossings.forEach(function (x) { x.link.used = true; });
      // ci si allaccia a metà tra due punti: lì la curva disegnata passa di sicuro
      for (var j = 1; j < out.length; j++) {
        var a = out[j - 1], b = out[j], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (!open(m[0], m[1]) && !open(a[0], a[1])) continue;
        var steps = Math.ceil(dist(a, b) / 4);
        for (var i = 0; i <= steps; i++) {
          var q = [a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps];
          var cx = Math.round(q[0] / STEP), cy = Math.round(q[1] / STEP), cell = cy * cols + cx;
          if (!free[cell]) continue;
          paved[cell] = 1;
          if (dist(q, m) < 16 && clear(spot(cell), m)) register(cell, m, net);
          for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) {
            var o = (cy + dy) * cols + cx + dx;
            if (o >= 0 && o < n) beside[o] = 1;
          }
        }
      }
      var road = out.map(function (p) { return [Math.round(p[0]), Math.round(p[1])]; });
      if (mark) M.roadMark(road, mark);
      w.roads.push(road);
    }
    function home(s, net) { s.gates.forEach(function (g) { joint[g.cell] = joint[g.cell] || { p: g.p, net: net, place: s }; }); }
    function gateAt(s, c) { return s.gates.filter(function (g) { return g.cell === c; })[0]; }
    // l'ultimo tratto: fino alla base del luogo, o fino al punto della strada a cui ci si allaccia
    function door(s) { return dry(s.x, s.y) ? [[s.x, s.y]] : []; } // un porto può stare proprio sulla riva
    function arrive(j) { return j.place ? [j.p].concat(door(j.place)) : [j.p]; } // fino dentro il luogo: la strada non si ferma alla porta

    // un percorso fatto bene: non gira troppo rispetto alla linea dritta
    function neat(path) {
      var long = 0;
      for (var i = 1; i < path.length; i++) long += dist(spot(path[i - 1].c), spot(path[i].c));
      return long <= dist(spot(path[0].c), spot(path[path.length - 1].c)) * 1.5 + 90;
    }
    var forced = false;
    function join(s) {
      if (!s.gates.length || s.joined) return;
      // c'è già una strada alla porta?
      if (s.gates.some(function (g) { return joint[g.cell] && joint[g.cell].place === s; })) return;
      var path = route(s.gates, function (c) { return joint[c] && joint[c].place !== s && !(forced && joint[c].net === s.net); }, forced);
      if (!path || !neat(path)) { if (!forced) home(s, s.net = nets++); return; }
      var end = joint[path[path.length - 1].c], gate = gateAt(s, path[0].c);
      lay(path, door(s).concat([gate.p]), arrive(end), end.net);
      s.joined = true;
      if (end.place) end.place.joined = true;
      home(s, end.net);
    }
    places.forEach(join);
    // chi è rimasto fuori perché chiuso da qualche albero o collina isolata: si apre un varco
    forced = true;
    places.forEach(join);
    // reti rimaste separate che si possono ancora unire
    for (var net = 0; net < nets; net++) {
      var mine = [];
      joint.forEach(function (j, c) { if (j && j.net === net) mine.push(c); });
      if (!mine.length) continue;
      var want = function (c) { return joint[c] && joint[c].net !== net; };
      var path = route(mine, want) || route(mine, want, true);
      if (!path || !neat(path)) continue;
      var a = joint[path[0].c], b = joint[path[path.length - 1].c];
      lay(path, a.place ? door(a.place).concat([a.p]) : [a.p], arrive(b), b.net);
      if (a.place) a.place.joined = true;
      if (b.place) b.place.joined = true;
      joint.forEach(function (j) { if (j && j.net === net) j.net = b.net; });
    }
    // i sentierini, dalla strada o dal paese più vicino; chi è troppo lontano resta senza
    var away = stamps.filter(function (s) { return AWAY[s.t] !== undefined; }).sort(function (a, b) { return AWAY[a.t] - AWAY[b.t]; });
    forced = false;
    away.forEach(function (s) {
      gates(s);
      if (!s.gates.length || s.gates.some(function (g) { return joint[g.cell]; })) return;
      var path = route(s.gates, function (c) { return !!joint[c]; });
      if (!path || !neat(path) || path.length * STEP > TRAIL_MAX) return;
      var end = joint[path[path.length - 1].c];
      lay(path, door(s).concat([gateAt(s, path[0].c).p]), arrive(end), end.net, "trail");
    });
    places.concat(away).forEach(function (s) { delete s.gates; delete s.joined; delete s.net; });
    // dove la strada si è aperta il varco non resta niente sopra
    var drawn = w.roads.map(function (road) { return M.curve(road); });
    w.stamps = w.stamps.filter(function (s) {
      return !SPARE[s.t] || !drawn.some(function (line) {
        return line.some(function (p, k) {
          return hits(s, p[0], p[1], 3) || (k && hits(s, (p[0] + line[k - 1][0]) / 2, (p[1] + line[k - 1][1]) / 2, 3));
        });
      });
    });

    // i ponti, solo dove una strada passa davvero: girati come la strada, lunghi quanto serve
    links.filter(function (l) { return l.used; }).forEach(function (l) {
      var x = Math.round(l.mid[0]), y = Math.round(l.mid[1]);
      if (w.stamps.some(function (s) { return s.t === "bridge" && Math.hypot(s.x - x, s.y - y) < 14; })) return;
      w.stamps.push({ t: "bridge", x: x, y: y, s: 0.75, v: 0, k: l.wide > 0.55 ? "stone" : "wood",
        dx: Math.round(l.n[0] * l.half), dy: Math.round(l.n[1] * l.half) });
    });
  };
})(window.TFS_MAP);
