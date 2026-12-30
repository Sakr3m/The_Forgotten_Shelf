/* Generatore di mappe: le icone dei pallini sono i disegni veri della mappa (in piccolo) e i suoi colori,
   così quello che si sceglie è quello che comparirà. Tutte alla stessa grandezza. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var COLORS = { meadow: "#8a9a45", woodland: "#33521f", sand: "#e3bd70", arid: "#96683c", snow: "#eef0ee", beach: "#efd79a",
    w_sea: "#1c4a66", w_deep: "#081a36", w_clear: "#2fb0b4", w_ice: "#bcd6e2", w_murk: "#475934",
    tundra: "#8fa79c", savanna: "#c8912e", steppe: "#9c9a72", volcanic: "#2b2627", corrupt: "#6b2f86", w_lava: "#e0461a" };
  var cache = {};

  // dot: un tondo di colore, più grande dei disegni (js/icon-fit.js)
  function img(cv, dot) { return '<img class="mg__thumb' + (dot ? " mg__thumb--dot" : "") + '" src="' + cv.toDataURL() + '" alt="">'; }

  // un disegno della mappa, ritagliato al suo contorno e portato nel quadrato dell'icona
  function thumb(type, kind) {
    var big = document.createElement("canvas");
    big.width = big.height = 400;
    var g = big.getContext("2d");
    g.translate(200, 250);
    g.scale(3, 3);
    g.lineCap = g.lineJoin = "round";
    if (type === "canyon") return gorge();
    if (!M.drawThing(g, { t: type, x: 0, y: 0, s: 1, v: 5, k: type === "hill" || type === "sacredtree" ? "icon" : kind })) return ""; // la collina sfuma nel terreno: nell'icona è piena
    var d = g.getImageData(0, 0, 400, 400).data, x1 = 400, y1 = 400, x2 = 0, y2 = 0;
    for (var y = 0; y < 400; y++) for (var x = 0; x < 400; x++) {
      if (d[(y * 400 + x) * 4 + 3] < 180) continue; // le ombre non contano: conta il disegno
      if (x < x1) x1 = x;
      if (x > x2) x2 = x;
      if (y < y1) y1 = y;
      if (y > y2) y2 = y;
    }
    if (x2 < x1) return "";
    var out = document.createElement("canvas");
    out.width = out.height = 68;
    var k = Math.min(64 / (x2 - x1 + 1), 64 / (y2 - y1 + 1)), w = (x2 - x1 + 1) * k, h = (y2 - y1 + 1) * k;
    out.getContext("2d").drawImage(big, x1, y1, x2 - x1 + 1, y2 - y1 + 1, (68 - w) / 2, (68 - h) / 2, w, h);
    return img(out);
  }

  // il canyon è un tracciato e sulla mappa si vede dall'alto: nel tondo, piccolo, si riconosce la gola vista di fronte
  function gorge() {
    var out = document.createElement("canvas");
    out.width = out.height = 68;
    var g = out.getContext("2d");
    g.lineJoin = "round";
    function poly(p, fill, edge) {
      g.beginPath();
      p.forEach(function (q, i) { g[i ? "lineTo" : "moveTo"](q[0], q[1]); });
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      if (edge) { g.strokeStyle = edge; g.lineWidth = 1.6; g.stroke(); }
    }
    function down(a, b) { var k = g.createLinearGradient(0, 10, 0, 64); k.addColorStop(0, a); k.addColorStop(1, b); return k; }
    poly([[12, 16], [56, 16], [48, 44], [20, 44]], down("#b4603a", "#4a2114"));
    poly([[20, 44], [48, 44], [58, 64], [10, 64]], "#a8734c");
    g.beginPath();
    g.moveTo(33, 43); g.bezierCurveTo(46, 50, 20, 55, 27, 64); g.lineTo(43, 64); g.bezierCurveTo(34, 55, 52, 50, 37, 43);
    g.fillStyle = "#63c4e4";
    g.fill();
    poly([[2, 12], [24, 11], [29, 25], [21, 31], [28, 46], [15, 64], [2, 64]], down("#ec8b48", "#8c3a1c"), "#4f2210");
    poly([[66, 12], [46, 9], [39, 24], [47, 33], [40, 47], [53, 64], [66, 64]], down("#d2713a", "#6e2c16"), "#4f2210");
    poly([[2, 6], [23, 4], [24, 11], [2, 12]], "#f7d59a", "#4f2210");
    poly([[66, 6], [47, 3], [46, 9], [66, 12]], "#eec283", "#4f2210");
    g.strokeStyle = "rgba(255,214,150,0.8)";
    g.lineWidth = 2.2;
    [[[3, 27], [24, 26]], [[3, 45], [25, 43]], [[65, 26], [42, 25]], [[65, 46], [43, 45]]].forEach(function (l) {
      g.beginPath(); g.moveTo(l[0][0], l[0][1]); g.lineTo(l[1][0], l[1][1]); g.stroke();
    });
    return img(out);
  }

  // i biomi nuovi si riconoscono anche dal disegno (in un quadrato di 80, riportato nel tondo)
  function dots(g, r, col, n, size) {
    g.fillStyle = col;
    for (var i = 0; i < n; i++) { g.beginPath(); g.arc(r() * 80, r() * 80, size * (0.6 + r() * 0.8), 0, Math.PI * 2); g.fill(); }
  }
  function line(g, col, w, pts) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
    g.stroke();
  }
  var DRAW = {
    volcanic: function (g, r) {
      dots(g, r, "#453d3d", 30, 4);
      [[[4, 26], [24, 34], [36, 24], [58, 36], [78, 30]], [[24, 34], [30, 52], [20, 74]], [[58, 36], [52, 56], [64, 66], [62, 80]]].forEach(function (p) { line(g, "#d8401f", 6, p); line(g, "#ffb13b", 2, p); });
    },
    corrupt: function (g, r) {
      dots(g, r, "#2c0d3d", 16, 9);
      dots(g, r, "#c26bdc", 14, 3);
      line(g, "#1a0526", 5, [[8, 60], [30, 48], [40, 58], [56, 40], [74, 44]]);
    },
    tundra: function (g, r) { dots(g, r, "#66756a", 18, 7); dots(g, r, "#eef4f2", 26, 4); },
    savanna: function (g, r) {
      for (var i = 0; i < 26; i++) { var x = r() * 80, y = r() * 80; line(g, "#8a5a14", 3, [[x, y], [x - 3, y - 9]]); }
      [[24, 30], [54, 56]].forEach(function (p) {
        line(g, "#4a2f12", 5, [[p[0], p[1] + 16], p]);
        g.fillStyle = "#3f5a1c";
        g.beginPath();
        g.ellipse(p[0], p[1], 17, 8, 0, 0, Math.PI * 2);
        g.fill();
      });
    },
    steppe: function (g, r) {
      for (var y = 10; y < 80; y += 14) {
        var p = [];
        for (var x = 0; x <= 80; x += 10) p.push([x, y + (x % 20 ? -4 : 3)]);
        line(g, "#6d6a48", 4, p);
      }
      dots(g, r, "#c9c6a0", 14, 3);
    },
    w_lava: function (g, r) {
      dots(g, r, "#8a1d0c", 12, 9);
      [[[0, 22], [22, 30], [40, 18], [62, 32], [80, 24]], [[0, 58], [20, 50], [42, 62], [60, 52], [80, 62]]].forEach(function (p) { line(g, "#ffb020", 10, p); line(g, "#fff08a", 3, p); });
    }
  };

  // un tondo del colore del bioma o dell'acqua, con la sua grana
  function swatch(name) {
    var cv = document.createElement("canvas");
    cv.width = cv.height = 68;
    var g = cv.getContext("2d"), r = M.rng(name.length * 71 + name.charCodeAt(name.length - 1));
    g.beginPath();
    g.arc(34, 34, 26, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = COLORS[name];
    g.fillRect(0, 0, 68, 68);
    if (DRAW[name]) {
      g.translate(8, 8);
      g.scale(0.65, 0.65);
      DRAW[name](g, r);
      return img(cv, true);
    }
    for (var i = 0; i < 90; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(255,255,255," + r() * 0.16 + ")" : "rgba(0,0,0," + r() * 0.16 + ")";
      g.beginPath();
      g.arc(r() * 68, r() * 68, 1 + r() * 4, 0, Math.PI * 2);
      g.fill();
    }
    return img(cv, true);
  }

  // l'icona di uno strumento (ed eventuale variante); "" se resta il disegno a linee
  M.iconFor = function (set, kind) {
    var key = set + ":" + (kind || "");
    if (cache[key] !== undefined) return cache[key];
    var out = "";
    if (set === "biome") out = swatch(kind);
    else if (COLORS[set]) out = swatch(set);
    else if (set !== "land" && set !== "sea" && M.drawThing) out = thumb(set, kind);
    return (cache[key] = out);
  };

  Array.prototype.forEach.call(document.querySelectorAll("#mg-v-nature .mg__petal[data-value], #mg-v-built .mg__petal[data-value], #mg-grounds [data-value], #mg-waters [data-value]"), function (b) {
    var value = b.getAttribute("data-value"), first = M.VARIANTS[value];
    var html = M.iconFor(value, b.getAttribute("data-kind") || (first ? first[0][0] : ""));
    if (html) b.innerHTML = html;
  });
})(window.TFS_MAP);
