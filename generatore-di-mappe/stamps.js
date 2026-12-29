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
    seavolcano: function (g) {
      [[24, 10], [14, 5.5], [5, 2]].forEach(function (q) {
        g.beginPath();
        g.ellipse(0, 0, q[0], q[1], 0, 0, Math.PI * 2);
        g.stroke();
      });
      lines(g, [[-3, -8, -6, -15, -3, -20], [4, -8, 7, -14, 4, -21, 7, -26]]);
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
    ship: function (g, c, v, kind) {
      if (kind === "wreck") { // il relitto spezzato
        poly(g, [-22, -8, -12, -12, -8, -5, -2, -7, 0, 4, -14, 4], c.roof, c.ink);
        poly(g, [8, -4, 14, -10, 24, -12, 20, 4, 10, 4], c.roof, c.ink);
        lines(g, [[-8, -6, -14, -30], [-18, -24, -8, -27], [-24, 8, -14, 6, -4, 8], [6, 8, 16, 6, 26, 8]]);
        return;
      }
      var wake = [[-22, 8, -16, 6, -10, 8], [6, 8, 12, 6, 18, 8]];
      if (kind === "row") { // barca a remi
        poly(g, [-14, -6, 14, -6, 9, 2, -9, 2], c.roof, c.ink);
        lines(g, [[-6, -5, -20, 6], [6, -5, 20, 6], [-23, 8, -18, 5], [23, 8, 18, 5]]);
        return;
      }
      if (kind === "fishing") { // peschereccio: cabina e albero con la rete
        poly(g, [-18, -6, 18, -6, 12, 4, -12, 4], c.roof, c.ink);
        poly(g, [-12, -6, -12, -17, 0, -17, 0, -6], c.fill, c.ink);
        lines(g, [[9, -6, 9, -30, 21, -10], [-6, -17, -6, -23]].concat(wake));
        return;
      }
      if (kind === "galley") { // galea: scafo lungo, remi e vela quadra
        poly(g, [-28, -7, 22, -7, 30, -13, 24, 0, -20, 3], c.roof, c.ink);
        lines(g, [[0, -7, 0, -33]]);
        poly(g, [-13, -30, 13, -30, 11, -13, -11, -13], c.fill, c.ink);
        lines(g, [[-18, 0, -24, 9], [-9, 0, -15, 9], [0, 0, -6, 9], [9, 0, 3, 9], [18, 0, 12, 9]]);
        return;
      }
      poly(g, [-20, -6, 20, -6, 13, 4, -12, 4], c.roof, c.ink);
      lines(g, [[0, -6, 0, -36]]);
      poly(g, [2, -34, 17, -12, 2, -12], c.fill, c.ink);
      poly(g, [-2, -30, -14, -12, -2, -12], c.fill, c.ink);
      lines(g, [[0, -36, 8, -34, 0, -32], [-22, 8, -16, 6, -10, 8], [6, 8, 12, 6, 18, 8]]);
    },
    swamp: function (g, c, v) {
      // pozze, pelo dell'acqua e ciuffi di canne
      var d = (v % 5) - 2;
      lines(g, [[-22, 2, -7, 2], [4, 2, 21, 2], [-12, 8, 9, 8]]);
      [[-13 + d, 1], [11 - d, 1], [d, 7]].forEach(function (p, i) {
        var x = p[0], y = p[1];
        lines(g, [[x, y, x, y - 13], [x, y, x - 5, y - 9], [x, y, x + 5, y - 9]]);
        if ((v + i) % 2) {
          g.beginPath();
          g.ellipse(x, y - 14, 1.8, 3.5, 0, 0, Math.PI * 2);
          g.fillStyle = c.ink;
          g.fill();
        }
      });
    },
    dunes: function (g, c, v) {
      function dune(x, y, w, h) {
        g.beginPath();
        g.moveTo(x - w, y);
        g.quadraticCurveTo(x - w * 0.2, y - h * 0.4, x + w * 0.15, y - h);
        g.quadraticCurveTo(x + w * 0.35, y - h * 0.3, x + w, y);
        g.fillStyle = c.fill;
        g.fill();
        g.stroke();
        g.beginPath();
        g.moveTo(x + w * 0.15, y - h);
        g.quadraticCurveTo(x - w * 0.1, y - h * 0.45, x + w * 0.2, y);
        g.lineTo(x + w, y);
        g.quadraticCurveTo(x + w * 0.35, y - h * 0.3, x + w * 0.15, y - h);
        g.fillStyle = c.shade;
        g.fill();
      }
      dune(-8 + (v % 4), -5, 17, 11);
      dune(8 - (v % 3), 4, 19, 12 + (v % 3));
    },
    cave: function (g, c) {
      poly(g, [-25, 2, -20, -13, -11, -23, 2, -26, 14, -19, 24, 2], c.fill, c.ink);
      g.beginPath();
      g.moveTo(-9, 2);
      g.quadraticCurveTo(-9, -14, 0, -14);
      g.quadraticCurveTo(9, -14, 9, 2);
      g.closePath();
      g.fillStyle = c.ink;
      g.fill();
      lines(g, [[-16, -10, -11, -14], [10, -16, 15, -9], [15, -4, 19, -3]]);
    },
    mine: function (g, c) {
      poly(g, [-24, 2, -14, -20, 0, -28, 14, -18, 24, 2], c.fill, c.ink);
      poly(g, [-8, 2, -8, -11, 8, -11, 8, 2], c.ink, c.ink);
      lines(g, [[-11, 3, -11, -12], [11, 3, 11, -12], [-14, -13, 14, -13], [-5, 2, -10, 10], [5, 2, 10, 10], [-7, 5, 7, 5], [-9, 8, 9, 8]]);
    },
    port: function (g, c) {
      house(g, c, -12, -4, 14, 10);
      // il molo sui pali e una barca ormeggiata
      poly(g, [-22, -3, 22, -3, 22, 1, -22, 1], c.roof, c.ink);
      lines(g, [[-18, 1, -18, 8], [-6, 1, -6, 8], [6, 1, 6, 8], [18, 1, 18, 8]]);
      poly(g, [6, -10, 22, -10, 19, -5, 9, -5], c.fill, c.ink);
      lines(g, [[13, -10, 13, -24], [13, -24, 20, -15, 13, -14]]);
    },
    temple: function (g, c) {
      poly(g, [-21, 4, -21, 0, 21, 0, 21, 4], c.fill, c.ink);
      [-15, -5, 5, 15].forEach(function (x) { poly(g, [x - 2.5, 0, x - 2.5, -17, x + 2.5, -17, x + 2.5, 0], c.fill, c.ink); });
      poly(g, [-20, -17, 20, -17, 20, -21, -20, -21], c.fill, c.ink);
      poly(g, [-21, -21, 0, -33, 21, -21], c.roof, c.ink);
    },
    stones: function (g, c) {
      function stone(x, y, h) {
        poly(g, [x - 3.5, y, x - 3, y - h, x - 0.5, y - h - 3, x + 3, y - h + 1, x + 3.5, y], c.fill, c.ink);
        poly(g, [x + 0.5, y - h - 2, x + 3, y - h + 1, x + 3.5, y, x + 0.5, y], c.shade, null);
      }
      // cerchio visto di sbieco: prima le pietre dietro
      stone(-10, -9, 12);
      stone(1, -12, 12);
      stone(12, -9, 12);
      stone(-19, -2, 14);
      stone(20, -2, 14);
      stone(-11, 6, 14);
      stone(12, 6, 14);
      lines(g, [[-3, -1, 3, -1]]);
    },
    tumulus: function (g, c) {
      g.beginPath();
      g.moveTo(-27, 4);
      g.bezierCurveTo(-20, -26, 20, -26, 27, 4);
      g.closePath();
      g.fillStyle = c.leaf;
      g.fill();
      g.stroke();
      poly(g, [-9, 4, -9, -9, 9, -9, 9, 4], c.fill, c.ink);
      poly(g, [-5, 4, -5, -5, 5, -5, 5, 4], c.ink, null);
      poly(g, [-11, -9, 11, -9, 11, -12, -11, -12], c.fill, c.ink);
    },
    obelisk: function (g, c) {
      poly(g, [-11, 4, -11, 0, 11, 0, 11, 4], c.fill, c.ink);
      poly(g, [-6, 0, -3.5, -34, 0, -41, 3.5, -34, 6, 0], c.fill, c.ink);
      poly(g, [0, -41, 3.5, -34, 6, 0, 0, 0], c.shade, null);
      lines(g, [[-3.5, -34, 3.5, -34], [0, -28, 0, -23], [-2, -18, 2, -18], [0, -13, 0, -8]]);
    },
    colossus: function (g, c) {
      poly(g, [-14, 4, -14, -4, 14, -4, 14, 4], c.fill, c.ink);
      poly(g, [-7, -4, -6, -22, -9, -35, 9, -35, 6, -22, 7, -4, 2, -4, 0, -16, -2, -4], c.fill, c.ink);
      poly(g, [2, -35, 9, -35, 6, -22, 7, -4, 2, -4], c.shade, null);
      g.beginPath();
      g.arc(0, -41, 5, 0, Math.PI * 2);
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
      poly(g, [-1, -46, -4, -53, 4, -52, 7, -44], c.roof, c.ink);
      // lancia in pugno e scudo al braccio
      lines(g, [[-15, -4, -15, -55], [-9, -33, -15, -28]]);
      poly(g, [-18, -53, -15, -62, -12, -53], c.fill, c.ink);
      g.beginPath();
      g.ellipse(11, -24, 7, 9, 0, 0, Math.PI * 2);
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
    },
    sacredtree: function (g, c) {
      poly(g, [-14, 4, -6, 0, -5, -18, 5, -18, 6, 0, 14, 4, 4, 2, 0, 5, -4, 2], c.fill, c.ink);
      [[-17, -23, 12], [17, -23, 12], [-9, -37, 13], [10, -37, 13], [0, -27, 15]].forEach(function (q) {
        g.beginPath();
        g.arc(q[0], q[1], q[2], 0, Math.PI * 2);
        g.fillStyle = c.leaf;
        g.fill();
        g.stroke();
      });
      lines(g, [[0, -10, 0, -24], [0, -18, -7, -26], [0, -18, 7, -26]]);
    },
    dragon: function (g, c) {
      // costole, colonna e cranio con le corna
      lines(g, [[-30, -2, -18, -14, -4, -17, 8, -12], [-24, -8, -28, 5], [-17, -14, -20, 7], [-9, -16, -11, 8], [-1, -16, -2, 7], [-13, -15, -5, 5]]);
      poly(g, [8, -12, 14, -20, 23, -19, 33, -6, 30, -2, 20, -4, 12, -3], c.fill, c.ink);
      poly(g, [14, 0, 30, 2, 24, 6, 15, 4], c.fill, c.ink);
      lines(g, [[14, -20, 6, -30], [20, -20, 17, -33], [23, -4, 23, 0], [27, -3, 27, 1]]);
      g.beginPath();
      g.arc(18, -12, 2.6, 0, Math.PI * 2);
      g.fillStyle = c.ink;
      g.fill();
    },
    crater: function (g, c) {
      function ring(rx, ry, y, fill) {
        g.beginPath();
        g.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
        g.fillStyle = fill;
        g.fill();
        g.stroke();
      }
      ring(29, 14, -4, c.fill);
      ring(20, 9, -5, c.shade);
      poly(g, [-7, -3, -4, -11, 3, -12, 8, -6, 4, -2], c.ink, c.ink);
      lines(g, [[-35, -6, -29, -5], [35, -6, 29, -5], [-24, 8, -20, 5], [24, 8, 20, 5], [-2, -16, -5, -24], [6, -15, 10, -22]]);
    },
    drake: function (g, c) {
      // il drago posato: corpo, ali raccolte, collo e coda
      poly(g, [-12, -14, -22, -36, -13, -31, -8, -38, -2, -30, 6, -34, 6, -16], c.shade, c.ink);
      poly(g, [-16, -4, -34, -2, -40, -10, -33, -6, -16, -12], c.fill, c.ink);
      g.beginPath();
      g.ellipse(-3, -9, 16, 9, 0, 0, Math.PI * 2);
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
      poly(g, [6, -14, 14, -30, 20, -36, 31, -31, 30, -27, 21, -28, 14, -8], c.fill, c.ink);
      lines(g, [[-10, -2, -13, 6, -8, 6], [6, -3, 8, 6, 13, 6], [20, -36, 16, -43], [24, -35, 23, -42]]);
      g.beginPath();
      g.arc(22, -32, 1.4, 0, Math.PI * 2);
      g.fillStyle = c.ink;
      g.fill();
    },
    flydrake: function (g, c) {
      // in volo, con l'ombra a terra
      g.beginPath();
      g.ellipse(0, 3, 18, 4, 0, 0, Math.PI * 2);
      g.fillStyle = c.shade;
      g.fill();
      [-1, 1].forEach(function (k) {
        poly(g, [k * 4, -36, k * 20, -58, k * 40, -54, k * 33, -46, k * 30, -38, k * 22, -43, k * 17, -33, k * 6, -30], c.shade, c.ink);
      });
      poly(g, [-5, -38, 5, -38, 3, -24, 0, -20, -7, -12, -16, -12, -9, -17, -3, -26], c.fill, c.ink);
      poly(g, [-5, -38, -6, -46, 0, -52, 6, -46, 5, -38], c.fill, c.ink);
      lines(g, [[-4, -49, -8, -55], [4, -49, 8, -55], [-2, -45, -2, -44], [2, -45, 2, -44]]);
    },
    sandworm: function (g, c) {
      // il verme che esce dalla sabbia a bocca spalancata
      g.beginPath();
      g.ellipse(0, 2, 30, 8, 0, 0, Math.PI * 2);
      g.fillStyle = c.shade;
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-13, 3);
      g.bezierCurveTo(-18, -22, -12, -40, 8, -44);
      g.lineTo(20, -28);
      g.bezierCurveTo(8, -28, 9, -12, 11, 3);
      g.closePath();
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
      g.beginPath();
      g.ellipse(14, -36, 7, 11, -0.65, 0, Math.PI * 2);
      g.fillStyle = c.ink;
      g.fill();
      lines(g, [[-15, -9, 10, -7], [-15, -20, 10, -18], [-11, -30, 12, -26], [11, -43, 13, -39], [20, -35, 16, -35], [19, -29, 16, -32], [-27, -5, -20, -8], [25, -6, 31, -10]]);
    },
    waterfall: function (g, c) {
      poly(g, [-28, 6, -22, -24, 22, -24, 28, 6], c.fill, c.ink);
      poly(g, [-7, -24, 7, -24, 10, 6, -10, 6], c.shade, c.ink);
      lines(g, [[-3, -22, -4, 3], [2, -20, 3, 4], [-19, -16, -15, 2], [17, -18, 21, 1], [-18, 10, -10, 8, -2, 11, 6, 8, 16, 10]]);
    },
    oasis: function (g, c) {
      g.beginPath();
      g.ellipse(0, 4, 18, 7, 0, 0, Math.PI * 2);
      g.fillStyle = c.shade;
      g.fill();
      g.stroke();
      [[-14, -2, 1], [13, -4, -1]].forEach(function (p) {
        var x = p[0], y = p[1], t = y - 22;
        lines(g, [[x, y, x + 2 * p[2], y - 12, x, t], [x, t, x - 10, t + 3], [x, t, x - 7, t - 6], [x, t, x + 8, t - 6], [x, t, x + 11, t + 3]]);
      });
    },
    portal: function (g, c) {
      poly(g, [-18, 4, -18, 0, 18, 0, 18, 4], c.fill, c.ink);
      [[14, c.fill], [8, c.shade]].forEach(function (q) {
        g.beginPath();
        g.moveTo(-q[0], 0);
        g.lineTo(-q[0], -22);
        g.arc(0, -22, q[0], Math.PI, Math.PI * 2);
        g.lineTo(q[0], 0);
        g.fillStyle = q[1];
        g.fill();
        g.stroke();
      });
      lines(g, [[0, -10, -4, -16, 0, -22, 4, -16, 0, -13]]);
    },
    whirlpool: function (g) {
      g.beginPath();
      for (var i = 0; i <= 60; i++) {
        var a = i * 0.32, d = 1.5 + i * 0.45;
        g[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d * 0.5);
      }
      g.stroke();
    },
    reef: function (g, c) {
      poly(g, [-20, 3, -15, -7, -10, 3], c.fill, c.ink);
      poly(g, [-6, 1, 1, -14, 8, 1], c.fill, c.ink);
      poly(g, [10, 5, 15, -5, 21, 5], c.fill, c.ink);
      lines(g, [[-24, 6, -16, 5], [-8, 6, 0, 5], [6, 9, 14, 8], [18, 8, 25, 7]]);
    },
    cemetery: function (g, c) {
      [[-16, -4], [0, -7], [15, -3], [-8, 8], [9, 9]].forEach(function (p, i) {
        if (i % 2) lines(g, [[p[0], p[1], p[0], p[1] - 14], [p[0] - 4, p[1] - 10, p[0] + 4, p[1] - 10]]);
        else {
          g.beginPath();
          g.moveTo(p[0] - 4.5, p[1]);
          g.lineTo(p[0] - 4.5, p[1] - 8);
          g.arc(p[0], p[1] - 8, 4.5, Math.PI, Math.PI * 2);
          g.lineTo(p[0] + 4.5, p[1]);
          g.closePath();
          g.fillStyle = c.fill;
          g.fill();
          g.stroke();
        }
      });
      lines(g, [[-25, 2, -18, 1], [18, 4, 26, 3]]);
    },
    battlefield: function (g, c) {
      lines(g, [[-14, 6, 12, -22], [14, 6, -12, -22], [-12, -1, -5, 6], [12, -1, 5, 6], [-22, 6, -22, -20]]);
      poly(g, [-22, -20, -11, -17, -22, -13], c.roof, c.ink);
      g.beginPath();
      g.arc(17, 3, 6, 0, Math.PI * 2);
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
    },
    monastery: function (g, c) {
      house(g, c, -16, 0, 14, 10);
      house(g, c, 16, 0, 14, 10);
      poly(g, [-9, 0, -9, -17, 9, -17, 9, 0], c.fill, c.ink);
      g.beginPath();
      g.arc(0, -17, 9, Math.PI, Math.PI * 2);
      g.fillStyle = c.roof;
      g.fill();
      g.stroke();
      lines(g, [[0, -26, 0, -35], [-4, -32, 4, -32], [-3, 0, -3, -6, 0, -9, 3, -6, 3, 0], [-28, 5, 28, 5]]);
    },
    fort: function (g, c) {
      var teeth = [-24, 4];
      for (var x = -24; x <= 20; x += 8) teeth.push(x, -12, x + 4, -18, x + 8, -12);
      teeth.push(24, 4);
      poly(g, teeth, c.fill, c.ink);
      poly(g, [-5, 4, -5, -7, 5, -7, 5, 4], c.shade, c.ink);
      lines(g, [[-16, -16, -16, -8], [0, -12, 0, -34], [-8, 4, -8, -12], [8, 4, 8, -12]]);
      poly(g, [0, -34, 12, -30, 0, -26], c.roof, c.ink);
    },
    marker: function (g, c, v, kind) {
      if (kind === "x" || !kind) {
        g.lineWidth = 4;
        lines(g, [[-9, -8, 9, 6], [9, -8, -9, 6]]);
        return;
      }
      g.beginPath();
      g.moveTo(0, 1);
      g.arc(0, -19, 11, Math.PI * 0.8, Math.PI * 0.2);
      g.closePath();
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
      if (kind === "pin") {
        g.beginPath();
        g.arc(0, -19, 4, 0, Math.PI * 2);
        g.fillStyle = c.ink;
        g.fill();
        return;
      }
      g.fillStyle = c.ink;
      g.font = "700 14px 'Cormorant Garamond', serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(kind === "num" ? "1" : kind.slice(1), 0, -18.4);
    },
    serpent: function (g, c, v, kind) {
      function eye(x, y) { g.beginPath(); g.arc(x, y, 1.3, 0, Math.PI * 2); g.fillStyle = c.ink; g.fill(); }
      function body(path) { g.beginPath(); path(); g.closePath(); g.fillStyle = c.fill; g.fill(); g.stroke(); }
      if (kind === "kraken") {
        // tentacoli che escono attorno al testone
        [[-8, -16, -24, -2, -20, -22], [8, -16, 24, -2, 21, -24], [-5, -6, -14, 8, -30, 1], [5, -6, 14, 8, 30, 1]].forEach(function (t) {
          g.beginPath();
          g.moveTo(t[0], t[1]);
          g.quadraticCurveTo(t[2], t[3], t[4], t[5]);
          g.stroke();
        });
        body(function () { g.moveTo(-10, 0); g.bezierCurveTo(-16, -36, 16, -36, 10, 0); });
        eye(-4, -12);
        eye(4, -12);
        lines(g, [[-24, 6, -18, 4, -12, 6], [12, 6, 18, 4, 24, 6]]);
        return;
      }
      if (kind === "whale") {
        body(function () { g.moveTo(-26, 2); g.bezierCurveTo(-28, -26, 8, -24, 16, -4); g.quadraticCurveTo(22, -6, 24, -16); g.lineTo(30, -20); g.lineTo(29, -10); g.lineTo(34, -5); g.lineTo(26, -6); g.quadraticCurveTo(22, 2, 14, 2); });
        eye(-17, -8);
        lines(g, [[-25, -3, -14, -1, -8, -4], [-10, -19, -10, -27], [-10, -27, -16, -31], [-10, -27, -4, -31], [-30, 6, -22, 4, -14, 6], [4, 6, 12, 4, 20, 6]]);
        return;
      }
      // mostro marino: testa e due spire che escono dall'acqua
      g.beginPath();
      g.moveTo(-20, 2);
      g.quadraticCurveTo(-24, -20, -15, -28);
      g.quadraticCurveTo(-8, -33, -3, -27);
      g.lineTo(-9, -24);
      g.quadraticCurveTo(-15, -20, -12, 2);
      g.closePath();
      g.fillStyle = c.fill;
      g.fill();
      g.stroke();
      [[1, 9], [17, 7]].forEach(function (a) {
        var x = a[0], r = a[1];
        g.beginPath();
        g.arc(x, 2, r, Math.PI, 0);
        g.arc(x, 2, r - 5, 0, Math.PI, true);
        g.closePath();
        g.fill();
        g.stroke();
      });
      lines(g, [[25, 2, 29, -5], [-13, -30, -16, -35], [-24, 5, -18, 3, -12, 5], [-8, 5, -2, 3, 4, 5], [10, 5, 16, 3, 22, 5]]);
      g.beginPath();
      g.arc(-11, -27, 1.3, 0, Math.PI * 2);
      g.fillStyle = c.ink;
      g.fill();
    }
  };

  M.STAMPS = Object.keys(draw);
  // gli elementi naturali stanno in un pannello, quelli fatti dall'uomo nell'altro (i ponti stanno nelle reti di collegamento)
  M.NATURAL = { mountain: true, hill: true, volcano: true, seavolcano: true, forest: true, tree: true, swamp: true, serpent: true, cave: true, mine: true, dunes: true, sacredtree: true, dragon: true, crater: true, drake: true, flydrake: true, sandworm: true, waterfall: true, oasis: true, portal: true, whirlpool: true, reef: true, canyon: true };
  M.AFLOAT = { ship: true, bridge: true, port: true, serpent: true, seavolcano: true, flydrake: true, whirlpool: true, reef: true, marker: true }; // possono stare sull'acqua
  M.SEA_ONLY = { ship: true, serpent: true, seavolcano: true, whirlpool: true, reef: true };   // stanno solo in mare: se sotto arriva la terra spariscono
  M.DRY_ONLY = { drake: true, sandworm: true }; // creature di terra: non si lasciano spostare dove non possono stare
  // si può posare lì? il verme solo sulla sabbia (bioma 3), il drago in volo dappertutto
  M.fits = function (w, t, x, y) {
    var wet = M.heightAt(w, x, y) < M.SEA;
    if (M.SEA_ONLY[t]) return wet;
    if (t === "sandworm") return !wet && !!w.paint && w.paint[Math.round(y / M.CELL) * w.cols + Math.round(x / M.CELL)] === 3;
    return !wet || !!M.AFLOAT[t];
  };
  M.COASTAL = { bridge: true, port: true };     // restano dove sono anche se la costa cambia

  // Ponte tirato a mano: (x, y) è il centro, (dx, dy) mezzo percorso. Un impalcato con le assi, i parapetti e i quattro pilastrini
  function longBridge(g, c, s) {
    var half = Math.hypot(s.dx, s.dy), w = 7;
    g.rotate(Math.atan2(s.dy, s.dx));
    g.scale(s.s, s.s);
    half /= s.s;
    g.fillStyle = c.fill;
    g.fillRect(-half, -w, half * 2, w * 2);
    var n = Math.max(2, Math.round(half * 2 / 8)), planks = [];
    for (var i = 1; i < n; i++) {
      var x = -half + half * 2 * i / n;
      planks.push([x, -w, x, w]);
    }
    g.lineWidth = 0.8;
    lines(g, planks);
    g.lineWidth = 2;
    lines(g, [[-half, -w, half, -w], [-half, w, half, w]]);
    g.lineWidth = 1.5;
    [[-half, -w], [-half, w], [half, -w], [half, w]].forEach(function (q) {
      poly(g, [q[0] - 3, q[1] - 3, q[0] + 3, q[1] - 3, q[0] + 3, q[1] + 3, q[0] - 3, q[1] + 3], c.shade, c.ink);
    });
  }

  // quanto dista un punto da un ponte tirato
  M.bridgeDist = function (s, p) {
    return M.segDist(p.x, p.y, [s.x - s.dx, s.y - s.dy], [s.x + s.dx, s.y + s.dy]);
  };

  M.drawStamp = function (g, c, s) {
    g.save();
    g.translate(s.x, s.y);
    var long = s.t === "bridge" && s.dx !== undefined;
    if (!long) {
      if (s.r) g.rotate(s.r);
      g.scale(s.f ? -s.s : s.s, s.s);
    }
    g.lineWidth = 1.5;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.strokeStyle = c.ink;
    if (long) longBridge(g, c, s);
    else draw[s.t](g, c, s.v, s.k);
    g.restore();
  };
})(window.TFS_MAP);
