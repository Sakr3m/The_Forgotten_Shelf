/* Generatore di mappe: gli ornamenti da cartografo: cartiglio col titolo, legenda, scala e griglia (quadrata o esagonale).
   Si scelgono nel banco di lavoro; world.deco = { title, name, legend, scale, grid } */

(function (M) {
  "use strict";
  var ORDER = ["city", "castle", "village", "port", "tower", "temple", "ruins", "lighthouse", "mine", "cave", "camp", "mill", "mountain", "volcano", "forest", "swamp", "bridge", "stones"];

  function text(key) { return (window.TFS_T && window.TFS_T(key)) || key; }
  function font(s, w) { return (w || 700) + " " + s + "px 'Cormorant Garamond', serif"; }

  // un riquadro di pergamena col doppio filo
  function panel(g, x, y, w, h) {
    g.fillStyle = "rgba(238,222,184,0.94)";
    g.fillRect(x, y, w, h);
    g.strokeStyle = "#3a2413";
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
    g.lineWidth = 1;
    g.strokeRect(x + 5, y + 5, w - 10, h - 10);
  }

  // la griglia sta sotto i nomi
  M.drawGrid = function (g, w) {
    var kind = w.deco && w.deco.grid;
    if (!kind) return;
    g.save();
    g.strokeStyle = "rgba(20,14,6,0.32)";
    g.lineWidth = 1.2;
    g.beginPath();
    if (kind === 1) {
      for (var x = 50; x < w.W; x += 50) { g.moveTo(x, 0); g.lineTo(x, w.H); }
      for (var y = 50; y < w.H; y += 50) { g.moveTo(0, y); g.lineTo(w.W, y); }
    } else {
      var R = 30, H = Math.sqrt(3) * R;
      for (var col = 0; col * 1.5 * R < w.W + R; col++) {
        for (var row = 0; row * H < w.H + H; row++) {
          var cx = col * 1.5 * R, cy = row * H + (col % 2 ? H / 2 : 0);
          // tre lati per esagono bastano: gli altri li disegnano i vicini
          g.moveTo(cx - R, cy);
          g.lineTo(cx - R / 2, cy - H / 2);
          g.lineTo(cx + R / 2, cy - H / 2);
          g.lineTo(cx + R, cy);
        }
      }
    }
    g.stroke();
    g.restore();
  };

  M.drawDecor = function (g, w) {
    var d = w.deco;
    if (!d) return;
    g.save();
    g.textBaseline = "middle";
    if (d.title && d.name) { // il cartiglio in alto, al centro, con le code del nastro
      g.font = font(44);
      var tw = Math.min(w.W - 200, Math.max(260, g.measureText(d.name).width + 80)), x = (w.W - tw) / 2;
      [[x, -1], [x + tw, 1]].forEach(function (s) {
        g.fillStyle = "#b99d6b";
        g.beginPath();
        g.moveTo(s[0], 38);
        g.lineTo(s[0] + s[1] * 46, 38);
        g.lineTo(s[0] + s[1] * 30, 66);
        g.lineTo(s[0] + s[1] * 46, 94);
        g.lineTo(s[0], 94);
        g.fill();
      });
      panel(g, x, 22, tw, 68);
      g.fillStyle = "#24140a";
      g.textAlign = "center";
      g.fillText(d.name, w.W / 2, 58, tw - 30);
    }
    if (d.legend) { // solo quello che sulla mappa c'è davvero
      var have = {};
      M.shown(w).stamps.forEach(function (s) { if (!have[s.t]) have[s.t] = s; });
      var list = ORDER.filter(function (t) { return have[t]; }).slice(0, 8);
      if (list.length) {
        g.font = font(20);
        var wide = list.reduce(function (m, t) { return Math.max(m, g.measureText(text("mg." + t)).width); }, 0);
        var bw = wide + 92, bh = list.length * 36 + 24, bx = 28, by = w.H - 28 - bh;
        panel(g, bx, by, bw, bh);
        list.forEach(function (t, i) {
          var cy = by + 30 + i * 36, k = { city: 0.45, castle: 0.55, village: 0.6, mountain: 0.45, volcano: 0.45, forest: 0.75, port: 0.65, bridge: 0.6, lighthouse: 0.45 }[t] || 0.6;
          M.drawThing(g, { t: t, x: bx + 36, y: cy + (t === "forest" ? 2 : 9), s: k, v: 5, k: have[t].k });
          g.fillStyle = "#24140a";
          g.textAlign = "left";
          g.font = font(20);
          g.fillText(text("mg." + t), bx + 70, cy);
        });
      }
    }
    if (d.scale) { // la scala: quattro tratti alternati, 25 leghe l'uno
      var sw = 240, sx = (w.W - sw) / 2, sy = w.H - 46;
      panel(g, sx - 30, sy - 34, sw + 104, 60);
      for (var n = 0; n < 4; n++) {
        g.fillStyle = n % 2 ? "#f6ecd0" : "#3a2413";
        g.fillRect(sx + n * sw / 4, sy, sw / 4, 10);
      }
      g.strokeStyle = "#3a2413";
      g.lineWidth = 1;
      g.strokeRect(sx, sy, sw, 10);
      g.fillStyle = "#24140a";
      g.font = font(17);
      g.textAlign = "center";
      g.fillText("0", sx, sy - 13);
      g.fillText("50", sx + sw / 2, sy - 13);
      g.fillText("100 " + text("mg.leagues"), sx + sw, sy - 13);
    }
    g.restore();
  };
})(window.TFS_MAP);
