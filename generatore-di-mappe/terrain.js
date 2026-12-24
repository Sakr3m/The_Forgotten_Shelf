/* Generatore di mappe: il terreno. Solo calcoli, niente disegno.
   Il mondo è una griglia di altezze (0..1) con celle di 4 unità; sopra SEA è terra, sotto è mare.
   Stesso seme = stessa mappa. Non genera nessun nome: li scrive solo il visitatore. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var CELL = 4;
  var SEA = 0.5;
  M.CELL = CELL;
  M.SEA = SEA;
  M.SHAPES = { wide: [1500, 1000], square: [1200, 1200], tall: [900, 1200] };

  function rng(seed) { // mulberry32
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  M.rng = rng;

  function noiseMaker(seed) {
    function hash(x, y) {
      var h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2246822519);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }
    function smooth(t) { return t * t * (3 - 2 * t); }
    function value(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
      var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    }
    return function fbm(x, y, oct) {
      var sum = 0, amp = 0.5, tot = 0;
      for (var i = 0; i < oct; i++) {
        sum += value(x, y) * amp;
        tot += amp;
        x = x * 2.03 + 11.7;
        y = y * 2.03 + 5.3;
        amp *= 0.52;
      }
      return sum / tot;
    };
  }

  // Centri delle masse di terra: [x, y, raggio] in frazioni del lato
  function blobs(type, r) {
    var out = [], i;
    function between(a, b) { return a + r() * (b - a); }
    if (type === "island") {
      out.push([between(0.44, 0.56), between(0.44, 0.56), 0.36]);
      for (i = 0; i < 3; i++) out.push([between(0.3, 0.7), between(0.3, 0.7), between(0.1, 0.19)]);
    } else if (type === "archipelago") {
      for (i = 0; i < 16; i++) out.push([between(0.1, 0.9), between(0.1, 0.9), between(0.07, 0.17)]);
    } else { // continente
      out.push([between(0.38, 0.62), between(0.38, 0.62), 0.42]);
      for (i = 0; i < 6; i++) out.push([between(0.18, 0.82), between(0.18, 0.82), between(0.14, 0.28)]);
    }
    return out;
  }

  // Penisola: la terra entra da un lato del riquadro (e continua fuori, dove non si vede), con il mare sugli altri tre.
  // Nei riquadri allungati entra da un lato corto, così ha spazio per allungarsi.
  function peninsula(W, H, r) {
    var side = W > H ? (r() < 0.5 ? 0 : 1) : H > W ? (r() < 0.5 ? 2 : 3) : Math.floor(r() * 4); // sinistra, destra, alto, basso
    var bend = (r() - 0.5) * 0.24, phase = r() * 6.28, neck = 0.2 + r() * 0.07, head = 0.33 + r() * 0.09, tip = 0.76 + r() * 0.08;
    // mezza larghezza lungo la penisola (0 = attacco, 1 = lato opposto): base larga, strozzatura, testa, punta
    var profile = [[0, 0.52], [0.14, 0.38], [0.32, neck], [0.56, head], [0.68, head * 0.82], [tip, 0.1]];
    function halfWidth(u) {
      for (var i = 1; i < profile.length; i++) {
        var a = profile[i - 1], b = profile[i];
        if (u <= b[0]) return a[1] + (b[1] - a[1]) * Math.max(0, u - a[0]) / (b[0] - a[0]);
      }
      return profile[profile.length - 1][1];
    }
    return {
      side: side,
      land: function (px, py) { // quanto è "dentro" la terra il punto, come per le masse tonde: 1 al centro, 0 al bordo
        var flat = side < 2;
        var len = flat ? W : H, cross = flat ? H : W;
        var u = (flat ? px : py) / len, v = (flat ? py : px) / cross;
        if (side === 1 || side === 3) u = 1 - u;
        var mid = 0.5 + bend * Math.sin(Math.max(0, u) * 3.4 + phase) * Math.min(1, Math.max(0, u) * 2);
        var half = halfWidth(u);
        var past = Math.max(0, u - tip) * len / cross;
        return 1 - Math.sqrt((v - mid) * (v - mid) + past * past) / half;
      }
    };
  }

  M.noiseMaker = noiseMaker;
  // gli insiemi di elementi: nessuno, solo naturali, solo artificiali, tutti
  M.CONTENTS = ["bare", "nature", "built", "full"];

  // le regole di Genera: mare, monti, boschi, paesi e clima, ognuna da -2 a 2 a mezzi passi: nove livelli (0 = come sempre)
  M.RULES = ["sea", "mount", "wood", "town", "clim"];
  M.rules = function (g) {
    var out = {};
    M.RULES.forEach(function (k) { out[k] = Math.max(-2, Math.min(2, Math.round(((g && +g[k]) || 0) * 2) / 2)); });
    return out;
  };
  var MORE = [0.2, 0.55, 1, 1.7, 2.7]; // quanto di più o di meno, ai passi interi
  function more(v) { // i mezzi passi stanno a metà strada
    var at = v + 2, low = Math.floor(at);
    return at === low ? MORE[low] : (MORE[low] + MORE[low + 1]) / 2;
  }

  M.generate = function (seed, shape, type, content, rules) {
    var gen = M.rules(rules);
    var W = M.SHAPES[shape][0], H = M.SHAPES[shape][1];
    var cols = W / CELL + 1, rows = H / CELL + 1;
    var h = new Float32Array(cols * rows);
    var fbm = noiseMaker(seed);
    var r = rng(seed ^ 0x9e3779b9);
    var pen = type === "peninsula" ? peninsula(W, H, r) : null;
    var bs = pen ? [] : blobs(type, r);
    var minSide = Math.min(W, H);
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var px = x * CELL, py = y * CELL;
        // si "stortano" le coordinate, così le coste non sembrano cerchi
        var wx = px + (fbm(px / 190, py / 190, 4) - 0.5) * 230;
        var wy = py + (fbm(px / 190 + 40, py / 190 + 40, 4) - 0.5) * 230;
        var best = pen ? Math.max(0, pen.land(wx, wy)) : 0;
        for (var i = 0; i < bs.length; i++) {
          var dx = (wx - bs[i][0] * W) / (bs[i][2] * minSide * (W > H ? W / H * 0.85 : 1));
          var dy = (wy - bs[i][1] * H) / (bs[i][2] * minSide * (H > W ? H / W * 0.85 : 1));
          var v = 1 - Math.sqrt(dx * dx + dy * dy);
          if (v > best) best = v;
        }
        var n = fbm(px / 95 + 7, py / 95 + 7, 5) - 0.5;
        var val = 0.33 - gen.sea * 0.038 + best * 0.5 + n * (type === "archipelago" ? 0.62 : 0.55);
        // il bordo del riquadro resta sempre mare (nella penisola tranne il lato da cui entra la terra)
        var side = pen ? pen.side : -1;
        var edge = Math.min(side === 0 ? Infinity : px, side === 1 ? Infinity : W - px,
          side === 2 ? Infinity : py, side === 3 ? Infinity : H - py) / (minSide * 0.09);
        if (edge < 1) val = val * edge + 0.3 * (1 - edge);
        h[y * cols + x] = Math.max(0, Math.min(1, val));
      }
    }
    var world = { gen: gen, seed: seed, shape: shape, type: type, W: W, H: H, cols: cols, rows: rows, h: h,
      content: "bare", stamps: [], rivers: [], roads: [], labels: [] };
    world.paint = M.bakeBiomes(world);
    if (content !== "bare") M.populate(world, content);
    return world;
  };

  // Riempie di elementi il terreno così com'è (anche se ritoccato a mano); i nomi scritti restano
  M.populate = function (w, content) {
    w.content = content;
    w.stamps = [];
    w.rivers = [];
    w.roads = [];
    decorate(w, noiseMaker(w.seed), rng(w.seed + 17));
  };

  // I biomi di ogni cella: 1 prato, 2 neve, 3 sabbia, 4 terra arida, 5 bosco. Li scrive "Genera" secondo il clima;
  // la terra disegnata a mano ha invece solo il bioma scelto
  M.bakeBiomes = function (w) {
    var gen = M.rules(w.gen), at = M.climate(w.seed, w.H, gen.clim, gen.wood), out = new Uint8Array(w.cols * w.rows);
    for (var i = 0; i < out.length; i++) {
      var z = at((i % w.cols) * CELL, Math.floor(i / w.cols) * CELL);
      out[i] = z.snow > 0.5 ? 2 : z.sand > 0.5 ? 3 : z.arid > 0.5 ? 4 : z.wood > 0.5 ? 5 : 1;
    }
    return out;
  };

  M.heightAt = function (w, px, py) {
    var x = Math.round(px / CELL), y = Math.round(py / CELL);
    if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return 0;
    return w.h[y * w.cols + x];
  };

  // Distanza (in celle) dal mare: serve per le montagne all'interno e per far scendere i fiumi fino alla costa
  function seaDistance(w) {
    var d = new Int32Array(w.cols * w.rows).fill(-1);
    var q = [], i;
    for (i = 0; i < d.length; i++) if (w.h[i] < SEA) { d[i] = 0; q.push(i); }
    for (var k = 0; k < q.length; k++) {
      var c = q[k], x = c % w.cols;
      var nb = [x > 0 ? c - 1 : -1, x < w.cols - 1 ? c + 1 : -1, c - w.cols, c + w.cols];
      for (i = 0; i < 4; i++) {
        var n = nb[i];
        if (n >= 0 && n < d.length && d[n] < 0) { d[n] = d[c] + 1; q.push(n); }
      }
    }
    return d;
  }

  function decorate(w, fbm, r) {
    var dist = seaDistance(w);
    var nature = w.content !== "built", built = w.content !== "nature"; // quali elementi vanno messi
    var gen = M.rules(w.gen), mount = more(gen.mount), wood = more(gen.wood), town = more(gen.town);
    var climate = M.climate(w.seed, w.H, gen.clim, gen.wood); // le zone di neve e deserto (biomes.js): niente boschi sulla sabbia, le dune stanno lì
    function cellDist(px, py) { return dist[Math.round(py / CELL) * w.cols + Math.round(px / CELL)]; }
    function free(px, py, gap) {
      for (var i = 0; i < w.stamps.length; i++) {
        var s = w.stamps[i];
        if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < gap * gap) return false;
      }
      return true;
    }
    function put(t, x, y, s) { w.stamps.push({ t: t, x: Math.round(x), y: Math.round(y), s: s, v: Math.floor(r() * 1000) }); }
    function scatter(t, tries, gap, test, size) {
      for (var i = 0; i < tries; i++) {
        var x = 20 + r() * (w.W - 40), y = 20 + r() * (w.H - 40);
        if (M.heightAt(w, x, y) < SEA + 0.015) continue;
        if (!test(x, y, cellDist(x, y)) || !free(x, y, gap)) continue;
        put(t, x, y, size());
      }
    }

    // insediamenti per primi (il resto si tiene alla larga): città vicino alle coste, poi castelli, villaggi, torri, rovine
    var coast = function (x, y, d) { return d >= 7 && d <= 16; };
    var inland = function (x, y, d) { return d >= 8; };
    function some(t, n, test, gap) {
      n = Math.max(gen.town > -2 ? 1 : 0, Math.round(n * town));
      gap /= Math.sqrt(Math.max(1, town));
      var before = w.stamps.length;
      for (var i = 0; i < 600 && w.stamps.length - before < n; i++) scatter(t, 1, gap, test, function () { return 1; });
    }
    if (built) {
      some("city", 4, coast, 190);
      some("castle", 2, inland, 160);
      some("village", 7, function (x, y, d) { return d >= 6; }, 95);
      some("tower", 2, coast, 120);
      some("ruins", 2, inland, 120);
      some("temple", 1, inland, 110);
      some("stones", 1, function (x, y, d) { return d >= 5; }, 100);
      some("belltower", 2, function (x, y, d) { return d >= 6; }, 80);
      some("camp", 2, inland, 80);
      // il faro guarda il mare aperto, non un laghetto
      some("lighthouse", 1, function (x, y, d) {
        var sea = 0;
        for (var a = 0; a < 8; a++) if (M.heightAt(w, x + Math.cos(a * Math.PI / 4) * 90, y + Math.sin(a * Math.PI / 4) * 90) < SEA) sea++;
        return d >= 1 && d <= 2 && sea >= 3;
      }, 70);
      // i mulini stanno nei campi accanto a un paese
      var homes = w.stamps.filter(function (s) { return s.t === "village" || s.t === "city"; });
      for (var m = 0, mills = 0; homes.length && m < 200 && mills < 2; m++) {
        var home = homes[Math.floor(r() * homes.length)], side = r() * 6.283, far = 70 + r() * 25;
        var mx = home.x + Math.cos(side) * far, my = home.y + Math.sin(side) * far * 0.7;
        if (mx < 40 || my < 40 || mx > w.W - 40 || my > w.H - 40 || M.heightAt(w, mx, my) < SEA + 0.015 || cellDist(mx, my) < 6 || !free(mx, my, 60) || climate(mx, my).sand > 0.3) continue;
        put("mill", mx, my, 1);
        mills++;
      }
    }

    // attorno a paesi ed edifici resta uno spiazzo: monti, colline e boschi non ci si accalcano sopra
    var HALO = { city: 80, castle: 65, village: 60, temple: 45, mill: 45, belltower: 42, tower: 36, ruins: 45, stones: 40, camp: 40, lighthouse: 36 };
    var built0 = w.stamps.slice();
    function clear(x, y, more) {
      // davanti (sotto) serve più spazio che dietro: quello che sta più in basso si disegna sopra
      return !built0.some(function (s) { return Math.hypot(x - s.x, (y - s.y) * (y > s.y ? 0.85 : 1.3)) < HALO[s.t] + more; });
    }

    if (nature) {
      // catene montuose: dove un rumore "a creste" è alto, lontano dalla costa
      scatter("mountain", Math.round(5200 * Math.max(0.4, mount)), 30, function (x, y, d) {
        return d >= 10 && clear(x, y, -10) && Math.abs(fbm(x / 260 + 90, y / 260 + 90, 3) - 0.5) < 0.035 * mount;
      }, function () { return 0.75 + r() * 0.55; });
      scatter("hill", Math.round(1400 * mount), 34, function (x, y, d) {
        var v = Math.abs(fbm(x / 260 + 90, y / 260 + 90, 3) - 0.5);
        return d >= 7 && clear(x, y, -14) && v >= 0.035 * mount + 0.005 && v < 0.035 * mount + 0.03;
      }, function () { return 0.8 + r() * 0.4; });
      scatter("forest", Math.round(4200 * wood), 27, function (x, y, d) {
        return d >= 3 && clear(x, y, -20) && fbm(x / 170 + 210, y / 170 + 210, 4) > 0.615 - gen.wood * 0.04 && climate(x, y).sand < 0.3;
      }, function () { return 0.8 + r() * 0.35; });
      // alberi sparsi, fuori dai boschi
      scatter("tree", Math.round(260 * wood), 40, function (x, y, d) {
        return d >= 3 && clear(x, y, -24) && climate(x, y).sand < 0.3;
      }, function () { return 0.8 + r() * 0.3; });
    }

    // fiumi: partono da una montagna lontana dal mare e scendono verso la distanza più piccola, serpeggiando
    var peaks = w.stamps.filter(function (s) { return s.t === "mountain" && cellDist(s.x, s.y) >= 14; });
    var wanted = w.type === "archipelago" ? 3 : 6;
    for (var k = 0; k < 40 && w.rivers.length < wanted && peaks.length; k++) {
      var p = peaks.splice(Math.floor(r() * peaks.length), 1)[0];
      if (w.rivers.some(function (rv) { return Math.hypot(rv[0][0] - p.x, rv[0][1] - p.y) < 150; })) continue;
      var x = Math.round(p.x / CELL), y = Math.round((p.y + 8) / CELL), path = [], steps = 0;
      while (steps++ < 400) {
        var here = dist[y * w.cols + x];
        path.push([x * CELL, y * CELL]);
        if (here === 0) break;
        var best = null, bestScore = 1e9;
        for (var dy = -1; dy <= 1; dy++) {
          for (var dx = -1; dx <= 1; dx++) {
            var nx = x + dx, ny = y + dy;
            if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= w.cols || ny >= w.rows || dist[ny * w.cols + nx] >= here) continue;
            var score = fbm(nx / 9 + k * 13, ny / 9, 2);
            if (score < bestScore) { bestScore = score; best = [nx, ny]; }
          }
        }
        if (!best) break;
        x = best[0];
        y = best[1];
      }
      if (path.length > 14) {
        var thin = path.filter(function (_, i) { return i % 4 === 0 || i === path.length - 1; });
        // un po' di serpeggio: senza, nei tratti dritti verso la costa sembrano righe
        w.rivers.push(thin.map(function (q, i) {
          if (!i || i === thin.length - 1) return q;
          var side = (i % 2 ? 1 : -1) * (3 + fbm(i * 1.7 + k, k * 3.1, 2) * 9);
          var a = thin[i - 1], b = thin[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [Math.round(q[0] - (b[1] - a[1]) / l * side), Math.round(q[1] + (b[0] - a[0]) / l * side)];
        }));
      }
    }

    // il fiume più lungo finisce in un delta
    var longest = w.rivers.slice().sort(function (a, b) { return b.length - a.length; })[0];
    if (longest) M.delta(w, longest).forEach(function (branch) { w.rivers.push(branch); });

    // porti: sulla riva, se possibile vicino a una città
    function shore(x, y) { var d = cellDist(x, y); return d >= 1 && d <= 2; }
    var cities = w.stamps.filter(function (s) { return s.t === "city"; });
    var ports = 0;
    for (var n = 0; built && n < 1500 && ports < 2; n++) {
      var near1 = n < 1000 && cities.length ? cities[n % cities.length] : null;
      var px = near1 ? near1.x + (r() - 0.5) * 240 : 40 + r() * (w.W - 80);
      var py = near1 ? near1.y + (r() - 0.5) * 240 : 40 + r() * (w.H - 80);
      if (px < 40 || py < 40 || px > w.W - 40 || py > w.H - 40) continue;
      if (M.heightAt(w, px, py) < SEA || !shore(px, py) || !free(px, py, 55)) continue;
      if (w.stamps.some(function (s) { return s.t === "port" && Math.hypot(s.x - px, s.y - py) < 250; })) continue;
      put("port", px, py, 1);
      ports++;
    }

    // una miniera tra le montagne e una grotta tra le alture: prendono il posto di un rilievo che non ha nulla davanti
    // il vulcano: più grande degli altri monti, dentro una catena e con la sua conca di cenere libera tutt'attorno
    if (nature) volcano();
    function volcano() {
      var best = null, score = 0, alone = r() < 0.5; // a volte in mezzo ai monti, a volte per conto suo
      for (var i = 0; i < 2500; i++) {
        var x = 100 + r() * (w.W - 200), y = 110 + r() * (w.H - 180);
        if (M.heightAt(w, x, y) < SEA || cellDist(x, y) < 15 || !clear(x, y, 35)) continue;
        if (w.rivers.some(function (rv) { return rv.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < 65; }); })) continue;
        var near = w.stamps.filter(function (s) { return s.t === "mountain" && Math.hypot(s.x - x, s.y - y) < 170; }).length;
        var mark = alone ? (near ? 0.5 : 1) + r() : Math.min(near, 12) + r();
        if (mark > score) { score = mark; best = [x, y]; }
      }
      if (!best) return;
      var room = { mountain: 1, hill: 1, forest: 1, tree: 1 };
      w.stamps = w.stamps.filter(function (s) {
        var dx = s.x - best[0], dy = s.y - best[1];
        // davanti (sotto) serve più spazio: quello che sta più in basso si disegna sopra
        return !room[s.t] || Math.hypot(dx / 72, dy / (dy > 0 ? 82 : 46)) >= 1;
      });
      put("volcano", best[0], best[1], 1.55);
    }

    function carve(t, from) {
      var list = w.stamps.filter(function (s) {
        return from.indexOf(s.t) >= 0 && cellDist(s.x, s.y) >= 6 &&
          !w.stamps.some(function (o) { return o.t === "volcano" && Math.hypot(o.x - s.x, o.y - s.y) < 120; }) &&
          !w.stamps.some(function (o) { return o !== s && o.y > s.y && o.y - s.y < 34 && Math.abs(o.x - s.x) < 36; }) &&
          !w.rivers.some(function (rv) { return Math.hypot(rv[0][0] - s.x, rv[0][1] - s.y) < 60; });
      });
      if (!list.length) return;
      var s = list[Math.floor(r() * list.length)];
      s.t = t;
      s.s = 1;
    }
    if (built) {
      if (nature) carve("mine", ["mountain"]); // la miniera si scava in una montagna; senza montagne sta da sola nell'entroterra
      else scatter("mine", 300, 120, function (x, y, d) { return d >= 8 && !w.stamps.some(function (o) { return o.t === "mine"; }); }, function () { return 1; });
    }
    if (nature) {
      carve("cave", ["hill", "mountain"]);
    }

    // paludi: a macchie lungo il tratto basso di un paio di fiumi
    (nature ? w.rivers.slice(0, 2) : []).forEach(function (rv) {
      var mid = rv[Math.floor(rv.length * 0.7)], made = 0;
      for (var i = 0; i < 120 && made < 4; i++) {
        var x = mid[0] + (r() - 0.5) * 150, y = mid[1] + (r() - 0.5) * 110;
        if (M.heightAt(w, x, y) < SEA + 0.015 || !free(x, y, 34)) continue;
        put("swamp", x, y, 0.85 + r() * 0.3);
        made++;
      }
    });

    // dune: nel deserto, in una zona rimasta vuota
    if (nature) {
      for (var tryD = 0; tryD < 900; tryD++) {
        var cx = 60 + r() * (w.W - 120), cy = 60 + r() * (w.H - 120);
        if (M.heightAt(w, cx, cy) < SEA || cellDist(cx, cy) < 4 || climate(cx, cy).sand < 0.8 || !free(cx, cy, 45)) continue;
        for (var j2 = 0, made2 = 0; j2 < 90 && made2 < 9; j2++) {
          var dx2 = cx + (r() - 0.5) * 230, dy2 = cy + (r() - 0.5) * 150;
          if (M.heightAt(w, dx2, dy2) < SEA + 0.015 || !free(dx2, dy2, 34)) continue;
          put("dunes", dx2, dy2, 0.85 + r() * 0.35);
          made2++;
        }
        break;
      }
    }

    // mostri marini: uno o due, in mare aperto, lontani dalle coste e dalla rosa dei venti
    function atSea(t, n, size) {
      for (var m2 = 0, found = 0; m2 < 900 && found < n; m2++) {
        var sx = 70 + r() * (w.W - 140), sy = 70 + r() * (w.H - 140);
        if (sx > w.W - 190 && sy > w.H - 190) continue;
        var open = free(sx, sy, 220);
        for (var a2 = 0; a2 < 8 && open; a2++) open = M.heightAt(w, sx + Math.cos(a2 * Math.PI / 4) * 65, sy + Math.sin(a2 * Math.PI / 4) * 65) < SEA;
        if (!open || M.heightAt(w, sx, sy) >= SEA) continue;
        put(t, sx, sy, size);
        found++;
      }
    }
    if (nature) atSea("serpent", 1 + (r() < 0.5 ? 1 : 0), 1.1);
    if (nature && r() < 0.6) atSea("seavolcano", 1, 1.1);
    if (built) atSea("ship", 1 + (r() < 0.5 ? 1 : 0), 1);

    // strade tra i luoghi e ponti dove scavalcano un fiume (roadnet.js)
    M.roadNetwork(w, dist);
    M.roadBridges(w, put);

    // fiumi e strade restano in vista: si sgombera ciò che li coprirebbe (non gli insediamenti)
    dress(w, climate, r);

    var room = { mountain: 24, hill: 18, forest: 17, swamp: 18, dunes: 22 };
    var paths = w.rivers.concat(w.roads);
    w.stamps = w.stamps.filter(function (s) {
      return !room[s.t] || !paths.some(function (p) {
        for (var i = 1; i < p.length; i++) {
          if (segDist(s.x, s.y - 10, p[i - 1], p[i]) < room[s.t] * s.s) return true;
        }
        return false;
      });
    });
  }

  // la variante di monti, colline, boschi e vulcani secondo il clima del punto in cui stanno
  function dress(w, climate, r) {
    w.stamps.forEach(function (s) {
      var z = climate(s.x, s.y), cold = z.snow > 0.5, dry = z.sand > 0.5 || z.arid > 0.5;
      if (s.t === "mountain" || s.t === "hill") s.k = cold ? (s.v % 3 ? "snow" : s.t === "mountain" ? "cap" : "snow") : dry ? "arid" : z.snow < 0.2 && z.sand < 0.2 && z.arid < 0.2 ? "green" : undefined;
      else if (s.t === "forest") s.k = cold ? "snow" : s.v % 3 ? "broad" : "pine";
      else if (s.t === "tree") s.k = cold ? "pine" : z.sand > 0.5 ? "palm" : s.v % 2 ? "pine" : "broad";
      else if (s.t === "volcano") s.k = r() < 0.65 ? "active" : "dormant";
    });
  }

  M.segDist = segDist;
  function segDist(x, y, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    var k = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
    return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k);
  }
})(window.TFS_MAP);
