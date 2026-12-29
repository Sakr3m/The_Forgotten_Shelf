/* Generatore di mappe: cascata, oasi, portale, gorgo, scogli, cimitero, campo di battaglia, monastero, forte, segnaposto
   e relitto, nella tipologia "A colori". Gli attrezzi vengono da painted-brush.js, painted-land.js, painted-towns.js e painted-beasts.js. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var K = M.kit, fill = K.fill, stroke = K.stroke, jag = K.jag, oval = K.oval, ink = K.ink, linear = K.linear,
    blob = K.blob, ground = K.ground, boulder = K.boulder, stones = K.stones, tufts = K.tufts, masonry = K.masonry, flag = K.flag;
  var TAU = Math.PI * 2;
  var ROCK = ["#d9b886", "#ae8a5c", "#5e452f"], GREY = ["#c6b898", "#8c7c60", "#544838"];
  function rect(x1, y1, x2, y2) { return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]; }
  function solid(g, pts, color, width) { fill(g, pts, color); ink(g, pts, width || 0.45); }
  function foam(g, r, x, y, rx, ry, n) {
    for (var i = 0; i < n; i++) oval(g, x + (r() - 0.5) * rx * 2, y + (r() - 0.5) * ry * 2, 0.8 + r() * 1.6, 0.6 + r() * 0.7, "rgba(238,249,246,0.85)");
  }

  // una parete di roccia a sfaccettature, come quelle delle alture: luce a sinistra, ombra a destra, crepe e cenge col muschio
  function cliff(g, r, pts, tones, moss, snow) {
    var b = [1e9, 1e9, -1e9, -1e9];
    pts.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
    fill(g, pts, tones[1]);
    K.inside(g, pts, function () {
      var w = b[2] - b[0], h = b[3] - b[1], i, x, y;
      fill(g, [[b[0], b[1]], [b[0] + w * 0.42, b[1]], [b[0] + w * 0.22, b[3]], [b[0], b[3]]], tones[0]);
      fill(g, [[b[0] + w * 0.68, b[1]], [b[2], b[1]], [b[2], b[3]], [b[0] + w * 0.8, b[3]]], tones[2]);
      for (i = 0; i < 6; i++) { // lame di roccia che scendono
        x = b[0] + w * (0.08 + i * 0.165) + (r() - 0.5) * 4;
        var line = jag(r, [x, b[1] + r() * h * 0.2], [x + (r() - 0.35) * 9, b[3]], 4, 4.5);
        fill(g, line.concat(line.slice().reverse().map(function (p) { return [p[0] + 3.4, p[1]]; })), "rgba(52,30,14,0.22)");
        stroke(g, line, "rgba(40,22,10,0.7)", 0.75);
        stroke(g, line.map(function (p) { return [p[0] - 1.1, p[1]]; }), "rgba(255,232,188,0.55)", 0.55);
      }
      for (i = 0; i < 9; i++) {
        x = b[0] + r() * w; y = b[1] + h * (0.2 + r() * 0.75);
        var ledge = jag(r, [x, y], [x + 4 + r() * 6, y + (r() - 0.5) * 2], 2, 1.6);
        stroke(g, ledge, "rgba(40,22,10,0.55)", 0.8);
        stroke(g, ledge.map(function (p) { return [p[0], p[1] - 0.9]; }), "rgba(255,232,188,0.6)", 0.6);
        if (moss && r() < 0.65) for (var m = 0; m < 4; m++) oval(g, x + r() * 7, y - 1 + r(), 0.8 + r() * 1.2, 0.6, snow > 0.5 ? "rgba(246,250,250,0.9)" : r() < 0.5 ? "rgba(84,108,36,0.85)" : "rgba(138,152,60,0.8)");
      }
      K.dabs(g, pts, r, Math.round(w * h / 12), ["rgba(255,232,188,0.28)", "rgba(46,26,12,0.3)"], 2.2, 0.5, 1.9);
    });
    ink(g, pts, 0.7);
  }
  var TAN = ["#d4b586", "#a9855c", "#6c4e35"];

  function waterfall(g, v, snow) {
    var r = M.rng(v + 101), i, k;
    ground(g, 8, 8, 40, 13, 0.42);
    // le due spalle di roccia e, in mezzo, la gola da cui l'acqua si butta
    var back = jag(r, [-12, -2], [-10, -31], 3, 3).concat(jag(r, [-10, -31], [10, -32], 3, 2).slice(1), jag(r, [10, -32], [13, -2], 3, 3).slice(1));
    cliff(g, r, back, ["#8c6c4a", "#6c5038", "#4a3424"], false, snow);
    var left = jag(r, [-34, 6], [-28, -16], 3, 4).concat(jag(r, [-28, -16], [-21, -34], 3, 4).slice(1), jag(r, [-21, -34], [-8, -29], 3, 3).slice(1), jag(r, [-8, -29], [-9, -12], 2, 3).slice(1), [[-14, -9], [-11, 6]]);
    var right = jag(r, [9, -30], [20, -37], 3, 3).concat(jag(r, [20, -37], [29, -18], 3, 5).slice(1), jag(r, [29, -18], [36, 7], 3, 4).slice(1), [[11, 7], [14, -10], [9, -14]]);
    cliff(g, r, left, TAN, true, snow);
    cliff(g, r, right, TAN, true, snow);
    // l'erba (o la neve) in cima alle spalle
    [[-18, -31, 10, 3.6], [19, -33.5, 9, 3.8]].forEach(function (p) {
      var cap = blob(r, p[0], p[1], p[2], p[3], 0.45, 16);
      fill(g, cap, snow > 0.5 ? "#eef3f2" : "#66802c");
      fill(g, blob(r, p[0] - 2, p[1] - 1, p[2] * 0.6, p[3] * 0.55, 0.4, 12), snow > 0.5 ? "#ffffff" : "#8ea440");
      ink(g, cap, 0.45);
    });
    [[-24, -30, 0.62], [-16, -33, 0.5], [-28, -20, 0.4], [16, -35, 0.55], [24, -30, 0.66]].forEach(function (p) { K.pine(g, p[0], p[1], p[2], snow); });
    // il salto: un primo getto, la conca a metà, e il secondo più largo
    function sheet(x0, y0, w0, x1, y1, w1) {
      var l = [[x0 - w0, y0], [x0 - w0 * 1.15, (y0 + y1) / 2], [x1 - w1, y1]], rr = [[x1 + w1, y1], [x0 + w0 * 1.15, (y0 + y1) / 2], [x0 + w0, y0]];
      var all = l.concat(rr);
      fill(g, all, linear(g, 0, y0, 0, y1, ["#4f93a6", "#a8d6dc", "#f2fcfb"]));
      K.inside(g, all, function () {
        for (var n = 0; n < w1 * 3; n++) {
          var u = r(), x = x0 + (u - 0.5) * w0 * 2, xx = x1 + (u - 0.5) * w1 * 2, t = r() * 0.55;
          stroke(g, [[x + (xx - x) * t, y0 + (y1 - y0) * t], [x + (xx - x) * (t + 0.45), y0 + (y1 - y0) * (t + 0.45)]], r() < 0.6 ? "rgba(255,255,255,0.85)" : "rgba(40,100,122,0.6)", 0.4 + r() * 0.7);
        }
      });
      stroke(g, l, "rgba(34,70,84,0.75)", 0.6);
      stroke(g, rr, "rgba(34,70,84,0.75)", 0.6);
      stroke(g, [[x0 - w0, y0 + 0.3], [x0, y0 - 0.8], [x0 + w0, y0 + 0.3]], "#f6fffd", 1.5);
    }
    function spray(x, y, w, n) {
      for (var s = 0; s < n; s++) {
        var px = x + (r() - 0.5) * w * 2, py = y + (r() - 0.5) * w * 0.45, rad = 0.7 + r() * 2;
        oval(g, px, py + 0.6, rad, rad * 0.75, "rgba(120,180,190,0.6)");
        oval(g, px - 0.3, py, rad * 0.75, rad * 0.55, "rgba(246,255,253,0.93)");
      }
    }
    sheet(0, -30, 4.2, 0, -15, 6.5);
    var basin = blob(r, 0, -13.5, 10, 3.4, 0.25, 18);
    fill(g, basin, "#5e9fae");
    ink(g, basin, 0.5);
    spray(0, -15, 6, 14);
    sheet(0.5, -12.5, 6, 0.5, 5, 9.5);
    // la pozza e il ruscello che ne esce
    var pool = blob(r, 0, 10, 22, 8.4, 0.18, 28);
    var shore = pool.map(function (p) { return [p[0] * 1.12, 10 + (p[1] - 10) * 1.2]; });
    fill(g, shore, "#8d7450");
    fill(g, pool, linear(g, 0, 2, 0, 19, ["#b9e2e2", "#4f98a8", "#2c6478"]));
    ink(g, pool, 0.6);
    K.inside(g, pool, function () {
      [[13, 4.6], [17.5, 6.4], [21, 8]].forEach(function (p, n) {
        g.beginPath();
        g.ellipse(0.5, 7, p[0], p[1], 0, 0.1, Math.PI - 0.1);
        g.strokeStyle = "rgba(236,252,250," + (0.75 - n * 0.2) + ")";
        g.lineWidth = 0.8;
        g.stroke();
      });
    });
    spray(0.5, 6.5, 11, 46);
    for (i = 0; i < 9; i++) oval(g, (r() - 0.5) * 22, 1 - r() * 7, 3 + r() * 2.5, 2 + r() * 1.5, "rgba(236,250,248,0.22)");
    [[-23, 9, 9, 8], [-18, 17, 8, 5.5], [-28, 6, 7, 6], [23, 11, 10, 8.5], [17, 18, 7, 5], [29, 7, 6, 5.5], [-10, 4, 5, 5], [11.5, 4, 5.5, 5.5]].forEach(function (p) { boulder(g, r, p[0], p[1], p[2], p[3], TAN); });
    [[-31, 9, 0.52], [32, 11, 0.46], [-25, 14, 0.34]].forEach(function (p) { K.pine(g, p[0], p[1], p[2], snow); });
    tufts(g, r, -18, 18, 10, 2, 9);
    tufts(g, r, 19, 19, 9, 2, 8);
  }

  function reeds(g, r, x, y, n) {
    for (var i = 0; i < n; i++) {
      var px = x + (r() - 0.5) * 7, py = y + (r() - 0.5) * 2, h = 3.5 + r() * 4, lean = (r() - 0.5) * 2.5;
      stroke(g, [[px, py], [px + lean * 0.4, py - h * 0.6], [px + lean, py - h]], r() < 0.5 ? "#4f6420" : "#8a9a3c", 0.6);
      if (r() < 0.3) stroke(g, [[px + lean * 0.85, py - h * 0.85], [px + lean, py - h]], "#6e4420", 1.4);
    }
  }
  function oasis(g, v) {
    var r = M.rng(v + 103), i;
    K.soft(g, 0, 1, 46, 24, 0.95, "236,204,132");
    K.soft(g, 0, 1, 34, 17, 0.9, "236,204,132");
    fill(g, blob(r, 0, 1, 29, 14.5, 0.16, 40), "rgba(236,204,132,0.7)");
    for (i = 0; i < 44; i++) oval(g, (r() - 0.5) * 68, 1 + (r() - 0.5) * 30, 0.5 + r() * 1.1, 0.35 + r() * 0.5, r() < 0.5 ? "rgba(150,112,60,0.55)" : "rgba(255,240,196,0.7)");
    var green = blob(r, 0, 1, 24, 12.5, 0.3, 30);
    fill(g, green, "rgba(98,122,42,0.92)");
    fill(g, blob(r, -2, 0, 20, 10, 0.35, 24), "rgba(132,152,54,0.9)");
    // le palme dietro l'acqua, con i cespugli al piede
    K.foliage(g, r, -15, -7, 7, 4.2, ["#1f3812", "#36591e", "#587c28", "#94ae46"]);
    K.foliage(g, r, 10, -9, 8, 4.6, ["#1f3812", "#36591e", "#587c28", "#94ae46"]);
    K.palm(g, -17, -6, 1.02);
    K.palm(g, 8, -9, 1.2);
    K.palm(g, -5, -10, 0.82);
    var pool = blob(r, 1, 3, 17, 8, 0.2, 28);
    fill(g, pool.map(function (p) { return [1 + (p[0] - 1) * 1.14, 3 + (p[1] - 3) * 1.2]; }), "#c9a86a");
    fill(g, pool, linear(g, 0, -5, 0, 11, ["#1f5e70", "#2f8d97", "#7fccc2"]));
    ink(g, pool, 0.6);
    K.inside(g, pool, function () {
      [[-10, -1, 5], [-1, -3, 4], [7, -2, 3]].forEach(function (p) { // il riflesso dei fusti
        stroke(g, [[p[0], p[1] - 3], [p[0] + 1, p[1] + p[2]]], "rgba(22,56,36,0.45)", 2.4);
      });
      for (var n = 0; n < 12; n++) {
        var x = -12 + r() * 24, y = -1 + r() * 9;
        stroke(g, [[x, y], [x + 2 + r() * 4, y - 0.2]], "rgba(232,252,246,0.75)", 0.55);
      }
    });
    reeds(g, r, -14, 6, 12);
    reeds(g, r, 15, 0, 9);
    boulder(g, r, 13, 12, 7, 5.5, TAN);
    boulder(g, r, 17, 13, 4.5, 3.5, TAN);
    boulder(g, r, -9, 13, 5, 3.6, TAN);
    K.palm(g, 22, 6, 0.86);
    K.palm(g, -23, 8, 0.66);
    K.foliage(g, r, 22, 8, 5, 2.8, ["#24400f", "#3f641e", "#648a2c", "#a2ba4c"]);
    tufts(g, r, 0, 12, 22, 3, 22);
    stones(g, r, 2, 15, 20, 2.5, 7, 0.9, TAN);
  }

  function monolith(g, r, x, y, w, h) {
    ground(g, x + 3, y, w * 1.5, w * 0.6, 0.45);
    var pts = [[x - w, y], [x - w * 0.85, y - h * 0.8], [x - w * 0.2, y - h], [x + w * 0.8, y - h * 0.84], [x + w, y]];
    cliff(g, r, pts, ["#bdb8a6", "#918b7a", "#5c574a"], true, 0);
    [0.62, 0.36].forEach(function (k) {
      var yy = y - h * k;
      oval(g, x, yy, 2.4, 2.8, "rgba(186,120,240,0.45)");
      stroke(g, [[x - 1.1, yy - 2], [x + 1.1, yy - 0.4], [x - 1.1, yy + 0.8], [x + 0.6, yy + 2]], "#f0dcff", 0.7);
    });
  }
  function portal(g, v, snow) {
    var r = M.rng(v + 107), i;
    ground(g, 8, 6, 34, 11, 0.45);
    K.soft(g, 0, 6, 30, 12, 0.5, "150,90,220");
    // la pedana a gradoni, lastra per lastra
    [[25, 7, 3], [19.5, 3, 3]].forEach(function (s) {
      var top = [[-s[0] + 3, s[1] - s[2] - 3], [s[0] - 3, s[1] - s[2] - 3], [s[0], s[1] - s[2]], [-s[0], s[1] - s[2]]], face = rect(-s[0], s[1] - s[2], s[0], s[1]);
      solid(g, face, "#8d8670", 0.5);
      masonry(g, r, face, 3);
      solid(g, top, "#cfc8b2", 0.5);
      for (var x = -s[0] + 6; x < s[0] - 3; x += 6) stroke(g, [[x, s[1] - s[2] - 3], [x + (x < 0 ? -1 : 1), s[1] - s[2]]], "rgba(70,60,44,0.6)", 0.45);
    });
    // il vortice dentro l'arco
    var inner = [], cy = -23, ri = 9.5;
    for (i = 0; i <= 18; i++) inner.push([-ri * Math.cos(i / 18 * Math.PI), cy - ri * 1.12 * Math.sin(i / 18 * Math.PI)]);
    var hole = inner.concat([[ri, -3], [-ri, -3]]);
    var glow = g.createRadialGradient(0, -19, 0.5, 0, -19, 18);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.18, "#e4bcff");
    glow.addColorStop(0.55, "#8a46c8");
    glow.addColorStop(1, "#1c0a34");
    fill(g, hole, glow);
    K.inside(g, hole, function () {
      for (var k = 0; k < 5; k++) {
        var line = [];
        for (var t = 0; t <= 26; t++) {
          var a = k * TAU / 5 + t * 0.2, d = 0.8 + t * 0.66;
          line.push([Math.cos(a) * d, -19 + Math.sin(a) * d * 1.18]);
        }
        stroke(g, line, "rgba(214,160,255,0.6)", 2);
        stroke(g, line.slice(0, 18), "rgba(255,244,255,0.85)", 0.7);
      }
      for (k = 0; k < 16; k++) oval(g, (r() - 0.5) * 16, -30 + r() * 26, 0.5, 0.5, "#ffffff");
    });
    ink(g, hole, 0.7);
    // l'arco, concio per concio
    var tones = ["#d6cfba", "#c4bda8", "#aca590", "#98917c", "#7e7764"];
    function stone(pts, t) {
      fill(g, pts, tones[t]);
      stroke(g, [pts[0], pts[1]], "rgba(255,248,224,0.7)", 0.6);
      ink(g, pts, 0.55);
    }
    [-1, 1].forEach(function (s) {
      for (var y = -3, n = 0; n < 4; n++, y -= 5) {
        var x0 = s * ri, x1 = s * (ri + 6 + (n % 2) * 0.8);
        stone([[x0, y - 5], [x1, y - 5], [x1, y], [x0, y]], s < 0 ? (n % 2) : 2 + (n % 2));
      }
      stone([[s * (ri - 1), -3], [s * (ri + 8), -3], [s * (ri + 8), 0.5], [s * (ri - 1), 0.5]], s < 0 ? 1 : 3);
    });
    for (i = 0; i < 9; i++) {
      var a0 = Math.PI * i / 9, a1 = Math.PI * (i + 1) / 9, out = i === 4 ? 8.6 : 6.4;
      var p = function (a, d) { return [-(ri + d) * Math.cos(a), cy - (ri * 1.12 + d) * Math.sin(a)]; };
      stone([p(a0, out), p(a1, out), p(a1, 0), p(a0, 0)], i < 3 ? 0 : i < 6 ? 1 : 2 + (i % 2));
    }
    stroke(g, inner, "rgba(228,180,255,0.95)", 1.1);
    [[-12.6, -9], [-12.6, -19], [12.6, -9], [12.6, -19], [-8.5, -34.5], [8.5, -34.5], [0, -39]].forEach(function (p) {
      oval(g, p[0], p[1], 2.2, 2.4, "rgba(186,120,240,0.45)");
      stroke(g, [[p[0] - 1, p[1] - 1.6], [p[0] + 1, p[1] - 0.2], [p[0] - 1, p[1] + 1.4]], "#f6e8ff", 0.65);
    });
    for (i = 0; i < 22; i++) { // l'edera sull'arco
      var t = r(), x = -15 + t * 7 + r() * 2, y = -4 - t * 30;
      oval(g, x, y, 1.1, 0.8, r() < 0.5 ? "#4f6a26" : "#86a03e");
    }
    monolith(g, r, -23, 9, 4, 17);
    monolith(g, r, 23, 10, 3.6, 14);
    for (i = 0; i < 14; i++) {
      var sx = (r() - 0.5) * 36, sy = -6 - r() * 40;
      oval(g, sx, sy, 1.6, 1.6, "rgba(190,130,240,0.4)");
      oval(g, sx, sy, 0.6, 0.6, "#f4e4ff");
    }
    stones(g, r, -12, 12, 9, 2, 4, 1.2, GREY);
    stones(g, r, 12, 12, 9, 2, 4, 1.2, GREY);
    tufts(g, r, 0, 11, 28, 2.5, 20, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : undefined);
  }

  // il gorgo: acqua che si avvita in cerchi sempre più scuri, creste di schiuma e quel che resta di chi ci è finito
  function whirlpool(g, v) {
    var r = M.rng(v + 109), i, turn = r() * TAU;
    [[38, 19, "rgba(126,204,206,0.22)"], [33, 16.5, "rgba(78,160,176,0.45)"]].forEach(function (p) { fill(g, blob(r, 0, 0, p[0], p[1], 0.1, 36), p[2]); });
    var funnel = g.createRadialGradient(0, 2, 1, 0, 0, 29);
    funnel.addColorStop(0, "#010a12");
    funnel.addColorStop(0.25, "#0a2b40");
    funnel.addColorStop(0.65, "#1f5a72");
    funnel.addColorStop(1, "rgba(62,140,158,0.85)");
    g.save();
    g.scale(1, 0.5);
    oval(g, 0, 0, 29, 29, funnel);
    g.restore();
    function spiral(phase, from, to) {
      var line = [];
      for (var k = from; k <= to; k++) {
        var t = k / 34, a = phase + t * 4.6, d = 2.5 + Math.pow(1 - t, 1.25) * 31;
        line.push([Math.cos(a) * d, Math.sin(a) * d * 0.5 + t * 1.8]);
      }
      return line;
    }
    for (var arm = 0; arm < 6; arm++) {
      var ph = turn + arm * TAU / 6;
      stroke(g, spiral(ph + 0.28, 0, 30), "rgba(4,22,36,0.5)", 2.6);
      [[0, 13, 2.6], [11, 24, 1.8], [22, 33, 1]].forEach(function (s) { stroke(g, spiral(ph, s[0], s[1]), "rgba(132,208,210,0.85)", s[2]); });
      stroke(g, spiral(ph - 0.08, 0, 11), "rgba(248,255,253,0.95)", 1.3);
      stroke(g, spiral(ph - 0.05, 10, 24), "rgba(230,250,248,0.7)", 0.7);
      spiral(ph - 0.12, 0, 16).forEach(function (q) {
        if (r() < 0.6) oval(g, q[0] + (r() - 0.5) * 3, q[1] + (r() - 0.5) * 2, 0.5 + r() * 1.3, 0.4 + r() * 0.7, "rgba(246,255,253,0.9)");
      });
    }
    // un pezzo d'albero maestro e delle assi che girano
    [[-17, -4, 0.5, 9], [14, 6, 2.8, 6], [6, -8, -0.3, 5]].forEach(function (p) {
      var a = [p[0], p[1]], b = [p[0] + Math.cos(p[2]) * p[3], p[1] + Math.sin(p[2]) * p[3] * 0.6];
      stroke(g, [[a[0], a[1] + 1.2], [b[0], b[1] + 1.2]], "rgba(4,20,30,0.55)", 2);
      stroke(g, [a, b], "#3c2413", 2.1);
      stroke(g, [[a[0], a[1] - 0.4], [b[0], b[1] - 0.4]], "#a87b48", 0.9);
    });
    for (i = 0; i < 40; i++) {
      var an = r() * TAU, d = 28 + r() * 10, x = Math.cos(an) * d, y = Math.sin(an) * d * 0.5;
      stroke(g, [[x - 2, y], [x, y - 0.8], [x + 2, y]], "rgba(232,250,248,0.6)", 0.6);
    }
  }

  // uno scoglio aguzzo, con il mare che gli si rompe contro
  function stack(g, r, x, y, w, h) {
    K.soft(g, x + 3, y + 1.5, w * 1.3, w * 0.42, 0.5, "6,28,40");
    var pts = jag(r, [x - w / 2, y], [x - w * 0.24, y - h * 0.68], 3, w * 0.18).concat(jag(r, [x - w * 0.24, y - h * 0.68], [x + w * 0.02, y - h], 2, w * 0.14).slice(1),
      jag(r, [x + w * 0.02, y - h], [x + w * 0.27, y - h * 0.6], 2, w * 0.14).slice(1), jag(r, [x + w * 0.27, y - h * 0.6], [x + w / 2, y], 3, w * 0.18).slice(1), [[x, y + 2]]);
    cliff(g, r, pts, ["#c3b7a0", "#8c8270", "#534b3e"], false, 0);
    K.inside(g, pts, function () {
      fill(g, rect(x - w, y - h * 0.24, x + w, y + 4), "rgba(36,52,34,0.55)"); // il segno dell'alta marea
      for (var i = 0; i < 12; i++) oval(g, x + (r() - 0.5) * w, y - r() * h * 0.22, 0.6 + r(), 0.5, r() < 0.5 ? "#6f8a3a" : "#2e4a28");
    });
    for (var i = 0; i < w * 1.8; i++) { // la schiuma al piede
      var u = r() * 2 - 1, fx = x + u * w * 0.68, fy = y + 0.8 + (1 - u * u) * 1.8 + (r() - 0.5) * 2.2, rad = 0.6 + r() * 1.5;
      oval(g, fx, fy + 0.5, rad, rad * 0.65, "rgba(130,190,196,0.7)");
      oval(g, fx - 0.2, fy, rad * 0.75, rad * 0.48, "rgba(248,255,253,0.95)");
    }
    for (var side = -1; side <= 1; side += 2) for (i = 0; i < 6; i++) oval(g, x + side * (w * 0.5 + r() * 3), y - r() * h * 0.28, 0.4 + r() * 0.6, 0.4 + r() * 0.6, "rgba(240,252,250,0.85)");
  }
  function gull(g, x, y, s) {
    stroke(g, [[x - 4 * s, y - s], [x - 2 * s, y - 2.4 * s], [x, y], [x + 2 * s, y - 2.4 * s], [x + 4 * s, y - s]], "#2a2a30", 1.5 * s);
    stroke(g, [[x - 4 * s, y - 1.2 * s], [x - 2 * s, y - 2.6 * s], [x, y - 0.2], [x + 2 * s, y - 2.6 * s], [x + 4 * s, y - 1.2 * s]], "#f4f6f4", 0.9 * s);
  }
  function reef(g, v) {
    var r = M.rng(v + 113), i;
    K.soft(g, 0, 2, 44, 20, 0.5, "112,206,196");
    K.soft(g, 0, 2, 28, 13, 0.5, "112,206,196");
    for (i = 0; i < 18; i++) { // le rocce che stanno ancora sott'acqua
      var ux = (r() - 0.5) * 54, uy = 2 + (r() - 0.5) * 22;
      fill(g, blob(r, ux, uy, 2 + r() * 3, 1 + r() * 1.5, 0.5, 9), "rgba(26,66,76,0.55)");
    }
    stack(g, r, -5, -5, 10, 17);
    stack(g, r, 9, -2, 15, 30);
    stack(g, r, -17, 2, 12, 19);
    stack(g, r, 21, 5, 9, 13);
    stack(g, r, -2, 8, 11, 12);
    stack(g, r, -26, 10, 6, 6);
    stack(g, r, 13, 12, 6, 7);
    for (i = 0; i < 26; i++) {
      var x = (r() - 0.5) * 66, y = 3 + (r() - 0.5) * 28;
      stroke(g, [[x - 2.8, y], [x, y - 1], [x + 2.8, y]], "rgba(228,248,246,0.55)", 0.6);
    }
    gull(g, -12, -23, 0.8);
    gull(g, 24, -18, 0.6);
  }

  // una lapide o una croce di pietra, con la sua ombra, il tumulo di terra e il muschio
  function headstone(g, r, x, y, s, shape) {
    ground(g, x + s * 1.6, y + 0.3, s * 2.8, s, 0.45);
    fill(g, blob(r, x, y + s * 1.2, s * 1.7, s * 1.1, 0.3, 12), "rgba(96,70,44,0.8)");
    var pts;
    if (shape === 2) pts = [[x - s * 0.55, y], [x - s * 0.55, y - s * 2.9], [x - s * 1.7, y - s * 2.9], [x - s * 1.7, y - s * 4], [x - s * 0.55, y - s * 4], [x - s * 0.55, y - s * 5.3], [x + s * 0.55, y - s * 5.3], [x + s * 0.55, y - s * 4], [x + s * 1.7, y - s * 4], [x + s * 1.7, y - s * 2.9], [x + s * 0.55, y - s * 2.9], [x + s * 0.55, y]];
    else if (shape === 1) pts = [[x - s * 1.4, y], [x - s * 1.4, y - s * 3], [x - s, y - s * 3.9], [x, y - s * 4.3], [x + s, y - s * 3.9], [x + s * 1.4, y - s * 3], [x + s * 1.4, y]];
    else pts = [[x - s * 1.2, y], [x - s * 1.05, y - s * 3.3], [x, y - s * 4.4], [x + s * 1.05, y - s * 3.3], [x + s * 1.2, y]];
    fill(g, pts, "#bcb6a4");
    K.inside(g, pts, function () {
      fill(g, rect(x + s * 0.25, y - s * 6, x + s * 2, y), "rgba(50,42,30,0.35)");
      for (var i = 0; i < 6; i++) oval(g, x + (r() - 0.5) * s * 2.4, y - r() * s * 1.4, 0.5 + r() * 0.8, 0.5, r() < 0.5 ? "#6d7e34" : "#9aa24e");
    });
    ink(g, pts, 0.55);
    stroke(g, [pts[1], pts[2], pts[3]], "rgba(255,250,228,0.7)", 0.5);
    if (shape !== 2) [2.6, 1.8].forEach(function (k) { stroke(g, [[x - s * 0.7, y - s * k], [x + s * 0.7, y - s * k]], "rgba(70,60,44,0.8)", 0.45); });
  }
  function yew(g, r, x, y, h) {
    ground(g, x + 4, y, 7, 2.4, 0.45);
    stroke(g, [[x, y], [x, y - h * 0.3]], "#4a2e18", 1.8);
    for (var i = 0; i < 4; i++) K.foliage(g, r, x, y - h * (0.3 + i * 0.2), 5.2 - i * 1.05, h * 0.16, ["#12240e", "#213a18", "#355424", "#5e7c36"]);
  }
  function cemetery(g, v, snow) {
    var r = M.rng(v + 127), i, x;
    var plot = [[-30, -13], [29, -15], [34, 13], [-35, 15]];
    ground(g, 5, 6, 42, 19, 0.3);
    fill(g, plot, snow > 0.5 ? "rgba(218,228,226,0.95)" : "#6f7440");
    K.dabs(g, plot, r, 260, snow > 0.5 ? ["rgba(255,255,255,0.6)", "rgba(130,150,160,0.4)"] : ["rgba(150,158,74,0.55)", "rgba(52,56,26,0.45)", "rgba(116,90,56,0.45)"], 2.4, 0.9, 1.4);
    // il muretto di pietra: una faccia in muratura e la copertina chiara
    function wall(a, b) {
      var face = [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] - 4.6], [a[0], a[1] - 4.6]];
      fill(g, face, "#a79c82");
      masonry(g, r, face, 2.2);
      ink(g, face, 0.55);
      stroke(g, [[a[0], a[1] - 4.8], [b[0], b[1] - 4.8]], "#3c3222", 2);
      stroke(g, [[a[0], a[1] - 5], [b[0], b[1] - 5]], "#d8d0ba", 1.1);
    }
    function pillar(px, py, h) {
      var p = rect(px - 1.9, py - h, px + 1.9, py);
      solid(g, p, "#b6ad96", 0.55);
      fill(g, rect(px + 0.3, py - h, px + 1.9, py), "rgba(50,40,28,0.3)");
      solid(g, rect(px - 2.5, py - h - 1.6, px + 2.5, py - h), "#d6cfba", 0.45);
      oval(g, px, py - h - 2.8, 1.3, 1.3, "#8a8270");
    }
    wall(plot[0], plot[1]);
    wall(plot[3], plot[0]);
    wall(plot[1], plot[2]);
    // il sentiero di ghiaia fino alla cappella
    var path = [[-3, 15], [4, 15], [2.4, -6], [-1.4, -6]];
    fill(g, path, "#c4ac7e");
    K.dabs(g, path, r, 60, ["rgba(255,236,190,0.8)", "rgba(110,84,50,0.6)"], 1, 0.9, 0.3);
    yew(g, r, -26, -9, 24);
    yew(g, r, 14, -11, 19);
    // la cappella, col tetto a due falde e la croce
    ground(g, 8, -6, 14, 4, 0.45);
    var front = rect(-9, -20, 5, -7), side = [[5, -20], [11, -23], [11, -10], [5, -7]];
    solid(g, front, "#d0c3a2");
    masonry(g, r, front, 2.4);
    solid(g, side, "#91825f");
    masonry(g, r, side, 2.4);
    K.tiles(g, r, [6, -19.4], [13, -23], [4, -33], [-2, -29.5], "#5b4a44", 4);
    var gable = [[-10.5, -19.4], [-2, -29.5], [6.5, -19.4]];
    solid(g, gable, "#d8cba9");
    masonry(g, r, gable, 2.4);
    stroke(g, [[-11.4, -18.8], [-2, -30], [7.4, -18.8]], "#3c2a22", 1.8);
    oval(g, -2, -22.5, 2, 2, "#2a1a10");
    stroke(g, [[-4, -22.5], [0, -22.5]], "#d8c79c", 0.4);
    K.window(g, -2, -7, 4.6, 7, true);
    K.window(g, 8, -11.5, 1.8, 4, true);
    stroke(g, [[-2, -30], [-2, -37]], "#2e2418", 1.3);
    stroke(g, [[-4.6, -34.6], [0.6, -34.6]], "#2e2418", 1.3);
    // l'albero spoglio con il corvo
    ground(g, 27, -4, 7, 2.2, 0.4);
    var trunk = [[21, -5], [22.6, -14], [20.6, -20], [23, -21], [25, -15], [26, -5]];
    solid(g, trunk, "#5a4230", 0.6);
    stroke(g, [[23, -6], [24, -14], [22, -19]], "#8a6a4a", 0.7);
    [[[21.5, -19], [17, -24], [12, -25]], [[17, -24], [16, -30]], [[23, -20], [24, -28], [21, -33]], [[24, -28], [29, -31]], [[24.6, -16], [30, -21], [33, -20]], [[30, -21], [31, -26]]].forEach(function (b, n) {
      stroke(g, b, "#3c2a1c", n % 2 ? 0.8 : 1.6);
    });
    oval(g, 29, -32.4, 2, 1.3, "#141018");
    oval(g, 30.8, -33.6, 1, 0.9, "#141018");
    stroke(g, [[31.4, -33.6], [33, -33]], "#c89a3c", 0.6);
    stroke(g, [[27.4, -32.2], [25.4, -31]], "#141018", 1);
    // le tombe
    [-1.5, 7.5].forEach(function (y, row) {
      [-25, -17, -9, 11, 19, 27].forEach(function (px, k) {
        headstone(g, r, px + (r() - 0.5) * 2 + row * (px < 0 ? -1 : 1), y + (r() - 0.5) * 2, 1.45 + r() * 0.3, (k + row * 2 + v) % 3);
      });
    });
    wall(plot[3], [-7, 14.6]);
    wall([9, 14.2], plot[2]);
    pillar(-7, 15.4, 9);
    pillar(9, 15, 9);
    // il cancello di ferro, socchiuso
    g.beginPath();
    g.moveTo(-5, 8);
    g.quadraticCurveTo(-1, 3.5, 1.5, 6.5);
    g.strokeStyle = "#221c16";
    g.lineWidth = 0.9;
    g.stroke();
    for (i = -5; i <= 1.5; i += 1.6) stroke(g, [[i, 6 + Math.abs(i + 1.5) * 0.4], [i, 15]], "#221c16", 0.7);
    stroke(g, [[-5, 12], [1.5, 12]], "#221c16", 0.7);
    for (i = 0; i < 5; i++) K.soft(g, -24 + i * 12 + r() * 4, 2 + r() * 9, 9, 3, 0.22, "226,236,232");
    tufts(g, r, 0, 17, 32, 2, 18, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : undefined);
  }

  // ---------- il campo di battaglia: la catapulta sfasciata, gli stendardi strappati, le armi rimaste ----------
  function timber(g, a, b, w) {
    stroke(g, [a, b], "#2c1a0c", w + 1.1);
    stroke(g, [a, b], "#8a5a30", w);
    stroke(g, [[a[0], a[1] - w * 0.28], [b[0], b[1] - w * 0.28]], "rgba(255,218,160,0.55)", w * 0.3);
  }
  function wheel(g, x, y, rx, ry) {
    function ring(color, width, k) { g.beginPath(); g.ellipse(x, y, rx * k, ry * k, 0, 0, TAU); g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
    for (var i = 0; i < 8; i++) timber(g, [x, y], [x + Math.cos(i * TAU / 8) * rx * 0.9, y + Math.sin(i * TAU / 8) * ry * 0.9], 0.8);
    ring("#2c1a0c", 3, 1);
    ring("#8a5a30", 1.7, 1);
    ring("rgba(255,218,160,0.45)", 0.5, 1.06);
    oval(g, x, y, 1.6, 1.6, "#4a4a50");
  }
  function sword(g, x, y, a, len) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    fill(g, [[-1.1, 0], [-1.1, -len], [1.1, -len], [1.1, 0]], "#aeb6be");
    fill(g, [[-1.1, 0], [-1.1, -len], [0, -len], [0, 0]], "#eef2f4");
    ink(g, [[-1.1, 0], [-1.1, -len], [1.1, -len], [1.1, 0]], 0.45);
    stroke(g, [[-3, -len], [3, -len]], "#2c1c08", 2);
    stroke(g, [[-2.8, -len], [2.8, -len]], "#d0a648", 1);
    stroke(g, [[0, -len - 1], [0, -len - 4]], "#4a2a16", 1.5);
    oval(g, 0, -len - 4.8, 1.2, 1.2, "#d0a648");
    g.restore();
  }
  function shield(g, x, y, rx, ry, color) {
    ground(g, x + 1.5, y + 1, rx * 1.4, ry, 0.45);
    oval(g, x, y, rx, ry, "#2c1c0c");
    oval(g, x, y, rx - 0.7, ry - 0.55, "#c4b79a");
    oval(g, x, y, rx - 1.6, ry - 1.2, color);
    stroke(g, [[x - rx + 2, y], [x + rx - 2, y]], "#e8d9a8", 1);
    stroke(g, [[x, y - ry + 1.6], [x, y + ry - 1.6]], "#e8d9a8", 1);
    oval(g, x, y, 1.3, 1.1, "#d0a648");
    stroke(g, [[x - rx * 0.5, y - ry * 0.62], [x + rx * 0.1, y - ry * 0.78]], "rgba(255,250,230,0.6)", 0.6);
  }
  function banner(g, x, y, lean, color) {
    ground(g, x + 4, y, 7, 2, 0.4);
    var top = [x + lean, y - 29];
    timber(g, [x, y], top, 1.1);
    timber(g, [top[0] - 5, top[1] + 2.4], [top[0] + 6, top[1] + 1.4], 0.7);
    var cloth = [[top[0] - 4.6, top[1] + 2.6], [top[0] + 5.6, top[1] + 1.8], [top[0] + 7, top[1] + 9], [top[0] + 4.8, top[1] + 15], [top[0] + 3, top[1] + 11.6], [top[0] + 1, top[1] + 16.5], [top[0] - 1.6, top[1] + 12], [top[0] - 4, top[1] + 14]];
    fill(g, cloth, color);
    K.inside(g, cloth, function () {
      fill(g, rect(top[0] + 2.4, top[1], top[0] + 9, top[1] + 20), "rgba(30,10,8,0.3)");
      stroke(g, [[top[0] - 1.6, top[1] + 2], [top[0] - 0.4, top[1] + 9], [top[0] - 2, top[1] + 15]], "rgba(255,230,200,0.45)", 1.1);
      oval(g, top[0] + 0.6, top[1] + 7, 2.6, 2.8, "#e8d9a8");
      oval(g, top[0] + 0.6, top[1] + 7, 1.2, 1.4, color);
    });
    ink(g, cloth, 0.55);
    oval(g, top[0], top[1] - 1, 1.3, 1.6, "#d0a648");
  }
  function crow(g, x, y, s) {
    oval(g, x, y, 2 * s, 1.3 * s, "#141018");
    oval(g, x + 1.8 * s, y - 1.1 * s, s, 0.9 * s, "#141018");
    stroke(g, [[x + 2.6 * s, y - 1.1 * s], [x + 4 * s, y - 0.5 * s]], "#c89a3c", 0.55);
    stroke(g, [[x - 1.6 * s, y], [x - 3.8 * s, y + 0.8 * s]], "#141018", 1.1 * s);
  }
  function battlefield(g, v) {
    var r = M.rng(v + 131), i;
    K.soft(g, 0, 3, 48, 24, 0.75, "104,78,46");
    K.soft(g, -8, 6, 30, 15, 0.7, "92,66,38");
    K.soft(g, 14, 0, 28, 14, 0.65, "92,66,38");
    for (i = 0; i < 90; i++) oval(g, (r() - 0.5) * 68, 3 + (r() - 0.5) * 32, 0.5 + r() * 2, 0.4 + r() * 0.8, r() < 0.45 ? "rgba(62,42,22,0.6)" : r() < 0.7 ? "rgba(188,156,104,0.55)" : "rgba(116,42,24,0.4)");
    [[-22, 8], [20, -4], [4, 15]].forEach(function (p) { fill(g, blob(r, p[0], p[1], 6, 2.6, 0.5, 12), "rgba(40,26,14,0.55)"); K.soft(g, p[0], p[1], 8, 3.6, 0.4, "20,12,6"); });
    banner(g, -22, -2, -5, "#a53024");
    banner(g, 23, -5, 6, "#2f5a86");
    // la catapulta rovesciata, col braccio spezzato
    ground(g, 5, 3, 21, 7, 0.55);
    wheel(g, -9, -4, 5, 6);
    timber(g, [-12, -1], [14, -6], 2.4);
    timber(g, [-8, 7], [17, 1], 2.4);
    timber(g, [-4, -2], [-1, 5], 1.8);
    timber(g, [9, -5], [12, 2], 1.8);
    timber(g, [2, 3], [-3, -19], 2.6);
    timber(g, [-3, -19], [-7, -22], 1);
    timber(g, [-3, -19], [-1, -23], 1);
    timber(g, [-2.6, -17], [-11, -13], 2);
    stroke(g, [[-11, -13], [-13, -8]], "#cbb68a", 0.6);
    var cup = blob(r, -13, -7.5, 3.6, 2, 0.2, 10);
    solid(g, cup, "#5a3a1e", 0.6);
    boulder(g, r, -13, -7, 4.6, 4, GREY);
    [[0, 3], [13, -4]].forEach(function (p) { oval(g, p[0], p[1], 1.2, 1.2, "#4a4a50"); });
    wheel(g, 11, 5, 6.2, 6.2);
    boulder(g, r, 25, 11, 6, 5, GREY);
    boulder(g, r, -27, 14, 4.6, 3.8, GREY);
    // frecce piantate a terra
    for (i = 0; i < 15; i++) {
      var x = (r() - 0.5) * 60, y = 4 + (r() - 0.5) * 27, lean = (r() - 0.5) * 3.4;
      if (Math.abs(x) < 14 && y < 8) continue;
      stroke(g, [[x, y], [x + lean, y - 5]], "#3a2412", 0.65);
      stroke(g, [[x + lean - 1.2, y - 6], [x + lean, y - 4.4], [x + lean + 1.2, y - 6]], r() < 0.5 ? "#e8e0cc" : "#c0453a", 0.7);
    }
    sword(g, -23, 14, 0.32, 9);
    sword(g, -15, 9, -0.22, 10);
    sword(g, 24, 4, 0.5, 9);
    shield(g, -5, 14, 5.6, 4.4, "#a53024");
    shield(g, 17, 14, 5, 3.8, "#2f5a86");
    shield(g, -29, 5, 4, 3, "#8a7430");
    // un elmo con la cresta e due lance spezzate
    ground(g, 6.5, 13.6, 4.5, 1.6, 0.45);
    var helm = [[2, 13], [2.4, 10], [4, 8.2], [6.4, 8.2], [8.2, 10], [8.6, 13]];
    solid(g, helm, "#9aa2aa", 0.55);
    stroke(g, [[2.8, 10.6], [4.4, 8.8]], "#eef2f4", 0.9);
    stroke(g, [[2.2, 12], [8.4, 12]], "#4a4e56", 0.8);
    stroke(g, [[3.4, 8.2], [5.4, 6.4], [8, 7.2]], "#a53024", 1.8);
    timber(g, [-33, 12], [-19, 3], 0.8);
    timber(g, [28, 17], [33, 5], 0.8);
    fill(g, [[-19, 3], [-18.6, -0.4], [-16.4, 1.4]], "#d8dee2");
    crow(g, 14, -8, 1);
    crow(g, -20, 16.5, 0.85);
    [[-31, -6], [31, -2]].forEach(function (p) {
      [[0, -2, 2.2], [1.6, -7, 3], [4.6, -13, 3.8], [9, -18, 4.2]].forEach(function (s, n) {
        oval(g, p[0] + s[0], p[1] + s[1], s[2], s[2] * 0.82, "rgba(74,66,62," + (0.62 - n * 0.11) + ")");
        oval(g, p[0] + s[0] - 1, p[1] + s[1] - 1, s[2] * 0.55, s[2] * 0.45, "rgba(176,166,156," + (0.55 - n * 0.1) + ")");
      });
      stroke(g, [[p[0] - 2, p[1]], [p[0], p[1] - 2.6], [p[0] + 2, p[1]]], "#ff9a2c", 1.6);
    });
    tufts(g, r, -26, 16, 8, 2, 7, ["#6a6a2a", "#a89a4a"]);
    tufts(g, r, 28, 14, 7, 2, 6, ["#6a6a2a", "#a89a4a"]);
  }

  function monastery(g, v, snow) {
    var r = M.rng(v + 137);
    ground(g, 9, 9, 42, 13, 0.4);
    fill(g, blob(r, 0, 4, 34, 13, 0.15, 24), "rgba(176,150,100,0.5)");
    K.rampart(g, r, [[-31, -3], [-20, -11], [22, -11], [31, -3]], 7);
    K.house(g, r, -17, -3, 15, 10, "#8f3826", false);
    K.house(g, r, 17, -3, 15, 10, "#8f3826", false);
    // la chiesa con la cupola e il campanile
    K.tower(g, r, 12, -6, 6.5, 27, "#4f5a68", "guglia");
    solid(g, rect(-10, -19, 6, -4), "#e8d6a8");
    masonry(g, r, rect(-10, -19, 6, -4), 2.4);
    var dome = [[-11, -19]];
    for (var i = 0; i <= 14; i++) dome.push([-2 - 9 * Math.cos(i / 14 * Math.PI), -19 - 11 * Math.sin(i / 14 * Math.PI)]);
    fill(g, dome, linear(g, -11, 0, 7, 0, ["#e0905c", "#a8492f", "#5c2416"]));
    ink(g, dome, 0.5);
    [-7, -2, 3].forEach(function (x) { stroke(g, [[x, -19.5], [-2 + (x + 2) * 0.3, -29]], "rgba(52,20,8,0.55)", 0.45); });
    solid(g, rect(-3.6, -34, -0.4, -29), "#e8d6a8", 0.4);
    stroke(g, [[-2, -34], [-2, -40]], "#3a2413", 0.9);
    stroke(g, [[-4.4, -37.8], [0.4, -37.8]], "#3a2413", 0.9);
    [-6, 2].forEach(function (x) { K.window(g, x, -10, 2.2, 4, true); });
    K.window(g, -2, -4, 4, 6, true);
    // il muro davanti, con la porta, e il chiostro
    K.rampart(g, r, [[-31, -3], [-24, 9], [-6, 12]], 7);
    K.rampart(g, r, [[6, 12], [24, 9], [31, -3]], 7);
    solid(g, rect(-6.5, 1, 6.5, 12), "#cdb489");
    masonry(g, r, rect(-6.5, 1, 6.5, 12), 2.2);
    solid(g, [[-8, 1], [0, -6], [8, 1]], "#8f3826");
    K.gate(g, 0, 12, 6, 8);
    [[-19, 4], [18, 3]].forEach(function (p) { K.pine(g, p[0], p[1], 0.55, snow); });
    tufts(g, r, 0, 14, 28, 2, 10);
  }

  function fort(g, v, snow) {
    var r = M.rng(v + 139), i;
    ground(g, 9, 10, 42, 13, 0.45);
    fill(g, blob(r, 0, 3, 33, 15, 0.15, 24), "rgba(150,124,82,0.6)");
    function palisade(a, b, h) {
      var n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (var k = 0; k <= n; k++) {
        var x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, t = h + (r() - 0.5) * 1.6;
        var stake = [[x - 1.6, y], [x - 1.6, y - t], [x, y - t - 2.4], [x + 1.6, y - t], [x + 1.6, y]];
        solid(g, stake, k % 2 ? "#8a5a30" : "#9c6a3a", 0.4);
        stroke(g, [[x - 0.8, y - 1], [x - 0.8, y - t]], "rgba(255,220,164,0.45)", 0.45);
      }
      stroke(g, [[a[0], a[1] - h * 0.55], [b[0], b[1] - h * 0.55]], "#4a2e14", 1);
    }
    function lookout(x, y) {
      stroke(g, [[x - 3.6, y], [x - 2.8, y - 17]], "#4a2e14", 1.6);
      stroke(g, [[x + 3.6, y], [x + 2.8, y - 17]], "#4a2e14", 1.6);
      stroke(g, [[x - 3.4, y - 3], [x + 3, y - 14]], "#5a3820", 0.8);
      K.planks(g, r, rect(x - 5, y - 21, x + 5, y - 16), "#a87c48", 2);
      solid(g, [[x - 6.4, y - 24], [x, y - 31], [x + 6.4, y - 24]], "#9a4a2c");
      stroke(g, [[x - 4.6, y - 21], [x - 4.6, y - 24]], "#4a2e14", 1);
      stroke(g, [[x + 4.6, y - 21], [x + 4.6, y - 24]], "#4a2e14", 1);
    }
    lookout(-22, -7);
    lookout(22, -7);
    palisade([-27, -5], [27, -5], 10);
    K.house(g, r, -7, 2, 17, 10, "#865036", false);
    K.house(g, r, 12, 3, 11, 7, "#9a3f2a", false);
    flag(g, 2, -12, 12);
    palisade([-27, -3], [-27, 11], 9);
    palisade([27, -3], [27, 11], 9);
    palisade([-27, 13], [-7, 14], 10);
    palisade([7, 14], [27, 13], 10);
    [-6, 6].forEach(function (x) { solid(g, rect(x - 1.8, 0, x + 1.8, 15), "#6e4a28", 0.5); });
    solid(g, rect(-8, -0.5, 8, 3), "#8a5a30", 0.5);
    K.planks(g, r, rect(-4.2, 3, 4.2, 14.5), "#5a3a1e", 2);
    lookout(-27, 14);
    lookout(27, 14);
    tufts(g, r, 0, 17, 28, 2, 10, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : undefined);
  }

  // segnaposto: la X del tesoro col terriccio smosso, lo stendardo piantato a terra, il medaglione col numero
  function mound(g, r, rx, ry) {
    ground(g, 2, 2, rx * 1.5, ry * 1.7, 0.45);
    var m = blob(r, 0, 1, rx, ry, 0.25, 20);
    fill(g, m, "#8a6a40");
    fill(g, blob(r, -1.5, 0, rx * 0.72, ry * 0.65, 0.3, 14), "#ad8a56");
    ink(g, m, 0.55);
    K.dabs(g, m, r, 46, ["rgba(255,230,180,0.6)", "rgba(58,38,18,0.55)"], 1.2, 0.9, 0.4);
  }
  function marker(g, v, snow, kind) {
    var r = M.rng(v + 151), i;
    if (kind === "x" || kind === "icon" || !kind) {
      mound(g, r, 15, 8);
      var arms = [[[-10.5, -6.5], [-3, -2.6], [3, 1.6], [10.5, 7]], [[10.5, -7], [3.4, -2.4], [-2.6, 2], [-10.5, 6.6]]];
      arms.forEach(function (a) { stroke(g, a, "#33140a", 5.6); });
      arms.forEach(function (a) { stroke(g, a, "#a8261a", 3.8); });
      arms.forEach(function (a) { stroke(g, a.map(function (p) { return [p[0] - 0.3, p[1] - 0.9]; }), "#e4604a", 1.1); });
      // la pala piantata accanto e qualche moneta
      timber(g, [13, 1], [19, -17], 1.2);
      timber(g, [16.8, -18], [21.4, -16.4], 1);
      var blade = [[10.6, 0], [15.4, 1.6], [13.8, 5.4], [11.6, 5.8], [9.8, 4]];
      solid(g, blade, "#9ea6ae", 0.55);
      stroke(g, [[11, 1], [10.6, 3.8]], "#eef2f4", 0.8);
      [[-13, 7], [-9.6, 8.6], [-15, 9.4], [8, 9], [3.6, 10]].forEach(function (p) {
        oval(g, p[0], p[1], 1.8, 1.25, "#6e4a10");
        oval(g, p[0] - 0.15, p[1] - 0.25, 1.4, 0.9, "#f0c040");
        oval(g, p[0] - 0.55, p[1] - 0.5, 0.55, 0.35, "#fff0b0");
      });
      return;
    }
    mound(g, r, 7.5, 3.6);
    stones(g, r, 0, 3, 7, 1.6, 4, 1.2, GREY);
    if (kind === "pin") { // lo stendardo rosso che segna il posto
      timber(g, [0, 1], [0, -31], 1.4);
      var cloth = [[0.8, -30], [6, -31.4], [11, -28.4], [17.5, -29], [13.6, -23.6], [18, -18.6], [11, -19.6], [6, -22], [0.8, -19.6]];
      fill(g, cloth, "#ad2c1e");
      K.inside(g, cloth, function () {
        fill(g, [[6, -34], [11, -34], [10, -16], [5.4, -16]], "rgba(255,190,150,0.3)");
        fill(g, [[11, -34], [15, -34], [14, -16], [10, -16]], "rgba(40,6,4,0.3)");
        stroke(g, [[0, -21.6], [6, -24], [11, -21.6], [18, -20.6]], "#e8c466", 1.2);
      });
      ink(g, cloth, 0.7);
      oval(g, 7, -25.6, 2.2, 2.2, "#f3e3b8");
      oval(g, 0, -32.4, 2, 2.2, "#5a3c0c");
      oval(g, -0.2, -32.7, 1.4, 1.6, "#f0c040");
      return;
    }
    timber(g, [0, 1], [0, -10], 2.2);
    oval(g, 0, -20, 12.6, 12.6, "#2c1a0a");
    oval(g, 0, -20, 11.6, 11.6, linear(g, -10, -30, 10, -10, ["#f4d27c", "#b8863a", "#6e4a18"]));
    oval(g, 0, -20, 9, 9, "#4a2e10");
    var face = g.createRadialGradient(-3, -23, 1, 0, -20, 9);
    face.addColorStop(0, "#fff6da");
    face.addColorStop(1, "#dcc590");
    oval(g, 0, -20, 8.3, 8.3, face);
    for (i = 0; i < 8; i++) oval(g, Math.cos(i * TAU / 8) * 10.3, -20 + Math.sin(i * TAU / 8) * 10.3, 0.7, 0.7, "#fff0b8");
    var num = kind === "num" ? "1" : kind.slice(1);
    g.fillStyle = "#3a140a";
    g.font = "700 " + (num.length > 1 ? 11.5 : 14.5) + "px 'Cormorant Garamond', serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(num, 0, -19.4);
  }

  // il relitto: lo scafo spezzato in due con le costole a nudo, l'albero piegato con la vela a brandelli, il carico a galla
  function barrel(g, x, y, a) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    var b = [[-3.4, -1.6], [-1.6, -2.4], [1.6, -2.4], [3.4, -1.6], [3.4, 1.6], [1.6, 2.4], [-1.6, 2.4], [-3.4, 1.6]];
    solid(g, b, "#8a5a30", 0.55);
    [-1.6, 1.6].forEach(function (p) { stroke(g, [[p, -2.3], [p, 2.3]], "#33302c", 0.8); });
    stroke(g, [[-2.8, -1], [2.8, -1]], "rgba(255,220,166,0.6)", 0.6);
    g.restore();
  }
  function wreck(g, r) {
    K.soft(g, 2, 4, 44, 14, 0.5, "6,26,38");
    fill(g, blob(r, 0, 4, 37, 12, 0.3, 30), "rgba(112,196,196,0.2)");
    // l'albero maestro, piegato, con la vela strappata
    stroke(g, [[-7, -4], [-17, -37]], "#2c1a0a", 3);
    stroke(g, [[-7, -4], [-17, -37]], "#8d6436", 1.4);
    K.rope(g, [-17, -37], [-30, -6]);
    K.rope(g, [-17, -35], [4, -8]);
    stroke(g, [[-26, -28], [-5, -34]], "#43290f", 1.8);
    var sail = [[-24.6, -28.6], [-6.4, -33.6], [-4, -24], [-6.6, -26], [-6, -17], [-10, -22], [-11.6, -12], [-14.6, -20], [-19, -15], [-19.6, -21], [-23.6, -18]];
    K.wash(g, sail, ["#f4e8c8", "#d8c49a", "#97805a"]);
    K.inside(g, sail, function () {
      [[-21, -40], [-13, -40]].forEach(function (p) { fill(g, [[p[0], p[1]], [p[0] + 3.4, p[1]], [p[0] + 7, -8], [p[0] + 3.6, -8]], "rgba(146,52,34,0.88)"); });
      stroke(g, [[-18, -30], [-15, -22], [-17, -16]], "rgba(90,66,36,0.6)", 0.9);
    });
    fill(g, blob(r, -14, -24, 1.6, 2.2, 0.5, 9), "#3c2a1a");
    ink(g, sail, 0.7);
    var flag = [[-17, -38], [-11, -39.6], [-12.6, -37], [-9, -35.6], [-16.6, -34.6]];
    fill(g, flag, "#97382a");
    ink(g, flag, 0.45);
    // la poppa, rimasta dritta, con il castello
    var stern = K.curve([[8, -4], [10, 5], [20, 7], [29, 1], [31, -13]], 6).concat([[28, -12], [27.6, -16.6], [17, -15], [16.6, -9], [13, -11], [11.6, -5]]);
    K.hullPlanks(g, stern, [[[9, -1], [20, 2.6], [30, -4]], [[12, -8], [22, -5.6], [30.4, -10]]]);
    [[20, -9], [25, -10]].forEach(function (p) { oval(g, p[0], p[1], 1.5, 1.7, "#1c0e04"); oval(g, p[0], p[1], 0.8, 1, "#c89a4a"); });
    stroke(g, [[17, -15], [27.6, -16.8]], "#d8b070", 1.6);
    [18.5, 22, 25.5].forEach(function (x) { stroke(g, [[x, -15.4], [x, -19]], "#43290f", 1); });
    stroke(g, [[18, -19], [26, -20]], "#43290f", 1);
    // le costole a nudo dove la chiglia si è spaccata
    [[-1, 5, -2, -10], [3, 6, 5, -7], [7, 5, 10.4, -6]].forEach(function (p) {
      var rib = K.curve([[p[0], p[1]], [p[0] - 3, (p[1] + p[3]) / 2], [p[2], p[3]]], 6);
      stroke(g, rib, "#2c1a0a", 2.4);
      stroke(g, rib, "#a87b48", 1);
    });
    // la prua, coricata su un fianco, col bompresso
    var bow = K.curve([[-33, -15], [-29, -3], [-19, 5], [-6, 6]], 6).concat([[-2, 1], [-7, -0.6], [-3.4, -4], [-9, -4.6], [-7, -10], [-14, -8.6], [-24, -10]]);
    K.hullPlanks(g, bow, [[[-30, -8], [-18, -2], [-5, -2]], [[-27, -2], [-18, 2.6], [-6, 3]]]);
    stroke(g, [[-33, -15], [-24, -10], [-14, -8.6], [-7, -10]], "#d8b070", 1.5);
    stroke(g, [[-31, -13], [-42, -21]], "#43290f", 2);
    K.rope(g, [-42, -21], [-18, -36]);
    [[-23, -3], [-17, -1], [-11, -0.6]].forEach(function (p) { oval(g, p[0], p[1], 1.3, 1.5, "#1c0e04"); });
    // l'acqua che rompe sullo scafo e il carico che galleggia
    K.foam(g, r, -19, 5, 30);
    K.foam(g, r, 20, 7, 26);
    K.foam(g, r, 2, 7, 18);
    barrel(g, -3, 13, -0.35);
    barrel(g, 33, 9, 0.5);
    solid(g, [[-30, 8], [-23.6, 7], [-23, 12], [-29.4, 13]], "#9c6a3a", 0.55);
    stroke(g, [[-29.6, 8.4], [-23.4, 12]], "#4a2e14", 0.8);
    [[8, 14, 20, 12.6], [-18, 14, -9, 15.4], [-40, 3, -34, 6], [36, 0, 40, -3]].forEach(function (p) {
      stroke(g, [[p[0], p[1]], [p[2], p[3]]], "#2c1a0a", 2.4);
      stroke(g, [[p[0], p[1] - 0.3], [p[2], p[3] - 0.3]], "#a87b48", 1.1);
    });
    for (var i = 0; i < 22; i++) {
      var x = (r() - 0.5) * 74, y = 8 + (r() - 0.5) * 16;
      stroke(g, [[x - 2.6, y], [x, y - 0.9], [x + 2.6, y]], "rgba(228,248,246,0.55)", 0.6);
    }
  }

  Object.assign(M.DRAW, { waterfall: waterfall, oasis: oasis, portal: portal, whirlpool: whirlpool, reef: reef, cemetery: cemetery,
    battlefield: battlefield, monastery: monastery, fort: fort, marker: marker });
  K.wreck = wreck;
})(window.TFS_MAP);
