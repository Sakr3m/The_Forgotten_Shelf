/* Generatore di mappe: fiumi e strade tracciati a mano. La mano trema e va a scatti: il tratto si ammorbidisce mentre si disegna
   e, quando si lascia, si aggancia a quello che ha vicino (il mare, un altro fiume, una città, un'altra strada). */

(function (M) {
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function wet(w, p) { return M.heightAt(w, p[0], p[1]) < M.SEA; }
  function length(pts) {
    var l = 0;
    for (var i = 1; i < pts.length; i++) l += dist(pts[i - 1], pts[i]);
    return l;
  }

  // punti a distanza regolare lungo il tratto; il primo e l'ultimo restano
  function resample(pts, step) {
    var out = [pts[0]], left = step;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], l = dist(a, b), at = left;
      while (at <= l) {
        out.push([a[0] + (b[0] - a[0]) * at / l, a[1] + (b[1] - a[1]) * at / l]);
        at += step;
      }
      left = at - l;
    }
    var end = pts[pts.length - 1];
    if (out.length > 1 && dist(out[out.length - 1], end) < step / 2) out.pop();
    out.push(end);
    return out;
  }

  // toglie il tremolio: ogni punto si avvicina alla media dei due vicini
  function calm(pts) {
    var p = resample(pts, 8);
    for (var n = 0; n < 4; n++) {
      p = p.map(function (q, i) {
        if (!i || i === p.length - 1) return q;
        return [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4];
      });
    }
    return p;
  }

  function round(pts) { return pts.map(function (q) { return [Math.round(q[0]), Math.round(q[1])]; }); }

  function nearest(p, list, max) {
    var best = null;
    list.forEach(function (q) {
      var d = dist(p, q);
      if (d < max) { max = d; best = q; }
    });
    return best;
  }

  // il fiume finisce in mare: se ci è andato oltre si accorcia, se si è fermato a un passo ci arriva
  function toSea(w, pts) {
    var i = pts.length - 1;
    while (i > 0 && wet(w, pts[i])) i--;
    if (i < pts.length - 1) return pts.slice(0, i + 2);
    var end = pts[i];
    for (var r = 5; r <= 30; r += 5) {
      for (var a = 0; a < 16; a++) {
        var q = [end[0] + Math.cos(a * Math.PI / 8) * r, end[1] + Math.sin(a * Math.PI / 8) * r];
        if (wet(w, q)) return pts.concat([q]);
      }
    }
    return null;
  }

  // il tratto mentre si disegna
  M.livePath = function (raw) { return raw.length < 2 ? [] : round(resample(calm(raw), 22)); };

  // il tratto quando si lascia; `own` è quello provvisorio già nella mappa. Troppo corto (un clic): niente
  M.finishPath = function (w, raw, type, own) {
    if (raw.length < 2 || length(raw) < 15) return [];
    var pts = resample(calm(raw), 22);
    if (type === "river") {
      // disegnato dal mare verso l'interno: si gira, perché il fiume si allarga scendendo
      if (wet(w, pts[0]) && !wet(w, pts[pts.length - 1])) pts.reverse();
      // un po' di serpeggio, lo stesso a ogni ridisegno
      var r = M.rng(Math.round(pts[0][0] * 31 + pts[0][1]));
      pts = pts.map(function (q, i) {
        if (!i || i === pts.length - 1) return q;
        var a = pts[i - 1], b = pts[i + 1], l = dist(a, b) || 1, side = (i % 2 ? 1 : -1) * (1 + r() * 3);
        return [q[0] - (b[1] - a[1]) / l * side, q[1] + (b[0] - a[0]) / l * side];
      });
      var sea = toSea(w, pts);
      if (sea) pts = sea;
      else { // oppure confluisce nel fiume a fianco
        var others = [].concat.apply([], w.rivers.filter(function (p) { return p !== own; }));
        var join = nearest(pts[pts.length - 1], others, 20);
        if (join) pts.push(join.slice());
      }
    } else if (type === "road") {
      var towns = w.stamps.filter(function (s) { return ["city", "castle", "village", "port"].indexOf(s.t) >= 0; })
        .map(function (s) { return [s.x, s.y]; });
      var roads = [].concat.apply([], w.roads.filter(function (p) { return p !== own && !M.barrierOf(p); }));
      [0, pts.length - 1].forEach(function (i) {
        var hook = nearest(pts[i], towns, 30) || nearest(pts[i], roads, 20);
        if (hook) pts[i] = hook.slice();
      });
    }
    return round(pts);
  };
})(window.TFS_MAP);
