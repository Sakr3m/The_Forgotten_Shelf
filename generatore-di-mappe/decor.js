/* Generatore di mappe: gli ornamenti da cartografo: cartiglio col titolo, legenda, scala e griglia (quadrata o esagonale).
   Si scelgono nel banco di lavoro; world.deco = { title, name, legend, scale, grid } */

(function (M) {
  "use strict";
  var ORDER = ["city", "castle", "village", "port", "tower", "fort", "monastery", "temple", "cemetery", "battlefield", "portal", "oasis", "waterfall", "ruins", "lighthouse", "mine", "cave", "camp", "mill", "mountain", "volcano", "seavolcano", "forest", "swamp", "bridge", "stones", "tumulus", "obelisk", "colossus", "sacredtree", "dragon", "crater", "drake", "flydrake", "sandworm", "reef", "whirlpool"];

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

  // ornamenti che si scelgono e si spostano: w.orn tiene di quanto sono stati mossi, M.ornBase dove nascono
  M.ORNS = ["rose", "title", "legend", "scale"];
  M.ornBase = {};
  M.ornShift = function (w, name) { return (w.orn && w.orn[name]) || { x: 0, y: 0 }; };
  M.orn = function (w, name) {
    var all = w.orn || (w.orn = {});
    return all[name] || (all[name] = { orn: name, x: 0, y: 0 });
  };
  M.ornShown = function (w) {
    var d = w.deco || {};
    return M.ORNS.filter(function (n) {
      return n === "rose" ? M.showCompass !== false : d[n] && M.ornBase[n];
    });
  };
  M.ornBox = function (w, name) {
    var b = name === "rose" ? { x1: w.W - 144, y1: w.H - 144, x2: w.W - 40, y2: w.H - 40 } : M.ornBase[name], at = M.ornShift(w, name);
    return { x1: b.x1 + at.x, y1: b.y1 + at.y, x2: b.x2 + at.x, y2: b.y2 + at.y };
  };
  function moved(g, w, name) {
    var at = M.ornShift(w, name);
    g.save();
    g.translate(at.x, at.y);
  }

  M.drawDecor = function (g, w) {
    var d = w.deco;
    M.ornBase = {};
    if (!d) return;
    g.save();
    g.textBaseline = "middle";
    if (d.title && d.name) { // il cartiglio in alto, al centro, con le code del nastro
      g.font = font(44);
      var tw = Math.min(w.W - 200, Math.max(260, g.measureText(d.name).width + 80)), x = (w.W - tw) / 2;
      M.ornBase.title = { x1: x - 46, y1: 22, x2: x + tw + 46, y2: 94 };
      moved(g, w, "title");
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
      g.restore();
    }
    if (d.legend) { // solo quello che sulla mappa c'è davvero
      var have = {};
      M.shown(w).stamps.forEach(function (s) { if (!have[s.t]) have[s.t] = s; });
      var list = ORDER.filter(function (t) { return have[t]; }).slice(0, 8);
      if (list.length) {
        g.font = font(20);
        var wide = list.reduce(function (m, t) { return Math.max(m, g.measureText(text("mg." + t)).width); }, 0);
        var bw = wide + 92, bh = list.length * 36 + 24, bx = 28, by = w.H - 28 - bh;
        M.ornBase.legend = { x1: bx, y1: by, x2: bx + bw, y2: by + bh };
        moved(g, w, "legend");
        panel(g, bx, by, bw, bh);
        list.forEach(function (t, i) {
          var cy = by + 30 + i * 36, k = { city: 0.45, castle: 0.55, village: 0.6, mountain: 0.45, volcano: 0.45, forest: 0.75, port: 0.65, bridge: 0.6, lighthouse: 0.45 }[t] || 0.6;
          M.drawThing(g, { t: t, x: bx + 36, y: cy + (t === "forest" ? 2 : 9), s: k, v: 5, k: have[t].k });
          g.fillStyle = "#24140a";
          g.textAlign = "left";
          g.font = font(20);
          g.fillText(text("mg." + t), bx + 70, cy);
        });
        g.restore();
      }
    }
    if (d.scale) { // la scala: quattro tratti alternati, 25 leghe l'uno
      var sw = 240, sx = (w.W - sw) / 2, sy = w.H - 46;
      M.ornBase.scale = { x1: sx - 30, y1: sy - 34, x2: sx + sw + 74, y2: sy + 26 };
      moved(g, w, "scale");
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
      g.restore();
    }
    g.restore();
  };
})(window.TFS_MAP);
