/* Generatore di mappe: gli elementi artificiali della tipologia "A colori" (città, villaggio, castello, porto,
   accampamento, tempio, rovine, menhir, torre, chiesa, faro, mulino, miniera). Gli attrezzi vengono da
   painted-brush.js e painted-land.js. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var K = M.kit, fill = K.fill, stroke = K.stroke, jag = K.jag, oval = K.oval, ink = K.ink, linear = K.linear,
    blob = K.blob, ground = K.ground, boulder = K.boulder, stones = K.stones, tufts = K.tufts,
    masonry = K.masonry, tiles = K.tiles, planks = K.planks, pane = K.window, flag = K.flag;
  var TAU = Math.PI * 2;
  var ROOFS = ["#b04e30", "#9a3f2a", "#c0723c", "#865036", "#a85a2c"];
  var SLATE = "#4f5a68";
  var STONE = ["#f0e2bd", "#cdb489", "#8a6f4c"]; // luce, mezza, ombra

  function rect(x1, y1, x2, y2) { return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]; }
  function solid(g, pts, color, width) {
    fill(g, pts, color);
    ink(g, pts, width || 0.45);
  }

  // una casa di tre quarti: facciata in luce, fianco in ombra, tetto a falde con le tegole, porta, finestre e comignolo
  function house(g, r, x, y, w, h, roof, detail) {
    var d = w * 0.42, f = w - d, x0 = x - w / 2, x1 = x0 + f, x2 = x + w / 2, rise = h * 0.82, lift = h * 0.3;
    var peak = [x0 + f / 2, y - h - rise], far = [peak[0] + d, peak[1] - lift];
    ground(g, x + w * 0.18, y + 0.3, w * 0.8, h * 0.45, 0.45);
    var front = [[x0, y], [x0, y - h], peak, [x1, y - h], [x1, y]];
    var plaster = r() < 0.3 ? "#e6c9a0" : r() < 0.5 ? "#f4e8c8" : "#eddab2";
    solid(g, front, plaster);
    solid(g, [[x1, y], [x1, y - h], [x2, y - h - lift], [x2, y - lift]], "#a68a62");
    var stonework = r() < 0.35;
    masonry(g, r, stonework ? front : rect(x0, y - h * 0.22, x1, y), h * 0.14);
    if (detail !== false && !stonework && r() < 0.6) { // le travi a vista
      [[[x0, y - h * 0.62], [x1, y - h * 0.62]], [[x0, y - h], [x1, y - h]], [[x0 + 0.3, y], [x0 + 0.3, y - h]], [[x1 - 0.3, y], [x1 - 0.3, y - h]],
        [[x0 + 0.4, y - h * 0.65], [x0 + f * 0.26, y - h * 0.96]], [[x1 - 0.4, y - h * 0.65], [x1 - f * 0.26, y - h * 0.96]]].forEach(function (l) { stroke(g, l, "#5a3820", 0.55); });
    }
    pane(g, x0 + f * 0.3, y, f * 0.2, h * 0.42, true);
    pane(g, x0 + f * 0.72, y - h * 0.2, f * 0.17, h * 0.22);
    pane(g, x0 + f * 0.5, y - h * 0.95, f * 0.14, h * 0.2, true);
    if (d > 3) {
      pane(g, x1 + d * 0.36, y - h * 0.4 - lift * 0.36, d * 0.17, h * 0.24);
      pane(g, x1 + d * 0.74, y - h * 0.4 - lift * 0.74, d * 0.17, h * 0.24);
    }
    var over = 0.9;
    tiles(g, r, [x1 + over, y - h + over * 0.6], [x2 + over, y - h - lift + over * 0.6], far, peak, roof, 4);
    stroke(g, [[x0 - over, y - h + over * 0.5], [peak[0], peak[1] - 0.2], [x1 + over, y - h + over * 0.5]], roof, 1.7);
    stroke(g, [[x0 - over, y - h - 0.3], [peak[0], peak[1] - 1], [x1 + over, y - h - 0.3]], "rgba(48,20,8,0.8)", 0.4);
    stroke(g, [[x0 - over * 0.5, y - h + 0.2], [peak[0], peak[1] + 0.3]], "rgba(255,216,170,0.6)", 0.4);
    var cx = peak[0] + d * 0.6, cy = peak[1] - lift * 0.55;
    solid(g, rect(cx - 0.9, cy - h * 0.38, cx + 0.9, cy + 1.2), "#b9996e", 0.4);
    fill(g, rect(cx + 0.1, cy - h * 0.38, cx + 0.9, cy + 1.2), "#7c5e40");
    solid(g, rect(cx - 1.2, cy - h * 0.38 - 0.8, cx + 1.2, cy - h * 0.38), "#5a4330", 0.35);
    if (r() < 0.25) [[0, 2.6, 1.1], [1, 4.6, 1.5], [2.6, 6.8, 1.9]].forEach(function (p) { oval(g, cx + p[0], cy - h * 0.38 - p[1], p[2], p[2] * 0.8, "rgba(236,232,222,0.55)"); });
  }

  // torre tonda di pietra: fusto in chiaroscuro, corsi curvi, feritoie, e in cima il cono di tegole o i merli
  function tower(g, r, x, y, w, h, roof, top) {
    var half = w / 2, curve = w * 0.16;
    ground(g, x + w * 0.3, y + 0.3, w * 0.95, w * 0.34, 0.45);
    var body = [[x - half * 1.12, y], [x - half, y - h], [x + half, y - h], [x + half * 1.12, y]];
    for (var i = 1; i < 6; i++) body.push([x + half * 1.12 - i / 6 * w * 1.12, y + Math.sin(i / 6 * Math.PI) * curve]);
    fill(g, body, linear(g, x - half, 0, x + half, 0, [STONE[1], STONE[0], STONE[1], STONE[2]]));
    masonry(g, r, body, Math.max(1.5, w * 0.17), curve);
    ink(g, body, 0.5);
    for (var k = 1; k * w * 1.05 < h - 2; k++) pane(g, x - w * 0.1 + (k % 2) * w * 0.22, y - k * w * 1.05 + 1, Math.max(0.9, w * 0.13), w * 0.28, true);
    var lip = [[x - half - 1, y - h + 1], [x - half - 1, y - h - 1.8], [x + half + 1, y - h - 1.8], [x + half + 1, y - h + 1]];
    for (i = 1; i < 6; i++) lip.push([x + half + 1 - i / 6 * (w + 2), y - h + 1 + Math.sin(i / 6 * Math.PI) * curve]);
    fill(g, lip, linear(g, x - half, 0, x + half, 0, [STONE[1], STONE[0], STONE[2]]));
    ink(g, lip, 0.45);
    for (i = 0; i < 4; i++) fill(g, rect(x - half + 0.6 + i * w * 0.26, y - h - 0.2, x - half + 1.5 + i * w * 0.26, y - h + 1.8), "#4a3420");
    if (top === "merli") {
      oval(g, x, y - h - 1.8, half + 0.6, curve * 0.9, "#8a6f4c");
      for (i = 0; i < 5; i++) {
        var mx = x - half - 1 + i * (w + 2 - w * 0.2) / 4, dip = Math.sin(i / 4 * Math.PI) * curve;
        solid(g, rect(mx, y - h - 5 + dip, mx + w * 0.2, y - h - 1.4 + dip), i < 2 ? STONE[0] : i < 4 ? STONE[1] : STONE[2], 0.4);
      }
      return;
    }
    var apex = y - h - 1.8 - w * (top === "guglia" ? 2 : 1.25), eave = y - h - 1.4;
    var cone = [[x - half - 2, eave], [x, apex], [x + half + 2, eave]];
    for (i = 1; i < 8; i++) cone.push([x + half + 2 - i / 8 * (w + 4), eave + Math.sin(i / 8 * Math.PI) * curve * 1.1]);
    fill(g, cone, linear(g, x - half, apex, x + half, eave, ["#e0905c", roof, "#4c1e14"]));
    K.inside(g, cone, function () {
      for (var j = 1; j < 7; j++) {
        var t = j / 7, yy = apex + (eave - apex) * t, ww = (half + 2) * t;
        g.beginPath();
        g.moveTo(x - ww, yy);
        g.quadraticCurveTo(x, yy + curve * 2 * t, x + ww, yy);
        g.strokeStyle = "rgba(44,14,4,0.6)";
        g.lineWidth = 0.45;
        g.stroke();
        for (var n = -3; n <= 3; n++) stroke(g, [[x + n * ww / 3.4 + (j % 2), yy], [x + n * ww / 3.4 * 1.14 + (j % 2), yy + (eave - apex) / 8]], "rgba(44,14,4,0.45)", 0.3);
      }
    });
    stroke(g, [[x - half - 1.4, eave - 0.6], [x - 0.2, apex + 1]], "rgba(255,226,184,0.65)", 0.55);
    ink(g, cone, 0.55);
    oval(g, x, apex - 0.6, 0.8, 0.8, "#e8c35c");
  }

  // muro di cinta lungo una spezzata, con i merli
  function rampart(g, r, pts, h) {
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], face = [a, b, [b[0], b[1] - h], [a[0], a[1] - h]];
      var lean = (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
      fill(g, face, lean > 0.25 ? STONE[0] : lean < -0.25 ? STONE[2] : STONE[1]);
      masonry(g, r, face, h * 0.24);
      stroke(g, [a, b], K.INK, 0.55);
      fill(g, [[a[0], a[1] - h], [b[0], b[1] - h], [b[0], b[1] - h - 1.3], [a[0], a[1] - h - 1.3]], "#8a6f4c");
      var n = Math.max(1, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
      for (var k = 0; k < n; k++) {
        var t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - h - 1;
        solid(g, rect(x - 1.1, y - 2.4, x + 1.1, y), lean > 0.25 ? STONE[0] : lean < -0.25 ? STONE[2] : STONE[1], 0.35);
      }
      stroke(g, [[a[0], a[1] - h], [b[0], b[1] - h]], "rgba(255,242,208,0.75)", 0.6);
    }
  }
  // porta ad arco con la saracinesca
  function gate(g, x, y, w, h) {
    var arch = [[x - w / 2, y], [x - w / 2, y - h * 0.6], [x - w * 0.3, y - h * 0.9], [x, y - h], [x + w * 0.3, y - h * 0.9], [x + w / 2, y - h * 0.6], [x + w / 2, y]];
    solid(g, arch, "#2a190e", 0.8);
    stroke(g, arch, "#f0e2bd", 0.9);
    K.inside(g, arch, function () {
      for (var i = -2; i <= 2; i++) stroke(g, [[x + i * w / 5, y - h], [x + i * w / 5, y - h * 0.22]], "#8a7660", 0.45);
      for (var j = 1; j <= 3; j++) stroke(g, [[x - w / 2, y - h * (0.2 + j * 0.2)], [x + w / 2, y - h * (0.2 + j * 0.2)]], "#8a7660", 0.45);
    });
  }

  function ring(rx, ry, from, to, n) {
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var a = from + (to - from) * i / n;
      pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
    }
    return pts;
  }
  function city(g, v) {
    var r = M.rng(v + 23), list = [], i;
    ground(g, 7, 5, 48, 25, 0.4);
    var floor = ring(38, 21, 0, TAU, 28);
    fill(g, floor, "#c6ad7e");
    K.dabs(g, floor, r, 200, ["rgba(255,236,196,0.5)", "rgba(110,84,48,0.4)"], 2, 1, 0.2);
    [[-36, 0, 36, 2], [0, -20, 1, 20]].forEach(function (s) { stroke(g, jag(r, [s[0], s[1]], [s[2], s[3]], 3, 5), "#e4cf9e", 3); });
    var back = ring(38, 21, Math.PI, TAU, 8);
    rampart(g, r, back, 7);
    [back[2], back[6]].forEach(function (p) { tower(g, r, p[0], p[1] + 1, 6, 13, "#8b3a27"); });
    for (var row = -2; row <= 2; row++) {
      for (var col = -4; col <= 4; col++) {
        var x = col * 7.4 + (row % 2) * 3.4 + (r() - 0.5) * 2.4, y = row * 6.6 + (r() - 0.5) * 2;
        if (x * x / 900 + y * y / 225 > 1 || (Math.abs(x) < 8 && y > -9 && y < 6)) continue;
        list.push([x, y, 7 + r() * 2.6]);
      }
    }
    list.push([0, 0, 0]);
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (h) {
      if (!h[2]) { // la cattedrale in piazza
        house(g, r, 3.5, 2, 13, 8.5, SLATE, false);
        tower(g, r, -5.5, 2, 6.5, 20, SLATE, "guglia");
      } else house(g, r, h[0], h[1], h[2], h[2] * 0.6, ROOFS[Math.floor(r() * 5)]);
    });
    var front = ring(38, 21, 0, Math.PI, 10);
    rampart(g, r, front, 8);
    [front[0], front[2], front[8], front[10]].forEach(function (p) { tower(g, r, p[0], p[1] + 1, 7, 14, "#94402b"); });
    tower(g, r, -8, 21.5, 6.5, 13, "#8b3a27");
    tower(g, r, 8, 21.5, 6.5, 13, "#8b3a27");
    solid(g, rect(-6, 11, 6, 22), STONE[1]);
    masonry(g, r, rect(-6, 11, 6, 22), 2.2);
    gate(g, 0, 22, 6.5, 8.5);
    flag(g, 0, 11, 8);
    fill(g, [[-3, 22], [3, 22], [8, 31], [-6, 31]], linear(g, 0, 22, 0, 31, ["rgba(214,188,136,0.95)", "rgba(214,188,136,0)"]));
  }

  function village(g, v, snow) {
    var r = M.rng(v + 11), list = [], plan = v % 3, i;
    oval(g, 0, 1, 29, 15, "rgba(188,158,104,0.4)");
    // i sentieri che portano in mezzo al paese
    [[-30, 6], [27, 9], [-6, -17], [6, 18]].forEach(function (p) { stroke(g, jag(r, p, [0, 1], 3, 6), "rgba(222,196,142,0.85)", 2.4); });
    var spots = plan === 1 ? [[-23, -6], [-9, -8], [6, -6], [21, -3], [-18, 8], [-3, 8], [13, 10]]
      : plan === 2 ? [[-20, -7], [-4, -12], [14, -10], [22, 2], [12, 12], [-9, 11], [-22, 3]]
        : [[-19, -8], [2, -10], [18, -6], [-24, 5], [-6, 3], [15, 7], [-1, 14]];
    spots.forEach(function (p) { list.push([p[0] + (r() - 0.5) * 4, p[1] + (r() - 0.5) * 3, 9 + r() * 2.8, "casa"]); });
    if (plan === 2) list.push([2, 1, 0, "chiesa"]);
    else list.push([plan ? 4 : -13, plan ? 2 : 10, 0, "pozzo"]);
    list.push([-28, -1, 0, "albero"], [27, 13, 0, "albero"], [10, -15, 0, "albero"]);
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (h) {
      var x = h[0], y = h[1];
      if (h[3] === "casa") house(g, r, x, y, h[2], h[2] * 0.6, ROOFS[Math.floor(r() * 5)]);
      else if (h[3] === "chiesa") { house(g, r, x + 4, y + 1, 10, 7, SLATE, false); tower(g, r, x - 4, y + 1, 5, 15, SLATE, "guglia"); }
      else if (h[3] === "pozzo") {
        ground(g, x + 1, y, 5, 2, 0.4);
        solid(g, rect(x - 2.6, y - 2.6, x + 2.6, y), STONE[1]);
        oval(g, x, y - 2.6, 2.6, 1, "#2c4650");
        stroke(g, [[x - 2.4, y - 2.6], [x - 2.4, y - 7]], "#5a3820", 0.8);
        stroke(g, [[x + 2.4, y - 2.6], [x + 2.4, y - 7]], "#5a3820", 0.8);
        solid(g, [[x - 3.8, y - 6.4], [x, y - 9.4], [x + 3.8, y - 6.4]], "#9a4a2c");
      } else K.leafTree(g, x, y, 0.8, snow);
    });
    [[[-27, 9], [-15, 16]], [[20, 15], [29, 6]]].forEach(function (f) { // staccionate
      var a = f[0], b = f[1];
      for (i = 0; i <= 5; i++) {
        var px = a[0] + (b[0] - a[0]) * i / 5, py = a[1] + (b[1] - a[1]) * i / 5;
        stroke(g, [[px, py], [px, py - 3]], "#5a3820", 0.8);
      }
      stroke(g, [[a[0], a[1] - 2.2], [b[0], b[1] - 2.2]], "#8a5e34", 0.6);
      stroke(g, [[a[0], a[1] - 1], [b[0], b[1] - 1]], "#8a5e34", 0.6);
    });
    tufts(g, r, 0, 3, 27, 13, 14);
  }

  function castle(g, v, snow) {
    var r = M.rng(v + 31);
    // il rialzo di roccia su cui sorge
    var mound = [[-35, 4], [-27, -5], [-10, -9], [12, -9], [28, -4], [36, 5], [28, 11], [10, 14], [-12, 14], [-29, 11]];
    ground(g, 10, 8, 46, 14, 0.45);
    fill(g, mound, "#9a8462");
    K.inside(g, mound, function () {
      for (var i = 0; i < 16; i++) boulder(g, r, -34 + i * 4.6 + r() * 3, 10 + Math.sin(i / 15 * Math.PI) * 4 + r() * 2, 7 + r() * 4, 5 + r() * 3);
      oval(g, 0, -1, 32, 9, "rgba(132,140,70,0.85)");
    });
    ink(g, mound, 0.6);
    tower(g, r, -19, -5, 8, 21, "#7c2f22");
    tower(g, r, 19, -5, 8, 21, "#7c2f22");
    rampart(g, r, [[-19, -5], [19, -5]], 12);
    // il mastio, con il suo tetto
    var keep = rect(-9, -32, 7, -7);
    solid(g, keep, STONE[1]);
    fill(g, rect(-9, -32, -3, -7), STONE[0]);
    masonry(g, r, keep, 2.6);
    solid(g, [[7, -7], [7, -32], [12, -35], [12, -10]], STONE[2]);
    [[-5, -24], [1, -24], [-5, -16], [1, -16]].forEach(function (p) { pane(g, p[0], p[1], 2, 3.6, true); });
    tiles(g, r, [-11, -31], [8.5, -31], [3, -43], [-4, -43], "#9a3f2a", 5);
    tiles(g, r, [8.5, -31], [13.5, -35], [9, -45], [3, -43], "#6e2c1e", 5);
    flag(g, 3, -43, 9);
    tower(g, r, 11, -20, 5.5, 18, "#8b3a27", "guglia");
    rampart(g, r, [[-23, 7], [-8, 9]], 10);
    rampart(g, r, [[8, 9], [23, 7]], 10);
    tower(g, r, -23, 8, 10, 21, "#a8492f");
    tower(g, r, 23, 8, 10, 21, "#a8492f");
    solid(g, rect(-9, -6, 9, 10), STONE[1]);
    fill(g, rect(-9, -6, -2, 10), STONE[0]);
    masonry(g, r, rect(-9, -6, 9, 10), 2.4);
    for (var i = 0; i < 5; i++) solid(g, rect(-9 + i * 4, -9, -7 + i * 4, -6), STONE[0], 0.35);
    gate(g, 0, 10, 8, 11);
    [-6.3, 6.3].forEach(function (x) { // gli stendardi ai lati della porta
      solid(g, [[x - 1.3, -3], [x + 1.3, -3], [x + 1.3, 3], [x, 1.6], [x - 1.3, 3]], "#a32f24", 0.35);
      oval(g, x, -0.6, 0.6, 0.6, "#e8c35c");
    });
    flag(g, -23, -14.8, 4);
    fill(g, [[-4, 10], [4, 10], [10, 24], [-7, 24]], linear(g, 0, 10, 0, 24, ["rgba(214,188,136,0.95)", "rgba(214,188,136,0)"]));
    [[-33, 9], [33, 10], [-29, 14]].forEach(function (p) { K.pine(g, p[0], p[1], 0.55, snow); });
    stones(g, r, 24, 14, 8, 2, 4, 1.5);
    tufts(g, r, 0, 13, 28, 3, 14);
  }

  function barrel(g, x, y, s) {
    ground(g, x + s, y, s * 2, s * 0.7, 0.4);
    var body = [[x - s, y], [x - s * 1.25, y - s * 1.3], [x - s, y - s * 2.6], [x + s, y - s * 2.6], [x + s * 1.25, y - s * 1.3], [x + s, y]];
    solid(g, body, "#8a5a2e", 0.4);
    [0.5, 2.1].forEach(function (k) { stroke(g, [[x - s * 1.15, y - s * k], [x + s * 1.15, y - s * k]], "#3a2c20", 0.55); });
    oval(g, x, y - s * 2.6, s, s * 0.45, "#c29a66");
  }
  function crate(g, r, x, y, s) {
    ground(g, x + s * 0.5, y, s * 1.3, s * 0.4, 0.4);
    planks(g, r, rect(x - s / 2, y - s, x + s / 2, y), "#a87c48", s / 3);
    stroke(g, [[x - s / 2, y - s], [x + s / 2, y]], "#4a2e14", 0.6);
  }
  function port(g, v) {
    var r = M.rng(v + 43), i, x;
    // la banchina di pietra
    var quay = [[-30, -7], [6, -9], [9, -2], [8, 3], [-31, 4]];
    ground(g, -8, 6, 30, 7, 0.4);
    fill(g, quay, "#c2aa80");
    solid(g, [[-31, -1], [8, -3], [8, 3], [-31, 5]], STONE[2]);
    masonry(g, r, [[-31, -1], [8, -3], [8, 3], [-31, 5]], 2);
    K.dabs(g, quay, r, 50, ["rgba(255,236,196,0.45)", "rgba(100,76,44,0.35)"], 2, 1.2, 0);
    ink(g, quay, 0.55);
    // il molo di legno che va verso il largo
    for (i = 0; i < 5; i++) {
      x = 7 + i * 6;
      stroke(g, [[x, 0 + i * 0.6], [x, 8 + i * 0.6]], "#4a3018", 1.8);
      stroke(g, [[x - 2, 8.4 + i * 0.6], [x + 2, 8.4 + i * 0.6]], "rgba(220,240,238,0.8)", 0.6);
    }
    var deck = [[5, -5], [33, -2], [33, 3], [5, 1]];
    planks(g, r, deck, "#b0834f", 2.2);
    stroke(g, [[5, 1], [33, 3]], "#4a2e14", 1.3);
    [[6, -5], [19, -3.6], [32, -2]].forEach(function (p) {
      stroke(g, [[p[0], p[1] + 1], [p[0], p[1] - 3]], "#5a3820", 1.7);
      oval(g, p[0], p[1] - 3, 0.9, 0.5, "#d8ae72");
    });
    house(g, r, -21, -5, 14, 8.5, "#a8492f");
    house(g, r, -5, -7, 11, 7, "#865036");
    // la gru che scarica
    stroke(g, [[3, -5], [4, -20]], "#5a3820", 1.9);
    stroke(g, [[4, -20], [16, -17]], "#6e4a28", 1.4);
    stroke(g, [[3.6, -13], [10, -18.4]], "#5a3820", 0.9);
    stroke(g, [[4, -20], [-1, -6]], "#8a7050", 0.4);
    stroke(g, [[15.5, -17], [15.5, -8]], "#3a2a18", 0.45);
    crate(g, r, 15.5, -4, 4.4);
    crate(g, r, -12, 0, 4.2);
    crate(g, r, -8.4, 1.4, 3.4);
    barrel(g, -27, 2, 1.6);
    barrel(g, -23.4, 2.6, 1.4);
    barrel(g, -1, -0.6, 1.5);
    [[-2, 2], [24, 0]].forEach(function (p) { oval(g, p[0], p[1], 1.8, 0.9, "#d9c08c"); oval(g, p[0], p[1], 0.7, 0.35, "#7a5a30"); });
    g.save();
    g.translate(21, 14);
    g.scale(0.6, 0.6);
    M.hull(g);
    g.restore();
    stroke(g, [[19, 2.5], [14, 11]], "#d9c08c", 0.5);
  }

  function tent(g, r, x, y, k, cloth, trim) {
    ground(g, x + 4 * k, y + 1, 14 * k, 4.5 * k, 0.45);
    var lit = [[x - 11 * k, y], [x - 1 * k, y - 17 * k], [x - 1 * k, y + 3 * k]];
    var side = [[x - 1 * k, y - 17 * k], [x + 6 * k, y - 15.5 * k], [x + 13 * k, y - 1 * k], [x - 1 * k, y + 3 * k]];
    solid(g, side, cloth[1]);
    solid(g, lit, cloth[0]);
    [0.3, 0.62].forEach(function (t) { // le cuciture
      stroke(g, [[x - 1 * k + t * 7 * k, y - 17 * k + t * 1.5 * k], [x - 1 * k + t * 14 * k, y + 3 * k - t * 4 * k]], "rgba(60,36,16,0.45)", 0.45);
    });
    stroke(g, [[x - 11 * k + 3 * k, y - 3 * k], [x - 1 * k, y - 5 * k]], trim, 1.6 * k);
    stroke(g, [[x - 1 * k, y - 5 * k], [x + 10.5 * k, y - 5 * k]], trim, 1.6 * k);
    solid(g, [[x - 4.4 * k, y + 2 * k], [x - 1.4 * k, y - 9 * k], [x + 1.4 * k, y + 2.6 * k]], "#24150a", 0.4);
    fill(g, [[x - 4.4 * k, y + 2 * k], [x - 1.4 * k, y - 9 * k], [x - 6.4 * k, y + 1 * k]], "#f4e4ba");
    stroke(g, [[x - 1 * k, y - 16 * k], [x - 1 * k, y - 21 * k]], "#5a3820", 0.8);
    stroke(g, [[x + 6 * k, y - 15 * k], [x + 6.6 * k, y - 19 * k]], "#5a3820", 0.8);
    [[-11, 0, -15, 3], [13, -1, 17, 2]].forEach(function (l) {
      stroke(g, [[x - 1 * k + (l[0] < 0 ? -5 : 7) * k, y - 9 * k], [x + l[2] * k, y + l[3] * k]], "#7a6242", 0.35);
      stroke(g, [[x + l[2] * k, y + l[3] * k], [x + l[2] * k, y + (l[3] - 2) * k]], "#4a3018", 0.9);
    });
    flag(g, x - 1 * k, y - 21 * k, 3 * k, trim);
  }
  function camp(g, v) {
    var r = M.rng(v + 53), i;
    oval(g, 0, 3, 28, 13, "rgba(176,142,92,0.4)");
    tent(g, r, -1, -8, 0.82, ["#d6b98a", "#8f6e48"], "#2f5a6e");
    tent(g, r, -18, 1, 1, ["#f2e0b4", "#a98a5e"], "#a3432c");
    tent(g, r, 15, 3, 0.94, ["#e8cf9c", "#9c7c52"], "#6a7a2c");
    crate(g, r, 25, 8, 4.6);
    barrel(g, -27, 8, 1.7);
    // il fuoco con la sua pentola
    var glow = g.createRadialGradient(-1, 9, 1, -1, 9, 12);
    glow.addColorStop(0, "rgba(255,170,50,0.6)");
    glow.addColorStop(1, "rgba(255,170,50,0)");
    oval(g, -1, 9, 12, 7, glow);
    for (i = 0; i < 8; i++) boulder(g, r, -1 + Math.cos(i / 8 * TAU) * 4.4, 9.8 + Math.sin(i / 8 * TAU) * 2.1, 2.6, 1.6, ["#c9bfae", "#8c8272", "#554d42"]);
    stroke(g, [[-4, 9], [2, 10.6]], "#4a2c14", 1.5);
    stroke(g, [[2, 8.6], [-3.6, 10.8]], "#5a3820", 1.5);
    [[0, 6.5, "#e0541a"], [-0.3, 4.6, "#ff9a22"], [0.1, 2.6, "#ffe27a"]].forEach(function (f, i) {
      var w = 2.8 - i * 0.8;
      fill(g, [[-1 - w, 10 - i * 0.4], [-1 - w * 0.5, 10 - f[1] * 0.55], [-1 + f[0], 10 - f[1]], [-1 + w * 0.4, 10 - f[1] * 0.5], [-1 + w * 0.8, 10 - f[1] * 0.72], [-1 + w, 10 - i * 0.4]], f[2]);
    });
    stroke(g, [[-7, 10], [-1, -1], [5, 10.5]], "#3a2a18", 0.6);
    oval(g, -1, 2.4, 2.2, 1.7, "#2e2824");
    stroke(g, [[-1, -1], [-1, 1]], "#3a2a18", 0.5);
    [[1, -3, 1.6], [3, -8, 2.4], [6, -13, 3]].forEach(function (p) { oval(g, p[0], p[1], p[2], p[2] * 0.8, "rgba(226,222,212,0.5)"); });
    stones(g, r, 8, 13, 9, 2, 3, 1);
    tufts(g, r, 0, 8, 28, 7, 14);
  }

  // colonna scanalata con base e capitello
  function column(g, x, y, w, h, broken) {
    ground(g, x + w * 0.7, y + 0.2, w * 1.4, w * 0.45, 0.4);
    var shaft = broken ? [[x - w / 2, y], [x - w * 0.46, y - h], [x - w * 0.15, y - h + 1.8], [x + w * 0.1, y - h - 0.8], [x + w * 0.46, y - h + 1.2], [x + w / 2, y]]
      : [[x - w / 2, y], [x - w * 0.42, y - h], [x + w * 0.42, y - h], [x + w / 2, y]];
    fill(g, shaft, linear(g, x - w / 2, 0, x + w / 2, 0, ["#e6d6ac", "#fbf2d8", "#cbb489", "#85694a"]));
    [-0.2, 0.08, 0.3].forEach(function (k) { stroke(g, [[x + w * k, y - 1], [x + w * k * 0.85, y - h + 1.6]], "rgba(108,82,48,0.55)", 0.35); });
    ink(g, shaft, 0.45);
    solid(g, rect(x - w * 0.68, y - 1, x + w * 0.68, y + 0.8), "#d8c496", 0.4);
    if (!broken) {
      solid(g, rect(x - w * 0.56, y - h - 0.6, x + w * 0.56, y - h + 0.6), "#efe0b6", 0.4);
      solid(g, rect(x - w * 0.7, y - h - 2, x + w * 0.7, y - h - 0.6), "#f7ecca", 0.4);
    }
  }
  function temple(g, v) {
    var r = M.rng(v + 57), i;
    ground(g, 9, 8, 42, 12, 0.45);
    [[27, 11, 7.5], [25, 7.5, 4.5], [23, 4.5, 2]].forEach(function (s) { // la gradinata
      solid(g, [[-s[0], s[2]], [-s[0], s[1]], [s[0], s[1]], [s[0], s[2]]], "#c9b288", 0.45);
      fill(g, rect(-s[0], s[2] - 0.2, s[0], s[2] + 1), "#f4e8c4");
    });
    solid(g, rect(-19, -19, 19, 2), "#5c4430");
    masonry(g, r, rect(-19, -19, 19, 2), 2.6);
    fill(g, rect(-19, -19, 19, -13), "rgba(20,10,4,0.45)");
    pane(g, 0, 2, 7, 10, true);
    for (i = 0; i < 6; i++) column(g, -18 + i * 7.2, 2, 3.8, 18);
    solid(g, rect(-22, -23.4, 22, -19.8), "#eddcb0");
    for (i = -20; i < 21; i += 5) { // il fregio
      fill(g, rect(i, -23, i + 1.8, -20.2), "#8a6a44");
      stroke(g, [[i + 0.9, -23], [i + 0.9, -20.2]], "#d9c394", 0.3);
    }
    solid(g, rect(-23, -25, 23, -23.4), "#f8edcc");
    var front = [[-23, -25], [0, -36], [23, -25]];
    solid(g, front, "#e6d2a4");
    solid(g, [[-18, -26], [0, -33.8], [18, -26]], "#b59a6e", 0.4);
    [[-9, -27.4, 1.7], [-3.4, -28.4, 2.2], [3.4, -28.4, 2.2], [9, -27.4, 1.7]].forEach(function (p) { // il rilievo
      oval(g, p[0], p[1], p[2] * 0.55, p[2], "#f2e4bc");
      oval(g, p[0], p[1] - p[2] - 0.5, 0.9, 0.9, "#f2e4bc");
    });
    tiles(g, r, [-25, -24.2], [-23, -25], [0, -36], [-0.6, -38.6], "#a4472c", 2);
    tiles(g, r, [25, -24.2], [23, -25], [0, -36], [0.6, -38.6], "#7c3020", 2);
    [[-24.5, -25], [0, -38.4], [24.5, -25]].forEach(function (p) {
      oval(g, p[0], p[1] - 1.4, 1.3, 1.7, "#e8c35c");
      oval(g, p[0] - 0.3, p[1] - 1.9, 0.45, 0.6, "#fff0b0");
    });
    [-25, 25].forEach(function (x) { // i bracieri
      solid(g, [[x - 2.2, 7.6], [x - 1, 4], [x - 2.6, 3], [x + 2.6, 3], [x + 1, 4], [x + 2.2, 7.6]], "#8a6a44", 0.4);
      fill(g, [[x - 1.8, 3], [x - 0.6, -1], [x, 1], [x + 0.9, -2], [x + 1.8, 3]], "#f0801c");
      oval(g, x, 2, 0.9, 1.3, "#ffd860");
    });
    fill(g, [[-7, 11], [7, 11], [12, 22], [-12, 22]], linear(g, 0, 11, 0, 22, ["rgba(226,208,164,0.95)", "rgba(226,208,164,0)"]));
    stones(g, r, -24, 14, 6, 2, 3, 1.4);
    tufts(g, r, 0, 12, 30, 2.5, 10);
  }

  function ivy(g, r, x, y, w, h) {
    for (var i = 0; i < 26; i++) oval(g, x + (r() - 0.5) * w + Math.sin(i) * 1.2, y - r() * h, 0.9 + r() * 0.6, 0.6, r() < 0.5 ? "#3f5c22" : "#6f8a34");
  }
  function ruins(g, v, snow) {
    var r = M.rng(v + 5), i;
    oval(g, 0, 3, 30, 13, "rgba(160,138,96,0.35)");
    // le lastre del vecchio pavimento
    for (i = 0; i < 16; i++) {
      var x = -18 + (i % 6) * 7 + r() * 3, y = -1 + Math.floor(i / 6) * 4.5 + r() * 2;
      if (r() < 0.75) fill(g, [[x, y], [x + 5, y - 0.4], [x + 6, y + 2.6], [x + 1, y + 3]], r() < 0.5 ? "rgba(206,190,150,0.8)" : "rgba(168,150,114,0.8)");
    }
    function wall(pts, color) {
      ground(g, pts[0][0] + 9, pts[0][1] + 0.4, 12, 3, 0.45);
      solid(g, pts, color, 0.55);
      masonry(g, r, pts, 2.6);
    }
    // l'arco rimasto in piedi
    wall([[-25, 0], [-25, -18], [-22, -22], [-19, -19], [-17, -23], [-12, -24], [-7, -23], [-3, -19], [-3, 0], [-8, 0], [-8, -13], [-10, -17], [-14, -18.5], [-18, -17], [-20, -13], [-20, 0]], "#cdb68c");
    fill(g, [[-20, 0], [-20, -13], [-18, -17], [-18.4, -15], [-18, 0]], "#7c6244");
    stroke(g, [[-20, -13], [-18, -17], [-14, -18.5], [-10, -17], [-8, -13]], "#f2e6c4", 1.2);
    wall([[5, -5], [5, -14], [8, -12], [10, -17], [13, -11], [16, -12], [18, -6], [18, -5]], "#b8a078");
    column(g, 8, 4, 5, 22);
    column(g, 17, 6, 5, 14, true);
    column(g, 25, 2, 5, 8, true);
    // una colonna caduta, a rocchi
    [[-12, 9], [-6, 10.4], [0.4, 11.2]].forEach(function (p, i) {
      ground(g, p[0] + 2, p[1] + 2, 5, 2, 0.4);
      var drum = [[p[0] - 3, p[1] - 3.2 + i * 0.3], [p[0] + 2.4, p[1] - 2.6], [p[0] + 2.4, p[1] + 2], [p[0] - 3, p[1] + 1.4]];
      solid(g, drum, "#dcc99c", 0.45);
      stroke(g, [[p[0] - 2.8, p[1] - 0.8], [p[0] + 2.2, p[1] - 0.2]], "rgba(108,82,48,0.6)", 0.4);
      oval(g, p[0] + 2.4, p[1] - 0.3, 1.3, 2.3, "#efe0b8");
      oval(g, p[0] + 2.4, p[1] - 0.3, 0.5, 0.9, "#a88e64");
    });
    ivy(g, r, -23, -2, 6, 17);
    ivy(g, r, 8, -4, 4, 12);
    ivy(g, r, -5, -8, 4, 10);
    stones(g, r, -18, 6, 8, 3, 6, 1.7);
    stones(g, r, 12, 10, 9, 3, 5, 1.6);
    tufts(g, r, 0, 6, 29, 9, 26, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : undefined);
  }

  // menhir: una lastra irregolare piantata nel terreno, con le facce, le crepe, il muschio e una runa
  function menhir(g, r, x, y, w, h, rune) {
    ground(g, x + w * 0.6, y + 0.2, w * 1.2, w * 0.4, 0.45);
    var pts = jag(r, [x - w / 2, y], [x - w * 0.42, y - h * 0.82], 2, 1.6).concat(
      jag(r, [x - w * 0.42, y - h * 0.82], [x + w * 0.02, y - h], 2, 1.4).slice(1),
      jag(r, [x + w * 0.02, y - h], [x + w * 0.44, y - h * 0.8], 2, 1.4).slice(1),
      jag(r, [x + w * 0.44, y - h * 0.8], [x + w / 2, y], 2, 1.6).slice(1), [[x, y + 1.2]]);
    fill(g, pts, "#a9a08c");
    K.inside(g, pts, function () {
      fill(g, [[x - w, y + 2], [x - w, y - h - 2], [x, y - h - 2], [x - w * 0.14, y - h * 0.5], [x - w * 0.06, y + 2]], "#d8d0b8");
      fill(g, [[x + w * 0.16, y + 2], [x + w * 0.24, y - h * 0.6], [x + w * 0.1, y - h - 2], [x + w, y - h - 2], [x + w, y + 2]], "#6e675a");
      stroke(g, jag(r, [x - w * 0.1, y - h], [x + w * 0.05, y - h * 0.5], 3, 2), "rgba(50,42,32,0.7)", 0.45);
      for (var i = 0; i < 22; i++) oval(g, x + (r() - 0.5) * w, y - r() * h, 0.4 + r() * 0.5, 0.35, r() < 0.5 ? "rgba(70,62,48,0.55)" : "rgba(246,240,218,0.6)");
      for (i = 0; i < 10; i++) oval(g, x + (r() - 0.55) * w, y - r() * h * 0.22, 0.9 + r(), 0.7, r() < 0.5 ? "#566e2a" : "#849444");
    });
    ink(g, pts, 0.55);
    if (rune) {
      var cy = y - h * 0.55;
      g.beginPath();
      g.arc(x - w * 0.08, cy, w * 0.17, 0, TAU * 0.8);
      g.strokeStyle = "#4c4232";
      g.lineWidth = 0.55;
      g.stroke();
      stroke(g, [[x - w * 0.08, cy - w * 0.26], [x - w * 0.08, cy + w * 0.3]], "#4c4232", 0.55);
    }
  }
  function megaliths(g, v, snow) {
    var r = M.rng(v + 67);
    fill(g, blob(r, 0, 0, 30, 17, 0.12, 26), "rgba(120,104,62,0.3)");
    g.beginPath();
    g.ellipse(0, 0, 23, 12, 0, 0, TAU);
    g.strokeStyle = "rgba(214,192,140,0.75)";
    g.lineWidth = 3;
    g.stroke();
    menhir(g, r, -11, -9, 6.4, 14, true);
    menhir(g, r, 2, -12, 7, 16);
    menhir(g, r, 14, -8, 6, 12, true);
    menhir(g, r, -22, -1, 6.6, 15);
    menhir(g, r, 23, 0, 6.6, 14);
    // l'altare in mezzo
    ground(g, 2, 2, 9, 3, 0.45);
    boulder(g, r, -3, 1.6, 4, 3.4);
    boulder(g, r, 3.6, 2, 4, 3.4);
    solid(g, [[-7, -2.6], [-4, -5], [6, -4.6], [7.6, -2.4], [5, -0.8], [-5, -1]], "#d3cab0", 0.55);
    menhir(g, r, -13, 10, 7, 14);
    menhir(g, r, 1, 13, 6.4, 10, true);
    // il trilite
    menhir(g, r, 11, 9, 5, 13);
    menhir(g, r, 19, 8, 5, 13);
    var lintel = [[7.4, -3.8], [8.6, -7], [21.6, -8], [22.8, -4.8], [15, -3.4]];
    solid(g, lintel, "#bfb59c", 0.55);
    stroke(g, [[8.8, -6.6], [21.4, -7.6]], "#eee6cc", 1);
    tufts(g, r, 0, 2, 28, 14, 26, snow > 0.5 ? ["#8a9a8a", "#b7c2bc"] : undefined);
  }

  // torre di guardia in pietra, con la scala, la porta e il vessillo
  function watchtower(g, v, snow) {
    var r = M.rng(v + 73);
    stones(g, r, 0, 3, 11, 4, 8, 2);
    tower(g, r, 0, 2, 13, 29, "#8b3a27", "merli");
    pane(g, -1, 3.6, 4.4, 6.4, true);
    stroke(g, [[-1, 3.6], [-1, -4]], "#8a5a2e", 0.5);
    [[4.4, 0], [5.4, 1.8], [6.4, 3.6]].forEach(function (s, i) { solid(g, rect(-3 - s[0] / 2, s[1] + 2, 1 + s[0] / 2, s[1] + 3.8), i % 2 ? "#c9b288" : "#dcc79c", 0.35); });
    flag(g, 0, -28.5, 13);
    flag(g, 0, -28.5, 13);
    K.pine(g, -13, 4, 0.55, snow);
    tufts(g, r, 0, 7, 14, 2.5, 8);
  }

  function church(g, v, snow) {
    var r = M.rng(v + 79);
    oval(g, 0, 4, 28, 10, "rgba(176,150,100,0.35)");
    house(g, r, 8, 3, 25, 13, "#a8492f", false);
    // l'abside, il rosone e i contrafforti
    tower(g, r, 22, 0, 8, 8, "#94402b");
    oval(g, 3, -7.6, 2.6, 2.6, "#2a1a10");
    oval(g, 3, -7.6, 1.9, 1.9, "#4a86a0");
    [0, 1, 2, 3].forEach(function (i) { stroke(g, [[3 - Math.cos(i * 0.785) * 1.9, -7.6 - Math.sin(i * 0.785) * 1.9], [3 + Math.cos(i * 0.785) * 1.9, -7.6 + Math.sin(i * 0.785) * 1.9]], "#f0e2bd", 0.3); });
    pane(g, 3, 3, 4.2, 5, true);
    [-3.6, 10.4].forEach(function (x) { solid(g, [[x - 1.2, 3], [x - 0.6, -6], [x + 0.6, -6], [x + 1.6, 3]], "#d9c398", 0.4); });
    // il campanile quadrato con la cella delle campane
    ground(g, -6, 3.6, 10, 3, 0.45);
    var front = rect(-15, -29, -6, 3.4);
    solid(g, front, STONE[1]);
    fill(g, rect(-15, -29, -10, 3.4), STONE[0]);
    masonry(g, r, front, 2.3);
    solid(g, [[-6, 3.4], [-6, -29], [-2, -31], [-2, 1.4]], STONE[2]);
    pane(g, -10.5, 3.4, 3.6, 5.4, true);
    pane(g, -10.5, -10, 2, 3.6, true);
    oval(g, -10.5, -19, 2.1, 2.1, "#f6edd2");
    stroke(g, [[-10.5, -19], [-10.5, -20.6]], "#2a1a10", 0.4);
    stroke(g, [[-10.5, -19], [-9.3, -18.6]], "#2a1a10", 0.4);
    pane(g, -10.5, -23, 4.6, 4, true);
    oval(g, -10.5, -24.6, 1.4, 1.7, "#d8a838");
    solid(g, rect(-16, -31, -5.4, -29), "#f0e2bd", 0.4);
    tiles(g, r, [-16.4, -30.6], [-5.4, -30.6], [-10.2, -45], [-10.8, -45], "#8f3826", 6);
    tiles(g, r, [-5.4, -30.6], [-1, -33], [-10, -45], [-10.2, -45], "#672416", 6);
    stroke(g, [[-10.4, -44.6], [-10.4, -52]], "#3a2413", 1);
    stroke(g, [[-13, -49.6], [-7.8, -49.6]], "#3a2413", 1);
    oval(g, -10.4, -44.6, 1, 1, "#e8c35c");
    [[-24, 5], [-20, 8]].forEach(function (p) { // due lapidi
      solid(g, [[p[0] - 1.4, p[1]], [p[0] - 1.4, p[1] - 3], [p[0], p[1] - 4.4], [p[0] + 1.4, p[1] - 3], [p[0] + 1.4, p[1]]], "#bdb6a4", 0.4);
    });
    K.leafTree(g, -27, -1, 0.9, snow);
    K.pine(g, 29, 7, 0.55, snow);
    tufts(g, r, 0, 7, 26, 3, 12);
  }

  function lighthouse(g, v) {
    var r = M.rng(v + 83), i;
    // gli scogli battuti dalle onde
    stones(g, r, 0, 4, 17, 6, 13, 3.2, ["#c6b898", "#8c7c60", "#544838"]);
    for (i = 0; i < 22; i++) {
      var a = r() * Math.PI, x = Math.cos(a) * (19 + r() * 3), y = 5 + Math.sin(a) * (7 + r() * 2);
      oval(g, x, y, 1.2 + r() * 1.8, 0.7 + r() * 0.5, "rgba(236,248,244,0.8)");
    }
    var beam = g.createRadialGradient(0, -34, 1, 0, -34, 40);
    beam.addColorStop(0, "rgba(255,232,140,0.8)");
    beam.addColorStop(1, "rgba(255,232,140,0)");
    fill(g, [[0, -34], [-42, -45], [-42, -25]], beam);
    fill(g, [[0, -34], [42, -45], [42, -25]], beam);
    oval(g, 0, -34, 16, 16, beam);
    house(g, r, 11, 2, 11, 6.5, "#a8492f");
    var body = [[-7.5, 2], [-4.6, -29], [4.6, -29], [7.5, 2], [3, 3.6], [-3, 3.6]];
    ground(g, 4, 3, 12, 4, 0.45);
    fill(g, body, linear(g, -7, 0, 7, 0, ["#e4d8ba", "#fffaea", "#d6c8a6", "#8c7a5a"]));
    K.inside(g, body, function () {
      [[-6, -13], [-21, -26]].forEach(function (b) {
        var band = [[-9, b[0]], [0, b[0] + 1.8], [9, b[0]], [9, b[1]], [0, b[1] + 1.8], [-9, b[1]]];
        fill(g, band, linear(g, -7, 0, 7, 0, ["#a83a26", "#cf5638", "#8c2c1c", "#5c1a10"]));
      });
    });
    masonry(g, r, body, 2.2, 1);
    ink(g, body, 0.55);
    pane(g, 0, 3.4, 3.4, 5, true);
    pane(g, -0.8, -15, 1.7, 2.6, true);
    pane(g, 0.6, -24, 1.7, 2.6, true);
    solid(g, rect(-6.6, -31, 6.6, -29), "#5a4632", 0.4);
    for (i = -6; i <= 6; i += 2) stroke(g, [[i, -31], [i, -34]], "#3a2a1a", 0.45);
    stroke(g, [[-6.4, -34], [6.4, -34]], "#3a2a1a", 0.6);
    solid(g, rect(-3.6, -38, 3.6, -31), "#ffe27a", 0.55);
    fill(g, rect(-1.6, -37.4, 1.6, -31.4), "#fff8cc");
    [-1.2, 1.2].forEach(function (x) { stroke(g, [[x, -38], [x, -31]], "#3a2a1a", 0.45); });
    var cap = [[-5.6, -38], [-3.4, -42], [0, -44], [3.4, -42], [5.6, -38]];
    solid(g, cap, "#8a3020", 0.55);
    fill(g, [[-5, -38.4], [-3, -41.6], [0, -43.6], [-1.4, -38.4]], "#c05438");
    stroke(g, [[0, -44], [0, -48]], "#3a2413", 0.8);
    oval(g, 0, -44.6, 1.1, 1.1, "#e8c35c");
  }

  function mill(g, v) {
    var r = M.rng(v + 89), i;
    oval(g, 0, 4, 22, 8, "rgba(186,160,104,0.4)");
    tower(g, r, 0, 2, 15, 22, "#7c4a2f", "guglia");
    // la cappa di legno al posto del cono di tegole
    var cap = [[-10, -21], [-7.4, -29], [0, -33], [7.4, -29], [10, -21]];
    planks(g, r, cap, "#8a5a32", 2.2);
    fill(g, [[1, -32.4], [7.4, -29], [10, -21], [3, -21]], "rgba(36,16,4,0.35)");
    stroke(g, [[-10, -21], [10, -21]], "#3a2413", 1.6);
    pane(g, -1, 3.4, 4.6, 6.6, true);
    pane(g, 1, -9, 2.6, 3.4);
    var spin = (v % 4) * 0.28;
    [0.5, 2.07, 3.64, 5.21].forEach(function (a) {
      g.save();
      g.translate(0, -24);
      g.rotate(a + spin);
      var sail = [[5, 0.8], [24, 0.8], [24, 7.4], [8, 6]];
      fill(g, sail, "#f2e6c6");
      fill(g, [[14, 0.8], [24, 0.8], [24, 7.4], [15, 6.6]], "#dcc9a0");
      for (var x = 8; x <= 23; x += 3) stroke(g, [[x, 0.6], [x + 0.3, 6 + (x - 8) * 0.09]], "#7c5a36", 0.45);
      stroke(g, [[6, 3.4], [24, 4.2]], "#7c5a36", 0.45);
      ink(g, sail, 0.5);
      stroke(g, [[0, 0], [25, 0.4]], "#4a2c14", 1.5);
      g.restore();
    });
    oval(g, 0, -24, 2.8, 2.8, "#3a2413");
    oval(g, -0.6, -24.6, 1.1, 1.1, "#a8845a");
    [[-13, 5], [-10, 7]].forEach(function (p) { // i sacchi di farina
      ground(g, p[0] + 1, p[1], 4, 1.4, 0.4);
      solid(g, [[p[0] - 2.2, p[1]], [p[0] - 2.4, p[1] - 3], [p[0] - 0.8, p[1] - 4.6], [p[0] - 1.6, p[1] - 5.6], [p[0] + 1.4, p[1] - 5.6], [p[0] + 0.8, p[1] - 4.6], [p[0] + 2.4, p[1] - 3], [p[0] + 2.2, p[1]]], "#e3cf9e", 0.4);
    });
    barrel(g, 12, 6, 1.6);
    for (i = 0; i < 40; i++) { // il grano attorno
      var x = 12 + r() * 16 - (r() < 0.5 ? 40 : 0), y = 8 + r() * 6;
      stroke(g, [[x, y], [x + 0.6, y - 3.4]], "#b8922c", 0.6);
      oval(g, x + 0.7, y - 3.8, 0.6, 1, "#ecc452");
    }
    tufts(g, r, 0, 9, 20, 3, 8);
  }

  function mine(g, v, snow) {
    var r = M.rng(v + 97), i;
    K.crag(g, r, snow);
    K.mouth(g, r, 9, 14);
    // l'armatura di travi
    [[[-9.4, 5], [-8.6, -11]], [[9.4, 5], [8.6, -11]], [[-12, -11], [12, -11.4]], [[-8.8, -5], [-4.6, -10.6]], [[8.8, -5], [4.6, -10.6]]].forEach(function (l) {
      stroke(g, l, "#3c2410", 3.4);
      stroke(g, l, "#96663a", 2.2);
      stroke(g, l.map(function (p) { return [p[0] - 0.5, p[1] - 0.4]; }), "#cfa06a", 0.5);
    });
    [[-8.6, -11], [8.6, -11.2]].forEach(function (p) { oval(g, p[0], p[1], 0.8, 0.8, "#2c2620"); });
    var glow = g.createRadialGradient(0, -6, 0.5, 0, -6, 8);
    glow.addColorStop(0, "rgba(255,200,80,0.9)");
    glow.addColorStop(1, "rgba(255,200,80,0)");
    oval(g, 0, -6, 8, 8, glow);
    stroke(g, [[0, -11], [0, -8]], "#2c2620", 0.4);
    solid(g, rect(-1.2, -8, 1.2, -4.8), "#ffd860", 0.45);
    // i binari e il carrello carico
    for (i = 0; i < 6; i++) stroke(g, [[-6 - i * 1.1, 5 + i * 2.2], [6 + i * 1.1, 5 + i * 2.2]], "#6b4a2a", 1.2);
    stroke(g, [[-3.6, 3], [-9, 17]], "#4c463e", 0.9);
    stroke(g, [[3.6, 3], [9, 17]], "#4c463e", 0.9);
    ground(g, 2, 14, 9, 2.6, 0.45);
    stones(g, r, -0.4, 8.4, 3.6, 1, 6, 1.5, ["#f0cf66", "#b98d30", "#6e4e18"]);
    planks(g, r, [[-6, 8], [5.4, 8], [4, 13.4], [-4.6, 13.4]], "#8a5a30", 2.4);
    stroke(g, [[-6.4, 8], [5.8, 8]], "#3a3228", 1.3);
    [-3.4, 3].forEach(function (x) { oval(g, x, 14, 1.9, 1.9, "#2c2620"); oval(g, x, 14, 0.7, 0.7, "#a09682"); });
    stones(g, r, -18, 8, 8, 3.5, 9, 1.8, ["#b8aa90", "#80725c", "#4c4234"]);
    stroke(g, [[14, 10], [20, 0]], "#6e4a28", 1.3);
    stroke(g, [[16.5, -0.6], [20, 0], [22, 3]], "#5c5850", 1.5);
    barrel(g, 17, 8, 1.7);
    tufts(g, r, 0, 9, 26, 4, 10);
  }

  Object.assign(K, { house: house, tower: tower, rampart: rampart, gate: gate });
  Object.assign(M.DRAW, { city: city, village: village, castle: castle, port: port, camp: camp, temple: temple, ruins: ruins,
    stones: megaliths, tower: watchtower, belltower: church, lighthouse: lighthouse, mill: mill, mine: mine });
})(window.TFS_MAP);
