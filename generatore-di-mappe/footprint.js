/* Generatore di mappe: quanto spazio occupa ogni elemento, e il riordino di ciò che "Genera" ha sparso:
   niente case sui fiumi, niente disegni uno addosso all'altro. */

(function (M) {
  "use strict";
  // il riquadro del disegno a grandezza 1, attorno al punto in cui poggia: [sinistra, sopra, destra, sotto]
  M.FOOT = {
    mountain: [-42, -62, 44, 10], hill: [-22, -13, 11, 2], forest: [-20, -23, 19, 9], tree: [-13, -23, 12, 3],
    swamp: [-27, -19, 27, 12], dunes: [-26, -13, 30, 4], volcano: [-47, -74, 49, 11], seavolcano: [-35, -27, 34, 16],
    village: [-31, -25, 30, 11], city: [-39, -37, 42, 20], castle: [-25, -45, 34, 7], camp: [-24, -21, 20, 10],
    tower: [-9, -41, 9, 2], mill: [-19, -42, 17, 2], lighthouse: [-16, -47, 15, 7], port: [-22, -19, 24, 12],
    temple: [-22, -32, 22, 4], belltower: [-16, -50, 19, 4], ruins: [-24, -24, 23, 10], stones: [-23, -27, 24, 9],
    tumulus: [-28, -20, 28, 8], obelisk: [-11, -43, 16, 5], colossus: [-19, -63, 20, 6], sacredtree: [-31, -50, 30, 8], dragon: [-35, -35, 36, 9], crater: [-36, -22, 36, 15],
    drake: [-42, -46, 34, 8], flydrake: [-42, -62, 42, 8], sandworm: [-32, -46, 32, 11],
    waterfall: [-36, -45, 37, 20], oasis: [-36, -36, 36, 19], portal: [-30, -46, 30, 14], whirlpool: [-38, -19, 38, 19], reef: [-34, -33, 34, 17],
    cemetery: [-36, -38, 35, 18], battlefield: [-39, -34, 37, 21], monastery: [-34, -42, 34, 15], fort: [-33, -38, 33, 18], marker: [-16, -34, 22, 11],
    cave: [-24, -24, 24, 4], mine: [-24, -24, 24, 11], ship: [-31, -36, 30, 9], serpent: [-34, -33, 34, 8]
  };
  M.footBox = function (s, grow) {
    var f = M.FOOT[s.t] || [-16, -20, 16, 4], k = s.s, g = grow || 0;
    return [s.x + f[0] * k - g, s.y + f[1] * k - g, s.x + f[2] * k + g, s.y + f[3] * k + g];
  };

  // chi ha la precedenza quando due disegni si pestano i piedi
  var RANK = { city: 10, port: 9, castle: 9, volcano: 8.5, village: 8, seavolcano: 8, lighthouse: 7, mill: 7, temple: 7, belltower: 7,
    tower: 7, ruins: 7, stones: 7, tumulus: 7, obelisk: 7, colossus: 7, sacredtree: 7, dragon: 7, crater: 7, camp: 7, monastery: 7, fort: 7, portal: 7, oasis: 6.5, waterfall: 6.5, cemetery: 6, battlefield: 6, whirlpool: 4, reef: 4, mine: 6, cave: 6, serpent: 5, drake: 5, flydrake: 5, sandworm: 5, ship: 4, mountain: 3, hill: 2.5, swamp: 2, dunes: 2, forest: 1.5, tree: 1 };
  // quelli che si accavallano per natura: catene di monti, macchie di bosco
  var FAMILY = { mountain: "rock", hill: "rock", cave: "rock", mine: "rock", forest: "wood", tree: "wood", swamp: "swamp", dunes: "dunes" };
  var BUILT = { city: 1, port: 1, castle: 1, village: 1, lighthouse: 1, mill: 1, temple: 1, belltower: 1, tower: 1, ruins: 1, stones: 1, camp: 1, tumulus: 1, obelisk: 1, colossus: 1, sacredtree: 1, dragon: 1, crater: 1, cemetery: 1, battlefield: 1, monastery: 1, fort: 1, portal: 1, oasis: 1 };

  // quanta parte del disegno più piccolo è coperta dall'altro (i riquadri un po' stretti: gli angoli sono vuoti)
  function covered(a, b) {
    function tight(s) {
      var q = M.footBox(s), w = (q[2] - q[0]) * 0.1, h = (q[3] - q[1]) * 0.1;
      return [q[0] + w, q[1] + h, q[2] - w, q[3] - h];
    }
    var p = tight(a), q = tight(b);
    var x = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), y = Math.min(p[3], q[3]) - Math.max(p[1], q[1]);
    if (x <= 0 || y <= 0) return 0;
    return x * y / Math.min((p[2] - p[0]) * (p[3] - p[1]), (q[2] - q[0]) * (q[3] - q[1]));
  }
  function clash(a, b) {
    var fa = FAMILY[a.t], fb = FAMILY[b.t], c = covered(a, b);
    if (fa && fa === fb) return false;
    if (a.t === "volcano" || b.t === "volcano") return c > 0.12;
    if ((fa === "rock" && fb === "wood") || (fa === "wood" && fb === "rock")) return c > 0.45;
    return c > (BUILT[a.t] || BUILT[b.t] ? 0.06 : 0.15);
  }
  M.tidyStamps = function (w) {
    var list = w.stamps.map(function (s, i) { return { s: s, i: i }; })
      .sort(function (a, b) { return (RANK[b.s.t] || 5) - (RANK[a.s.t] || 5) || a.i - b.i; });
    var kept = [];
    list.forEach(function (q) {
      if (q.s.t === "bridge" || !kept.some(function (o) { return clash(o.s, q.s); })) kept.push(q);
    });
    w.stamps = kept.sort(function (a, b) { return a.i - b.i; }).map(function (q) { return q.s; });
  };

  // il disegno (la sua base) finisce su un fiume?
  function onRiver(s, lines) {
    var q = M.footBox(s), x0 = q[0] + 3, x1 = q[2] - 3, y0 = s.y - (s.y - q[1]) * 0.7, y1 = q[3] + 2;
    return lines.some(function (line) {
      return line.some(function (p) { return p[0] > x0 - 4 && p[0] < x1 + 4 && p[1] > y0 - 4 && p[1] < y1 + 4; });
    });
  }
  // gli edifici si scostano dai fiumi (le città no: sul fiume ci nascono); chi non trova posto lì vicino sparisce
  M.clearRivers = function (w) {
    var lines = w.rivers.map(function (rv) { return M.curve(rv); });
    w.stamps = w.stamps.filter(function (s) {
      if (!BUILT[s.t] || s.t === "city" || s.t === "port" || !onRiver(s, lines)) return true;
      var x = s.x, y = s.y;
      for (var d = 10; d <= 90; d += 10) {
        for (var a = 0; a < 16; a++) {
          s.x = Math.round(x + Math.cos(a * Math.PI / 8) * d);
          s.y = Math.round(y + Math.sin(a * Math.PI / 8) * d);
          if (s.x > 40 && s.y > 50 && s.x < w.W - 40 && s.y < w.H - 30 && M.heightAt(w, s.x - 16, s.y) > M.SEA + 0.015 &&
            M.heightAt(w, s.x + 16, s.y) > M.SEA + 0.015 && M.heightAt(w, s.x, s.y + 6) > M.SEA + 0.015 && !onRiver(s, lines) &&
            !w.stamps.some(function (o) { return o !== s && BUILT[o.t] && covered(o, s) > 0.06; })) return true;
        }
      }
      return false;
    });
  };

  // ---------- quello che sta in mare ----------
  // barche di quattro tipi e i tre mostri: tutto il disegno in acqua, lontano dalle foci, dagli altri e dalla rosa dei venti
  M.seaLife = function (w, r, nature, built, big) {
    var mouths = M.mouths(w);
    function sea(x, y) { return M.heightAt(w, x, y) < M.SEA - 0.004; }
    function floats(s, pad) {
      var q = M.footBox(s, pad);
      if (q[0] < 25 || q[1] < 25 || q[2] > w.W - 25 || q[3] > w.H - 25 || (q[2] > w.W - 170 && q[3] > w.H - 170)) return false;
      for (var i = 0; i <= 4; i++) for (var j = 0; j <= 4; j++) if (!sea(q[0] + (q[2] - q[0]) * i / 4, q[1] + (q[3] - q[1]) * j / 4)) return false;
      return true;
    }
    // near: la distanza massima dalla terra (le barche dei pescatori stanno sotto costa)
    function launch(t, kind, pad, gap, near, size) {
      for (var i = 0; i < (near ? 2500 : 900); i++) {
        var s = { t: t, x: Math.round(40 + r() * (w.W - 80)), y: Math.round(40 + r() * (w.H - 80)), s: size, v: Math.floor(r() * 1000), k: kind };
        if (!floats(s, pad)) continue;
        if (near) {
          var close = false;
          for (var a = 0; a < 16 && !close; a++) close = !sea(s.x + Math.cos(a * Math.PI / 8) * near, s.y + Math.sin(a * Math.PI / 8) * near);
          if (!close) continue;
        }
        if (w.stamps.some(function (o) { return Math.hypot(o.x - s.x, o.y - s.y) < (o.t === "ship" || o.t === "serpent" || o.t === "seavolcano" ? gap : 60); })) continue;
        if (mouths.some(function (m) { return Math.hypot(m.at[0] - s.x, m.at[1] - s.y) < 60; })) continue;
        w.stamps.push(s);
        return true;
      }
      return false;
    }
    if (nature) {
      var beasts = ["snake", "kraken", "whale"].sort(function () { return r() - 0.5; });
      // di mostri marini ne basta uno o due; gli arcipelaghi ne hanno di più e più facilmente un vulcano in mare
      var isles = w.type === "archipelago";
      beasts.slice(0, isles ? 2 + (r() < 0.5 ? 1 : 0) : 1 + (r() < 0.5 ? 1 : 0)).forEach(function (kind) { launch("serpent", kind, 18, 210, 0, 1.1); });
      if (r() < (isles ? 0.6 : 0.2)) launch("seavolcano", undefined, 20, 210, 0, 1.1);
    }
    if (built) {
      launch("ship", "sail", 16, 190, 0, 1);
      if (r() < (big || 1) * 0.8) launch("ship", "galley", 14, 170, 0, 1);
      launch("ship", "fishing", 6, 130, 70, 0.85);
      if (r() < 0.6) launch("ship", "row", 2, 110, 45, 0.75);
    }
  };
})(window.TFS_MAP);
