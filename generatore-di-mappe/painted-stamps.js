/* Generatore di mappe: ciò che sta sopra il terreno nella tipologia "A colori": fiumi, campi, strade, montagne,
   ponti e l'ordine in cui si posano gli elementi (luce da nord ovest, come il terreno in painted.js). Gli elementi veri
   stanno in painted-land.js (naturali), painted-towns.js (artificiali) e painted-beasts.js. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var P = { ink: "#3a2413", fill: "#ead9b4", shade: "#a98a5f", leaf: "#3f5c2a", roof: "#a8492f", river: "#3f7188",
    road: "#6b4522", text: "#24140a", halo: "rgba(240,226,190,0.92)", grain: "", compass: "#d8bc78", noFrame: true };

  function path(g, pts) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  }
  function fill(g, pts, color) {
    path(g, pts);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function stroke(g, pts, color, width) {
    path(g, pts);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  // linea frastagliata tra due punti
  function jag(r, a, b, depth, amp) {
    if (!depth) return [a, b];
    var m = [(a[0] + b[0]) / 2 + (r() - 0.5) * amp, (a[1] + b[1]) / 2 + (r() - 0.5) * amp];
    return jag(r, a, m, depth - 1, amp * 0.55).concat(jag(r, m, b, depth - 1, amp * 0.55).slice(1));
  }

  // campi coltivati attorno ai paesi: qualche podere, ognuno di strisce affiancate che seguono la stessa piega
  function fieldSpots(w, s) {
    var r = M.rng(s.v + 101), out = [];
    var reach = (s.t === "city" ? 74 : 52) * s.s, farms = s.t === "city" ? 7 : 5, start = r() * 6.283;
    for (var i = 0; i < farms; i++) {
      var a = start + i * 6.283 / farms + (r() - 0.5) * 0.6, d = reach * (0.78 + r() * 0.3);
      var cx = s.x + Math.cos(a) * d, cy = s.y + Math.sin(a) * d * 0.62, turn = (r() - 0.5) * 0.6, n = 2 + Math.floor(r() * 3), long = 15 + r() * 9;
      var strip = 6 + r() * 2;
      for (var j = 0; j < n; j++) {
        var off = (j - (n - 1) / 2) * strip, x = cx - Math.sin(turn) * off, y = cy + Math.cos(turn) * off;
        var fw = long * (0.8 + r() * 0.3), fh = strip, tint = Math.floor(r() * 4), seed = Math.floor(r() * 1e6);
        if ([[-fw / 2 - 3, 0], [fw / 2 + 3, 0], [0, fh + 2], [0, -fh - 2]].some(function (p) { return M.heightAt(w, x + p[0], y + p[1]) < M.SEA + 0.02; })) continue;
        out.push({ x: x, y: y, w: fw, h: fh, turn: turn, tint: tint, seed: seed });
      }
    }
    return out;
  }
  // grano maturo, ortaggi, terra arata, erba tagliata: [fondo, solco, ciuffo]
  var CROPS = [["205,176,86", "124,96,36", "240,218,132"], ["112,134,52", "62,80,28", "164,180,82"],
    ["142,106,60", "88,60,30", "180,142,90"], ["166,170,74", "102,112,40", "204,204,112"]];
  function fields(g, w, s) {
    fieldSpots(w, s).forEach(function (q) {
      var r = M.rng(q.seed), c = CROPS[q.tint], fw = q.w / 2, fh = q.h / 2;
      function wob() { return (r() - 0.5) * 1.6; }
      var shape = [[-fw + wob(), -fh + wob() * 0.5], [wob() * 3, -fh + wob()], [fw + wob(), -fh + wob() * 0.5],
        [fw + wob(), fh + wob() * 0.5], [wob() * 3, fh + wob()], [-fw + wob(), fh + wob() * 0.5]];
      g.save();
      g.translate(q.x, q.y);
      g.rotate(q.turn);
      // la terra smossa attorno, sfumata nel prato
      stroke(g, shape.concat([shape[0]]), "rgba(96,92,38,0.13)", 3.6);
      stroke(g, shape.concat([shape[0]]), "rgba(96,82,34,0.2)", 1.6);
      fill(g, shape, "rgba(" + c[0] + ",0.66)");
      for (var y = -fh + 1; y < fh; y += 1.5) { // i solchi, mai dritti del tutto
        stroke(g, jag(r, [-fw + 0.6, y], [fw - 0.6, y + wob() * 0.3], 2, 0.8), "rgba(" + c[1] + ",0.42)", 0.45);
        for (var x = -fw + 1 + r() * 2; x < fw - 1; x += 1.6 + r() * 1.6) oval(g, x, y - 0.6, 0.55, 0.45, "rgba(" + c[2] + "," + (0.45 + r() * 0.4) + ")");
      }
      if (r() < 0.45) for (var bx = -fw; bx < fw; bx += 2.6 + r() * 2) { // una siepe su un lato
        var by = fh + 0.6 + wob() * 0.4, size = 0.9 + r() * 0.8;
        oval(g, bx + 0.5, by + 0.5, size * 1.2, size * 0.7, "rgba(30,34,10,0.35)");
        oval(g, bx, by, size, size * 0.85, "#4e6427");
        oval(g, bx - size * 0.3, by - size * 0.3, size * 0.55, size * 0.45, "#83993f");
      }
      g.restore();
    });
  }

  function river(g, pts) {
    var wide = M.widthOf(pts), n = pts.length - 1;
    // il percorso ammorbidito, a passi fitti: la larghezza cresce senza gradini dalla sorgente alla foce
    var line = [pts[0]];
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], last = i === n - 1;
      var from = i === 0 ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], to = last ? d : [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2];
      for (var k = 1; k <= 6; k++) {
        var t = k / 6, u = 1 - t;
        line.push([u * u * from[0] + 2 * u * t * b[0] + t * t * to[0], u * u * from[1] + 2 * u * t * b[1] + t * t * to[1]]);
      }
    }
    var m = line.length - 1;
    function half(i) { // metà larghezza nel punto i
      var t = i / m, spring = Math.min(1, t / 0.22);
      return (0.8 + 2.4 * t) * wide * (0.12 + 0.88 * spring);
    }
    // un nastro unico: niente giunture anche con i colori trasparenti
    function ribbon(color, grow, scale) {
      var left = [], right = [];
      for (var i = 0; i <= m; i++) {
        var p = line[Math.max(0, i - 1)], q = line[Math.min(m, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        var wob = Math.sin(i * 0.9) * 0.18 + Math.sin(i * 0.37 + 2) * 0.22, w = half(i) * scale + grow * Math.min(1, i / m / 0.15) + wob;
        w = Math.max(0.15, w);
        left.push([line[i][0] - (q[1] - p[1]) / l * w, line[i][1] + (q[0] - p[0]) / l * w]);
        right.push([line[i][0] + (q[1] - p[1]) / l * w, line[i][1] - (q[0] - p[0]) / l * w]);
      }
      fill(g, left.concat(right.reverse()), color);
    }
    ribbon("rgba(92,98,48,0.16)", 3.2, 1); // l'erba scura delle rive
    ribbon("rgba(70,66,34,0.28)", 1.5, 1);
    ribbon("rgba(51,36,20,0.7)", 0.95, 1); // il filo di riva, come attorno a mari e laghi
    ribbon("#a9bfa6", 0.35, 1); // l'acqua bassa
    ribbon("#6b9ca2", 0, 0.82);
    ribbon("rgba(58,112,134,0.7)", 0, 0.42);
    var r = M.rng(Math.round(pts[0][0] * 3 + pts[0][1]) + 7);
    for (i = 5; i < m; i += 3) { // riflessi
      var w = half(i), x = line[i][0] + (r() - 0.5) * w * 0.8, y = line[i][1] + (r() - 0.5) * w * 0.8, j = Math.min(m, i + 2);
      stroke(g, [[x, y], [x + (line[j][0] - line[i][0]) * 0.7, y + (line[j][1] - line[i][1]) * 0.7]],
        r() < 0.6 ? "rgba(196,222,214,0.5)" : "rgba(18,52,70,0.4)", 0.35 + wide * 0.2);
    }
    // la sorgente: qualche sasso bagnato dove il filo d'acqua esce
    for (i = 0; i < 5; i++) {
      var sx = pts[0][0] + (r() - 0.5) * 7 * wide, sy = pts[0][1] + (r() - 0.5) * 4 * wide, s = (0.8 + r() * 1.1) * Math.sqrt(wide);
      oval(g, sx + 0.5, sy + 0.6, s * 1.25, s * 0.7, "rgba(30,26,10,0.35)");
      oval(g, sx, sy, s, s * 0.75, "#8d8364");
      oval(g, sx - s * 0.25, sy - s * 0.25, s * 0.55, s * 0.4, "#c6bc98");
    }
  }

  // il fiume si cancella a poco a poco prima della riva: sotto resta l'acqua dell'estuario, dipinta come il mare
  function melt(g, m) {
    var x = m.at[0], y = m.at[1], dx = m.dir[0], dy = m.dir[1], back = 14 + m.width * 2, side = m.width + 6, far = 60;
    var grad = g.createLinearGradient(x - dx * back, y - dy * back, x, y);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.6)");
    grad.addColorStop(1, "rgba(0,0,0,1)");
    g.save();
    g.globalCompositeOperation = "destination-out";
    fill(g, [[x - dx * back - dy * side, y - dy * back + dx * side], [x + dx * far - dy * side, y + dy * far + dx * side],
      [x + dx * far + dy * side, y + dy * far - dx * side], [x - dx * back + dy * side, y - dy * back - dx * side]], grad);
    g.restore();
  }

  function oval(g, x, y, rx, ry, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  // il ponte, di lungo `half*2` e girato di `a`: l'impalcato segue la direzione, piloni e archi scendono sempre in verticale
  var SPAN = {
    stone: { deck: "#d9c9a4", side: "#9c8560", dark: "#5a4830", rail: "#f1e5c6", w: 6.5, rise: 5, step: 20 },
    wood: { deck: "#b0834f", side: "#6e4a28", dark: "#40290f", rail: "#d8ae72", w: 5.5, rise: 2, step: 13 },
    rope: { deck: "#a87c4a", side: "#6e4a28", dark: "#3a2413", rail: "#d9c08c", w: 4, rise: -6, step: 9 }
  };
  function span(g, half, a, kind) {
    var T = SPAN[kind] || SPAN.stone, cos = Math.cos(a), sin = Math.sin(a), nx = -sin, ny = cos;
    if (ny < 0) { nx = -nx; ny = -ny; } // il lato "davanti" è quello verso chi guarda
    var pieces = Math.max(2, Math.round(half * 2 / T.step)), n = pieces * 4;
    function at(t, side, up) { // t da 0 a 1 lungo il ponte; side da -1 (dietro) a 1 (davanti); up = quanto si alza
      var u = (t - 0.5) * 2 * half;
      return [cos * u + nx * side * T.w, sin * u + ny * side * T.w - (up || 0) - Math.sin(Math.PI * t) * T.rise * Math.min(1, half / 24)]; // i ponti corti si inarcano meno
    }
    function edge(side, up, from, to) {
      var out = [];
      for (var i = from === undefined ? 0 : from; i <= (to === undefined ? n : to); i++) out.push(at(i / n, side, up));
      return out;
    }
    var face = Math.abs(cos), deep = kind === "stone" ? 9 : 4;
    // l'ombra sull'acqua
    fill(g, edge(1, -deep - 4).concat(edge(-1, -deep - 4).reverse()), "rgba(15,20,25,0.25)");
    if (kind !== "rope") { // i piloni, con la schiuma attorno
      for (var p = 1; p < pieces; p++) {
        var q = at(p / pieces, 0.6), foot = q[1] + deep + 5, width = kind === "stone" ? 4.5 : 1.8;
        g.fillStyle = "rgba(225,238,232,0.55)";
        g.beginPath();
        g.ellipse(q[0], foot, width + 2.5, 2, 0, 0, Math.PI * 2);
        g.fill();
        fill(g, [[q[0] - width / 2, q[1]], [q[0] + width / 2, q[1]], [q[0] + width / 2, foot], [q[0] - width / 2, foot]], T.side);
        stroke(g, [[q[0] - width / 2, q[1]], [q[0] - width / 2, foot]], T.dark, 0.8);
      }
    }
    if (kind === "stone" && face > 0.25) { // il fianco con gli archi
      fill(g, edge(1, 0).concat(edge(1, -deep).reverse()), T.side);
      for (var s = 0; s < pieces; s++) {
        var from = at((s + 0.16) / pieces, 1), to = at((s + 0.84) / pieces, 1), mid = at((s + 0.5) / pieces, 1);
        g.fillStyle = "rgba(28,34,40,0.85)";
        g.beginPath();
        g.moveTo(from[0], from[1] + deep);
        g.quadraticCurveTo(mid[0], mid[1] - 1, to[0], to[1] + deep);
        g.fill();
        for (var w = 0; w <= 8; w++) { // i conci dell'arco
          var t = w / 8, u = 1 - t;
          var x = u * u * from[0] + 2 * u * t * mid[0] + t * t * to[0], y = u * u * (from[1] + deep) + 2 * u * t * (mid[1] - 1) + t * t * (to[1] + deep);
          M.kit.oval(g, x, y - 1, 1.1, 1, w % 2 ? "#d9c7a0" : "#c1ac82");
        }
      }
      stroke(g, edge(1, -deep), T.dark, 1);
      M.kit.masonry(g, M.rng(Math.round(half)), edge(1, 0).concat(edge(1, -deep).reverse()), 3);
    } else if (kind === "wood") stroke(g, edge(1, -2.5), T.side, 3);
    // l'impalcato
    var floor = edge(1, 0).concat(edge(-1, 0).reverse());
    fill(g, floor, T.deck);
    M.kit.dabs(g, floor, M.rng(Math.round(half) + 3), Math.round(half * 2), ["rgba(255,236,196,0.35)", "rgba(60,38,14,0.28)"], 1.6, 0.7, a);
    if (kind === "stone") { // il selciato, pietra per pietra
      var rs = M.rng(Math.round(half) + 11), cols = Math.max(4, Math.round(half * 2 / 3.6));
      for (var row = 0; row < 4; row++) for (var c = 0; c < cols; c++) {
        var t0 = (c + (row % 2) * 0.5) / cols, t1 = Math.min(1, t0 + 0.86 / cols), s0 = -0.92 + row * 0.47, s1 = s0 + 0.38;
        if (t0 >= 1) continue;
        var cobble = [at(t0, s0), at((t0 + t1) / 2, s0 - 0.03), at(t1, s0), at(t1, s1), at((t0 + t1) / 2, s1 + 0.03), at(t0, s1)];
        fill(g, cobble, ["#c7b38a", "#b6a079", "#d5c39a", "#a8936f"][Math.floor(rs() * 4)]);
        stroke(g, [cobble[0], cobble[1], cobble[2]], "rgba(255,244,214,0.55)", 0.4);
        stroke(g, [cobble[3], cobble[4], cobble[5]], "rgba(62,44,24,0.55)", 0.45);
      }
    }
    if (kind === "rope") for (var k = 1; k < n; k++) stroke(g, [at(k / n, -1), at(k / n, 1)], "rgba(60,40,18,0.35)", 0.7);
    if (kind === "rope") { // corde tese fra i pali alle due rive
      [-1, 1].forEach(function (side) {
        var rope = [];
        for (var i = 0; i <= n; i++) rope.push(at(i / n, side, 9 - Math.sin(Math.PI * i / n) * 3.5));
        for (i = 2; i < n; i += 3) stroke(g, [at(i / n, side), rope[i]], "rgba(70,48,22,0.8)", 0.7);
        stroke(g, rope, "#5a4424", 2);
        stroke(g, rope, T.rail, 1.2);
        for (i = 1; i < n; i += 2) stroke(g, [[rope[i][0] - 0.5, rope[i][1] - 0.7], [rope[i][0] + 0.5, rope[i][1] + 0.7]], "#6e5530", 0.45);
        [0, 1].forEach(function (t) { stroke(g, [at(t, side), at(t, side, 12)], T.dark, 2.6); });
      });
      return;
    }
    if (kind === "wood") for (var j = 1; j < n; j++) { // le assi, una per una, con i chiodi
      var p0 = at(j / n, -1), p1 = at(j / n, 1);
      stroke(g, [p0, p1], "rgba(48,28,10,0.75)", 0.55);
      stroke(g, [[p0[0] + 0.7, p0[1]], [p1[0] + 0.7, p1[1]]], "rgba(255,220,164,0.45)", 0.45);
      [-0.75, 0.75].forEach(function (k) { var c = at((j + 0.5) / n, k); M.kit.oval(g, c[0], c[1], 0.35, 0.35, "#2c1a0a"); });
    }
    [-1, 1].forEach(function (side) { // parapetti
      var up = kind === "stone" ? 3 : 4.5;
      if (kind === "stone") fill(g, edge(side, up).concat(edge(side, 0).reverse()), side > 0 ? "#c4b08a" : "#b09b74");
      else for (var i = 0; i <= pieces; i++) stroke(g, [at(i / pieces, side), at(i / pieces, side, up)], T.dark, 1.6);
      if (kind === "stone") M.kit.masonry(g, M.rng(Math.round(half) + side), edge(side, up).concat(edge(side, 0).reverse()), 1.8);
      else stroke(g, edge(side, up * 0.55), T.side, 0.9);
      stroke(g, edge(side, up), T.rail, 1.4);
      stroke(g, edge(side, 0), T.dark, 0.7);
    });
    if (kind === "stone") { // i quattro cippi alle testate
      [0, 1].forEach(function (t) {
        [-1, 1].forEach(function (side) {
          var c = at(t, side);
          fill(g, [[c[0] - 2.2, c[1] + 1], [c[0] - 2.2, c[1] - 6], [c[0] + 2.2, c[1] - 6], [c[0] + 2.2, c[1] + 1]], "#e3d3ad");
          stroke(g, [[c[0] - 2.2, c[1] + 1], [c[0] - 2.2, c[1] - 6], [c[0] + 2.2, c[1] - 6], [c[0] + 2.2, c[1] + 1]], T.dark, 0.6);
        });
      });
    }
  }

  // gli altri disegni li aggiungono painted-land.js, painted-towns.js e painted-beasts.js
  var DRAW = { bridge: span };

  M.PAINTED = P;
  // gli attrezzi e l'elenco dei disegni servono anche a painted-beasts.js (mostri, meraviglie e barche)
  M.kit = { path: path, fill: fill, stroke: stroke, jag: jag, oval: oval };
  M.DRAW = DRAW;
  // i sassi, i pini e i campi fanno parte del monte o del paese: toccandoli si sceglie quello
  M.partOf = function (w, stamps, p) {
    for (var i = stamps.length - 1; i >= 0; i--) {
      var s = stamps[i];
      if (Math.abs(s.x - p.x) > 140 * s.s || Math.abs(s.y - p.y) > 100 * s.s) continue;
      if ((s.t === "mountain" || s.t === "volcano") && footSpots(w, s).some(function (q) { return Math.hypot(q.x - p.x, q.y - 6 * q.size - p.y) < 12 * q.size; })) return s;
      if (farmed(w, s) && fieldSpots(w, s).some(function (q) { return Math.abs(q.x - p.x) < q.w / 2 && Math.abs(q.y - p.y) < q.h / 2; })) return s;
    }
    return null;
  };
  // disegna sopra il terreno dipinto tutto quello che c'è sulla mappa, tranne i nomi
  // attorno a monti e vulcani: massi e piccoli pini, a seconda del terreno
  // dove cadono: serve a disegnarli e a sapere di quale monte sono quando li si tocca
  function footSpots(w, s) {
    var r = M.rng(s.v + 7), out = [];
    for (var i = 0; i < 6; i++) {
      var a = r() * 6.283, d = (s.t === "volcano" ? 46 + r() * 20 : 30 + r() * 20) * s.s, x = s.x + Math.cos(a) * d, y = s.y + 4 + Math.abs(Math.sin(a)) * d * 0.45, size = (0.3 + r() * 0.3) * s.s;
      var tree = s.t === "mountain" && s.k !== "arid" && r() < (s.k === "cap" ? 0.3 : 0.7);
      if (M.heightAt(w, x, y) >= M.SEA + 0.02) out.push({ x: x, y: y, size: size, tree: tree });
    }
    return out;
  }
  M.footSpots = footSpots;
  function foothills(g, w, s) {
    footSpots(w, s).forEach(function (q) {
      var size = q.size;
      g.save();
      g.translate(q.x, q.y);
      g.scale(size, size);
      if (q.tree) M.kit.pine(g, 0, 0, 1.1, s.k === "snow" ? 1 : 0);
      else {
        var tone = s.t === "volcano" ? ["#8a6a5c", "#5a4a44", "#2c2320"] : s.k === "snow" ? ["#eef2f4", "#b2c0cc", "#6f8094"] : s.k === "arid" ? ["#e3a56a", "#b06c40", "#75391f"] : ["#cfb088", "#97774f", "#5e452f"];
        M.kit.ground(g, 3, 1, 11, 4, 0.4);
        M.kit.boulder(g, M.rng(Math.round(q.x * 3 + q.y)), 0, 1, 17, 10, tone);
      }
      g.restore();
    });
  }

  function farmed(w, s) { // campi solo sul prato
    var i = Math.round(s.y / M.CELL) * w.cols + Math.round(s.x / M.CELL);
    return (s.t === "village" || s.t === "city") && (!w.paint || w.paint[i] <= 1);
  }
  function snowy(w, s) {
    var i = Math.round(s.y / M.CELL) * w.cols + Math.round(s.x / M.CELL);
    return w.paint && w.paint[i] === 2 ? 1 : 0;
  }
  function reach(s) { return 140 * s.s + Math.max(Math.abs(s.dx || 0), Math.abs(s.dy || 0)); }

  // Gli elementi stanno su un foglio trasparente tenuto da parte: mentre si dipinge il terreno si ricopia e basta,
  // e quando cambia un elemento, un fiume o una strada si ridisegnano solo i riquadri attorno a lui
  var sheet = null, kept = null;

  // i riquadri [x1, y1, x2, y2] lungo un percorso, a pezzi di pochi punti: con il margine per la sua larghezza
  function along(boxes, pts, pad) {
    for (var i = 0; i < pts.length; i += 4) {
      var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (var j = Math.max(0, i - 1); j < Math.min(pts.length, i + 6); j++) {
        x1 = Math.min(x1, pts[j][0]); y1 = Math.min(y1, pts[j][1]); x2 = Math.max(x2, pts[j][0]); y2 = Math.max(y2, pts[j][1]);
      }
      boxes.push([x1 - pad, y1 - pad, x2 + pad, y2 + pad]);
    }
  }
  // fiumi, strade e foci com'erano disegnati: la firma di ognuno e i riquadri che occupa
  function traces(seen, mouths) {
    var out = new Map();
    // i riquadri si calcolano subito: il percorso si allunga sul posto mentre lo si disegna
    function path(tag, pts) { var key = tag + JSON.stringify(pts) + M.widthOf(pts), boxes = []; along(boxes, pts, 14 + (tag === "s" ? 24 : 10) * M.widthOf(pts)); out.set(key, boxes); }
    // una porta nelle mura compare o sparisce con la strada: i suoi riquadri sono quelli, larghi, del percorso
    seen.rivers.forEach(function (pts) { path("r", pts); });
    seen.roads.forEach(function (pts) { path("s", pts); });
    mouths.forEach(function (m) {
      var r = 70 + m.width * 2;
      out.set("m" + [m.at, m.dir, m.width].join(), [[m.at[0] - r, m.at[1] - r, m.at[0] + r, m.at[1] + r]]);
    });
    return out;
  }
  function touches(boxes, x1, y1, x2, y2) {
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (x2 > b[0] && x1 < b[2] && y2 > b[1] && y1 < b[3]) return true;
    }
    return false;
  }

  M.paintThings = function (g, w) {
    var k = M.exportK || Math.max(0.75, Math.min(M.light ? 1.5 : 2, Math.ceil(g.getTransform().a * 4 - 0.2) / 4));
    var seen = M.shown(w), season = M.season(w);
    var items = new Map();
    seen.stamps.forEach(function (s) {
      var key = [s.t, s.x, s.y, s.s, s.v, s.k, s.dx, s.dy, s.r, s.f, farmed(w, s), snowy(w, s)].join();
      items.set(key, [s.x, s.y, reach(s)]);
    });
    var mouths = M.mouths(w), paths = traces(seen, mouths);
    var whole = !kept || kept.world !== w || kept.k !== k || kept.season !== season;
    var boxes = [];
    function grow(q) { boxes.push([q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]]); }
    if (!whole) {
      items.forEach(function (q, key) { if (!kept.items.has(key)) grow(q); });
      kept.items.forEach(function (q, key) { if (!items.has(key)) grow(q); });
      paths.forEach(function (cover, key) { if (!kept.paths.has(key)) Array.prototype.push.apply(boxes, cover); });
      kept.paths.forEach(function (cover, key) { if (!paths.has(key)) Array.prototype.push.apply(boxes, cover); });
    }
    if (whole || boxes.length) {
      if (!sheet) sheet = document.createElement("canvas");
      if (whole) {
        sheet.width = Math.round(w.W * k);
        sheet.height = Math.round(w.H * k);
      }
      var pen = sheet.getContext("2d");
      pen.save();
      pen.scale(k, k);
      if (!whole) {
        // ai pixel interi, per non lasciare righe tra il pezzo nuovo e il resto
        boxes = boxes.map(function (b) { return [Math.floor(b[0] * k) / k, Math.floor(b[1] * k) / k, Math.ceil(b[2] * k) / k, Math.ceil(b[3] * k) / k]; });
        pen.beginPath();
        boxes.forEach(function (b) { pen.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); });
        pen.clip();
        pen.clearRect(0, 0, w.W, w.H);
      }
      things(pen, w, whole ? null : boxes, seen, season, mouths);
      pen.restore();
      kept = { world: w, k: k, season: season, items: items, paths: paths };
      shadeOf = ""; // il foglio è cambiato: la tinta si rifà
    }
    g.drawImage(tinted(sheet, M.art), 0, 0, sheet.width / k, sheet.height / k);
    // dopo l'immagine grande il foglio si butta: occupa troppa memoria e allo schermo non serve
    if (M.exportK) { sheet = null; kept = null; shade = null; shadeOf = ""; }
  };

  // negli stili d'artista anche gli elementi cambiano mano: si scolorano e si tingono come la carta
  var shade = null, shadeOf = ""; // la tinta si rifà solo quando il foglio o lo stile cambiano
  var TINTS = { water: [0, "#fdf6e8"], atlas: [0.6, "#ecd2a0"], engrave: [1, "#f1e6cc"] };
  function tinted(src, art) {
    var t = TINTS[art];
    if (!t) return src;
    if (shade && shadeOf === art) return shade;
    shadeOf = art;
    if (!shade) shade = document.createElement("canvas");
    if (shade.width !== src.width || shade.height !== src.height) { shade.width = src.width; shade.height = src.height; }
    var g = shade.getContext("2d");
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.clearRect(0, 0, shade.width, shade.height);
    g.drawImage(src, 0, 0);
    if (t[0]) {
      g.globalCompositeOperation = "saturation";
      g.globalAlpha = t[0];
      g.fillStyle = "#808080";
      g.fillRect(0, 0, shade.width, shade.height);
    }
    g.globalCompositeOperation = "multiply";
    g.globalAlpha = art === "water" ? 0.6 : 1;
    g.fillStyle = t[1];
    g.fillRect(0, 0, shade.width, shade.height);
    g.globalCompositeOperation = "destination-in";
    g.globalAlpha = art === "water" ? 0.92 : 1;
    g.drawImage(src, 0, 0);
    return shade;
  }

  function things(g, w, boxes, seen, season, mouths) {
    function inside(s) { var r = reach(s); return !boxes || touches(boxes, s.x - r, s.y - r, s.x + r, s.y + r); }
    // ciò che è fatto di terreno va sotto a tutto, così non copre i piedi di monti e paesi
    var list = seen.stamps.filter(inside).sort(function (a, b) { return under(a) - under(b) || a.y - b.y; });
    function under(s) { return s.t === "dunes" ? 0 : s.t === "marker" ? 2 : 1; } // i segnaposto stanno sopra a tutto
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    list.forEach(function (s) { if (farmed(w, s)) fields(g, w, s); });
    seen.rivers.forEach(function (pts) { if (pts.length > 1) river(g, pts); });
    mouths.forEach(function (m) { melt(g, m); }); // alle foci il colore del fiume si scioglie in quello del mare
    M.byDepth(seen.roads).forEach(function (pts) { M.drawRoad(g, pts, "#6b4522", true); });
    M.drawGates(g, seen.roads, true);
    list.forEach(function (s) { if (s.t === "mountain" || s.t === "volcano") foothills(g, w, s); });
    list.forEach(function (s) {
      // d'inverno la neve è ovunque; d'autunno le chiome si accendono
      M.fall = season === "autumn";
      M.drawThing(g, s, season === "winter" ? 1 : snowy(w, s));
      M.fall = false;
    });
    g.restore();
  }

  // Disegna un elemento con la sua grandezza, l'eventuale rotazione (r) e specchio (f); torna falso se non ha un disegno dipinto
  M.drawThing = function (g, s, snow) {
      var fn = DRAW[s.t];
      if (!fn) return false;
      g.save();
      g.translate(s.x, s.y);
      if (s.t === "bridge") { // tirato a mano (centro e mezzo percorso) o messo con un clic
        g.scale(s.s, s.s);
        if (s.dx !== undefined) span(g, Math.hypot(s.dx, s.dy) / s.s, Math.atan2(s.dy, s.dx), s.k);
        else span(g, 24, (s.r || 0) * (s.f ? -1 : 1), s.k);
        g.restore();
        return true;
      }
      // gli altri si dipingono una volta sola, alla scala che serve, e poi si ricopiano (M.sprite, in painted-brush.js)
      // su telefono e tablet (M.light, editor.js) meno varianti e meno misure: molti meno disegni da dipingere e da tenere in memoria
      var m = g.getTransform(), size = Math.hypot(m.a, m.b) * s.s;
      var k = Math.min(M.light ? 5 : 10, Math.max(1, Math.ceil(size * 2) / 2));
      var art = M.sprite(s.t, s.v % (M.light ? 8 : 60), snow || 0, s.k, k, s.r || 0, s.f ? 1 : 0, M.fall ? 1 : 0);
      g.scale(s.s, s.s);
      g.drawImage(art.canvas, art.x, art.y, art.w, art.h);
      g.restore();
      return true;
  };
})(window.TFS_MAP);
