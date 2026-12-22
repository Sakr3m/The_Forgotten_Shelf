/* Generatore di mappe: i timbri, disegnati qui a mano (nessuna immagine esterna).
   Ogni timbro si disegna con l'origine alla base (il punto dove "poggia" a terra).
   c = colori dello stile: ink (tratto), fill (riempimento chiaro), shade (lato in ombra), leaf (chiome), roof (tetti). */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  function poly(g, pts, fill, stroke) {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.stroke(); }
  }
  function lines(g, segs) {
    g.beginPath();
    segs.forEach(function (s) {
      g.moveTo(s[0], s[1]);
      for (var i = 2; i < s.length; i += 2) g.lineTo(s[i], s[i + 1]);
    });
    g.stroke();
  }
  function house(g, c, x, y, w, h) {
    poly(g, [x - w / 2, y, x - w / 2, y - h, x + w / 2, y - h, x + w / 2, y], c.fill, c.ink);
    poly(g, [x - w / 2 - 1.5, y - h, x, y - h - w * 0.62, x + w / 2 + 1.5, y - h], c.roof, c.ink);
  }
  function tower(g, c, x, y, w, h) {
    poly(g, [x - w / 2, y, x - w / 2, y - h, x + w / 2, y - h, x + w / 2, y], c.fill, c.ink);
    poly(g, [x - w / 2 - 2, y - h, x, y - h - w * 1.1, x + w / 2 + 2, y - h], c.roof, c.ink);
    lines(g, [[x, y - h * 0.65, x, y - h * 0.45]]);
  }

  var draw = {
    mountain: function (g, c, v) {
      var lean = (v % 7) - 3, top = -36 - (v % 9);
      var left = -26 - (v % 5), right = 26 + (v % 6);
      poly(g, [left, 0, lean, top, right, 0], c.fill, null);
      poly(g, [lean, top, right, 0, lean + 5, 0, lean - 1, top * 0.55, lean + 3, top * 0.75], c.shade, null);
      lines(g, [[left, 0, lean - 9, top * 0.55, lean, top, lean + 10, top * 0.66, right, 0]]);
      lines(g, [[lean, top, lean + 3, top * 0.75, lean - 1, top * 0.55, lean + 5, -2]]);
      lines(g, [[lean + 11, top * 0.4, lean + 16, -3], [lean + 17, top * 0.28, lean + 21, -2]]);
    },
    hill: function (g, c, v) {
      var w = 17 + (v % 5), h = 12 + (v % 4);
      g.beginPath();
      g.moveTo(-w, 0);
      g.quadraticCurveTo(-w * 0.45, -h, 0, -h);
      g.quadraticCurveTo(w * 0.55, -h, w, 0);
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
      lines(g, [[w * 0.25, -h * 0.6, w * 0.5, -1], [w * 0.5, -h * 0.4, w * 0.68, -1]]);
    },
    forest: function (g, c, v) {
      var spots = [[-9, -4], [9, -3], [0, 2]];
      spots.forEach(function (p, i) {
        var x = p[0] + ((v >> i) % 3) - 1, y = p[1];
        lines(g, [[x, y, x, y - 5]]);
        if (v % 2) {
          poly(g, [x - 7, y - 4, x, y - 21, x + 7, y - 4], c.leaf, c.ink);
        } else {
          g.beginPath();
          g.ellipse(x, y - 11, 7, 8, 0, 0, Math.PI * 2);
          g.fillStyle = c.leaf;
          g.fill();
          g.stroke();
        }
      });
    },
    village: function (g, c) {
      house(g, c, -9, -2, 11, 8);
      house(g, c, 9, 0, 10, 7);
      house(g, c, 0, 4, 12, 9);
    },
    city: function (g, c) {
      house(g, c, -15, -9, 12, 10);
      house(g, c, 15, -8, 12, 9);
      tower(g, c, 0, -8, 9, 24);
      house(g, c, -6, -3, 12, 10);
      house(g, c, 8, -2, 11, 9);
      // mura
      poly(g, [-27, 6, -27, -4, -21, -4, -21, 0, -5, 3, -5, -4, 5, -4, 5, 3, 21, 0, 21, -4, 27, -4, 27, 6, 0, 10], c.fill, c.ink);
      lines(g, [[-3, 9, -3, 3, 0, 1, 3, 3, 3, 9]]);
    },
    castle: function (g, c) {
      poly(g, [-16, 2, -16, -18, -10, -18, -10, -14, -4, -14, -4, -18, 4, -18, 4, -14, 10, -14, 10, -18, 16, -18, 16, 2], c.fill, c.ink);
      tower(g, c, -19, 3, 10, 27);
      tower(g, c, 19, 3, 10, 27);
      tower(g, c, 0, -16, 10, 17);
      lines(g, [[-4, 2, -4, -5, 0, -8, 4, -5, 4, 2], [0, -44, 0, -52, 9, -49, 0, -46]]);
    },
    tower: function (g, c) {
      tower(g, c, 0, 2, 13, 32);
      lines(g, [[-13, 3, 13, 3], [-3, 2, -3, -5, 3, -5, 3, 2]]);
    },
    ruins: function (g, c) {
      poly(g, [-18, 2, -18, -22, -14, -19, -12, -24, -11, 2], c.fill, c.ink);
      poly(g, [-4, 2, -4, -14, 0, -17, 3, -12, 3, 2], c.fill, c.ink);
      poly(g, [11, 2, 11, -27, 18, -27, 18, 2], c.fill, c.ink);
      poly(g, [9, -27, 20, -27, 20, -31, 9, -31], c.fill, c.ink);
      lines(g, [[-24, 4, 24, 4], [-9, 2, -7, -1, -4, 1], [5, 3, 7, -2, 10, 2]]);
    },
    tree: function (g, c, v) {
      lines(g, [[0, 2, 0, -9]]);
      if (v % 2) {
        poly(g, [-10, -7, 0, -30, 10, -7], c.leaf, c.ink);
      } else {
        g.beginPath();
        g.ellipse(0, -17, 10, 11, 0, 0, Math.PI * 2);
        g.fillStyle = c.leaf;
        g.fill();
        g.stroke();
      }
    },
    volcano: function (g, c) {
      poly(g, [-28, 0, -8, -34, -3, -29, 2, -35, 8, -34, 28, 0], c.fill, c.ink);
      poly(g, [8, -34, 28, 0, 8, 0, 3, -20], c.shade, null);
      lines(g, [[-3, -29, -6, -17, -2, -10], [3, -28, 6, -18]]);
      lines(g, [[-1, -40, -5, -46, -1, -52, -5, -58], [6, -40, 10, -47, 6, -54]]);
    },
    camp: function (g, c) {
      poly(g, [-22, 2, -11, -18, 0, 2], c.roof, c.ink);
      poly(g, [-2, 4, 10, -20, 22, 4], c.fill, c.ink);
      lines(g, [[10, -20, 10, -28, 18, -25, 10, -23], [10, 4, 10, -7]]);
    },
    belltower: function (g, c) {
      house(g, c, 9, 2, 22, 13);
      tower(g, c, -9, 2, 11, 31);
      lines(g, [[-9, -44, -9, -53], [-13, -49, -5, -49], [13, 2, 13, -5, 8, -5, 8, 2]]);
    },
    mill: function (g, c) {
      poly(g, [-9, 2, -6, -22, 6, -22, 9, 2], c.fill, c.ink);
      poly(g, [-8, -22, 0, -31, 8, -22], c.roof, c.ink);
      lines(g, [[-15, -38, 15, -8], [15, -38, -15, -8], [-15, -38, -10, -40, 2, -26], [15, -8, 10, -6, -2, -20], [-2, 2, -2, -5, 2, -5, 2, 2]]);
    },
    lighthouse: function (g, c) {
      poly(g, [-8, 2, -5, -30, 5, -30, 8, 2], c.fill, c.ink);
      poly(g, [-7, -9, -6, -18, 6, -18, 7, -9], c.roof, c.ink);
      poly(g, [-5, -30, -5, -38, 5, -38, 5, -30], c.fill, c.ink);
      poly(g, [-7, -38, 0, -45, 7, -38], c.roof, c.ink);
      lines(g, [[-10, -35, -20, -38], [-10, -32, -20, -29], [10, -35, 20, -38], [10, -32, 20, -29], [-16, 3, 16, 3]]);
    },
    bridge: function (g, c) {
      g.beginPath();
      g.moveTo(-24, 6);
      g.quadraticCurveTo(0, -22, 24, 6);
      g.lineTo(15, 6);
      g.quadraticCurveTo(0, -10, -15, 6);
      g.closePath();
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
      lines(g, [[-24, -2, -12, -13, 0, -16, 12, -13, 24, -2], [-12, -13, -12, -6], [0, -16, 0, -8], [12, -13, 12, -6]]);
    },
    ship: function (g, c) {
      poly(g, [-20, -6, 20, -6, 13, 4, -12, 4], c.roof, c.ink);
      lines(g, [[0, -6, 0, -36]]);
      poly(g, [2, -34, 17, -12, 2, -12], c.fill, c.ink);
      poly(g, [-2, -30, -14, -12, -2, -12], c.fill, c.ink);
      lines(g, [[0, -36, 8, -34, 0, -32], [-22, 8, -16, 6, -10, 8], [6, 8, 12, 6, 18, 8]]);
    }
  };

  M.STAMPS = Object.keys(draw);
  M.AFLOAT = { ship: true, bridge: true }; // possono stare sull'acqua

  M.drawStamp = function (g, c, s) {
    g.save();
    g.translate(s.x, s.y);
    g.scale(s.s, s.s);
    g.lineWidth = 1.5;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.strokeStyle = c.ink;
    draw[s.t](g, c, s.v);
    g.restore();
  };
})(window.TFS_MAP);
