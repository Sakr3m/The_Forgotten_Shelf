/* Generatore di mappe: la pianta di un luogo. Guarda la mappa attorno (acqua, fiumi, strade, stagione, epoca)
   e disegna vie, case, mura, piazza e dintorni. Lo stesso luogo dà sempre la stessa pianta. */

(function (M) {
  "use strict";
  var SIZE = { city: 340, village: 230, castle: 260, port: 280 };

  M.drawTown = function (g, w, place) {
    var W = 1500, H = 1000, cx = 750, cy = 510;
    var r = M.rng((Math.imul(w.seed | 0, 17) ^ Math.imul(Math.round(place.x), 83492791) ^ Math.imul(Math.round(place.y), 2971215073)) >>> 1);
    var type = place.t, R = SIZE[type] || 170, season = M.season(w);
    var ruined = type === "ruins", winter = season === "winter";
    function line(pts, width, color, dash) {
      g.beginPath();
      pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
      g.lineWidth = width; g.strokeStyle = color; g.lineCap = "round"; g.lineJoin = "round";
      g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
    }
    function disc(x, y, rad, color) { g.beginPath(); g.arc(x, y, rad, 0, 7); g.fillStyle = color; g.fill(); }
    function poly(pts, fill, edge, width) {
      g.beginPath();
      pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
      g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (edge) { g.lineWidth = width || 2; g.strokeStyle = edge; g.stroke(); }
    }
    g.save();
    // il terreno
    var i = Math.round(place.y / M.CELL) * w.cols + Math.round(place.x / M.CELL);
    var ground = w.paint ? w.paint[i] || 1 : 1;
    if (ground === 6) ground = 3; // la spiaggia conta come sabbia
    g.fillStyle = winter && ground !== 3 && ground < 10 ? "#e7e9e6" : { 1: "#a9b56a", 2: "#e7e9e6", 3: "#e3c57e", 4: "#bd9260", 5: "#7f9450", 7: "#a3b3ab", 8: "#c99f48", 9: "#aaa87e", 10: "#5a5052", 11: "#76488a" }[ground] || "#a9b56a";
    if (season === "autumn" && ground === 1) g.fillStyle = "#b3a558";
    g.fillRect(0, 0, W, H);
    for (var n = 0; n < 2400; n++) disc(r() * W, r() * H, 1 + r() * 9, r() < 0.5 ? "rgba(60,40,15,0.06)" : "rgba(255,245,200,0.07)");

    // l'acqua: si guarda da che parte sta sulla mappa
    var wet = [], a;
    for (n = 0; n < 16; n++) {
      a = n / 16 * Math.PI * 2;
      if ([14, 24, 36].some(function (d) { var x = place.x + Math.cos(a) * d, y = place.y + Math.sin(a) * d; return M.heightAt(w, x, y) < M.SEA; })) wet.push(a);
    }
    var sea = null;
    if (wet.length || type === "port") {
      var sx = 0, sy = 0;
      wet.forEach(function (q) { sx += Math.cos(q); sy += Math.sin(q); });
      sea = sx || sy ? Math.atan2(sy, sx) : Math.PI / 2;
    }
    var shore = R * 0.82;
    function inSea(x, y, pad) { return sea !== null && (x - cx) * Math.cos(sea) + (y - cy) * Math.sin(sea) > shore - (pad || 0); }
    if (sea !== null) {
      var ux = Math.cos(sea), uy = Math.sin(sea), edge = [];
      for (n = -30; n <= 30; n++) {
        var t = n * 40, off = shore + (r() - 0.5) * 16 + Math.sin(n / 3) * 12;
        edge.push([cx + ux * off - uy * t, cy + uy * off + ux * t]);
      }
      var far = edge.slice().reverse().map(function (p) { return [p[0] + ux * 1800, p[1] + uy * 1800]; });
      line(edge, 34, winter ? "#cfd9da" : "#e6d39a");
      poly(edge.concat(far), "#2f6379");
      line(edge, 6, "rgba(225,240,235,0.7)");
      for (n = 0; n < 160; n++) {
        var wx0 = r() * W, wy0 = r() * H;
        if (inSea(wx0, wy0, -30)) line([[wx0, wy0], [wx0 + 8, wy0 - 3], [wx0 + 16, wy0]], 2, "rgba(220,235,235,0.35)");
      }
    }
    // il fiume, se sulla mappa passa di lì
    var river = null;
    w.rivers.forEach(function (path) {
      path.forEach(function (p, k) {
        if (k && !river && M.segDist(place.x, place.y, path[k - 1], p) < 34) river = Math.atan2(p[1] - path[k - 1][1], p[0] - path[k - 1][0]);
      });
    });
    var riverPts = [];
    if (river !== null) {
      var vx = Math.cos(river), vy = Math.sin(river), side = R * 0.42;
      for (n = -36; n <= 36; n++) {
        var s0 = n * 30, o = side + Math.sin(n / 4) * 34 + (r() - 0.5) * 10;
        riverPts.push([cx - vy * o + vx * s0, cy + vx * o + vy * s0]);
      }
      line(riverPts, 62, "#d8c58f");
      line(riverPts, 48, winter ? "#8fb2c4" : "#3d7890");
    }
    function onRiver(x, y, pad) { return riverPts.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < pad; }); }

    // le porte: dove arrivano le strade della mappa, poi quelle che servono
    var gates = [], want = type === "city" ? 4 : type === "village" || type === "castle" ? 3 : 2;
    function addGate(q) {
      if (gates.some(function (o) { return Math.abs(Math.atan2(Math.sin(o - q), Math.cos(o - q))) < 0.9; })) return;
      if (sea !== null && Math.cos(q - sea) > 0.55) return;
      gates.push(q);
    }
    w.roads.forEach(function (path) {
      if (M.barrierOf(path)) return;
      if (!path.some(function (p) { return Math.hypot(p[0] - place.x, p[1] - place.y) < 30; })) return;
      path.forEach(function (p) {
        var d = Math.hypot(p[0] - place.x, p[1] - place.y);
        if (d > 35 && d < 90) addGate(Math.atan2(p[1] - place.y, p[0] - place.x));
      });
    });
    var start = r() * Math.PI * 2;
    for (n = 0; n < 24 && gates.length < want; n++) addGate(start + n * 2.4);

    // vie: dalla piazza alle porte e oltre, poi gli anelli e le traverse
    var streets = [];
    gates.forEach(function (q) {
      var pts = [[cx, cy]], bend = (r() - 0.5) * 0.5;
      for (var k = 1; k <= 14; k++) {
        var d = k * 62, qq = q + Math.sin(k / 3) * bend * 0.4 + (r() - 0.5) * 0.06;
        var x = cx + Math.cos(qq) * d, y = cy + Math.sin(qq) * d;
        if (inSea(x, y, 10)) break;
        pts.push([x, y]);
      }
      streets.push({ pts: pts, width: 17, main: true });
    });
    (type === "city" ? [0.38, 0.68] : type === "village" ? [0.55] : [0.6]).forEach(function (k) {
      var pts = [], from = r() * 7, arc = type === "village" ? 3.6 : 6.4;
      for (var j = 0; j <= 40; j++) {
        var q = from + arc * j / 40, d = R * k * (1 + (r() - 0.5) * 0.1), x = cx + Math.cos(q) * d, y = cy + Math.sin(q) * d * 0.92;
        if (inSea(x, y, 20)) { if (pts.length > 1) streets.push({ pts: pts, width: 9 }); pts = []; } else pts.push([x, y]);
      }
      if (pts.length > 1) streets.push({ pts: pts, width: 9 });
    });
    var stone = winter ? "#cfc8b8" : "#d9c493";
    streets.forEach(function (s) { line(s.pts, s.width + 4, "rgba(80,55,25,0.55)"); });
    streets.forEach(function (s) { line(s.pts, s.width, stone); });
    if (river !== null) streets.forEach(function (s) { // i ponti
      s.pts.forEach(function (p, k) {
        if (!k) return;
        var q = s.pts[k - 1], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        if (onRiver(mx, my, 34)) { line([q, p], s.width + 10, "#5a3d20"); line([q, p], s.width + 3, "#b89a6a"); }
      });
    });

    // le case, lungo le vie e poi nei vuoti
    var taken = [];
    function fits(x, y, rad) {
      if (inSea(x, y, 34) || onRiver(x, y, 36 + rad)) return false;
      if (Math.hypot(x - cx, y - cy) < (type === "castle" ? 120 : 62)) return false;
      return !taken.some(function (t) { return Math.hypot(t[0] - x, t[1] - y) < t[2] + rad; });
    }
    var ROOFS = ["#a8432c", "#b85a34", "#8f3a2a", "#9a6a3a", "#6d6a72"];
    function house(x, y, angle, bw, bh) {
      var broken = ruined;
      g.save();
      g.translate(x, y);
      g.fillStyle = "rgba(30,18,6,0.3)";
      g.rotate(angle);
      g.fillRect(-bw / 2 + 4, -bh / 2 + 5, bw, bh);
      if (broken) {
        g.fillStyle = "#a89c86";
        g.fillRect(-bw / 2, -bh / 2, bw, bh);
        g.strokeStyle = "#5c5042"; g.lineWidth = 3; g.setLineDash([7, 5]);
        g.strokeRect(-bw / 2, -bh / 2, bw, bh); g.setLineDash([]);
      } else {
        var roof = ROOFS[Math.floor(r() * ROOFS.length)];
        g.fillStyle = roof;
        g.fillRect(-bw / 2, -bh / 2, bw, bh);
        g.fillStyle = winter ? "rgba(248,250,250,0.82)" : "rgba(255,225,180,0.22)";
        g.fillRect(-bw / 2, -bh / 2, bw, bh / 2);
        g.strokeStyle = "#3a2010"; g.lineWidth = 1.5;
        g.strokeRect(-bw / 2, -bh / 2, bw, bh);
        g.beginPath(); g.moveTo(-bw / 2, 0); g.lineTo(bw / 2, 0); g.stroke();
      }
      g.restore();
    }
    var dense = type === "city" ? 1 : type === "village" ? 0.6 : type === "castle" || type === "port" ? 0.75 : type === "ruins" ? 0.6 : 0.12;
    streets.forEach(function (s) {
      for (var k = 1; k < s.pts.length; k++) {
        var p = s.pts[k - 1], q = s.pts[k], ang = Math.atan2(q[1] - p[1], q[0] - p[0]), len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        for (var d = 0; d < len; d += 24) {
          [-1, 1].forEach(function (side0) {
            var bw = 18 + r() * 14, bh = 14 + r() * 9, gap = s.width / 2 + bh / 2 + 5;
            var x = p[0] + Math.cos(ang) * d - Math.sin(ang) * gap * side0, y = p[1] + Math.sin(ang) * d + Math.cos(ang) * gap * side0;
            var out = Math.hypot(x - cx, y - cy) / R;
            if (out > 1.05 ? r() > 0.08 * dense : r() > dense) return;
            if (!fits(x, y, Math.min(bw, bh) * 0.62)) return;
            taken.push([x, y, Math.max(bw, bh) * 0.52]);
            house(x, y, ang + (r() - 0.5) * 0.12, bw, bh);
          });
        }
      }
    });
    for (n = 0; n < 2600 * dense; n++) {
      a = r() * 7;
      var d2 = Math.sqrt(r()) * R * 0.97, hx = cx + Math.cos(a) * d2, hy = cy + Math.sin(a) * d2 * 0.93;
      var bw2 = 16 + r() * 10, bh2 = 13 + r() * 7;
      var onStreet = streets.some(function (s) { return s.pts.some(function (p, k) { return k && M.segDist(hx, hy, s.pts[k - 1], p) < s.width / 2 + 13; }); });
      if (onStreet || !fits(hx, hy, 12)) continue;
      taken.push([hx, hy, 13]);
      house(hx, hy, a + Math.PI / 2 + (r() - 0.5) * 0.3, bw2, bh2);
    }

    // il cuore del luogo
    function tower(x, y, rad) {
      disc(x + 5, y + 6, rad, "rgba(30,18,6,0.35)");
      disc(x, y, rad, "#b9ab8c");
      disc(x, y, rad * 0.62, ruined ? "#8d8068" : winter ? "#eef0f0" : "#8f3a2a");
      g.strokeStyle = "#3a2d1c"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rad, 0, 7); g.stroke();
    }
    function hall(x, y, bw, bh) { house(x, y, 0, bw, bh); }
    if (type === "castle") {
      var keepPts = [[cx - 90, cy - 80], [cx + 90, cy - 80], [cx + 100, cy + 75], [cx - 100, cy + 75]];
      poly(keepPts, "#cbbb95", "#4a3a24", 14);
      hall(cx, cy - 20, 110, 70);
      keepPts.forEach(function (p) { tower(p[0], p[1], 24); });
    } else if (type === "temple") {
      disc(cx, cy, 130, "#d9cba6");
      hall(cx, cy, 160, 90);
      for (n = 0; n < 8; n++) { disc(cx - 77 + n * 22, cy + 66, 7, "#e9e0c6"); disc(cx - 77 + n * 22, cy - 66, 7, "#e9e0c6"); }
    } else if (type === "tower" || type === "lighthouse" || type === "belltower") {
      disc(cx, cy, 90, "#cbbb95");
      tower(cx, cy, 55);
      if (type === "lighthouse") disc(cx, cy, 20, "#ffd76a");
    } else if (type === "mine" || type === "cave") {
      for (n = 0; n < 26; n++) disc(cx + (r() - 0.5) * 190, cy + (r() - 0.5) * 130, 18 + r() * 34, r() < 0.5 ? "#8a7458" : "#9d8768");
      disc(cx, cy, 46, "#231a10");
    } else if (type === "camp") {
      for (n = 0; n < 34; n++) {
        var tx = cx + (r() - 0.5) * 330, ty = cy + (r() - 0.5) * 250;
        poly([[tx - 18, ty + 12], [tx, ty - 18], [tx + 18, ty + 12]], r() < 0.3 ? "#8a3a28" : "#e6d5ac", "#4a3018");
      }
    } else if (type === "tumulus") {
      disc(cx, cy, 135, "#6f8a3c"); disc(cx - 14, cy - 14, 92, "#8aa24c");
      g.fillStyle = "#c4af88"; g.fillRect(cx - 26, cy + 80, 52, 70);
      g.fillStyle = "#231a10"; g.fillRect(cx - 14, cy + 96, 28, 54);
    } else if (type === "obelisk" || type === "colossus") {
      disc(cx, cy, 120, "#d9cba6"); disc(cx, cy, 84, "#cbbb95");
      if (type === "obelisk") {
        poly([[cx - 30, cy], [cx, cy - 30], [cx + 30, cy], [cx, cy + 30]], "#efe4c8", "#4a3a24", 4);
      } else {
        g.fillStyle = "#8d7a5c"; g.fillRect(cx - 46, cy - 38, 92, 76);
        disc(cx, cy, 30, "#d8cba8");
        g.fillStyle = "#f4ecd8"; g.fillRect(cx - 5, cy, 10, 70);
      }
    } else if (type === "sacredtree") {
      disc(cx, cy, 125, "#cbbb95");
      for (n = 0; n < 30; n++) { a = r() * 6.283; disc(cx + Math.cos(a) * r() * 80, cy + Math.sin(a) * r() * 70, 22 + r() * 24, ["#2c4a1c", "#486b24", "#668730"][n % 3]); }
      disc(cx, cy, 14, "#ffe9a0");
    } else if (type === "dragon") {
      g.strokeStyle = "#efe6cc"; g.lineCap = "round";
      g.lineWidth = 9;
      for (n = 0; n < 7; n++) { g.beginPath(); g.ellipse(cx - 120 + n * 32, cy, 12, 66 - Math.abs(n - 3) * 9, 0, 0, 7); g.stroke(); }
      g.lineWidth = 14; g.beginPath(); g.moveTo(cx - 175, cy + 30); g.quadraticCurveTo(cx - 130, cy - 8, cx - 90, cy); g.lineTo(cx + 105, cy); g.stroke();
      poly([[cx + 100, cy - 34], [cx + 188, cy], [cx + 100, cy + 34]], "#efe6cc", "#4a3a24", 4);
      disc(cx + 128, cy - 12, 8, "#2a1c10"); disc(cx + 128, cy + 12, 8, "#2a1c10");
    } else if (type === "crater") {
      disc(cx, cy, 145, "#a98f66"); disc(cx, cy, 118, "#6b5336"); disc(cx, cy, 86, "#2a1c10");
      disc(cx, cy, 40, "#4fbfb0"); disc(cx, cy, 24, "#33303a");
    } else if (type === "stones") {
      for (n = 0; n < 12; n++) disc(cx + Math.cos(n / 12 * 6.283) * 110, cy + Math.sin(n / 12 * 6.283) * 100, 15, "#8f8a80");
    } else {
      disc(cx, cy, 58, stone);
      if (type === "city") { hall(cx - 8, cy - 92, 100, 48); tower(cx + 52, cy - 92, 20); }
      disc(cx, cy, 11, "#7f8f95"); disc(cx, cy, 5, "#3d7890");
      for (n = 0; n < 7; n++) { // le bancarelle
        a = n / 7 * 6.283 + 0.4;
        g.fillStyle = ["#a8432c", "#3f6a8c", "#c9962e"][n % 3];
        g.fillRect(cx + Math.cos(a) * 34 - 8, cy + Math.sin(a) * 34 - 6, 16, 12);
      }
    }

    // le mura, con le torri e le porte aperte sulle strade
    if (type === "city" || type === "castle") {
      var ring = [];
      for (n = 0; n < 18; n++) {
        a = n / 18 * 6.283;
        var rr = R * 1.08 + (r() - 0.5) * 24, px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.92;
        ring.push({ a: a, p: [px, py], sea: inSea(px, py, 20) });
      }
      ring.forEach(function (q, k) {
        var next = ring[(k + 1) % ring.length];
        if (q.sea || next.sea) return;
        for (var j = 0; j < 8; j++) { // a tratti, così alle porte e alle brecce il muro si apre
          var u = j / 8, v = (j + 1) / 8;
          var A = [q.p[0] + (next.p[0] - q.p[0]) * u, q.p[1] + (next.p[1] - q.p[1]) * u];
          var B = [q.p[0] + (next.p[0] - q.p[0]) * v, q.p[1] + (next.p[1] - q.p[1]) * v];
          var m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
          if (streets.some(function (s) { return s.main && s.pts.some(function (p, i2) { return i2 && M.segDist(m[0], m[1], s.pts[i2 - 1], p) < 22; }); })) continue;
          if (onRiver(m[0], m[1], 30) || (ruined && r() < 0.45)) continue;
          line([A, B], 17, "#4a3a24");
          line([A, B], 11, "#c3b394");
        }
      });
      ring.forEach(function (q) { if (!q.sea && !onRiver(q.p[0], q.p[1], 40)) tower(q.p[0], q.p[1], 18); });
    }

    // il porto
    if (sea !== null && (type === "port" || type === "city")) {
      var sux = Math.cos(sea), suy = Math.sin(sea);
      [-130, 0, 130].forEach(function (off) {
        var x0 = cx + sux * (shore - 12) - suy * off, y0 = cy + suy * (shore - 12) + sux * off, x1 = x0 + sux * 90, y1 = y0 + suy * 90;
        line([[x0, y0], [x1, y1]], 22, "#4a3018");
        line([[x0, y0], [x1, y1]], 16, "#a88558");
        var bx = x1 - suy * 34, by = y1 + sux * 34;
        g.save(); g.translate(bx, by); g.rotate(sea);
        g.beginPath(); g.ellipse(0, 0, 34, 13, 0, 0, 7); g.fillStyle = "#6b4522"; g.fill();
        g.beginPath(); g.ellipse(0, 0, 14, 9, 0, 0, 7); g.fillStyle = "#efe6cc"; g.fill();
        g.restore();
      });
    }

    // i dintorni: campi e alberi
    function clear(x, y, pad) { return !inSea(x, y, 40) && !onRiver(x, y, pad + 30) && Math.hypot(x - cx, (y - cy) / 0.92) > R * 1.18 + pad
      && !streets.some(function (s) { return s.pts.some(function (p, k) { return k && M.segDist(x, y, s.pts[k - 1], p) < s.width + pad; }); }) && !taken.some(function (t) { return Math.hypot(t[0] - x, t[1] - y) < pad + t[2]; }); }
    var fields = [];
    if (ground !== 3 && type !== "ruins") for (n = 0; n < 90 && fields.length < 22; n++) {
      var fx = 80 + r() * (W - 160), fy = 80 + r() * (H - 160), fw = 70 + r() * 60, fh = 46 + r() * 40;
      if (!clear(fx, fy, Math.max(fw, fh) * 0.6) || fields.some(function (f) { return Math.hypot(f[0] - fx, f[1] - fy) < 120; })) continue;
      fields.push([fx, fy]);
      g.save(); g.translate(fx, fy); g.rotate((r() - 0.5) * 0.5);
      g.fillStyle = winter ? "#d9dbd4" : ["#cbb257", "#9aa84a", "#b98e52"][Math.floor(r() * 3)];
      g.fillRect(-fw / 2, -fh / 2, fw, fh);
      g.strokeStyle = "rgba(70,48,18,0.55)"; g.lineWidth = 2;
      g.strokeRect(-fw / 2, -fh / 2, fw, fh);
      for (var fl = -fh / 2 + 8; fl < fh / 2; fl += 9) { g.beginPath(); g.moveTo(-fw / 2, fl); g.lineTo(fw / 2, fl); g.stroke(); }
      g.restore();
    }
    var leaf = season === "autumn" ? ["#8a3516", "#b86a1c", "#c99a2a"] : winter ? ["#6f8070", "#8fa095", "#b9c4bd"] : ["#2f4a1e", "#3f6128", "#567a30"];
    var trees = ground === 3 ? 30 : ground === 5 ? 600 : 260;
    for (n = 0; n < trees; n++) {
      var ex = r() * W, ey = r() * H, er = 7 + r() * 8;
      if ((!clear(ex, ey, er) || fields.some(function (f) { return Math.hypot(f[0] - ex, f[1] - ey) < 80; }))) continue;
      disc(ex + 4, ey + 5, er, "rgba(30,18,6,0.3)");
      disc(ex, ey, er, leaf[Math.floor(r() * 3)]);
      disc(ex - er * 0.25, ey - er * 0.3, er * 0.45, "rgba(255,240,190,0.2)");
    }

    // cornice e nome
    var vig = g.createRadialGradient(cx, cy, 380, cx, cy, 900);
    vig.addColorStop(0, "rgba(40,22,6,0)");
    vig.addColorStop(1, "rgba(40,22,6,0.45)");
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
    g.lineWidth = 3; g.strokeStyle = "#3a2410"; g.strokeRect(14, 14, W - 28, H - 28);
    if (place.name) M.drawDecor(g, { W: W, H: H, deco: { title: true, name: place.name } });
    g.restore();
  };
})(window.TFS_MAP);
