/* Generatore di mappe: ciò che sta sopra il terreno nella tipologia "A colori": fiumi, campi, strade, montagne,
   alberi e paesi, disegnati con luce e ombra (luce da nord ovest, come il terreno in painted.js). */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var P = { ink: "#3a2413", fill: "#ead9b4", shade: "#a98a5f", leaf: "#3f5c2a", roof: "#a8492f", river: "#3f7188",
    road: "#6b4522", text: "#24140a", halo: "rgba(240,226,190,0.92)", grain: "", compass: "#d8bc78", noFrame: true };

  function path(g, pts) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  }
  function fill(g, pts, color) {
    path(g, pts);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function stroke(g, pts, color, width) {
    path(g, pts);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function shadow(g, x, y, rx, ry, a) {
    g.fillStyle = "rgba(25,18,6," + a + ")";
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  // linea frastagliata tra due punti
  function jag(r, a, b, depth, amp) {
    if (!depth) return [a, b];
    var m = [(a[0] + b[0]) / 2 + (r() - 0.5) * amp, (a[1] + b[1]) / 2 + (r() - 0.5) * amp];
    return jag(r, a, m, depth - 1, amp * 0.55).concat(jag(r, m, b, depth - 1, amp * 0.55).slice(1));
  }

  // i colori di un monte: [luce, mezza luce, ombra, ombra in basso]
  var ROCK = {
    cap: ["rgba(196,170,138,1)", "rgba(150,122,96,0.95)", "rgba(98,74,56,1)", "rgba(84,66,50,0.95)"],
    plain: ["rgba(214,178,128,1)", "rgba(166,126,83,0.95)", "rgba(112,76,49,1)", "rgba(92,66,42,0.95)"],
    snow: ["rgba(232,236,240,1)", "rgba(196,203,210,0.95)", "rgba(132,146,162,1)", "rgba(120,134,150,0.95)"],
    arid: ["rgba(226,160,96,1)", "rgba(188,116,64,0.95)", "rgba(136,70,40,1)", "rgba(116,62,36,0.95)"]
  };
  function mountain(g, v, snow, kind) {
    var tone = ROCK[kind] || ROCK.plain;
    var r = M.rng(v * 31 + 7);
    var top = [(r() - 0.5) * 12, -38 - r() * 16], L = [-25 - r() * 10, 2], R = [25 + r() * 11, 3];
    // la sagoma: massiccio, guglia alta e stretta, dorsale larga e bassa, spianata (la mesa delle terre aride), gemelle
    var shape = v % 5, rough = 11, flat = null;
    if (shape === 1) { top[1] -= 9; L[0] *= 0.72; R[0] *= 0.72; rough = 13; }
    if (shape === 2) { top[1] += 13; L[0] *= 1.3; R[0] *= 1.3; rough = 8; }
    if (shape === 3 && kind === "arid") { top[1] += 14; flat = [top[0] + 13, top[1] + 1]; top[0] -= 9; rough = 5; }
    var left = jag(r, L, top, 3, rough), right = flat ? [top].concat(jag(r, flat, R, 3, rough)) : jag(r, top, R, 3, rough);
    var spine = jag(r, top, [top[0] + 3 + r() * 9, 4], 3, 12);
    function fade(a, b) {
      var grad = g.createLinearGradient(0, top[1], 0, 5);
      grad.addColorStop(0, a);
      grad.addColorStop(0.6, b);
      grad.addColorStop(1, b.replace(/[\d.]+\)$/, "0)"));
      return grad;
    }
    shadow(g, 14, 2, 26, 6, 0.22);
    fill(g, left.concat(spine.slice(1)), fade(tone[0], tone[1]));
    fill(g, spine.concat(right.slice().reverse()), fade(tone[2], tone[3]));
    // canaloni
    for (var i = 1; i < 6; i++) {
      var a = right[Math.floor(i * (right.length - 1) / 7)], s = spine[Math.min(spine.length - 1, i + 1)];
      stroke(g, jag(r, a, [a[0] - 2 + r() * 5, a[1] + 8 + r() * 12], 2, 5), "rgba(62,38,22,0.55)", 1.1);
      var b = left[Math.floor(i * (left.length - 1) / 6)];
      stroke(g, jag(r, b, [b[0] + 3 + r() * 5, b[1] + 7 + r() * 9], 2, 5), "rgba(92,60,34,0.45)", 0.9);
      stroke(g, jag(r, s, [s[0] - 6 - r() * 8, s[1] + 5 + r() * 8], 2, 4), "rgba(245,222,176,0.55)", 0.8);
    }
    // innevata: la cupola bianca; normale e arida: senza neve (senza variante, come decide il clima)
    if (kind === "snow" || kind === "cap" || (!kind && (snow > 0.35 || top[1] < -47))) {
      var drop = kind === "snow" || (!kind && snow > 0.35) ? 0.66 : 0.3;
      var li = Math.round((left.length - 1) * (1 - drop)), ri = Math.round((right.length - 1) * drop), si = Math.round((spine.length - 1) * drop * 0.9);
      var edgeL = jag(r, left[li], spine[si], 3, 9), edgeR = jag(r, spine[si], right[ri], 3, 9);
      fill(g, left.slice(li).concat(spine.slice(1, si + 1), edgeL.slice().reverse().slice(1)), "#f6f5ef");
      fill(g, right.slice(0, ri + 1).concat(edgeR.slice().reverse().slice(1), spine.slice(1, si).reverse()), "#b8c1c8");
    }
    stroke(g, left.slice(2).concat(right.slice(1, -2)), "rgba(52,32,18,0.8)", 1);
    stroke(g, spine.slice(0, -2), "rgba(52,32,18,0.6)", 0.9);
  }

  var MOUND = {
    plain: ["rgba(202,192,110,0.8)", "rgba(128,128,62,0.6)", "rgba(80,84,38,0)"],
    snow: ["rgba(250,251,250,0.95)", "rgba(178,190,202,0.8)", "rgba(150,164,180,0)"],
    arid: ["rgba(222,164,98,0.9)", "rgba(160,100,54,0.75)", "rgba(130,80,42,0)"],
    icon: ["#cac06e", "#9a9a4e", "#6c7236"]
  };
  function hill(g, v, snow, kind) {
    var tone = MOUND[kind] || MOUND.plain;
    var w = 16 + (v % 7), h = 9 + (v % 5);
    shadow(g, 6, 1, w * 0.9, 4, 0.2);
    var grad = g.createLinearGradient(-w, -h, w * 0.7, 3);
    grad.addColorStop(0, tone[0]);
    grad.addColorStop(0.55, tone[1]);
    grad.addColorStop(1, tone[2]);
    g.beginPath();
    g.moveTo(-w, 2);
    g.quadraticCurveTo(-w * 0.5, -h, 0, -h);
    g.quadraticCurveTo(w * 0.55, -h, w, 2);
    g.fillStyle = grad;
    g.fill();
    stroke(g, [[w * 0.2, -h * 0.75], [w * 0.45, -h * 0.35], [w * 0.5, 0]], "rgba(70,50,26,0.45)", 0.9);
  }

  var fall = false; // d'autunno le chiome hanno i loro colori
  var FALL = [["#5a2a10", "#c0661c", "#e0a52e"], ["#5e3a10", "#a8821f", "#e6c24a"]];
  function leafTree(g, x, y, s, pine, snow) {
    shadow(g, x + 3 * s, y, 5 * s, 2 * s, 0.3);
    var tone = fall && snow <= 0.5 ? FALL[Math.abs(Math.round(x * 7 + y * 3 + s * 40)) % 2] : null;
    var dark = snow > 0.5 ? "#4d6055" : tone ? tone[0] : "#1f3516", lit = snow > 0.5 ? "#c9d6cf" : tone ? tone[2] : "#7f9c3e";
    if (pine) {
      fill(g, [[x - 5 * s, y - 1], [x, y - 15 * s], [x + 5 * s, y - 1]], dark);
      fill(g, [[x - 5 * s, y - 1], [x, y - 15 * s], [x - 0.5 * s, y - 2]], snow > 0.5 ? lit : tone ? tone[1] : "#51732c");
      return;
    }
    g.fillStyle = dark;
    g.beginPath();
    g.arc(x, y - 6 * s, 5.2 * s, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = snow > 0.5 ? lit : tone ? tone[1] : "#4a6b28";
    g.beginPath();
    g.arc(x - 1.2 * s, y - 7.2 * s, 3.6 * s, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = lit;
    g.beginPath();
    g.arc(x - 2 * s, y - 8.4 * s, 1.6 * s, 0, Math.PI * 2);
    g.fill();
  }
  function palm(g, x, y, s) {
    shadow(g, x + 6 * s, y, 7 * s, 2 * s, 0.3);
    stroke(g, [[x, y], [x + 1.5 * s, y - 7 * s], [x + 1 * s, y - 14 * s]], "#7a5230", 2 * s);
    [[-9, 3], [-7, -4], [0, -7], [7, -4], [9, 3]].forEach(function (p, i) {
      var cx = x + 1 * s, cy = y - 14 * s;
      g.beginPath();
      g.moveTo(cx, cy);
      g.quadraticCurveTo(cx + p[0] * 0.5 * s, cy + (p[1] - 5) * s, cx + p[0] * s, cy + p[1] * s);
      g.quadraticCurveTo(cx + p[0] * 0.5 * s, cy + (p[1] - 1) * s, cx, cy);
      g.fillStyle = fall ? (i % 2 ? "#c98a22" : "#8a4a16") : i % 2 ? "#6f8f2c" : "#3f6422";
      g.fill();
    });
  }
  function forest(g, v, snow, kind) {
    var r = M.rng(v + 3), list = [];
    if (kind === "snow") snow = 1;
    else if (kind) snow = 0;
    var pine = kind ? kind !== "broad" : v % 3 === 0 || snow > 0.5;
    for (var i = 0; i < 9; i++) list.push([(r() - 0.5) * 30, (r() - 0.5) * 18, 0.65 + r() * 0.35]);
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (t) { leafTree(g, t[0], t[1], t[2], pine, snow); });
  }

  // una casetta vista di tre quarti: muro in luce, fianco in ombra, tetto a due falde
  function house(g, x, y, w, h, roof) {
    var d = w * 0.45;
    shadow(g, x + w * 0.45, y + 0.5, w * 0.75, h * 0.3, 0.32);
    fill(g, [[x - w / 2, y], [x + w / 2 - d, y], [x + w / 2 - d, y - h], [x - w / 2, y - h]], "#efdfbb");
    fill(g, [[x + w / 2 - d, y], [x + w / 2, y - h * 0.3], [x + w / 2, y - h * 1.2], [x + w / 2 - d, y - h]], "#a98a62");
    var peak = [x - w / 2 + (w - d) / 2, y - h * 1.75];
    fill(g, [[x - w / 2 - 0.8, y - h], peak, [x + w / 2 - d + 0.6, y - h]], "#d9c398");
    fill(g, [peak, [peak[0] + d, peak[1] - h * 0.25], [x + w / 2 + 0.8, y - h * 1.2], [x + w / 2 - d + 0.6, y - h]], roof);
    stroke(g, [[x - w / 2 - 1, y - h], peak, [peak[0] + d, peak[1] - h * 0.25]], roof, 1.3);
    stroke(g, [[x - w / 2, y - h], [x - w / 2, y], [x + w / 2 - d, y], [x + w / 2, y - h * 0.3]], "rgba(58,36,19,0.7)", 0.6);
  }
  function keep(g, x, y, w, h, roof) {
    shadow(g, x + w * 0.6, y, w, w * 0.3, 0.32);
    var grad = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    grad.addColorStop(0, "#f1e3c2");
    grad.addColorStop(1, "#8f724e");
    fill(g, [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], grad);
    fill(g, [[x - w / 2 - 1.5, y - h], [x, y - h - w * 1.15], [x, y - h]], "#c96a45");
    fill(g, [[x, y - h - w * 1.15], [x + w / 2 + 1.5, y - h], [x, y - h]], roof);
    stroke(g, [[x - w / 2, y - h], [x - w / 2, y], [x + w / 2, y], [x + w / 2, y - h]], "rgba(58,36,19,0.75)", 0.6);
    fill(g, [[x - 1, y - h * 0.65], [x + 1, y - h * 0.65], [x + 1, y - h * 0.4], [x - 1, y - h * 0.4]], "#3a2413");
  }
  var ROOFS = ["#a8492f", "#94402b", "#b86a3a", "#7d4a33"];
  function village(g, v) {
    var r = M.rng(v + 11), list = [];
    var plan = v % 3; // 0 sparso, 1 lungo una via, 2 attorno alla piazza con la chiesa
    for (var i = 0; i < 7; i++) {
      var x = (r() - 0.5) * 36, y = (r() - 0.5) * 18;
      if (plan === 1) { x = (i - 3) * 8 + (r() - 0.5) * 3; y = (i % 2 ? 7 : -5) + (i - 3) * 1.2; }
      if (plan === 2) { x = Math.cos(i * 0.9 + 0.3) * 21; y = Math.sin(i * 0.9 + 0.3) * 12; }
      list.push([x, y, 7 + r() * 4, r()]);
    }
    if (plan === 2) list.push([0, 1, 0, -1]);
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (h) {
      if (h[3] < 0) keep(g, h[0], h[1], 7, 19, "#7c2f22");
      else house(g, h[0], h[1], h[2], h[2] * 0.55, ROOFS[Math.floor(h[3] * 4)]);
    });
  }
  function walls(g, rx, ry, front) {
    var from = front ? 0 : Math.PI, n = 14, pts = [];
    for (var i = 0; i <= n; i++) pts.push([Math.cos(from + Math.PI * i / n) * rx, Math.sin(from + Math.PI * i / n) * ry]);
    fill(g, pts.concat(pts.slice().reverse().map(function (p) { return [p[0], p[1] - 6]; })), front ? "#c9b189" : "#a88f68");
    stroke(g, pts.map(function (p) { return [p[0], p[1] - 6]; }), "#f1e3c2", 2);
    stroke(g, pts, "rgba(58,36,19,0.8)", 0.8);
    for (i = front ? 1 : 2; i < n; i += front ? 4 : 5) keep(g, pts[i][0], pts[i][1] + 1, 5, 11, "#8b3a27");
  }
  function city(g, v) {
    var r = M.rng(v + 23), list = [];
    shadow(g, 8, 6, 42, 20, 0.22);
    g.fillStyle = "#c2a878";
    g.beginPath();
    g.ellipse(0, 0, 36, 20, 0, 0, Math.PI * 2);
    g.fill();
    walls(g, 36, 20, false);
    for (var i = 0; i < 26; i++) {
      var a = r() * 6.283, d = Math.sqrt(r());
      list.push([Math.cos(a) * d * 28, Math.sin(a) * d * 14, 6 + r() * 4, r()]);
    }
    list.push([0, -1, 0, -1]);
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (h) {
      if (h[3] < 0) keep(g, 0, -1, 11, 24, "#7c2f22");
      else house(g, h[0], h[1], h[2], h[2] * 0.6, ROOFS[Math.floor(h[3] * 4)]);
    });
    walls(g, 36, 20, true);
    fill(g, [[-4, 20], [-4, 14], [0, 11], [4, 14], [4, 20]], "#3a2413");
  }
  function castle(g) {
    shadow(g, 10, 4, 30, 11, 0.28);
    keep(g, -17, -8, 8, 20, "#7c2f22");
    keep(g, 17, -8, 8, 20, "#7c2f22");
    fill(g, [[-18, 3], [-18, -13], [18, -13], [18, 3]], "#d8c29a");
    for (var x = -18; x < 18; x += 6) fill(g, [[x, -13], [x, -17], [x + 3.5, -17], [x + 3.5, -13]], "#e9d9b3");
    keep(g, 0, -8, 12, 24, "#8b3a27");
    keep(g, -19, 5, 10, 22, "#a8492f");
    keep(g, 19, 5, 10, 22, "#a8492f");
    fill(g, [[-4, 3], [-4, -4], [0, -7], [4, -4], [4, 3]], "#3a2413");
    stroke(g, [[-18, 3], [18, 3]], "rgba(58,36,19,0.8)", 0.8);
  }

  // campi coltivati attorno ai paesi
  function fieldSpots(w, s) {
    var r = M.rng(s.v + 101), out = [];
    var reach = (s.t === "city" ? 70 : 42) * s.s;
    for (var i = 0; i < (s.t === "city" ? 26 : 12); i++) {
      var a = r() * 6.283, d = reach * (0.55 + r() * 0.6), x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d * 0.65;
      var fw = 9 + r() * 10, fh = 6 + r() * 7, turn = (r() - 0.5) * 0.7, tint = Math.floor(r() * 4);
      if (M.heightAt(w, x - fw, y) < M.SEA + 0.02 || M.heightAt(w, x + fw, y) < M.SEA + 0.02 || M.heightAt(w, x, y + fh) < M.SEA + 0.02) continue;
      out.push({ x: x, y: y, w: fw, h: fh, turn: turn, tint: tint });
    }
    return out;
  }
  function fields(g, w, s) {
    var tints = ["rgba(206,178,92,", "rgba(150,160,66,", "rgba(176,140,82,", "rgba(190,190,110,"];
    fieldSpots(w, s).forEach(function (q) {
      var fw = q.w, fh = q.h, tint = tints[q.tint];
      g.save();
      g.translate(q.x, q.y);
      g.rotate(q.turn);
      g.fillStyle = tint + "0.75)";
      g.fillRect(-fw / 2, -fh / 2, fw, fh);
      g.strokeStyle = "rgba(70,55,20,0.55)";
      g.lineWidth = 0.7;
      g.strokeRect(-fw / 2, -fh / 2, fw, fh);
      for (var k = -fh / 2 + 2; k < fh / 2; k += 2.2) stroke(g, [[-fw / 2, k], [fw / 2, k]], "rgba(90,70,25,0.28)", 0.6);
      g.restore();
    });
  }

  function river(g, pts) {
    function run(color, extra, grow) {
      g.strokeStyle = color;
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], last = i === pts.length - 2;
        g.beginPath();
        if (i === 0) g.moveTo(b[0], b[1]);
        else g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        g.quadraticCurveTo(b[0], b[1], last ? d[0] : (b[0] + d[0]) / 2, last ? d[1] : (b[1] + d[1]) / 2);
        g.lineWidth = (extra + grow * (i / pts.length)) * M.widthOf(pts);
        g.stroke();
      }
    }
    run("rgba(40,44,22,0.55)", 3.4, 6.2);
    run("#3f7690", 1.6, 4.8);
    run("rgba(176,214,214,0.55)", 0.5, 1.4);
  }

  // il fiume si cancella a poco a poco prima della riva: sotto resta l'acqua dell'estuario, dipinta come il mare
  function melt(g, m) {
    var x = m.at[0], y = m.at[1], dx = m.dir[0], dy = m.dir[1], back = 14 + m.width * 2, side = m.width + 6, far = 60;
    var grad = g.createLinearGradient(x - dx * back, y - dy * back, x, y);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.6)");
    grad.addColorStop(1, "rgba(0,0,0,1)");
    g.save();
    g.globalCompositeOperation = "destination-out";
    fill(g, [[x - dx * back - dy * side, y - dy * back + dx * side], [x + dx * far - dy * side, y + dy * far + dx * side],
      [x + dx * far + dy * side, y + dy * far - dx * side], [x - dx * back + dy * side, y - dy * back - dx * side]], grad);
    g.restore();
  }

  function oval(g, x, y, rx, ry, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  // pilastro o masso in luce da sinistra
  function pillar(g, x, y, w, h) {
    shadow(g, x + w, y, w * 1.3, w * 0.5, 0.3);
    var grad = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    grad.addColorStop(0, "#efe4c8");
    grad.addColorStop(1, "#7d6a50");
    fill(g, [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], grad);
    oval(g, x, y - h, w / 2, w * 0.22, "#f7eed6");
  }
  function temple(g) {
    shadow(g, 8, 4, 30, 10, 0.3);
    fill(g, [[-22, 5], [-22, 1], [22, 1], [22, 5]], "#b39c76");
    fill(g, [[-20, 1], [-20, -2], [20, -2], [20, 1]], "#e9dab5");
    fill(g, [[-17, -2], [-17, -17], [17, -17], [17, -2]], "#4a3420");
    for (var x = -16; x <= 16; x += 6.4) pillar(g, x, -2, 3.2, 15);
    fill(g, [[-20, -17], [20, -17], [20, -20], [-20, -20]], "#e9dab5");
    fill(g, [[-21, -20], [0, -31], [0, -20]], "#f1e3c2");
    fill(g, [[0, -31], [21, -20], [0, -20]], "#a98f66");
    stroke(g, [[-21, -20], [0, -31], [21, -20]], "#8b3a27", 2);
  }
  function ruins(g, v) {
    var r = M.rng(v + 5);
    for (var i = 0; i < 9; i++) oval(g, (r() - 0.5) * 40, 3 + r() * 6, 1.5 + r() * 2.5, 1 + r() * 1.5, r() < 0.5 ? "#c9b896" : "#8d7a5c");
    fill(g, [[-20, 0], [-20, -14], [-16, -12], [-12, -16], [-9, -7], [-5, -8], [-5, 0]], "#c4af88");
    stroke(g, [[-20, 0], [-20, -14], [-16, -12], [-12, -16], [-9, -7], [-5, -8], [-5, 0]], "rgba(58,36,19,0.7)", 0.7);
    pillar(g, 4, 1, 5, 24);
    pillar(g, 13, 3, 5, 15);
    pillar(g, 21, 1, 5, 9);
  }
  function stones(g) {
    oval(g, 0, -2, 25, 13, "rgba(70,55,28,0.28)");
    [[-10, -10, 12], [2, -13, 13], [13, -9, 11], [-20, -2, 13], [21, -2, 13], [-11, 7, 14], [12, 7, 14]].forEach(function (p) {
      pillar(g, p[0], p[1], 6, p[2]);
    });
    oval(g, 0, -1, 5, 2.5, "#a8977a");
  }
  function tumulus(g) {
    shadow(g, 9, 4, 30, 9, 0.3);
    var grad = g.createLinearGradient(-26, -18, 26, 4);
    grad.addColorStop(0, "#9aac52");
    grad.addColorStop(1, "#3d4d22");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-28, 4);
    g.bezierCurveTo(-21, -27, 21, -27, 28, 4);
    g.closePath();
    g.fill();
    fill(g, [[-9, 5], [-9, -8], [9, -8], [9, 5]], "#c4af88");
    fill(g, [[-5, 5], [-5, -5], [5, -5], [5, 5]], "#1e150c");
    fill(g, [[-12, -8], [-11, -12], [11, -13], [12, -8]], "#e9dab5");
    stroke(g, [[-12, -8], [-11, -12], [11, -13], [12, -8]], "rgba(58,36,19,0.7)", 0.7);
    pillar(g, -17, 6, 4, 8);
    pillar(g, 17, 6, 4, 8);
  }
  function obelisk(g) {
    shadow(g, 10, 3, 20, 6, 0.32);
    fill(g, [[-11, 5], [-11, 0], [11, 0], [11, 5]], "#b39c76");
    fill(g, [[-6, 0], [-3.5, -35], [0, -43], [0, 0]], "#efe4c8");
    fill(g, [[0, -43], [3.5, -35], [6, 0], [0, 0]], "#8d7a5c");
    fill(g, [[-3.5, -35], [0, -43], [0, -35]], "#f6dc8a");
    fill(g, [[0, -43], [3.5, -35], [0, -35]], "#b8892c");
    stroke(g, [[-6, 0], [-3.5, -35], [0, -43], [3.5, -35], [6, 0]], "rgba(58,36,19,0.75)", 0.8);
    stroke(g, [[-2, -29], [-2, -24]], "#7d6a50", 1);
    stroke(g, [[-3, -18], [-1, -18]], "#7d6a50", 1);
    stroke(g, [[-2.5, -13], [-2.5, -7]], "#7d6a50", 1);
  }
  // un guerriero di pietra: elmo col cimiero, mantello, lancia in pugno e scudo al braccio
  function colossus(g) {
    shadow(g, 12, 4, 26, 7, 0.32);
    fill(g, [[-15, 5], [-15, -3], [15, -3], [15, 5]], "#8d7a5c");
    fill(g, [[-15, -3], [-12, -7], [12, -7], [15, -3]], "#e9dab5");
    var edge = "rgba(58,36,19,0.8)";
    function part(pts, color) { fill(g, pts, color); stroke(g, pts.concat([pts[0]]), edge, 0.7); }
    part([[-8, -31], [-15, -8], [3, -8], [2, -31]], "#8d7a5c");           // il mantello
    part([[-7, -6], [-6, -20], [-1, -20], [-1, -6]], "#e8ddc2");          // le gambe
    part([[1, -6], [1, -20], [6, -20], [8, -6]], "#a89674");
    part([[-7, -19], [-6, -26], [6, -26], [7, -19]], "#cbbb95");          // la gonna
    part([[-6, -26], [-9, -36], [9, -36], [6, -26]], "#e8ddc2");          // il busto
    part([[1, -26], [1, -36], [9, -36], [6, -26]], "#b39c76");
    oval(g, 0, -41, 4.6, 5.2, "#e8ddc2");
    part([[-6, -42], [-4, -47], [0, -49], [4, -47], [6, -42]], "#a89674"); // l'elmo
    part([[-1, -48], [-5, -55], [4, -54], [8, -46], [3, -49]], "#8b3a27");
    stroke(g, [[-9, -34], [-14, -28], [-15, -34]], edge, 4.6);
    stroke(g, [[-9, -34], [-14, -28], [-15, -34]], "#e8ddc2", 3);
    stroke(g, [[-15, -6], [-15, -55]], "#3a2413", 1.8);                    // la lancia
    part([[-18, -53], [-15, -63], [-12, -53]], "#f6dc8a");
    oval(g, 11, -26, 8, 9.5, "#6f6049");
    oval(g, 10, -27, 6.6, 8, "#cbbb95");
    oval(g, 10, -27, 2.2, 2.6, "#b8892c");
  }
  function sacredtree(g) {
    shadow(g, 10, 4, 34, 10, 0.32);
    var glow = g.createRadialGradient(0, -28, 6, 0, -28, 38);
    glow.addColorStop(0, "rgba(255,226,130,0.55)");
    glow.addColorStop(1, "rgba(255,226,130,0)");
    g.fillStyle = glow;
    g.beginPath();
    g.arc(0, -28, 38, 0, Math.PI * 2);
    g.fill();
    fill(g, [[-18, 6], [-7, 1], [-5, -20], [5, -20], [7, 1], [18, 6], [5, 3], [1, 8], [-3, 3]], "#5a3c22");
    stroke(g, [[-2, -18], [-3, 0], [-12, 4]], "#8d6a42", 1.6);
    [[-17, -23, 12, "#2c4a1c"], [17, -23, 12, "#223a16"], [-9, -36, 14, "#486b24"], [10, -36, 13, "#35561e"], [0, -26, 14, "#3d5f21"],
      [-12, -39, 8, "#7f9c3e"], [4, -42, 8, "#8fac48"], [-19, -27, 6, "#668730"]].forEach(function (q) {
      oval(g, q[0], q[1], q[2], q[2] * 0.85, q[3]);
    });
    [[-21, -20], [-6, -31], [13, -28], [21, -19], [2, -46], [-13, -43], [8, -18]].forEach(function (q) { oval(g, q[0], q[1], 1.3, 1.3, "#ffe9a0"); });
  }
  function dragon(g) {
    shadow(g, 3, 5, 36, 9, 0.28);
    var bone = "#efe6cc", dark = "rgba(58,36,19,0.8)";
    function limb(pts, w) { stroke(g, pts, dark, w + 1.4); stroke(g, pts, bone, w); }
    [[[-24, -8], [-30, -2], [-28, 6]], [[-17, -13], [-23, -4], [-20, 8]], [[-9, -16], [-15, -5], [-11, 9]], [[-1, -16], [-7, -4], [-2, 8]]].forEach(function (p) { limb(p, 2); });
    limb([[-34, 3], [-28, -6], [-18, -14], [-4, -17], [9, -13]], 3.2);
    function head(pts) { fill(g, pts, bone); stroke(g, pts.concat([pts[0]]), dark, 0.9); }
    limb([[14, -19], [8, -25], [5, -32]], 2.2);
    limb([[20, -19], [18, -28], [20, -35]], 2.2);
    head([[7, -12], [13, -21], [23, -20], [34, -7], [31, -2], [21, -4], [12, -3]]);
    head([[13, 0], [31, 2], [26, 7], [15, 5]]);
    oval(g, 18, -12, 3.2, 3, "#2a1c10");
    oval(g, 29, -8, 1.3, 1, "#2a1c10");
    [21, 25, 29].forEach(function (x) { fill(g, [[x - 1.2, -4], [x, 0.5], [x + 1.2, -3.6]], bone); });
  }
  function crater(g) {
    oval(g, 0, -3, 36, 19, "rgba(60,42,22,0.3)");
    oval(g, 0, -4, 29, 15, "#a98f66");
    oval(g, -1, -6, 27, 12, "#d8c49a");
    oval(g, 0, -5, 21, 10, "#4a3420");
    oval(g, 2, -3, 17, 7, "#2a1c10");
    var glow = g.createRadialGradient(0, -6, 1, 0, -6, 17);
    glow.addColorStop(0, "rgba(150,255,235,0.95)");
    glow.addColorStop(1, "rgba(60,210,200,0)");
    g.fillStyle = glow;
    g.beginPath();
    g.arc(0, -6, 17, 0, Math.PI * 2);
    g.fill();
    fill(g, [[-7, -3], [-5, -11], [2, -13], [8, -7], [4, -1]], "#33303a");
    fill(g, [[-5, -11], [2, -13], [0, -7], [-7, -3]], "#66616f");
    stroke(g, [[-2, -11], [1, -6], [5, -5]], "#8ff5e0", 1);
    [[-32, 4, 2.4], [31, -12, 2], [27, 9, 1.8], [-26, -15, 1.6], [13, 13, 2.2]].forEach(function (q) { oval(g, q[0], q[1], q[2], q[2] * 0.75, "#7d6a50"); });
  }
  var HIDE = "rgba(40,10,6,0.85)";
  function shape(g, pts, color) { fill(g, pts, color); stroke(g, pts.concat([pts[0]]), HIDE, 0.8); }
  function drake(g) {
    shadow(g, 2, 6, 34, 9, 0.32);
    shape(g, [[-11, -14], [-24, -40], [-15, -33], [-9, -43], [-3, -32], [7, -38], [7, -15]], "#6e1f17");
    shape(g, [[-14, -3], [-30, 1], [-43, -7], [-40, -13], [-35, -6], [-28, -6], [-14, -13]], "#9c2f20");
    var grad = g.createLinearGradient(-14, -18, 8, 2);
    grad.addColorStop(0, "#d4553a");
    grad.addColorStop(1, "#7c2418");
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(-3, -9, 17, 10, 0, 0, Math.PI * 2);
    g.fill();
    stroke(g, [[-14, -3], [-3, 0], [9, -4]], "#e9b25a", 3);
    shape(g, [[5, -14], [12, -30], [19, -38], [27, -37], [34, -31], [32, -27], [22, -29], [15, -9]], "#b63a27");
    shape(g, [[18, -37], [14, -47], [23, -39]], "#f1e3c2");
    shape(g, [[24, -37], [23, -46], [28, -36]], "#f1e3c2");
    oval(g, 24, -33, 1.6, 1.4, "#ffe36a");
    [[-12, -2], [5, -3]].forEach(function (p) { shape(g, [[p[0], p[1]], [p[0] - 3, p[1] + 10], [p[0] + 6, p[1] + 9], [p[0] + 6, p[1] + 2]], "#9c2f20"); });
  }
  function flydrake(g) {
    shadow(g, 6, 3, 24, 6, 0.28);
    [-1, 1].forEach(function (k) {
      shape(g, [[k * 4, -36], [k * 21, -60], [k * 43, -56], [k * 35, -48], [k * 33, -38], [k * 24, -44], [k * 18, -32], [k * 6, -29]], k < 0 ? "#3f7a4a" : "#2c5a37");
      stroke(g, [[k * 4, -37], [k * 21, -60], [k * 33, -38]], "#9fcf8a", 1);
      stroke(g, [[k * 21, -60], [k * 18, -32]], "#9fcf8a", 0.8);
    });
    shape(g, [[-5, -39], [5, -39], [4, -24], [0, -19], [-7, -11], [-18, -10], [-20, -15], [-15, -13], [-9, -17], [-3, -26]], "#4f9158");
    stroke(g, [[0, -36], [0, -25]], "#e9c86a", 3);
    shape(g, [[-5, -38], [-7, -47], [0, -54], [7, -47], [5, -38]], "#63a866");
    shape(g, [[-5, -50], [-11, -59], [-2, -52]], "#f1e3c2");
    shape(g, [[5, -50], [11, -59], [2, -52]], "#f1e3c2");
    oval(g, -2.6, -46, 1.3, 1.5, "#ffe36a");
    oval(g, 2.6, -46, 1.3, 1.5, "#ffe36a");
  }
  function sandworm(g) {
    oval(g, 0, 3, 32, 9, "rgba(122,88,40,0.55)");
    oval(g, 0, 2, 22, 5.5, "#8d6a36");
    var grad = g.createLinearGradient(-16, -30, 14, -10);
    grad.addColorStop(0, "#e8b77a");
    grad.addColorStop(1, "#8a4f2c");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-14, 3);
    g.bezierCurveTo(-19, -23, -13, -41, 8, -46);
    g.lineTo(21, -28);
    g.bezierCurveTo(9, -29, 9, -12, 12, 3);
    g.closePath();
    g.fill();
    g.strokeStyle = HIDE;
    g.lineWidth = 0.9;
    g.stroke();
    [[-16, -8, 10, -6], [-16, -19, 10, -17], [-12, -30, 12, -26], [-4, -39, 15, -29]].forEach(function (l) {
      stroke(g, [[l[0], l[1]], [(l[0] + l[2]) / 2, (l[1] + l[3]) / 2 + 3], [l[2], l[3]]], "rgba(70,30,14,0.6)", 1.3);
    });
    g.save();
    g.translate(15, -37);
    g.rotate(-0.65);
    oval(g, 0, 0, 8, 12, "#6e2a20");
    oval(g, 0, 0, 5, 8.5, "#240c08");
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * Math.PI * 2, x = Math.cos(a) * 7, y = Math.sin(a) * 11;
      fill(g, [[x - 1.3, y], [x + 1.3, y], [x * 0.45, y * 0.45]], "#f4ecd8");
    }
    g.restore();
    [[-27, -3, 3], [-19, 6, 2], [23, 5, 2.6], [29, -3, 1.8]].forEach(function (q) { oval(g, q[0], q[1], q[2], q[2] * 0.6, "#d9bc7e"); });
  }
  function camp(g) {
    shadow(g, 6, 4, 26, 8, 0.25);
    [[-13, 0, 1], [11, 3, 0.9], [0, -8, 0.8]].forEach(function (p, i) {
      var x = p[0], y = p[1], k = p[2];
      fill(g, [[x - 11 * k, y], [x, y - 17 * k], [x, y + 2]], "#efdcb0");
      fill(g, [[x, y - 17 * k], [x + 11 * k, y], [x, y + 2]], i === 2 ? "#8b3a27" : "#a4855a");
      fill(g, [[x - 3 * k, y + 1], [x, y - 7 * k], [x + 2 * k, y + 2]], "#3a2413");
      stroke(g, [[x - 11 * k, y], [x, y - 17 * k], [x + 11 * k, y]], "rgba(58,36,19,0.75)", 0.7);
    });
    oval(g, -1, 9, 3.5, 1.8, "#e8892c");
  }
  function rock(g, v) {
    var r = M.rng(v + 17), a = jag(r, [-24, 3], [-4, -24], 3, 9), b = jag(r, [-4, -24], [25, 4], 3, 9);
    shadow(g, 10, 4, 24, 7, 0.25);
    var grad = g.createLinearGradient(-24, -20, 24, 5);
    grad.addColorStop(0, "#c9a678");
    grad.addColorStop(1, "#59402a");
    fill(g, a.concat(b.slice(1)), grad);
    stroke(g, a.concat(b.slice(1)), "rgba(52,32,18,0.8)", 0.9);
  }
  function mouth(g, rx, ry) {
    g.fillStyle = "#1c1008";
    g.beginPath();
    g.ellipse(0, 3, rx, ry, 0, Math.PI, Math.PI * 2);
    g.fill();
  }
  function cave(g, v) {
    rock(g, v);
    mouth(g, 9, 14);
  }
  function mine(g, v) {
    rock(g, v);
    mouth(g, 8, 13);
    [[-9, 3, -9, -10], [9, 3, 9, -10], [-12, -10, 12, -10]].forEach(function (l) { stroke(g, [[l[0], l[1]], [l[2], l[3]]], "#8a5a2b", 2.6); });
    stroke(g, [[-4, 3], [-9, 12]], "#4a3420", 1.2);
    stroke(g, [[4, 3], [9, 12]], "#4a3420", 1.2);
    for (var y = 5; y < 12; y += 3) stroke(g, [[-7, y], [7, y]], "#6b4a2a", 1);
  }
  function mill(g) {
    keep(g, 0, 2, 13, 24, "#7c4a2f");
    [0.6, 2.17, 3.74, 5.31].forEach(function (a) {
      g.save();
      g.translate(0, -23);
      g.rotate(a);
      fill(g, [[3, 0], [22, 0], [22, 6], [6, 5]], "rgba(244,234,206,0.95)");
      stroke(g, [[0, 0], [22, 0], [22, 6], [6, 5], [3, 0]], "#4a3018", 0.8);
      for (var x = 8; x < 22; x += 4) stroke(g, [[x, 0], [x, 5.5]], "#8a6a44", 0.6);
      g.restore();
    });
    oval(g, 0, -23, 2.4, 2.4, "#3a2413");
  }
  function lighthouse(g) {
    oval(g, 0, 2, 16, 6, "#8d7a5c");
    var halo = g.createRadialGradient(0, -34, 1, 0, -34, 28);
    halo.addColorStop(0, "rgba(255,226,130,0.8)");
    halo.addColorStop(1, "rgba(255,226,130,0)");
    oval(g, 0, -34, 28, 28, halo);
    fill(g, [[-7, 2], [-4.5, -30], [0, -30], [0, 2]], "#f4ead0");
    fill(g, [[0, 2], [0, -30], [4.5, -30], [7, 2]], "#b7a582");
    fill(g, [[-6.2, -8], [-5.5, -17], [5.5, -17], [6.2, -8]], "#a8432d");
    fill(g, [[-4, -30], [-4, -37], [4, -37], [4, -30]], "#ffd45e");
    fill(g, [[-6, -37], [0, -45], [6, -37]], "#7c2f22");
    stroke(g, [[-7, 2], [-4.5, -30], [-4, -37], [4, -37], [4.5, -30], [7, 2]], "rgba(58,36,19,0.8)", 0.7);
  }
  function hull(g, x, y, k) {
    oval(g, x, y + 4 * k, 22 * k, 4 * k, "rgba(225,238,232,0.45)");
    fill(g, [[x - 18 * k, y - 4 * k], [x + 20 * k, y - 6 * k], [x + 12 * k, y + 4 * k], [x - 11 * k, y + 4 * k]], "#6d4426");
    stroke(g, [[x - 18 * k, y - 4 * k], [x + 20 * k, y - 6 * k]], "#d6a96a", 1.6 * k);
    stroke(g, [[x, y - 5 * k], [x, y - 34 * k]], "#3a2413", 1.6 * k);
    [[-30, 13], [-15, 10]].forEach(function (s) {
      g.fillStyle = "#f2e7cc";
      g.beginPath();
      g.moveTo(x - 11 * k, y + s[0] * k);
      g.lineTo(x + 11 * k, y + s[0] * k);
      g.quadraticCurveTo(x + 16 * k, y + (s[0] + s[1] / 2) * k, x + 11 * k, y + (s[0] + s[1]) * k);
      g.lineTo(x - 11 * k, y + (s[0] + s[1]) * k);
      g.quadraticCurveTo(x - 6 * k, y + (s[0] + s[1] / 2) * k, x - 11 * k, y + s[0] * k);
      g.fill();
    });
    fill(g, [[x, y - 34 * k], [x + 9 * k, y - 32 * k], [x, y - 30 * k]], "#a8432d");
  }
  function oar(g, a, b) { stroke(g, [a, b], "#8a5a2b", 1.4); oval(g, b[0], b[1] + 1, 3.5, 1.2, "rgba(225,238,232,0.6)"); }
  function ship(g, v, snow, kind) {
    if (kind === "row") {
      oval(g, 0, 3, 18, 3.5, "rgba(225,238,232,0.45)");
      fill(g, [[-14, -5], [14, -5], [9, 2], [-9, 2]], "#7d5030");
      fill(g, [[-11, -4], [11, -4], [9, -2], [-9, -2]], "#4a2e1a");
      stroke(g, [[-14, -5], [14, -5]], "#d6a96a", 1.6);
      oar(g, [-5, -4], [-20, 5]);
      oar(g, [5, -4], [20, 5]);
      return;
    }
    if (kind === "fishing") {
      oval(g, 0, 5, 22, 4, "rgba(225,238,232,0.45)");
      fill(g, [[-18, -6], [18, -6], [12, 4], [-12, 4]], "#35617a");
      stroke(g, [[-18, -6], [18, -6]], "#f2e7cc", 1.8);
      fill(g, [[-12, -6], [-12, -17], [0, -17], [0, -6]], "#f2e7cc");
      fill(g, [[-13, -17], [1, -17], [1, -20], [-13, -20]], "#a8432d");
      fill(g, [[-9, -14], [-3, -14], [-3, -10], [-9, -10]], "#4a3a2a");
      stroke(g, [[9, -6], [9, -31]], "#3a2413", 1.6);
      stroke(g, [[9, -30], [21, -9]], "#3a2413", 0.8);
      [13, 17, 21].forEach(function (x, i) { stroke(g, [[x, -9], [15 + i * 2, 1]], "rgba(58,36,19,0.7)", 0.6); });
      return;
    }
    if (kind === "galley") {
      oval(g, 0, 4, 32, 4.5, "rgba(225,238,232,0.45)");
      [-18, -9, 0, 9, 18].forEach(function (x) { oar(g, [x, -2], [x - 7, 8]); });
      fill(g, [[-28, -7], [22, -7], [30, -14], [24, 0], [-20, 3]], "#6d4426");
      stroke(g, [[-28, -7], [22, -7], [30, -14]], "#d6a96a", 1.6);
      stroke(g, [[0, -7], [0, -35]], "#3a2413", 1.8);
      fill(g, [[-13, -31], [13, -31], [11, -13], [-11, -13]], "#f2e7cc");
      [-6, 3].forEach(function (x) { fill(g, [[x, -31], [x + 4, -31], [x + 4, -13], [x, -13]], "#a8432d"); });
      stroke(g, [[-14, -31], [14, -31]], "#3a2413", 1.6);
      return;
    }
    hull(g, 0, 0, 1);
  }
  function port(g) {
    fill(g, [[-22, -2], [22, -2], [22, 3], [-22, 3]], "#a47a4b");
    for (var x = -20; x <= 20; x += 5) stroke(g, [[x, -2], [x, 3]], "#5a3b20", 0.7);
    for (x = -18; x <= 18; x += 12) stroke(g, [[x, 3], [x, 9]], "#4a3018", 2);
    house(g, -12, -3, 14, 8, "#a8492f");
    hull(g, 14, 9, 0.55);
  }
  function serpent(g, v, snow, kind) {
    if (kind === "kraken") return kraken(g);
    if (kind === "whale") return whale(g);
    var skin = "#5f8a6a", dark = "#1f3a30";
    oval(g, 2, 3, 34, 6, "rgba(215,235,230,0.35)");
    function body(pts, width) {
      stroke(g, pts, dark, width + 2);
      stroke(g, pts, skin, width);
    }
    function loop(x, r) {
      var pts = [];
      for (var i = 0; i <= 10; i++) pts.push([x - Math.cos(Math.PI * i / 10) * r, 2 - Math.sin(Math.PI * i / 10) * r]);
      body(pts, 5);
    }
    loop(3, 8);
    loop(21, 6);
    body([[-18, 2], [-21, -12], [-18, -23], [-10, -28], [-5, -24]], 6);
    oval(g, -5, -24, 6, 4, skin);
    oval(g, -4, -25.5, 1.2, 1.2, "#ffe27a");
    stroke(g, [[-1, -23], [4, -21]], "#c9452f", 1);
    for (var i = 0; i < 4; i++) fill(g, [[-20 + i, -8 - i * 5], [-27 + i, -13 - i * 5], [-19 + i, -14 - i * 5]], "#c2a24a");
  }
  function kraken(g) {
    var skin = "#9a4a5c", dark = "#3d1a26";
    oval(g, 0, 3, 32, 7, "rgba(215,235,230,0.35)");
    function arm(x0, y0, cx, cy, x1, y1) { // grosso alla base, sottile in punta
      var pts = [];
      for (var i = 0; i <= 12; i++) {
        var t = i / 12, u = 1 - t;
        pts.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]);
      }
      [[dark, 2], [skin, 0]].forEach(function (c) {
        for (var k = 0; k < 12; k++) stroke(g, [pts[k], pts[k + 1]], c[0], 6 - k * 0.38 + c[1]);
      });
    }
    arm(-7, -10, -28, -2, -21, -24);
    arm(7, -10, 28, -2, 22, -26);
    arm(-5, -1, -16, 12, -31, -3);
    arm(5, -1, 16, 12, 31, -4);
    oval(g, 0, -13, 11.5, 15.5, dark);
    oval(g, 0, -13, 10, 14, skin);
    oval(g, -3.5, -19, 3.5, 5, "rgba(255,220,215,0.25)");
    [-4, 4].forEach(function (x) {
      oval(g, x, -8, 2.4, 2.6, "#ffe27a");
      oval(g, x, -8, 0.9, 1.8, dark);
    });
    stroke(g, [[-14, 4], [-4, 2], [5, 4], [15, 2]], "rgba(235,250,245,0.8)", 1.2);
  }
  function whale(g) {
    var skin = "#3f5f7d", dark = "#16283a";
    oval(g, 1, 3, 36, 7, "rgba(215,235,230,0.35)");
    var body = [[-27, 2], [-27, -9], [-21, -17], [-10, -20], [2, -17], [11, -10], [16, -4], [21, -9], [23, -16], [17, -22], [27, -19], [34, -23], [31, -13], [26, -10], [23, -2], [15, 2]];
    fill(g, body, skin);
    stroke(g, body.concat([body[0]]), dark, 1.4);
    fill(g, [[-27, 2], [-26, -4], [-8, -3], [6, 0], [12, 2]], "#b9c9cf");
    stroke(g, [[-26, -4], [-14, -1], [-6, -4]], dark, 1);
    for (var x = -23; x <= -11; x += 3) stroke(g, [[x, -3], [x + 0.5, -0.8]], "#f4efdc", 1.6); // i denti
    oval(g, -16, -9, 1.8, 1.8, "#ffe27a");
    oval(g, -16, -9, 0.7, 0.7, dark);
    [[[-10, -20], [-11, -27], [-17, -31]], [[-10, -20], [-9, -28], [-3, -31]], [[-10, -20], [-10, -33]]].forEach(function (s) {
      stroke(g, s, "rgba(225,245,245,0.9)", 1.6);
    });
    stroke(g, [[-33, 4], [-22, 2], [-10, 4], [4, 2], [18, 4], [29, 2]], "rgba(235,250,245,0.8)", 1.2);
  }
  function dunes(g, v) {
    function dune(x, y, w, h) {
      var crest = x + w * 0.2;
      g.beginPath();
      g.moveTo(x - w, y);
      g.quadraticCurveTo(x - w * 0.2, y - h * 0.3, crest, y - h);
      g.quadraticCurveTo(x - w * 0.1, y - h * 0.3, x + w * 0.15, y);
      g.fillStyle = "rgba(255,232,168,0.95)";
      g.fill();
      g.beginPath();
      g.moveTo(crest, y - h);
      g.quadraticCurveTo(x + w * 0.45, y - h * 0.4, x + w, y);
      g.lineTo(x + w * 0.15, y);
      g.quadraticCurveTo(x - w * 0.1, y - h * 0.3, crest, y - h);
      g.fillStyle = "rgba(150,96,40,0.85)";
      g.fill();
    }
    dune(-9 + (v % 5), -5, 19, 8);
    dune(9 - (v % 4), 5, 23, 9 + (v % 3));
  }
  function swamp(g, v) {
    var r = M.rng(v + 41);
    for (var i = 0; i < 5; i++) {
      var x = (r() - 0.5) * 34, y = (r() - 0.5) * 18;
      oval(g, x, y, 7 + r() * 6, 2.5 + r() * 2.5, "rgba(52,92,88,0.8)");
      oval(g, x - 2, y - 0.6, 3, 0.8, "rgba(190,220,205,0.6)");
    }
    for (i = 0; i < 12; i++) {
      var a = (r() - 0.5) * 40, b = (r() - 0.5) * 20;
      stroke(g, [[a - 2, b - 6], [a, b], [a + 2, b - 7]], "#33461c", 1);
      stroke(g, [[a, b], [a, b - 9]], "#4c6128", 1);
    }
  }
  // stessa roccia e stessa mano dei monti (due versanti, canaloni, piede sfumato), con la bocca spalancata in cima.
  // Sta in piedi anche da solo: fianchi che si allargano verso il basso e un piede tondo che sfuma nel terreno
  function volcano(g, v, snow, kind) {
    var asleep = kind === "dormant";
    var tone = asleep ? ["rgba(184,150,112,1)", "rgba(140,108,78,0.95)", "rgba(94,68,48,1)", "rgba(80,60,42,0.95)"]
      : ["rgba(168,118,88,1)", "rgba(122,80,60,0.95)", "rgba(72,44,34,1)", "rgba(62,40,32,0.95)"];
    var r = M.rng(v + 61);
    var lipL = [-10, -40], lipR = [10, -41];
    var left = jag(r, [-48, 5], [-23, -14], 3, 6).concat(jag(r, [-23, -14], lipL, 3, 6).slice(1));
    var right = jag(r, lipR, [24, -13], 3, 6).concat(jag(r, [24, -13], [50, 6], 3, 6).slice(1));
    var spine = jag(r, [1, -37], [7 + r() * 5, 10], 3, 10);
    var end = spine[spine.length - 1];
    var footL = jag(r, end, [-26, 12], 2, 6).concat(jag(r, [-26, 12], [-48, 5], 2, 5).slice(1));
    var footR = jag(r, [50, 6], [29, 13], 2, 5).concat(jag(r, [29, 13], end, 2, 6).slice(1));
    function fade(a, b) {
      var grad = g.createLinearGradient(0, -40, 0, 14);
      grad.addColorStop(0, a);
      grad.addColorStop(0.55, b);
      grad.addColorStop(1, b.replace(/[\d.]+\)$/, "0)"));
      return grad;
    }
    // la falda di detriti attorno al piede: lo lega al terreno
    var skirt = asleep ? "rgba(128,102,70," : "rgba(58,44,38,";
    oval(g, 2, 5, 58, 13, skirt + "0.16)");
    oval(g, 2, 4, 48, 10, skirt + "0.2)");
    shadow(g, 22, 4, 38, 8, 0.22);
    fill(g, left.concat(spine, footL), fade(tone[0], tone[1]));
    fill(g, spine.concat(footR.slice().reverse(), right.slice().reverse()), fade(tone[2], tone[3]));
    // canaloni che scendono dalla bocca
    [[-7, -37, -34, 3], [-3, -36, -17, 7], [2, -36, -3, 8], [5, -37, 23, 7], [8, -39, 39, 3]].forEach(function (c, i) {
      var line = jag(r, [c[0], c[1]], [c[2], c[3]], 3, 8);
      stroke(g, line.slice(0, -1), "rgba(48,28,18,0.5)", 1.1);
      if (i < 3) stroke(g, line.slice(0, -2).map(function (q) { return [q[0] - 1.4, q[1]]; }), "rgba(238,208,170,0.4)", 0.8);
    });
    stroke(g, left.slice(3), "rgba(46,26,16,0.8)", 1.1);
    stroke(g, right.slice(0, -3), "rgba(46,26,16,0.8)", 1.1);
    // la bocca: parete di fondo, interno buio, orlo davanti rotto
    var back = jag(r, lipL, lipR, 3, 6).map(function (q, i, all) { return [q[0], q[1] - Math.sin(Math.PI * i / (all.length - 1)) * 4]; });
    var front = jag(r, lipL, lipR, 3, 5).map(function (q, i, all) { return [q[0], q[1] + Math.sin(Math.PI * i / (all.length - 1)) * 4]; });
    fill(g, back.concat(front.slice().reverse()), "#24100a");
    stroke(g, back, tone[1], 1.6);
    if (asleep) {
      oval(g, 0, -40, 6, 1.9, "#4d8a9a");
      oval(g, -1.5, -40.4, 2.5, 0.7, "rgba(210,240,245,0.6)");
      stroke(g, front, tone[0], 1.6);
      [[-34, 6], [-20, 9], [27, 10], [39, 7]].forEach(function (q) { leafTree(g, q[0], q[1], 0.45, true, snow > 0.5 ? 1 : 0); });
      return;
    }
    oval(g, 0, -40, 8, 5, "rgba(255,140,30,0.35)");
    oval(g, 0, -40, 6, 2.1, "#ff8a1f");
    oval(g, 0, -40.2, 3, 1.1, "#ffd35a");
    stroke(g, front, tone[0], 1.6);
    // le colate: alone, lava e cuore chiaro, che si assottigliano
    [[[-2, -37], [-13, -5]], [[4, -37], [16, -13]]].forEach(function (flow, i) {
      var line = jag(r, flow[0], flow[1], 3, 9);
      stroke(g, line, "rgba(255,110,20,0.3)", i ? 4 : 5);
      stroke(g, line, "#e8561a", i ? 1.7 : 2.3);
      stroke(g, line.slice(0, Math.ceil(line.length * 0.6)), "#ffb43a", 0.8);
    });
    [[1, -47, 4, 0.55], [4, -54, 6, 0.5], [9, -62, 8, 0.4], [17, -68, 9, 0.3], [26, -71, 8, 0.2]].forEach(function (c) {
      oval(g, c[0] + 1, c[1] + 1, c[2], c[2] * 0.8, "rgba(74,66,64," + c[3] + ")");
      oval(g, c[0] - 1, c[1] - 1, c[2] * 0.7, c[2] * 0.55, "rgba(170,160,156," + c[3] * 0.7 + ")");
    });
    stroke(g, [[-5, -42], [-3, -45]], "rgba(255,170,60,0.8)", 1);
    stroke(g, [[5, -43], [7, -47]], "rgba(255,170,60,0.7)", 1);
  }
  // il vulcano sottomarino non si vede: acqua chiara che ribolle, schiuma ad anelli e un filo di vapore
  function seavolcano(g, v) {
    var r = M.rng(v + 17);
    oval(g, 0, 0, 34, 16, "rgba(120,205,200,0.22)");
    oval(g, 0, 0, 24, 11, "rgba(150,225,212,0.3)");
    oval(g, 0, 0, 13, 6, "rgba(215,248,232,0.45)");
    [[30, 14, 26, 2.4, 0.55], [19, 8.5, 18, 2.8, 0.75], [8, 3.6, 12, 3.2, 0.9]].forEach(function (ring) {
      for (var i = 0; i < ring[2]; i++) {
        var a = (i + r() * 0.8) / ring[2] * Math.PI * 2, size = ring[3] * (0.45 + r() * 0.8);
        oval(g, Math.cos(a) * ring[0] * (0.88 + r() * 0.24), Math.sin(a) * ring[1] * (0.88 + r() * 0.24), size, size * 0.62, "rgba(240,252,250," + ring[4] + ")");
      }
    });
    for (var b = 0; b < 9; b++) oval(g, (r() - 0.5) * 22, -r() * 13, 1 + r() * 1.8, 1 + r() * 1.6, "rgba(255,255,255,0.85)");
    [[0, -14, 5, 0.6], [3, -22, 6.5, 0.45], [8, -30, 7.5, 0.3]].forEach(function (c) {
      oval(g, c[0], c[1], c[2], c[2] * 0.75, "rgba(236,242,244," + c[3] + ")");
    });
  }
  function belltower(g) {
    house(g, 8, 3, 24, 12, "#a8492f");
    keep(g, -9, 3, 11, 30, "#7c2f22");
    stroke(g, [[-9, -40], [-9, -50]], "#3a2413", 1.4);
    stroke(g, [[-13, -46], [-5, -46]], "#3a2413", 1.4);
  }
  // una catena, non un picco solo: la montagna ha una o due compagne più basse ai fianchi
  function range(g, v, snow, kind) {
    var r = M.rng(v + 71);
    [[-19, -7, 0.55], [21, -3, 0.62]].forEach(function (p, i) {
      if (r() < (i ? 0.45 : 0.75)) {
        g.save();
        g.translate(p[0] + (r() - 0.5) * 8, p[1]);
        g.scale(p[2], p[2]);
        mountain(g, v * 3 + i, snow, kind);
        g.restore();
      }
    });
    if (v % 5 === 4) { // due cime sorelle
      g.save();
      g.translate(v % 2 ? 17 : -17, -2);
      g.scale(0.82, 0.82);
      mountain(g, v * 7 + 1, snow, kind);
      g.restore();
    }
    mountain(g, v, snow, kind);
  }

  // il ponte, di lungo `half*2` e girato di `a`: l'impalcato segue la direzione, piloni e archi scendono sempre in verticale
  var SPAN = {
    stone: { deck: "#d9c9a4", side: "#9c8560", dark: "#5a4830", rail: "#f1e5c6", w: 6.5, rise: 5, step: 20 },
    wood: { deck: "#b0834f", side: "#6e4a28", dark: "#40290f", rail: "#d8ae72", w: 5.5, rise: 2, step: 13 },
    rope: { deck: "#a87c4a", side: "#6e4a28", dark: "#3a2413", rail: "#d9c08c", w: 4, rise: -6, step: 9 }
  };
  function span(g, half, a, kind) {
    var T = SPAN[kind] || SPAN.stone, cos = Math.cos(a), sin = Math.sin(a), nx = -sin, ny = cos;
    if (ny < 0) { nx = -nx; ny = -ny; } // il lato "davanti" è quello verso chi guarda
    var pieces = Math.max(2, Math.round(half * 2 / T.step)), n = pieces * 4;
    function at(t, side, up) { // t da 0 a 1 lungo il ponte; side da -1 (dietro) a 1 (davanti); up = quanto si alza
      var u = (t - 0.5) * 2 * half;
      return [cos * u + nx * side * T.w, sin * u + ny * side * T.w - (up || 0) - Math.sin(Math.PI * t) * T.rise * Math.min(1, half / 24)]; // i ponti corti si inarcano meno
    }
    function edge(side, up, from, to) {
      var out = [];
      for (var i = from === undefined ? 0 : from; i <= (to === undefined ? n : to); i++) out.push(at(i / n, side, up));
      return out;
    }
    var face = Math.abs(cos), deep = kind === "stone" ? 9 : 4;
    // l'ombra sull'acqua
    fill(g, edge(1, -deep - 4).concat(edge(-1, -deep - 4).reverse()), "rgba(15,20,25,0.25)");
    if (kind !== "rope") { // i piloni, con la schiuma attorno
      for (var p = 1; p < pieces; p++) {
        var q = at(p / pieces, 0.6), foot = q[1] + deep + 5, width = kind === "stone" ? 4.5 : 1.8;
        g.fillStyle = "rgba(225,238,232,0.55)";
        g.beginPath();
        g.ellipse(q[0], foot, width + 2.5, 2, 0, 0, Math.PI * 2);
        g.fill();
        fill(g, [[q[0] - width / 2, q[1]], [q[0] + width / 2, q[1]], [q[0] + width / 2, foot], [q[0] - width / 2, foot]], T.side);
        stroke(g, [[q[0] - width / 2, q[1]], [q[0] - width / 2, foot]], T.dark, 0.8);
      }
    }
    if (kind === "stone" && face > 0.25) { // il fianco con gli archi
      fill(g, edge(1, 0).concat(edge(1, -deep).reverse()), T.side);
      for (var s = 0; s < pieces; s++) {
        var from = at((s + 0.16) / pieces, 1), to = at((s + 0.84) / pieces, 1), mid = at((s + 0.5) / pieces, 1);
        g.fillStyle = "rgba(28,34,40,0.85)";
        g.beginPath();
        g.moveTo(from[0], from[1] + deep);
        g.quadraticCurveTo(mid[0], mid[1] - 1, to[0], to[1] + deep);
        g.fill();
      }
      stroke(g, edge(1, -deep), T.dark, 1);
    } else if (kind === "wood") stroke(g, edge(1, -2.5), T.side, 3);
    // l'impalcato
    fill(g, edge(1, 0).concat(edge(-1, 0).reverse()), T.deck);
    for (var k = 1; k < n; k += kind === "stone" ? 2 : 1) stroke(g, [at(k / n, -1), at(k / n, 1)], "rgba(60,40,18,0.35)", 0.7);
    if (kind === "rope") { // corde tese fra i pali alle due rive
      [-1, 1].forEach(function (side) {
        var rope = [];
        for (var i = 0; i <= n; i++) rope.push(at(i / n, side, 9 - Math.sin(Math.PI * i / n) * 3.5));
        for (i = 2; i < n; i += 3) stroke(g, [at(i / n, side), rope[i]], "rgba(70,48,22,0.8)", 0.7);
        stroke(g, rope, T.rail, 1.3);
        [0, 1].forEach(function (t) { stroke(g, [at(t, side), at(t, side, 12)], T.dark, 2.6); });
      });
      return;
    }
    [-1, 1].forEach(function (side) { // parapetti
      var up = kind === "stone" ? 3 : 4.5;
      if (kind === "stone") fill(g, edge(side, up).concat(edge(side, 0).reverse()), side > 0 ? "#c4b08a" : "#b09b74");
      else for (var i = 0; i <= pieces; i++) stroke(g, [at(i / pieces, side), at(i / pieces, side, up)], T.dark, 1.6);
      stroke(g, edge(side, up), T.rail, 1.4);
      stroke(g, edge(side, 0), T.dark, 0.7);
    });
    if (kind === "stone") { // i quattro cippi alle testate
      [0, 1].forEach(function (t) {
        [-1, 1].forEach(function (side) {
          var c = at(t, side);
          fill(g, [[c[0] - 2.2, c[1] + 1], [c[0] - 2.2, c[1] - 6], [c[0] + 2.2, c[1] - 6], [c[0] + 2.2, c[1] + 1]], "#e3d3ad");
          stroke(g, [[c[0] - 2.2, c[1] + 1], [c[0] - 2.2, c[1] - 6], [c[0] + 2.2, c[1] - 6], [c[0] + 2.2, c[1] + 1]], T.dark, 0.6);
        });
      });
    }
  }

  var DRAW = { bridge: span, hill: hill, temple: temple, ruins: ruins, stones: stones, tumulus: tumulus, obelisk: obelisk, colossus: colossus,
    sacredtree: sacredtree, dragon: dragon, crater: crater, drake: drake, flydrake: flydrake, sandworm: sandworm, camp: camp, cave: cave, mine: mine, mill: mill,
    lighthouse: lighthouse, ship: ship, port: port, serpent: serpent, dunes: dunes, swamp: swamp, volcano: volcano, seavolcano: seavolcano, belltower: belltower, village: village, city: city, castle: castle,
    mountain: range, forest: forest,
    tree: function (g, v, snow, kind) {
      if (kind === "palm") { palm(g, -5, 0, 1.15); palm(g, 6, 3, 0.85); return; }
      var pine = kind ? kind === "pine" : v % 2 === 1;
      leafTree(g, -5, 0, 1.05, pine, kind ? 0 : snow);
      leafTree(g, 4, 2, 0.85, pine, kind ? 0 : snow);
    },
    tower: function (g) { keep(g, 0, 2, 12, 30, "#8b3a27"); }
  };

  M.PAINTED = P;
  // i sassi, i pini e i campi fanno parte del monte o del paese: toccandoli si sceglie quello
  M.partOf = function (w, stamps, p) {
    for (var i = stamps.length - 1; i >= 0; i--) {
      var s = stamps[i];
      if (Math.abs(s.x - p.x) > 140 * s.s || Math.abs(s.y - p.y) > 100 * s.s) continue;
      if ((s.t === "mountain" || s.t === "volcano") && footSpots(w, s).some(function (q) { return Math.hypot(q.x - p.x, q.y - 6 * q.size - p.y) < 12 * q.size; })) return s;
      if (farmed(w, s) && fieldSpots(w, s).some(function (q) { return Math.abs(q.x - p.x) < q.w / 2 && Math.abs(q.y - p.y) < q.h / 2; })) return s;
    }
    return null;
  };
  // disegna sopra il terreno dipinto tutto quello che c'è sulla mappa, tranne i nomi
  // attorno a monti e vulcani: massi e piccoli pini, a seconda del terreno
  // dove cadono: serve a disegnarli e a sapere di quale monte sono quando li si tocca
  function footSpots(w, s) {
    var r = M.rng(s.v + 7), out = [];
    for (var i = 0; i < 6; i++) {
      var a = r() * 6.283, d = (s.t === "volcano" ? 46 + r() * 20 : 30 + r() * 20) * s.s, x = s.x + Math.cos(a) * d, y = s.y + 4 + Math.abs(Math.sin(a)) * d * 0.45, size = (0.3 + r() * 0.3) * s.s;
      var tree = s.t === "mountain" && s.k !== "arid" && r() < (s.k === "cap" ? 0.3 : 0.7);
      if (M.heightAt(w, x, y) >= M.SEA + 0.02) out.push({ x: x, y: y, size: size, tree: tree });
    }
    return out;
  }
  M.footSpots = footSpots;
  function foothills(g, w, s) {
    footSpots(w, s).forEach(function (q) {
      var size = q.size;
      g.save();
      g.translate(q.x, q.y);
      g.scale(size, size);
      if (q.tree) leafTree(g, 0, 0, 1.1, true, s.k === "snow" ? 1 : 0);
      else {
        var tone = s.t === "volcano" ? ["#5a4a44", "#2c2320"] : s.k === "snow" ? ["#eef2f4", "#8fa0b0"] : s.k === "arid" ? ["#d9955a", "#7e462a"] : ["#b99a74", "#5e452f"];
        oval(g, 2, 1, 9, 3.5, "rgba(40,30,20,0.3)");
        fill(g, [[-8, 1], [-5, -6], [1, -8], [7, -3], [8, 1]], tone[1]);
        fill(g, [[-8, 1], [-5, -6], [1, -8], [0, 1]], tone[0]);
      }
      g.restore();
    });
  }

  function farmed(w, s) { // campi solo sul prato
    var i = Math.round(s.y / M.CELL) * w.cols + Math.round(s.x / M.CELL);
    return (s.t === "village" || s.t === "city") && (!w.paint || w.paint[i] <= 1);
  }
  function snowy(w, s) {
    var i = Math.round(s.y / M.CELL) * w.cols + Math.round(s.x / M.CELL);
    return w.paint && w.paint[i] === 2 ? 1 : 0;
  }
  function reach(s) { return 140 * s.s + Math.max(Math.abs(s.dx || 0), Math.abs(s.dy || 0)); }

  // Gli elementi stanno su un foglio trasparente tenuto da parte: mentre si dipinge il terreno si ricopia e basta,
  // e quando cambia un elemento, un fiume o una strada si ridisegnano solo i riquadri attorno a lui
  var sheet = null, kept = null;

  // i riquadri [x1, y1, x2, y2] lungo un percorso, a pezzi di pochi punti: con il margine per la sua larghezza
  function along(boxes, pts, pad) {
    for (var i = 0; i < pts.length; i += 4) {
      var x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (var j = Math.max(0, i - 1); j < Math.min(pts.length, i + 6); j++) {
        x1 = Math.min(x1, pts[j][0]); y1 = Math.min(y1, pts[j][1]); x2 = Math.max(x2, pts[j][0]); y2 = Math.max(y2, pts[j][1]);
      }
      boxes.push([x1 - pad, y1 - pad, x2 + pad, y2 + pad]);
    }
  }
  // fiumi, strade e foci com'erano disegnati: la firma di ognuno e i riquadri che occupa
  function traces(seen, mouths) {
    var out = new Map();
    // i riquadri si calcolano subito: il percorso si allunga sul posto mentre lo si disegna
    function path(tag, pts) { var key = tag + JSON.stringify(pts) + M.widthOf(pts), boxes = []; along(boxes, pts, 14 + 10 * M.widthOf(pts)); out.set(key, boxes); }
    seen.rivers.forEach(function (pts) { path("r", pts); });
    seen.roads.forEach(function (pts) { path("s", pts); });
    mouths.forEach(function (m) {
      var r = 70 + m.width * 2;
      out.set("m" + [m.at, m.dir, m.width].join(), [[m.at[0] - r, m.at[1] - r, m.at[0] + r, m.at[1] + r]]);
    });
    return out;
  }
  function touches(boxes, x1, y1, x2, y2) {
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (x2 > b[0] && x1 < b[2] && y2 > b[1] && y1 < b[3]) return true;
    }
    return false;
  }

  M.paintThings = function (g, w) {
    var k = M.exportK || Math.max(0.75, Math.min(2, Math.ceil(g.getTransform().a * 4 - 0.2) / 4));
    var seen = M.shown(w), season = M.season(w);
    var items = new Map();
    seen.stamps.forEach(function (s) {
      var key = [s.t, s.x, s.y, s.s, s.v, s.k, s.dx, s.dy, s.r, s.f, farmed(w, s), snowy(w, s)].join();
      items.set(key, [s.x, s.y, reach(s)]);
    });
    var mouths = M.mouths(w), paths = traces(seen, mouths);
    var whole = !kept || kept.world !== w || kept.k !== k || kept.season !== season;
    var boxes = [];
    function grow(q) { boxes.push([q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]]); }
    if (!whole) {
      items.forEach(function (q, key) { if (!kept.items.has(key)) grow(q); });
      kept.items.forEach(function (q, key) { if (!items.has(key)) grow(q); });
      paths.forEach(function (cover, key) { if (!kept.paths.has(key)) Array.prototype.push.apply(boxes, cover); });
      kept.paths.forEach(function (cover, key) { if (!paths.has(key)) Array.prototype.push.apply(boxes, cover); });
    }
    if (whole || boxes.length) {
      if (!sheet) sheet = document.createElement("canvas");
      if (whole) {
        sheet.width = Math.round(w.W * k);
        sheet.height = Math.round(w.H * k);
      }
      var pen = sheet.getContext("2d");
      pen.save();
      pen.scale(k, k);
      if (!whole) {
        // ai pixel interi, per non lasciare righe tra il pezzo nuovo e il resto
        boxes = boxes.map(function (b) { return [Math.floor(b[0] * k) / k, Math.floor(b[1] * k) / k, Math.ceil(b[2] * k) / k, Math.ceil(b[3] * k) / k]; });
        pen.beginPath();
        boxes.forEach(function (b) { pen.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); });
        pen.clip();
        pen.clearRect(0, 0, w.W, w.H);
      }
      things(pen, w, whole ? null : boxes, seen, season, mouths);
      pen.restore();
      kept = { world: w, k: k, season: season, items: items, paths: paths };
      shadeOf = ""; // il foglio è cambiato: la tinta si rifà
    }
    g.drawImage(tinted(sheet, M.art), 0, 0, sheet.width / k, sheet.height / k);
    // dopo l'immagine grande il foglio si butta: occupa troppa memoria e allo schermo non serve
    if (M.exportK) { sheet = null; kept = null; shade = null; shadeOf = ""; }
  };

  // negli stili d'artista anche gli elementi cambiano mano: si scolorano e si tingono come la carta
  var shade = null, shadeOf = ""; // la tinta si rifà solo quando il foglio o lo stile cambiano
  var TINTS = { water: [0, "#fdf6e8"], atlas: [0.6, "#ecd2a0"], engrave: [1, "#f1e6cc"] };
  function tinted(src, art) {
    var t = TINTS[art];
    if (!t) return src;
    if (shade && shadeOf === art) return shade;
    shadeOf = art;
    if (!shade) shade = document.createElement("canvas");
    if (shade.width !== src.width || shade.height !== src.height) { shade.width = src.width; shade.height = src.height; }
    var g = shade.getContext("2d");
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.clearRect(0, 0, shade.width, shade.height);
    g.drawImage(src, 0, 0);
    if (t[0]) {
      g.globalCompositeOperation = "saturation";
      g.globalAlpha = t[0];
      g.fillStyle = "#808080";
      g.fillRect(0, 0, shade.width, shade.height);
    }
    g.globalCompositeOperation = "multiply";
    g.globalAlpha = art === "water" ? 0.6 : 1;
    g.fillStyle = t[1];
    g.fillRect(0, 0, shade.width, shade.height);
    g.globalCompositeOperation = "destination-in";
    g.globalAlpha = art === "water" ? 0.92 : 1;
    g.drawImage(src, 0, 0);
    return shade;
  }

  function things(g, w, boxes, seen, season, mouths) {
    function inside(s) { var r = reach(s); return !boxes || touches(boxes, s.x - r, s.y - r, s.x + r, s.y + r); }
    var list = seen.stamps.filter(inside).sort(function (a, b) { return a.y - b.y; });
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    list.forEach(function (s) { if (farmed(w, s)) fields(g, w, s); });
    seen.rivers.forEach(function (pts) { if (pts.length > 1) river(g, pts); });
    mouths.forEach(function (m) { melt(g, m); }); // alle foci il colore del fiume si scioglie in quello del mare
    seen.roads.forEach(function (pts) { M.drawRoad(g, pts, "#6b4522", true); });
    list.forEach(function (s) { if (s.t === "mountain" || s.t === "volcano") foothills(g, w, s); });
    list.forEach(function (s) {
      // d'inverno la neve è ovunque; d'autunno le chiome si accendono
      fall = season === "autumn";
      M.drawThing(g, s, season === "winter" ? 1 : snowy(w, s));
      fall = false;
    });
    g.restore();
  }

  // Disegna un elemento con la sua grandezza, l'eventuale rotazione (r) e specchio (f); torna falso se non ha un disegno dipinto
  M.drawThing = function (g, s, snow) {
      var fn = DRAW[s.t];
      if (!fn) return false;
      g.save();
      g.translate(s.x, s.y);
      if (s.t === "bridge") { // tirato a mano (centro e mezzo percorso) o messo con un clic
        g.scale(s.s, s.s);
        if (s.dx !== undefined) span(g, Math.hypot(s.dx, s.dy) / s.s, Math.atan2(s.dy, s.dx), s.k);
        else span(g, 24, (s.r || 0) * (s.f ? -1 : 1), s.k);
        g.restore();
        return true;
      }
      if (s.r) g.rotate(s.r);
      g.scale(s.f ? -s.s : s.s, s.s);
      fn(g, s.v, snow || 0, s.k);
      g.restore();
      return true;
  };
})(window.TFS_MAP);
