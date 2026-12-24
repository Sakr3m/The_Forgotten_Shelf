/* Generatore di mappe: le zone della terra nella tipologia "A colori". Prato verde chiaro, boschi verde scuro,
   neve a nord, sabbia a sud, terra arida marrone ai margini del deserto. Dipendono solo dal seme della mappa;
   in più gli elementi messi a mano tingono il terreno sotto di sé (un bosco scurisce il prato, le dune portano sabbia). */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var STEP = 8; // un punto di colore ogni 8 unità: ingrandito, le sfumature restano morbide
  var MEADOW = [169, 191, 120], WOOD = [104, 137, 78], ARID = [172, 133, 90], SAND = [228, 207, 148], SNOW = [244, 246, 243];

  function ramp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // per un punto della mappa, quanto è innevato, desertico, arido e boscoso (0..1)
  var last = null;
  M.climate = function (seed, H) {
    if (last && last.seed === seed && last.H === H) return last.at;
    var fbm = M.noiseMaker(seed);
    function at(x, y) {
      var u = y / H + (fbm(x / 210 + 300, y / 210 + 300, 4) - 0.5) * 0.35;
      return {
        snow: ramp((0.28 - u) / 0.08),
        sand: ramp((u - 0.71) / 0.08),
        arid: ramp((fbm(x / 200 + 500, y / 200 + 500, 4) - 0.54) / 0.06) * ramp((u - 0.42) / 0.14),
        wood: ramp((fbm(x / 170 + 210, y / 170 + 210, 4) - 0.56) / 0.06) // lo stesso disegno con cui nascono le foreste
      };
    }
    last = { seed: seed, H: H, at: at };
    return at;
  };

  var base = null;
  function ground(w) {
    if (base && base.seed === w.seed && base.W === w.W && base.H === w.H) return base.canvas;
    var cv = document.createElement("canvas");
    cv.width = Math.ceil(w.W / STEP) + 1;
    cv.height = Math.ceil(w.H / STEP) + 1;
    var g = cv.getContext("2d"), img = g.createImageData(cv.width, cv.height), at = M.climate(w.seed, w.H);
    for (var y = 0, i = 0; y < cv.height; y++) {
      for (var x = 0; x < cv.width; x++, i += 4) {
        var z = at(x * STEP, y * STEP), col = MEADOW;
        [[WOOD, z.wood], [ARID, z.arid], [SAND, z.sand], [SNOW, z.snow]].forEach(function (l) {
          var k = l[1];
          if (k) col = [col[0] + (l[0][0] - col[0]) * k, col[1] + (l[0][1] - col[1]) * k, col[2] + (l[0][2] - col[2]) * k];
        });
        img.data[i] = col[0];
        img.data[i + 1] = col[1];
        img.data[i + 2] = col[2];
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    base = { seed: w.seed, W: w.W, H: w.H, canvas: cv };
    return cv;
  }

  // macchia tonda e sfumata di un colore
  var spots = {};
  function spot(col) {
    var key = col.join(",");
    if (spots[key]) return spots[key];
    var cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    var g = cv.getContext("2d"), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(" + key + ",0.85)");
    grad.addColorStop(0.5, "rgba(" + key + ",0.6)");
    grad.addColorStop(1, "rgba(" + key + ",0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    spots[key] = cv;
    return cv;
  }

  // cosa tinge il terreno sotto di sé: [colore, raggio]
  var UNDER = { forest: [WOOD, 34], tree: [WOOD, 20], dunes: [SAND, 40], volcano: [ARID, 60] };

  M.drawBiomes = function (g, w, land) {
    var cv = ground(w);
    g.save();
    g.clip(land, "evenodd");
    g.imageSmoothingEnabled = true;
    g.drawImage(cv, -STEP / 2, -STEP / 2, cv.width * STEP, cv.height * STEP);
    w.stamps.forEach(function (s) {
      var u = UNDER[s.t];
      if (!u) return;
      var r = u[1] * s.s;
      g.drawImage(spot(u[0]), s.x - r, s.y - 8 - r, r * 2, r * 2);
    });
    g.restore();
  };
})(window.TFS_MAP);
