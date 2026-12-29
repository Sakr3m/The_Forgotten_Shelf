/* Generatore di mappe: gli elementi naturali della tipologia "A colori" (monti, colline, vulcani, boschi, alberi,
   dune, paludi, grotte, vulcani sommersi). Gli attrezzi vengono da painted-brush.js. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var K = M.kit, fill = K.fill, stroke = K.stroke, jag = K.jag, oval = K.oval, ink = K.ink, linear = K.linear,
    dabs = K.dabs, blob = K.blob, ground = K.ground, stones = K.stones, tufts = K.tufts, foliage = K.foliage;
  var TAU = Math.PI * 2;

  // ---------- alberi ----------
  var LEAF = [["#1b2f10", "#35521d", "#587a28", "#93ab45"], ["#20331a", "#3d5c2c", "#668a3c", "#a3bb62"], ["#2a3410", "#4f5f1c", "#7c8a2a", "#bcc25a"]];
  var FALL = [["#4a1e0a", "#8a3a14", "#c4661c", "#eaa038"], ["#4e2c08", "#8a5e12", "#c29224", "#ecc852"], ["#44120a", "#7c2414", "#ac3c1e", "#d97036"]];
  var FROST = [["#33463e", "#5c736a", "#a9bcb4", "#f4f8f6"]];
  var NEEDLE = ["#112410", "#24421c", "#3f6428", "#7e9a42"];

  function leafTree(g, r, x, y, s, snow) {
    var tone = snow > 0.5 ? FROST[0] : M.fall ? FALL[Math.floor(r() * 3)] : LEAF[Math.floor(r() * 3)];
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    ground(g, 1.5, 0.3, 6.5, 2.4, 0.42);
    var trunk = [[-1.3, 0.6], [-0.8, -5], [0.8, -5], [1.4, 0.6]];
    fill(g, trunk, "#6a4526");
    fill(g, [[0.1, -5], [0.8, -5], [1.4, 0.6], [0.2, 0.6]], "#43291a");
    ink(g, trunk, 0.35);
    stroke(g, [[0, -4], [-2.6, -7]], "#4a2e18", 0.7);
    stroke(g, [[0, -4], [2.4, -7.5]], "#4a2e18", 0.7);
    foliage(g, r, 2.4, -8, 4.2, 3.4, tone);
    foliage(g, r, -2.4, -8.4, 4.2, 3.6, tone);
    foliage(g, r, -0.2, -11.6, 4.6, 3.8, tone);
    g.restore();
  }
  // abete a palchi: ogni palco sporge sopra quello di sotto, frastagliato, in luce a sinistra
  function pine(g, r, x, y, s, snow) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    ground(g, 1.5, 0.3, 5.5, 2, 0.42);
    fill(g, [[-0.8, 0.5], [-0.6, -3], [0.6, -3], [0.8, 0.5]], "#4a2e18");
    var frost = snow > 0.5;
    for (var i = 0; i < 4; i++) {
      var base = -2 - i * 3.6, w = 5.8 - i * 1.15, top = base - 6 + i * 0.3, edge = [];
      for (var j = 0; j <= 6; j++) {
        var u = j / 6 * 2 - 1;
        edge.push([u * w + (r() - 0.5) * 0.7, base + (j % 2 ? -1.2 : 0.3) - u * u * 0.4 + (r() - 0.5) * 0.5]);
      }
      var tier = [[0, top]].concat(edge);
      fill(g, tier, frost ? "#3d5850" : NEEDLE[1]);
      fill(g, [[0, top]].concat(edge.slice(0, 4)), frost ? "#b9ccc4" : NEEDLE[2]);
      fill(g, [[0, top]].concat(edge.slice(4)), frost ? "#4d685f" : NEEDLE[0]);
      for (var n = 0; n < 9; n++) {
        var px = (r() - 0.62) * w * 1.2, py = base - 0.5 - r() * 3.6 * (1 - Math.abs(px) / w);
        stroke(g, [[px, py], [px - 0.9, py + 1.1]], frost ? "#f6faf8" : px < 0 ? NEEDLE[3] : NEEDLE[2], 0.45);
      }
      if (frost) stroke(g, [[-w * 0.75, base - 1.1], [0, top + 1.6], [w * 0.45, base - 2.2]], "#fbfdfc", 0.9);
      ink(g, tier, 0.3);
    }
    g.restore();
  }
  function palm(g, r, x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    ground(g, 5, 0.6, 9, 2.6, 0.38);
    var spine = [[0, 0], [1.4, -4], [2, -8], [1.6, -12], [0.8, -15]];
    for (var i = 0; i < spine.length - 1; i++) stroke(g, [spine[i], spine[i + 1]], "#5a3a1e", 2.9 - i * 0.35);
    for (i = 0; i < 12; i++) { // gli anelli del fusto
      var t = i / 12 * 4, k = Math.floor(t), f = t - k, a = spine[k], b = spine[k + 1];
      var px = a[0] + (b[0] - a[0]) * f, py = a[1] + (b[1] - a[1]) * f;
      stroke(g, [[px - 1.3, py - 0.2], [px + 0.2, py + 0.3], [px + 1.3, py - 0.4]], "#c69a62", 0.5);
    }
    var cx = 0.8, cy = -15;
    [[-11, 5], [-10, -3], [-4, -8], [5, -7], [11, -1], [9, 7], [-3, 7]].forEach(function (p, i) {
      var mx = cx + p[0] * 0.5, my = cy + p[1] * 0.5 - 4.5, ex = cx + p[0], ey = cy + p[1];
      var dark = M.fall ? "#7a3c12" : "#2c4a18", lit = M.fall ? "#d39a2c" : i % 2 ? "#7c9c34" : "#5a7e28";
      for (var j = 1; j <= 11; j++) { // le foglioline lungo il rametto
        var u = j / 11, v = 1 - u, qx = v * v * cx + 2 * v * u * mx + u * u * ex, qy = v * v * cy + 2 * v * u * my + u * u * ey;
        var len = 3.6 * (1 - u * 0.65);
        stroke(g, [[qx, qy], [qx - len * 0.35 + p[0] * 0.08, qy + len]], dark, 0.75);
        stroke(g, [[qx, qy], [qx + len * 0.55 + p[0] * 0.08, qy + len * 0.35]], lit, 0.7);
      }
      g.beginPath();
      g.moveTo(cx, cy);
      g.quadraticCurveTo(mx, my, ex, ey);
      g.strokeStyle = lit;
      g.lineWidth = 1;
      g.stroke();
    });
    [[-0.6, -13.8], [1.4, -13.4], [2.6, -14.4]].forEach(function (p) {
      oval(g, p[0], p[1], 1.2, 1.3, "#7a4a1e");
      oval(g, p[0] - 0.3, p[1] - 0.4, 0.45, 0.45, "#d9a45c");
    });
    g.restore();
    stones(g, r, x, y + 1.5, 5 * s, 1.5 * s, 3, 0.7 * s);
    tufts(g, r, x, y + 1, 5 * s, 1.5 * s, 4, ["#7a7a34", "#a89a4a"]);
  }
  function forest(g, v, snow, kind) {
    var r = M.rng(v + 3), list = [];
    if (kind === "snow") snow = 1;
    else if (kind) snow = 0;
    var conifer = kind ? kind !== "broad" : v % 3 === 0 || snow > 0.5;
    var spots = [[-9, -9], [4, -10], [-17, -2], [-3, -3], [11, -3], [18, 3], [-11, 5], [3, 5], [-2, 11], [12, 10]];
    spots.forEach(function (p) { list.push([p[0] + (r() - 0.5) * 6, p[1] + (r() - 0.5) * 4, 0.78 + r() * 0.34]); });
    ground(g, 1, 3, 29, 15, snow > 0.5 ? 0.12 : 0.3);
    tufts(g, r, 0, 4, 25, 12, 22);
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (t) { (conifer ? pine : leafTree)(g, r, t[0], t[1], t[2], snow); });
  }
  function tree(g, v, snow, kind) {
    var r = M.rng(v + 29);
    if (kind === "palm") { palm(g, r, -6, 0, 1.15); palm(g, r, 7, 4, 0.82); return; }
    var conifer = kind ? kind === "pine" : v % 2 === 1;
    var winter = kind ? 0 : snow;
    var draw = conifer ? pine : leafTree;
    draw(g, r, -5, 0, 1.2, winter);
    draw(g, r, 5, 3, 0.9, winter);
    tufts(g, r, 0, 3, 10, 2.5, 7);
    stones(g, r, 1, 4, 9, 2, 2, 0.8);
  }

  // ---------- monti ----------
  // i colori di un monte: [luce, mezza luce, ombra, ombra fonda, piede]
  var ROCK = {
    cap: ["#cbb394", "#a68c6c", "#6f563f", "#4e3a2a", "146,128,98"],
    plain: ["#d9b886", "#ae8a5c", "#76543a", "#523726", "150,132,82"],
    snow: ["#c9d0d6", "#a4afba", "#6f8095", "#54647a", "214,222,226"],
    arid: ["#e8a866", "#c27a46", "#8a492c", "#66301e", "205,150,90"]
  };
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  // una sfaccettatura che scende da un crinale: una lama di luce o d'ombra
  function facet(g, r, from, to, spread, color) {
    var edge = jag(r, from, to, 3, 6);
    var back = jag(r, [to[0] + spread, to[1] + 1], from, 3, 4);
    fill(g, edge.concat(back), color);
  }
  function mountain(g, v, snow, kind) {
    var tone = ROCK[kind] || ROCK.plain, r = M.rng(v * 31 + 7);
    var top = [(r() - 0.5) * 12, -40 - r() * 14], L = [-27 - r() * 9, 3], R = [27 + r() * 10, 4];
    var shape = v % 5, rough = 11, flat = null;
    if (shape === 1) { top[1] -= 8; L[0] *= 0.74; R[0] *= 0.74; rough = 13; }
    if (shape === 2) { top[1] += 13; L[0] *= 1.3; R[0] *= 1.3; rough = 9; }
    if (shape === 3 && kind === "arid") { top[1] += 14; flat = [top[0] + 14, top[1] + 1]; top[0] -= 9; rough = 5; }
    var left = jag(r, L, top, 4, rough), right = flat ? [top].concat(jag(r, flat, R, 4, rough)) : jag(r, top, R, 4, rough);
    var spine = jag(r, top, [top[0] + 4 + r() * 9, 8], 4, 13);
    var foot = jag(r, spine[spine.length - 1], L, 3, 5), footR = jag(r, R, spine[spine.length - 1], 3, 5);
    var lit = left.concat(spine.slice(1), foot.slice(1)), dark = spine.concat(footR.slice().reverse().slice(1), right.slice().reverse().slice(1));
    var all = left.concat(right.slice(1), footR.slice(1), foot.slice(1));
    // la falda di terra e detriti ai piedi
    oval(g, 2, 4, R[0] + 9, 10, "rgba(" + tone[4] + ",0.35)");
    ground(g, 8, 4, R[0] + 8, 9, 0.35);
    fill(g, lit, linear(g, 0, top[1], 0, 10, [tone[0], tone[1], "rgba(" + tone[4] + ",1)"]));
    fill(g, dark, linear(g, 0, top[1], 0, 10, [tone[2], tone[3], "rgba(" + tone[4] + ",1)"]));
    K.inside(g, all, function () {
      var i, a, b;
      for (i = 1; i <= 4; i++) { // costoni: un lato in luce e uno in ombra
        a = spine[Math.floor((spine.length - 1) * i * 0.17)];
        b = [a[0] - 9 - r() * 14, a[1] + 14 + r() * 14];
        facet(g, r, a, b, 7, "rgba(92,58,34,0.34)");
        stroke(g, jag(r, a, b, 3, 5), "rgba(255,236,196,0.75)", 0.6);
        a = right[Math.floor((right.length - 1) * i * 0.18)];
        b = [a[0] - 3 + r() * 7, a[1] + 13 + r() * 13];
        facet(g, r, a, b, -6, "rgba(40,20,12,0.36)");
        stroke(g, jag(r, a, b, 3, 4), "rgba(232,190,140,0.45)", 0.5);
        a = left[Math.floor((left.length - 1) * (1 - i * 0.19))];
        b = [a[0] + 2 + r() * 8, a[1] + 11 + r() * 12];
        stroke(g, jag(r, a, b, 3, 5), "rgba(80,48,28,0.6)", 0.55);
      }
      dabs(g, lit, r, 90, ["rgba(255,236,200,0.4)", "rgba(100,66,40,0.35)", "rgba(100,66,40,0.2)"], 2.6, 0.55, 2.2);
      dabs(g, dark, r, 80, ["rgba(30,14,8,0.4)", "rgba(206,160,116,0.28)"], 2.6, 0.55, 1);
      if (kind === "arid") for (i = 1; i < 6; i++) { // gli strati della roccia
        var y = top[1] + i * (-top[1]) / 6;
        stroke(g, jag(r, [L[0], y + 2], [R[0], y - 1], 4, 4), i % 2 ? "rgba(255,214,150,0.4)" : "rgba(90,30,14,0.35)", 1.1);
      }
    });
    // innevata: cappuccio con le lingue di neve che scendono nei canaloni
    if (kind === "snow" || kind === "cap" || (!kind && (snow > 0.35 || top[1] < -47))) {
      var drop = kind === "snow" || (!kind && snow > 0.35) ? 0.62 : 0.34;
      var li = Math.round((left.length - 1) * (1 - drop)), ri = Math.round((right.length - 1) * drop), si = Math.round((spine.length - 1) * drop * 0.85);
      var fingers = function (a, b) {
        var out = [];
        for (var i = 0; i <= 8; i++) {
          var p = lerp(a, b, i / 8);
          out.push([p[0] + (r() - 0.5) * 2.5, p[1] + (i % 2 ? 4 + r() * 6 : -1 - r() * 3) * (i && i < 8 ? 1 : 0)]);
        }
        return out;
      };
      var capL = left.slice(li).concat(spine.slice(1, si + 1), fingers(spine[si], left[li]).slice(1, -1));
      var capR = right.slice(0, ri + 1).concat(fingers(right[ri], spine[si]).slice(1), spine.slice(1, si).reverse());
      fill(g, capL, linear(g, L[0] / 2, top[1], 0, top[1] + 30, ["#ffffff", "#e8edf0"]));
      fill(g, capR, linear(g, 0, top[1], R[0] / 2, top[1] + 30, ["#c3ced8", "#8f9fb4"]));
      dabs(g, capL, r, 18, ["rgba(160,180,200,0.45)", "rgba(255,255,255,0.9)"], 3, 0.6, 2.2);
      dabs(g, capR, r, 16, ["rgba(90,110,140,0.4)", "rgba(230,238,244,0.6)"], 3, 0.6, 1);
    }
    stroke(g, left.slice(2), K.INK, 0.75);
    stroke(g, right.slice(0, -2), K.INK, 0.75);
    stroke(g, spine.slice(0, -5), "rgba(52,32,18,0.65)", 0.65);
    var rocks = kind === "snow" ? ["#eef2f4", "#a9b6c2", "#6f8094"] : kind === "arid" ? ["#e3a56a", "#b06c40", "#75391f"] : undefined;
    stones(g, r, -R[0] * 0.55, 6, 9, 3, 4, 1.7, rocks);
    stones(g, r, R[0] * 0.5, 7, 11, 3, 5, 1.8, rocks);
    if (kind !== "arid") [[L[0] * 0.8, 6], [L[0] * 0.58, 9], [R[0] * 0.85, 8], [R[0] * 0.66, 10], [R[0] * 1.03, 5]].forEach(function (p) {
      if (r() < 0.75) pine(g, r, p[0] + (r() - 0.5) * 4, p[1], 0.42 + r() * 0.18, kind === "snow" || snow > 0.5 ? 1 : 0);
    });
  }
  // una catena, non un picco solo: la montagna ha una o due compagne più basse ai fianchi
  function range(g, v, snow, kind) {
    var r = M.rng(v + 71);
    function at(x, y, s, seed) {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      mountain(g, seed, snow, kind);
      g.restore();
    }
    [[-21, -8, 0.56], [23, -4, 0.62]].forEach(function (p, i) {
      if (r() < (i ? 0.45 : 0.75)) at(p[0] + (r() - 0.5) * 8, p[1], p[2], v * 3 + i);
    });
    if (v % 5 === 4) at(v % 2 ? 17 : -17, -2, 0.82, v * 7 + 1);
    mountain(g, v, snow, kind);
  }

  // ---------- colline ----------
  var MOUND = {
    plain: ["#cfc877", "#97994a", "#5d6a2c", "140,142,70"],
    snow: ["#fbfdfd", "#cfd9e1", "#94a6b8", "200,212,220"],
    arid: ["#eab574", "#c0824a", "#8a5230", "190,136,82"]
  };
  function hill(g, v, snow, kind) {
    var r = M.rng(v + 13), solid = kind === "icon", tone = MOUND[kind] || (snow > 0.5 && !solid ? MOUND.snow : MOUND.plain);
    function mound(x, y, w, h) {
      var pts = [];
      for (var i = 0; i <= 20; i++) {
        var u = i / 20 * 2 - 1;
        pts.push([x + u * w + (r() - 0.5) * 0.8, y - h * Math.pow(1 - u * u, 0.85) + (r() - 0.5) * 0.7]);
      }
      for (i = 1; i < 8; i++) pts.push([x + w - i / 8 * 2 * w, y + 2.5 + Math.sin(i / 8 * Math.PI) * 1.5]);
      ground(g, x + 4, y + 2, w * 1.15, h * 0.55, 0.3);
      var fade = solid ? tone[2] : "rgba(" + tone[3] + ",0.15)";
      fill(g, pts, linear(g, x - w * 0.6, y - h, x + w * 0.5, y + 4, [tone[0], tone[1], fade]));
      K.inside(g, pts, function () {
        oval(g, x + w * 0.55, y, w * 0.6, h * 0.95, "rgba(52,56,20,0.24)");
        for (var n = 0; n < w * 5; n++) {
          var u = r() * 2 - 1, d = r(), px = x + u * w, py = y - h * (1 - u * u) * (1 - d) + 1;
          var lean = u * 1.6;
          stroke(g, [[px, py], [px + lean, py + 1.6 + r()]], u < 0.1 ? "rgba(255,244,170,0.5)" : "rgba(50,56,18,0.45)", 0.45);
        }
      });
      stroke(g, pts.slice(1, 20), "rgba(58,48,20,0.65)", 0.55);
      stroke(g, jag(r, [x + w * 0.05, y - h * 0.86], [x + w * 0.42, y - h * 0.1], 3, 4), "rgba(70,52,22,0.4)", 0.6);
    }
    var w = 17 + (v % 6), h = 12 + (v % 4);
    if (v % 3 !== 0) mound(v % 2 ? 11 : -11, -4, w * 0.66, h * 0.72);
    mound(0, 1, w, h);
    stroke(g, [[w * 0.05, -h + 1.5], [-w * 0.14, -h * 0.62], [w * 0.1, -h * 0.36], [-w * 0.05, 0], [w * 0.04, 4]], "rgba(226,204,150,0.85)", 1.3);
    for (var b = 0; b < 4; b++) K.foliage(g, r, (b % 2 ? 1 : -1) * w * (0.25 + r() * 0.45), -h * 0.15 + r() * 4, 2.6, 2,
      snow > 0.5 && !solid ? FROST[0] : kind === "arid" ? ["#4e4416", "#77682a", "#9c8a3a", "#c4b25a"] : LEAF[b % 3]);
    if (kind !== "arid" && !solid) for (var i = 0; i < 2 + v % 2; i++) pine(g, r, -w * 0.55 + r() * w, -h * 0.35 + r() * 5, 0.36 + r() * 0.14, snow);
    stones(g, r, w * 0.3, 1, w * 0.45, 2.5, 3, 1.2);
    tufts(g, r, 0, 1, w * 0.8, 2.5, 8, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : kind === "arid" ? ["#8a6a2c", "#b8943c"] : undefined);
  }

  // ---------- vulcano ----------
  function volcano(g, v, snow, kind) {
    var asleep = kind === "dormant";
    var tone = asleep ? ["#bd9a76", "#8e6e50", "#5e4432", "#43301f", "128,108,74"] : ["#ab7a62", "#7e5444", "#4a2e26", "#321e1a", "84,70,58"];
    var r = M.rng(v + 61);
    var lipL = [-11, -40], lipR = [11, -41];
    var left = jag(r, [-48, 6], [-23, -15], 4, 7).concat(jag(r, [-23, -15], lipL, 4, 6).slice(1));
    var right = jag(r, lipR, [24, -14], 4, 6).concat(jag(r, [24, -14], [50, 7], 4, 7).slice(1));
    var spine = jag(r, [1, -37], [7 + r() * 5, 13], 4, 11), end = spine[spine.length - 1];
    var footL = jag(r, end, [-48, 6], 4, 6), footR = jag(r, [50, 7], end, 4, 6);
    var lit = left.concat(spine, footL.slice(1)), dark = spine.concat(footR.slice().reverse(), right.slice().reverse());
    oval(g, 2, 5, 60, 14, "rgba(" + tone[4] + ",0.3)");
    ground(g, 12, 6, 54, 12, 0.35);
    fill(g, lit, linear(g, 0, -40, 0, 14, [tone[0], tone[1], "rgba(" + tone[4] + ",1)"]));
    fill(g, dark, linear(g, 0, -40, 0, 14, [tone[2], tone[3], "rgba(" + tone[4] + ",1)"]));
    K.inside(g, lit.concat(dark), function () {
      [[-9, -38, -40, 6], [-5, -37, -24, 10], [-1, -36, -9, 12], [4, -37, 17, 11], [7, -38, 32, 8], [10, -40, 44, 3]].forEach(function (c, i) {
        var line = jag(r, [c[0], c[1]], [c[2], c[3]], 4, 9);
        stroke(g, line, "rgba(36,18,10,0.6)", 1.5);
        stroke(g, line.map(function (q) { return [q[0] - 1.6, q[1]]; }), i < 3 ? "rgba(246,216,176,0.5)" : "rgba(206,160,120,0.3)", 0.8);
      });
      dabs(g, lit, r, 140, ["rgba(246,212,170,0.3)", "rgba(52,28,18,0.35)"], 3, 0.6, 2.1);
      dabs(g, dark, r, 110, ["rgba(16,8,4,0.45)", "rgba(186,130,100,0.25)"], 3, 0.6, 1);
    });
    stroke(g, left.slice(4), K.INK, 0.85);
    stroke(g, right.slice(0, -4), K.INK, 0.85);
    var back = jag(r, lipL, lipR, 3, 5).map(function (q, i, all) { return [q[0], q[1] - Math.sin(Math.PI * i / (all.length - 1)) * 4.5]; });
    var front = jag(r, lipL, lipR, 3, 4).map(function (q, i, all) { return [q[0], q[1] + Math.sin(Math.PI * i / (all.length - 1)) * 4.5]; });
    fill(g, back.concat(front.slice().reverse()), "#1f0d08");
    stroke(g, back, tone[0], 2);
    stroke(g, back, K.INK, 0.6);
    if (asleep) {
      oval(g, 0, -39.6, 7.5, 2.4, "#3d7488");
      oval(g, -1, -40, 5, 1.4, "#69a8b4");
      stroke(g, [[-4, -40.4], [0, -40.9]], "#e2f6f6", 0.6);
      stroke(g, front, tone[0], 2);
      stroke(g, front, K.INK, 0.5);
      for (var i = 0; i < 16; i++) { // la natura è tornata sui fianchi
        var u = r() * 2 - 1;
        pine(g, r, u * 42, 3 + r() * 9 - (1 - Math.abs(u)) * 8 * r(), 0.3 + r() * 0.2, snow > 0.5 ? 1 : 0);
      }
    } else {
      var glow = g.createRadialGradient(0, -41, 1, 0, -41, 20);
      glow.addColorStop(0, "rgba(255,160,40,0.75)");
      glow.addColorStop(1, "rgba(255,90,10,0)");
      oval(g, 0, -41, 20, 14, glow);
      oval(g, 0, -39.8, 7.5, 2.6, "#d8480f");
      oval(g, 0, -40, 5.5, 1.8, "#ff921f");
      oval(g, -0.5, -40.2, 2.8, 0.9, "#ffe07a");
      stroke(g, front, tone[0], 2);
      stroke(g, front, K.INK, 0.5);
      [[[-3, -36.5], [-9, -20], [-18, -2]], [[4, -36.5], [10, -26], [17, -14]], [[1, -36], [2, -24]]].forEach(function (flow, i) {
        var line = [];
        for (var k = 0; k < flow.length - 1; k++) line = line.concat(jag(r, flow[k], flow[k + 1], 3, 6).slice(k ? 1 : 0));
        stroke(g, line, "rgba(255,110,20,0.28)", 6 - i);
        stroke(g, line, "#a8300c", 2.9 - i * 0.5);
        stroke(g, line, "#f06a14", 1.9 - i * 0.35);
        stroke(g, line.slice(0, Math.ceil(line.length * 0.6)), "#ffd050", 0.7);
        var tip = line[line.length - 1];
        oval(g, tip[0], tip[1] + 0.5, 2.2 - i * 0.4, 1.4 - i * 0.2, "#e2570f");
      });
      [[1, -48, 4.5, 0.85], [4, -55, 6.5, 0.78], [10, -63, 8.5, 0.66], [19, -70, 9.5, 0.5], [30, -74, 8.5, 0.32]].forEach(function (c) {
        for (var k = 0; k < 6; k++) {
          var px = c[0] + (r() - 0.5) * c[2] * 1.2, py = c[1] + (r() - 0.5) * c[2] * 0.9;
          oval(g, px + 1, py + 1.2, c[2] * 0.6, c[2] * 0.52, "rgba(62,52,50," + c[3] * 0.8 + ")");
          oval(g, px - 0.6, py - 0.8, c[2] * 0.46, c[2] * 0.38, "rgba(146,132,126," + c[3] * 0.8 + ")");
        }
        oval(g, c[0] - c[2] * 0.35, c[1] - c[2] * 0.4, c[2] * 0.35, c[2] * 0.25, "rgba(214,200,188," + c[3] * 0.6 + ")");
      });
      for (var e = 0; e < 14; e++) oval(g, (r() - 0.5) * 24, -43 - r() * 14, 0.55, 0.55, "#ffb030");
    }
    stones(g, r, -30, 9, 16, 4, 7, 1.8, [tone[0], tone[1], tone[3]]);
    stones(g, r, 30, 10, 16, 4, 7, 1.8, [tone[0], tone[1], tone[3]]);
  }

  // ---------- dune ----------
  // Creste basse e lunghe che nascono dalla sabbia: nessuna sagoma piena, solo un'ombra sottovento e un filo di luce
  // lungo il crinale, che sfumano del tutto alle due punte
  function dunes(g, v) {
    var r = M.rng(v + 19);
    function fade(x0, x1, rgb, a) {
      var grad = g.createLinearGradient(x0, 0, x1, 0);
      grad.addColorStop(0, "rgba(" + rgb + ",0)");
      grad.addColorStop(0.5, "rgba(" + rgb + "," + a + ")");
      grad.addColorStop(1, "rgba(" + rgb + ",0)");
      return grad;
    }
    function dune(x, y, w, h) {
      var x0 = x - w, x1 = x + w, bend = (r() - 0.5) * 3;
      function crest(dy, thick) { // una falce: il bordo di sopra è il crinale, quello di sotto scende di "thick"
        g.beginPath();
        g.moveTo(x0, y + 1);
        g.bezierCurveTo(x - w * 0.5, y - h * 0.4 + dy, x - w * 0.15 + bend, y - h + dy, x + w * 0.15 + bend, y - h * 0.9 + dy);
        g.bezierCurveTo(x + w * 0.5, y - h * 0.75 + dy, x + w * 0.6, y - h * 0.1 + dy, x1, y);
        g.bezierCurveTo(x + w * 0.55, y - h * 0.1 + dy + thick * 0.6, x + w * 0.35 + bend, y - h * 0.8 + dy + thick, x + bend, y - h * 0.7 + dy + thick);
        g.bezierCurveTo(x - w * 0.3, y - h * 0.55 + dy + thick * 0.8, x - w * 0.6, y - h * 0.2 + dy + thick * 0.4, x0, y + 1);
      }
      // l'ombra sottovento in tre veli, via via più larghi e leggeri
      [[h * 1.25, 0.2], [h * 0.85, 0.28], [h * 0.45, 0.36]].forEach(function (p) {
        crest(0, p[0]);
        g.fillStyle = fade(x0, x1, "150,94,38", p[1]);
        g.fill();
      });
      crest(-h * 0.42, h * 0.5); // il dorso in luce
      g.fillStyle = fade(x0, x1, "255,234,176", 0.8);
      g.fill();
      g.beginPath();
      g.moveTo(x0, y + 1);
      g.bezierCurveTo(x - w * 0.5, y - h * 0.4, x - w * 0.15 + bend, y - h, x + w * 0.15 + bend, y - h * 0.9);
      g.bezierCurveTo(x + w * 0.5, y - h * 0.75, x + w * 0.6, y - h * 0.1, x1, y);
      g.strokeStyle = fade(x0, x1, "255,244,208", 0.85);
      g.lineWidth = 1;
      g.stroke();
      for (var k = 1; k <= 2; k++) { // le increspature del vento, ai piedi
        var yy = y + 1 + k * 2.2, sx = x - w * 0.6 + r() * w * 0.4;
        g.beginPath();
        g.moveTo(sx, yy);
        g.quadraticCurveTo(sx + w * 0.3, yy - 2.2, sx + w * 0.7, yy - 0.4);
        g.strokeStyle = fade(sx, sx + w * 0.7, "146,94,40", 0.3);
        g.lineWidth = 0.5;
        g.stroke();
      }
    }
    dune(-7 + (v % 7), -9, 17 + r() * 4, 7);
    dune(10 - (v % 5), -1, 13 + r() * 4, 6);
    dune(-4 + r() * 6, 8, 21 + r() * 4, 9 + (v % 3));
    stones(g, r, 16, 12, 8, 2, 2, 0.6, ["#dfc08a", "#b08c5a", "#7a5a34"]);
  }

  // ---------- palude ----------
  function swamp(g, v, snow) {
    var r = M.rng(v + 41), i;
    // il terreno intriso: veli irregolari, più fitti verso l'acqua
    [[46, 24, 0.1], [39, 20, 0.14], [31, 16, 0.2], [25, 13, 0.2]].forEach(function (p) { fill(g, blob(r, 0, 0, p[0], p[1], 0.34, 30), "rgba(88,92,40," + p[2] + ")"); });
    tufts(g, r, -30, 4, 10, 7, 9, ["#6c7430", "#8c9444"]);
    tufts(g, r, 30, -3, 10, 7, 9, ["#6c7430", "#8c9444"]);
    tufts(g, r, 2, 17, 18, 4, 8, ["#6c7430", "#8c9444"]);
    [[-9, -4, 14, 6], [10, 2, 15, 7], [-6, 8, 11, 4.5], [13, -9, 8, 3.5]].forEach(function (p) {
      var pool = blob(r, p[0], p[1], p[2], p[3], 0.3, 18);
      fill(g, blob(r, p[0], p[1], p[2] + 4, p[3] + 3, 0.4, 22), "rgba(78,78,36,0.3)");
      fill(g, blob(r, p[0], p[1], p[2] + 1.8, p[3] + 1.3, 0.35, 20), "rgba(74,66,32,0.5)");
      fill(g, pool, linear(g, p[0], p[1] - p[3], p[0], p[1] + p[3], ["#24433c", "#3f6a5e", "#5c8876"]));
      K.inside(g, pool, function () {
        for (var k = 0; k < 6; k++) {
          var x = p[0] + (r() - 0.5) * p[2] * 1.4, y = p[1] + (r() - 0.5) * p[3] * 1.3;
          stroke(g, [[x - 2 - r() * 2, y], [x + 2 + r() * 2, y]], k % 2 ? "rgba(206,230,214,0.6)" : "rgba(14,32,28,0.5)", 0.45);
        }
      });
      ink(g, pool, 0.3, "rgba(34,36,14,0.35)");
      tufts(g, r, p[0] - p[2] * 0.8, p[1] + p[3] * 0.6, 4, 2, 5, ["#5f6c2c", "#8c9444"]); // l'erba che invade la riva
      tufts(g, r, p[0] + p[2] * 0.85, p[1] - p[3] * 0.3, 4, 2, 5, ["#5f6c2c", "#8c9444"]);
    });
    for (i = 0; i < 11; i++) { // ninfee
      var x = -14 + r() * 30, y = -5 + r() * 12, s = 1.3 + r() * 0.9, a = r() * TAU;
      g.beginPath();
      g.moveTo(x, y);
      g.ellipse(x, y, s * 1.4, s * 0.75, 0, a, a + TAU - 0.7);
      g.closePath();
      g.fillStyle = i % 3 ? "#6a8a2e" : "#88a23c";
      g.fill();
      g.strokeStyle = "rgba(30,44,12,0.8)";
      g.lineWidth = 0.35;
      g.stroke();
      if (i % 4 === 0) {
        oval(g, x, y - 0.7, 1, 0.75, "#f3e4ea");
        oval(g, x, y - 0.9, 0.4, 0.35, "#e8b23c");
      }
    }
    // il tronco morto che spunta dall'acqua
    var sx = v % 2 ? 9 : -11, snag = [[sx - 2.2, 1], [sx - 1.2, -9], [sx - 3.6, -15], [sx - 0.4, -11], [sx + 0.2, -19], [sx + 1.2, -10], [sx + 4.4, -13], [sx + 1.6, -7], [sx + 2.4, 1]];
    fill(g, snag, "#7a6650");
    fill(g, [snag[4], snag[5], snag[6], snag[7], snag[8], [sx + 0.3, 1]], "#4c3c2c");
    ink(g, snag, 0.45);
    stroke(g, [[sx - 1, -4], [sx - 0.4, -8]], "#2c2016", 0.5);
    stroke(g, [[sx - 5, 1.6], [sx + 5, 1.6]], "rgba(206,230,214,0.7)", 0.5);
    [[-23, -2], [-19, 7], [2, -10], [22, 6], [17, 11], [-2, 13], [25, -4], [6, 9]].forEach(function (p) { // canne e tife
      for (var k = 0; k < 7; k++) {
        var x = p[0] + (r() - 0.5) * 7, y = p[1] + (r() - 0.5) * 3, h = 5 + r() * 7, lean = (r() - 0.5) * 4;
        stroke(g, [[x, y], [x + lean * 0.3, y - h * 0.6], [x + lean, y - h]], k % 3 ? "#6c7c2a" : "#a2a84a", 0.65);
        if (k % 3 === 0) {
          stroke(g, [[x + lean * 0.75, y - h * 0.88], [x + lean * 0.95, y - h * 1.02]], "#5c3416", 1.7);
          stroke(g, [[x + lean, y - h * 1.02], [x + lean * 1.1, y - h * 1.18]], "#4a3a14", 0.4);
        }
      }
    });
    if (snow > 0.5) oval(g, 0, 0, 26, 12, "rgba(232,240,244,0.35)");
  }

  // ---------- roccia con la bocca (grotta e miniera) ----------
  function crag(g, r, snow) {
    var tone = ["#cfae80", "#a07c56", "#6a4c33", "#48321f"];
    var a = jag(r, [-28, 4], [-17, -14], 3, 6), b = jag(r, [-17, -14], [-4, -28], 3, 7), c = jag(r, [-4, -28], [9, -21], 3, 6),
      d = jag(r, [9, -21], [18, -17], 2, 5), e = jag(r, [18, -17], [29, 5], 3, 7), foot = jag(r, [29, 5], [-28, 4], 3, 4);
    var all = a.concat(b.slice(1), c.slice(1), d.slice(1), e.slice(1), foot.slice(1, -1));
    ground(g, 8, 5, 36, 9, 0.4);
    fill(g, all, tone[1]);
    K.inside(g, all, function () {
      fill(g, a.concat(b.slice(1), [[-6, -10], [-14, 8], [-30, 8]]), tone[0]);
      fill(g, [[-4, -28]].concat(c, d, e, [[30, 8], [12, 8], [13, -12]]), tone[2]);
      fill(g, [[18, -17], [32, 6], [22, 8], [20, -6]], tone[3]);
      [[-17, -14, -12, 4], [-4, -28, -6, -12], [9, -21, 13, -6], [18, -17, 21, 2], [-4, -28, 3, -18]].forEach(function (l) {
        var line = jag(r, [l[0], l[1]], [l[2], l[3]], 3, 5);
        stroke(g, line, "rgba(40,22,10,0.65)", 0.7);
        stroke(g, line.map(function (q) { return [q[0] - 1.1, q[1]]; }), "rgba(255,232,188,0.5)", 0.55);
      });
      dabs(g, all, r, 150, ["rgba(255,232,188,0.3)", "rgba(46,26,12,0.32)"], 2.4, 0.55, 2.3);
      for (var i = 0; i < 40; i++) { // muschio sulle cenge
        var x = -22 + r() * 36, y = -24 + r() * 16;
        oval(g, x, y, 1 + r() * 1.4, 0.7, snow > 0.5 ? "rgba(246,250,250,0.9)" : r() < 0.5 ? "rgba(92,112,40,0.8)" : "rgba(136,148,62,0.75)");
      }
    });
    ink(g, all, 0.75);
    [[-19, -13, 0.38], [15, -17, 0.34], [-8, -23, 0.28]].forEach(function (p) { pine(g, r, p[0], p[1], p[2], snow); });
  }
  function mouth(g, r, w, h) {
    var arch = [[-w, 5]];
    for (var i = 0; i <= 10; i++) {
      var a = Math.PI * (1 - i / 10);
      arch.push([Math.cos(a) * w * (0.92 + r() * 0.16), 3 - Math.sin(a) * h * (0.9 + r() * 0.18)]);
    }
    arch.push([w, 5]);
    fill(g, arch, linear(g, -w, 5, 0, -h, ["#3a2414", "#140a05"]));
    ink(g, arch, 1);
    stroke(g, arch.slice(1, 7), "rgba(236,206,160,0.55)", 0.7);
    return arch;
  }
  function cave(g, v, snow) {
    var r = M.rng(v + 17);
    crag(g, r, snow);
    mouth(g, r, 10, 16);
    [[-6, -10.5, 4], [-1.5, -13, 5.5], [4, -11.5, 3.5], [7, -8, 2.5]].forEach(function (p) { // stalattiti
      var tooth = [[p[0] - 1.2, p[1]], [p[0], p[1] + p[2]], [p[0] + 1.2, p[1] + 0.3]];
      fill(g, tooth, "#8a6a48");
      ink(g, tooth, 0.35);
    });
    fill(g, [[-6, 5], [5, 5], [13, 14], [-10, 14]], linear(g, 0, 5, 0, 14, ["rgba(196,164,116,0.85)", "rgba(196,164,116,0)"]));
    stones(g, r, -15, 6, 7, 3, 5, 2.2);
    stones(g, r, 15, 7, 7, 3, 5, 2.2);
    tufts(g, r, 0, 8, 24, 3, 12, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : undefined);
  }

  // il vulcano sommerso: acqua chiara che ribolle, scogli neri appena affioranti, schiuma e vapore
  function seavolcano(g, v) {
    var r = M.rng(v + 17), i;
    [[36, 18, "rgba(90,180,184,0.2)"], [27, 13, "rgba(130,214,204,0.3)"], [16, 8, "rgba(186,236,220,0.45)"]].forEach(function (p) {
      fill(g, blob(r, 0, 0, p[0], p[1], 0.14, 26), p[2]);
    });
    var warm = g.createRadialGradient(0, 0, 1, 0, 0, 14);
    warm.addColorStop(0, "rgba(255,150,60,0.55)");
    warm.addColorStop(1, "rgba(255,150,60,0)");
    oval(g, 0, 0, 14, 8, warm);
    stones(g, r, -3, 2, 12, 4, 5, 2, ["#6a564c", "#40322c", "#231a17"]);
    [[31, 15, 44, 2.1, 0.5], [21, 9.5, 32, 2.4, 0.75], [10, 4.5, 20, 2.8, 0.9]].forEach(function (ring) {
      for (i = 0; i < ring[2]; i++) {
        var a = (i + r() * 0.8) / ring[2] * TAU, s = ring[3] * (0.3 + r() * 0.8);
        var x = Math.cos(a) * ring[0] * (0.9 + r() * 0.2), y = Math.sin(a) * ring[1] * (0.9 + r() * 0.2);
        oval(g, x, y, s, s * 0.55, "rgba(238,250,248," + ring[4] + ")");
        if (r() < 0.4) stroke(g, [[x, y], [x - Math.sin(a) * 4, y + Math.cos(a) * 2]], "rgba(224,246,242,0.6)", 0.6);
      }
    });
    for (i = 0; i < 26; i++) {
      var bx = (r() - 0.5) * 24, by = -r() * 14 + 3, br = 0.6 + r() * 1.7;
      oval(g, bx, by, br, br, "rgba(228,248,244,0.75)");
      oval(g, bx - br * 0.3, by - br * 0.35, br * 0.4, br * 0.4, "#ffffff");
    }
    [[0, -14, 5, 0.75], [3, -22, 7, 0.55], [9, -30, 8, 0.36], [17, -35, 7, 0.2]].forEach(function (c) {
      for (var k = 0; k < 5; k++) oval(g, c[0] + (r() - 0.5) * c[2] * 1.3, c[1] + (r() - 0.5) * c[2], c[2] * 0.55, c[2] * 0.42, "rgba(240,246,248," + c[3] * 0.65 + ")");
    });
  }

  Object.assign(M.DRAW, { mountain: range, hill: hill, volcano: volcano, forest: forest, tree: tree, dunes: dunes, swamp: swamp,
    cave: cave, seavolcano: seavolcano });
  // servono anche ai paesi e ai sassi ai piedi dei monti
  K.pine = function (g, x, y, s, snow) { pine(g, M.rng(Math.round(x * 7 + y * 3 + s * 40) + 5), x, y, s, snow); };
  K.leafTree = function (g, x, y, s, snow) { leafTree(g, M.rng(Math.round(x * 7 + y * 3 + s * 40) + 5), x, y, s, snow); };
  K.crag = crag;
  K.palm = function (g, x, y, s) { palm(g, M.rng(Math.round(x * 7 + y * 3 + s * 40) + 5), x, y, s); };
  K.mouth = mouth;
})(window.TFS_MAP);
