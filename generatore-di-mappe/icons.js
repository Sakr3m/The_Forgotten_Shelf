/* Generatore di mappe: le icone dei pallini sono i disegni veri della mappa (in piccolo) e i suoi colori,
   così quello che si sceglie è quello che comparirà. Tutte alla stessa grandezza. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var COLORS = { meadow: "#8a9a45", woodland: "#33521f", sand: "#e3bd70", arid: "#96683c", snow: "#eef0ee", beach: "#efd79a",
    w_sea: "#1c4a66", w_deep: "#081a36", w_clear: "#2fb0b4", w_ice: "#bcd6e2", w_murk: "#475934" };
  var cache = {};

  function img(cv) { return '<img class="mg__thumb" src="' + cv.toDataURL() + '" alt="">'; }

  // un disegno della mappa, ritagliato al suo contorno e portato nel quadrato dell'icona
  function thumb(type, kind) {
    var big = document.createElement("canvas");
    big.width = big.height = 400;
    var g = big.getContext("2d");
    g.translate(200, 250);
    g.scale(3, 3);
    g.lineCap = g.lineJoin = "round";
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
    for (var i = 0; i < 90; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(255,255,255," + r() * 0.16 + ")" : "rgba(0,0,0," + r() * 0.16 + ")";
      g.beginPath();
      g.arc(r() * 68, r() * 68, 1 + r() * 4, 0, Math.PI * 2);
      g.fill();
    }
    return img(cv);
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
