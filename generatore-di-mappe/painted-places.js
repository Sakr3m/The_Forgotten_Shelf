/* Generatore di mappe: cascata, oasi, portale, gorgo, scogli, cimitero, campo di battaglia, monastero, forte, segnaposto
   e relitto, nella tipologia "A colori". Gli attrezzi vengono da painted-brush.js, painted-land.js e painted-towns.js. */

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

  function waterfall(g, v, snow) {
    var r = M.rng(v + 101), i, x;
    ground(g, 6, 8, 34, 12, 0.4);
    // il salto di roccia, con la cima erbosa
    var cliff = jag(r, [-29, 8], [-23, -23], 3, 5).concat(jag(r, [-23, -23], [23, -25], 3, 4).slice(1), jag(r, [23, -25], [30, 8], 3, 5).slice(1));
    fill(g, cliff, linear(g, -28, 0, 28, 0, [ROCK[0], ROCK[1], ROCK[2]]));
    K.inside(g, cliff, function () {
      for (x = -26; x < 28; x += 5.5) stroke(g, jag(r, [x, -24], [x + (r() - 0.5) * 6, 8], 3, 4), "rgba(58,36,20,0.55)", 0.7);
      for (i = 0; i < 9; i++) stroke(g, [[-24 + r() * 40, -18 + r() * 22], [-18 + r() * 40, -18 + r() * 22]], "rgba(255,236,196,0.35)", 0.5);
    });
    ink(g, cliff, 0.6);
    var top = blob(r, 0, -24, 25, 4.6, 0.3, 20);
    solid(g, top, snow > 0.5 ? "#e6ecec" : "#76883a", 0.4);
    // il fiume che arriva dall'alto e si butta
    fill(g, [[-4, -29], [4, -29], [6.5, -22], [-6.5, -22]], "#6b9ca2");
    var fall = [[-6.5, -22.5], [6.5, -22.5], [9, 6], [-9, 6]];
    fill(g, fall, linear(g, 0, -22, 0, 6, ["#6b9ca2", "#a9d0d2", "#e8f6f4"]));
    for (i = -5; i <= 5; i += 2.5) stroke(g, jag(r, [i, -22], [i * 1.35, 5], 3, 1.6), r() < 0.5 ? "rgba(255,255,255,0.85)" : "rgba(58,112,134,0.55)", 0.8);
    stroke(g, [[-6.5, -22.4], [6.5, -22.4]], "#f4fcfa", 1.3);
    // la pozza in fondo, con la schiuma e i sassi bagnati
    var pool = blob(r, 0, 10, 19, 7, 0.2, 22);
    solid(g, pool, "#6b9ca2", 0.6);
    fill(g, blob(r, 0, 9, 12, 4.2, 0.25, 16), "#8fbfc2");
    foam(g, r, 0, 7, 10, 2.4, 34);
    for (i = 0; i < 3; i++) oval(g, -5 + i * 5, 2 - r() * 3, 3.5, 2.4, "rgba(236,248,246,0.45)");
    [[-18, 11, 7, 5], [-22, 7, 6, 6], [18, 12, 8, 5.5], [23, 8, 6, 5]].forEach(function (p) { boulder(g, r, p[0], p[1], p[2], p[3], ROCK); });
    [[-19, -24, 0.5], [-13, -26, 0.4], [17, -26, 0.52]].forEach(function (p) { K.pine(g, p[0], p[1], p[2], snow); });
    tufts(g, r, 0, 13, 24, 3, 12);
  }

  function oasis(g, v) {
    var r = M.rng(v + 103);
    fill(g, blob(r, 0, 0, 34, 18, 0.3, 26), "rgba(232,198,128,0.55)");
    fill(g, blob(r, 0, 1, 25, 13, 0.25, 24), "rgba(122,138,52,0.75)");
    K.palm(g, -13, -5, 0.95);
    K.palm(g, 6, -8, 1.1);
    var pool = blob(r, 1, 3, 16, 7.5, 0.22, 22);
    solid(g, pool, "#3f8f96", 0.55);
    fill(g, blob(r, 0, 2, 10, 4, 0.2, 16), "#63b4b2");
    stroke(g, [[-7, 1], [-1, 0.4]], "#e2f6f2", 0.6);
    stroke(g, [[3, 5], [9, 4.4]], "#e2f6f2", 0.5);
    K.palm(g, 19, 5, 0.8);
    K.palm(g, -20, 8, 0.62);
    tufts(g, r, 0, 8, 20, 5, 18);
    stones(g, r, -4, 12, 14, 2, 5, 1.1, ROCK);
  }

  function portal(g, v, snow) {
    var r = M.rng(v + 107), i;
    oval(g, 0, 3, 25, 9, "rgba(90,70,120,0.3)");
    ground(g, 8, 4, 24, 7, 0.45);
    [[21, 6, 2], [17, 2.5, -1]].forEach(function (s) { solid(g, [[-s[0], s[1]], [-s[0], s[2]], [s[0], s[2]], [s[0], s[1]]], "#b9ac93", 0.45); });
    var outer = [[-14, -1], [-14, -24]], inner = [];
    for (i = 0; i <= 12; i++) outer.push([-14 * Math.cos(i / 12 * Math.PI), -24 - 15 * Math.sin(i / 12 * Math.PI)]);
    outer.push([14, -1], [8.5, -1]);
    for (i = 12; i >= 0; i--) inner.push([-8.5 * Math.cos(i / 12 * Math.PI), -23 - 10 * Math.sin(i / 12 * Math.PI)]);
    var arch = outer.concat(inner, [[-8.5, -1]]);
    var hole = inner.slice().reverse().concat([[8.5, -1], [-8.5, -1]]);
    var glow = g.createRadialGradient(0, -17, 1, 0, -17, 17);
    glow.addColorStop(0, "#f4e8ff");
    glow.addColorStop(0.35, "#b37be0");
    glow.addColorStop(1, "#2c1248");
    fill(g, hole, glow);
    K.inside(g, hole, function () {
      for (var k = 0; k < 3; k++) {
        g.beginPath();
        for (var t = 0; t <= 30; t++) {
          var a = k * 2.09 + t * 0.19, d = 1 + t * 0.42;
          g[t ? "lineTo" : "moveTo"](Math.cos(a) * d, -17 + Math.sin(a) * d * 1.15);
        }
        g.strokeStyle = "rgba(240,218,255,0.75)";
        g.lineWidth = 0.9;
        g.stroke();
      }
    });
    fill(g, arch, linear(g, -14, 0, 14, 0, ["#d9d2bd", "#a89d86", "#6a604e"]));
    masonry(g, r, arch, 3.4);
    ink(g, arch, 0.55);
    stroke(g, inner, "rgba(206,160,245,0.95)", 1);
    [[-11.2, -8], [-11.2, -17], [11.2, -8], [11.2, -17], [0, -36]].forEach(function (p) { // le rune accese
      oval(g, p[0], p[1], 2.2, 2.2, "rgba(190,130,240,0.45)");
      stroke(g, [[p[0] - 1, p[1] - 1.6], [p[0] + 1, p[1]], [p[0] - 1, p[1] + 1.6]], "#f2e2ff", 0.6);
    });
    for (i = 0; i < 9; i++) oval(g, (r() - 0.5) * 34, -6 - r() * 40, 0.7, 0.7, "#dcb8ff");
    stones(g, r, -18, 8, 6, 2, 4, 1.4, GREY);
    tufts(g, r, 0, 8, 22, 2.5, 10, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : undefined);
  }

  // il gorgo: spirali d'acqua che girano verso il buco scuro al centro
  function whirlpool(g, v) {
    var r = M.rng(v + 109), i;
    [[30, 15, "rgba(130,200,205,0.28)"], [23, 11.5, "rgba(38,86,108,0.55)"], [14, 7, "rgba(20,52,74,0.75)"]].forEach(function (p) { oval(g, 0, 0, p[0], p[1], p[2]); });
    for (var arm = 0; arm < 5; arm++) {
      var line = [];
      for (i = 0; i <= 22; i++) {
        var t = i / 22, a = arm * TAU / 5 + t * 3.7 + (v % 7), d = 3 + (1 - t) * 29;
        line.push([Math.cos(a) * d, Math.sin(a) * d * 0.5]);
      }
      stroke(g, line.slice(0, 16), "rgba(226,244,242,0.8)", 1.3);
      stroke(g, line.slice(12), "rgba(150,208,212,0.85)", 0.8);
    }
    oval(g, 0, 0.6, 5.5, 2.8, "#071c2c");
    oval(g, 0, 1.2, 2.8, 1.4, "#020c16");
    foam(g, r, 0, 0, 24, 11, 22);
  }

  function reef(g, v) {
    var r = M.rng(v + 113), i;
    fill(g, blob(r, 0, 1, 27, 12, 0.35, 24), "rgba(120,196,190,0.32)");
    var list = [[-13, 0, 9, 9], [2, -4, 11, 15], [14, 3, 9, 8], [-4, 6, 8, 6], [-20, 6, 5, 4], [21, -3, 5, 6]];
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (p) {
      var x = p[0] + (r() - 0.5) * 3, y = p[1] + (r() - 0.5) * 2;
      oval(g, x, y + 0.6, p[2] * 0.85, p[2] * 0.3, "rgba(232,246,244,0.85)");
      oval(g, x, y, p[2] * 0.62, p[2] * 0.22, "#2c505c");
      boulder(g, r, x, y, p[2], p[3], GREY);
    });
    for (i = 0; i < 16; i++) {
      var x = (r() - 0.5) * 48, y = 4 + (r() - 0.5) * 16;
      stroke(g, [[x - 2.4, y], [x, y - 0.9], [x + 2.4, y]], "rgba(230,246,244,0.75)", 0.7);
    }
  }

  function headstone(g, x, y, s, cross) {
    ground(g, x + s, y, s * 2.2, s * 0.7, 0.4);
    if (cross) {
      stroke(g, [[x, y], [x, y - s * 4.6]], "#3c3426", s * 1.3);
      stroke(g, [[x - s * 1.5, y - s * 3.2], [x + s * 1.5, y - s * 3.2]], "#3c3426", s * 1.3);
      stroke(g, [[x - 0.2, y - 0.2], [x - 0.2, y - s * 4.5]], "#cfc8b6", s * 0.6);
      stroke(g, [[x - s * 1.4, y - s * 3.3], [x + s * 1.4, y - s * 3.3]], "#cfc8b6", s * 0.6);
      return;
    }
    solid(g, [[x - s * 1.3, y], [x - s * 1.3, y - s * 2.6], [x, y - s * 3.9], [x + s * 1.3, y - s * 2.6], [x + s * 1.3, y]], "#bdb6a4", 0.4);
    fill(g, [[x, y - s * 3.9], [x + s * 1.3, y - s * 2.6], [x + s * 1.3, y], [x, y]], "rgba(60,50,36,0.3)");
    stroke(g, [[x - s * 0.6, y - s * 2.2], [x + s * 0.6, y - s * 2.2]], "#5e5646", 0.4);
  }
  function cemetery(g, v, snow) {
    var r = M.rng(v + 127), i, x;
    var plot = [[-27, -10], [25, -13], [29, 11], [-30, 13]];
    ground(g, 3, 4, 34, 15, 0.25);
    fill(g, plot, snow > 0.5 ? "rgba(218,226,224,0.9)" : "rgba(118,122,70,0.8)");
    function fence(a, b) {
      var n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
      stroke(g, [[a[0], a[1] - 3.4], [b[0], b[1] - 3.4]], "#2e2820", 0.6);
      for (var k = 0; k <= n; k++) {
        var px = a[0] + (b[0] - a[0]) * k / n, py = a[1] + (b[1] - a[1]) * k / n;
        stroke(g, [[px, py], [px, py - 5]], "#2e2820", 0.8);
      }
    }
    fence(plot[0], plot[1]);
    fence(plot[0], plot[3]);
    fence(plot[1], plot[2]);
    // un albero spoglio veglia sull'angolo
    stroke(g, [[20, -6], [19, -18], [14, -25]], "#4a3420", 2);
    [[19, -16, 26, -23], [18.6, -20, 20, -29], [16, -22, 10, -23]].forEach(function (b) { stroke(g, [[b[0], b[1]], [b[2], b[3]]], "#4a3420", 0.9); });
    stroke(g, [[0, 12], [1, 2], [0, -12]], "rgba(206,184,134,0.85)", 4);
    [-4, 6].forEach(function (y) {
      for (x = -20; x <= 20; x += 8) {
        if (Math.abs(x) < 5) continue;
        headstone(g, x + (r() - 0.5) * 2.4, y + (r() - 0.5) * 2.4, 1.5 + r() * 0.5, r() < 0.4);
      }
    });
    // la cappelletta in fondo
    solid(g, rect(-9, -18, 3, -8), "#cdb489");
    masonry(g, r, rect(-9, -18, 3, -8), 2.4);
    solid(g, [[-11, -18], [-3, -26], [5, -18]], "#5a4636");
    K.window(g, -3, -8, 3.6, 5, true);
    stroke(g, [[-3, -26], [-3, -31]], "#2e2418", 0.8);
    stroke(g, [[-5, -29], [-1, -29]], "#2e2418", 0.8);
    fence(plot[3], [-5, 12]);
    fence([6, 11.6], plot[2]);
    [-5, 6].forEach(function (px) { solid(g, rect(px - 1.2, 4, px + 1.2, 12), "#bdb6a4", 0.4); oval(g, px, 3.6, 1.6, 1.2, "#8a8272"); });
    tufts(g, r, 0, 12, 27, 2, 10, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : undefined);
  }

  function sword(g, x, y, a, len) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    stroke(g, [[0, 0], [0, -len]], "#2c2620", 2);
    stroke(g, [[0, -1], [0, -len + 0.6]], "#d8dce0", 1);
    stroke(g, [[-2.6, -len * 0.74], [2.6, -len * 0.74]], "#5a4420", 1.4);
    oval(g, 0, -len - 0.6, 1.1, 1.1, "#c89a3c");
    g.restore();
  }
  function shield(g, x, y, rad, color) {
    oval(g, x + 0.6, y + 0.8, rad, rad * 0.7, "rgba(30,20,8,0.4)");
    oval(g, x, y, rad, rad * 0.75, "#3a2a18");
    oval(g, x, y, rad * 0.8, rad * 0.58, color);
    oval(g, x - rad * 0.15, y - rad * 0.12, rad * 0.25, rad * 0.2, "#d9c08c");
  }
  function battlefield(g, v) {
    var r = M.rng(v + 131), i;
    fill(g, blob(r, 0, 2, 31, 15, 0.35, 24), "rgba(122,94,60,0.6)");
    for (i = 0; i < 46; i++) oval(g, (r() - 0.5) * 54, 2 + (r() - 0.5) * 24, 0.8 + r() * 2.4, 0.5 + r() * 1, r() < 0.5 ? "rgba(58,38,22,0.55)" : "rgba(120,40,24,0.4)");
    [[-17, -5], [14, 6], [2, -9]].forEach(function (p) { oval(g, p[0], p[1], 6, 2.6, "rgba(36,24,14,0.5)"); });
    // gli stendardi rimasti in piedi, uno per schieramento
    [[-15, -4, -0.14, "#a32f24"], [16, -2, 0.12, "#2f5a7e"]].forEach(function (b) {
      g.save();
      g.translate(b[0], b[1]);
      g.rotate(b[2]);
      ground(g, 3, 0.4, 7, 2, 0.4);
      flag(g, 0, 0, 22, b[3]);
      g.restore();
    });
    [[-6, 3, -0.5, 13], [8, 1, 0.45, 12], [-22, 9, 0.3, 9], [3, 11, -0.2, 10], [22, 10, -0.6, 9]].forEach(function (s) { sword(g, s[0], s[1], s[2], s[3]); });
    shield(g, -10, 10, 4.2, "#a32f24");
    shield(g, 12, 12, 3.6, "#2f5a7e");
    shield(g, 1, -2, 3, "#8a7a4a");
    [[-25, -1, -18, -8], [18, 4, 27, -1], [-3, 14, 6, 9]].forEach(function (s) { // lance spezzate
      stroke(g, [[s[0], s[1]], [s[2], s[3]]], "#4a3018", 1);
      oval(g, s[2], s[3], 1, 1.6, "#c8ccd0");
    });
    [[-20, 3], [24, 2]].forEach(function (p) { [[0, -3, 2.4], [2, -8, 3], [5, -13, 3.4]].forEach(function (s) { oval(g, p[0] + s[0], p[1] + s[1], s[2], s[2] * 0.8, "rgba(96,86,78,0.45)"); }); });
    tufts(g, r, 0, 12, 28, 4, 8, ["#7a7a34", "#a89a4a"]);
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

  // segnaposto: la X del tesoro, la puntina oppure un numero (kind "n1", "n2"...)
  function marker(g, v, snow, kind) {
    if (kind === "x" || kind === "icon" || !kind) {
      var arms = [[[-10, -9], [10, 7]], [[10, -9], [-10, 7]]];
      arms.forEach(function (a) { stroke(g, a, "#f6e8c4", 7.4); });
      arms.forEach(function (a) { stroke(g, a, "#2a140a", 5.4); });
      arms.forEach(function (a) { stroke(g, a, "#b32a1c", 3.6); stroke(g, [[a[0][0], a[0][1] - 0.8], [a[1][0], a[1][1] - 0.8]], "#e8684a", 0.9); });
      return;
    }
    ground(g, 2, 1, 9, 3, 0.45);
    var pin = [[0, 1]];
    for (var i = 0; i <= 20; i++) {
      var a = Math.PI * 0.8 + i / 20 * Math.PI * 1.4;
      pin.push([Math.cos(a) * 11, -19 + Math.sin(a) * 11]);
    }
    solid(g, pin, kind === "pin" ? "#b32a1c" : "#f3e3b8", 1);
    if (kind === "pin") {
      oval(g, 0, -19, 4.6, 4.6, "#f3e3b8");
      oval(g, -5, -24, 2.2, 1.6, "rgba(255,220,200,0.55)");
      return;
    }
    g.beginPath();
    g.arc(0, -19, 8.4, 0, TAU);
    g.strokeStyle = "#b32a1c";
    g.lineWidth = 1.4;
    g.stroke();
    var num = kind === "num" ? "1" : kind.slice(1);
    g.fillStyle = "#2a140a";
    g.font = "700 " + (num.length > 1 ? 12 : 15) + "px 'Cormorant Garamond', serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(num, 0, -18.4);
  }

  function wreck(g, r) {
    fill(g, blob(r, 0, 3, 31, 10, 0.35, 22), "rgba(36,74,90,0.45)");
    // lo scafo sfasciato, piegato su un fianco
    g.save();
    g.rotate(-0.22);
    var hull = [[-25, -10], [-18, -9], [-15, -13], [-11, -8], [-6, -9], [-4, -4], [1, -6], [3, 4], [-13, 4], [-21, -1]];
    fill(g, hull, "#7a5230");
    K.inside(g, hull, function () { for (var y = -12; y < 5; y += 2.6) stroke(g, [[-27, y], [6, y + 0.6]], "rgba(36,18,6,0.65)", 0.6); });
    ink(g, hull, 0.6);
    [-18, -11, -4].forEach(function (x) { oval(g, x, -3, 1.2, 1.2, "#1c0e04"); });
    g.restore();
    var stern = [[9, -3], [12, -9], [15, -7], [19, -14], [27, -13], [24, 1], [12, 3]];
    solid(g, stern, "#6a4628", 0.6);
    for (var i = 0; i < 3; i++) stroke(g, [[11, -5 + i * 3], [25, -9 + i * 3.4]], "rgba(36,18,6,0.65)", 0.6);
    [[5, 2, 6, -9], [8, 3, 10, -5]].forEach(function (s) { stroke(g, [[s[0], s[1]], [s[2], s[3]]], "#4a2e14", 1.3); });
    stroke(g, [[-6, -7], [-12, -33]], "#4a2e14", 2);
    stroke(g, [[-16, -26], [-5, -29]], "#4a2e14", 1.2);
    fill(g, [[-15, -26], [-7, -28], [-6, -21], [-8, -23], [-9, -17], [-11, -21], [-14, -18]], "#d8ccae");
    stroke(g, [[-22, 6], [-8, 0]], "#4a2e14", 1.8);
    [[-24, 7], [17, 8], [4, 9]].forEach(function (p) { stroke(g, [[p[0] - 3, p[1]], [p[0] + 3, p[1] - 1]], "#6a4628", 1.6); });
    foam(g, r, -4, 4.5, 24, 2.4, 30);
  }

  Object.assign(M.DRAW, { waterfall: waterfall, oasis: oasis, portal: portal, whirlpool: whirlpool, reef: reef, cemetery: cemetery,
    battlefield: battlefield, monastery: monastery, fort: fort, marker: marker });
  K.wreck = wreck;
})(window.TFS_MAP);
