/* Generatore di mappe: la tipologia "A colori", dipinta. Il terreno (mare, prati, boschi, neve, sabbia, terra arida e
   il rilievo sotto le montagne) lo calcola la scheda grafica punto per punto (WebGL); sopra, disegnati a mano uno per uno,
   ci sono fiumi, campi, strade, montagne, alberi e paesi (painted-stamps.js). Nessuna immagine esterna.
   Senza WebGL, render.js disegna la vecchia versione piatta. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var VERT = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";
  var FRAG = [
    "precision highp float;",
    "uniform sampler2D uA, uB, uR, uN;", // A: altezza, distanza dalla costa, bosco; B: neve, sabbia, arido; R: monti, colline, foreste
    "uniform vec2 uSize, uGrid; uniform float uK, uSeed;",
    // il caso viene da una tavoletta di numeri già pronta (uN): leggerla costa molto meno che calcolarlo ogni volta
    "float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture2D(uN, (i + f + 0.5) / 256.0).r; }",
    "float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.3; a *= 0.5; } return s / 0.9375; }",
    "float ridge(vec2 p) { float s = 0.0, a = 0.55; for (int i = 0; i < 4; i++) { float n = 1.0 - abs(noise(p) * 2.0 - 1.0); s += a * n * n; p = p * 2.1 + 9.1; a *= 0.5; } return s; }",
    "vec2 cell(vec2 p) { return (p / 4.0 + 0.5) / uGrid; }",
    // alberelli: uno per quadretto, spostato a caso; torna (copertura, luce)
    "vec2 canopy(vec2 p, float size, float amount) {",
    "  vec2 g = p / size, i = floor(g); float best = 0.0, light = 0.0, top = -9.0;",
    "  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {",
    "    vec2 c = i + vec2(float(x), float(y)); vec4 k = texture2D(uN, (c + 0.5) / 256.0); vec2 o = k.gb;",
    "    if (k.a > amount) continue;",
    "    vec2 d = g - c - 0.15 - o * 0.7; float r = 0.5 + 0.22 * k.r; float l = length(d * vec2(1.15, 1.0));",
    "    float cov = 1.0 - smoothstep(r - 0.14, r, l); float z = c.y + o.y;",
    "    if (cov > 0.05 && z > top) { top = z; best = cov; light = clamp(0.5 - (d.x + d.y) * 0.95 / r * 0.6 - smoothstep(r * 0.6, r, l) * 0.35, 0.0, 1.0) + (fract(k.r * 7.0) - 0.5) * 0.25; }",
    "  }",
    "  return vec2(best, light);",
    "}",
    "float elevation(vec2 p, float high) {",
    "  vec2 w = p + (vec2(noise(p / 23.0), noise(p / 23.0 + 40.0)) - 0.5) * 16.0;",
    "  vec3 m = texture2D(uR, w / uSize).rgb;",
    "  float e = fbm(p / 46.0) * 7.0 + ridge(p / 17.0) * 1.1;",
    "  if (high > 0.0) e += m.r * (0.25 + 1.25 * ridge(w / 30.0)) * 26.0 + m.g * (0.5 + fbm(w / 14.0)) * 7.0;",
    "  return e;",
    "}",
    "void main() {",
    "  vec2 p = vec2(gl_FragCoord.x, uSize.y * uK - gl_FragCoord.y) / uK;",
    "  vec2 q = p + uSeed;",
    "  vec2 warp = (vec2(fbm(q / 13.0), fbm(q / 13.0 + 31.0)) - 0.5) * 7.0;",
    "  vec4 A = texture2D(uA, cell(p + warp));",
    "  float h = A.r + (fbm(q / 7.0) - 0.5) * 0.022;",
    "  float land = smoothstep(0.497, 0.503, h);",
    "  float grain = noise(q * 0.9) - 0.5, soft = fbm(q / 70.0), mid = fbm(q / 19.0), fine = fbm(q / 4.5);",
    // mare: chiaro e verdastro sotto costa, blu profondo al largo, a chiazze come un acquerello
    "  float far = texture2D(uA, cell(p + warp * 3.0)).g;",
    "  vec2 swirl = q / 130.0 + vec2(fbm(q / 90.0), fbm(q / 90.0 + 12.0)) * 1.6;",
    "  float cloud = fbm(swirl);",
    "  vec3 sea = mix(vec3(0.36, 0.55, 0.56), vec3(0.17, 0.36, 0.45), smoothstep(0.02, 0.22, far + (mid - 0.5) * 0.12));",
    "  sea = mix(sea, vec3(0.08, 0.21, 0.31), smoothstep(0.18, 0.75, far + (soft - 0.5) * 0.5));",
    "  sea += (cloud - 0.5) * vec3(0.22, 0.25, 0.25) + (mid - 0.5) * 0.07 + (fine - 0.5) * 0.05;",
    "  sea = mix(sea, vec3(0.62, 0.74, 0.70), smoothstep(0.62, 0.80, cloud) * 0.30);",
    "  float wave = smoothstep(0.93, 1.0, sin((far * 40.0 + (mid - 0.5) * 2.2) * 6.2832 / 2.4));",
    "  sea += wave * (1.0 - smoothstep(0.03, 0.2, far)) * 0.10;",
    "  sea = mix(sea, vec3(0.80, 0.84, 0.74), smoothstep(0.455, 0.497, h) * (0.45 + 0.4 * mid));",
    // terra
    "  vec3 col = sea;",
    "  if (land > 0.001) {",
    "    vec4 B = texture2D(uB, cell(p + warp * 2.0));",
    "    float br = (fbm(q / 26.0) - 0.5) * 1.1 + (fine - 0.5) * 0.5;",
    "    float snow = smoothstep(0.30, 0.72, B.r + br), sand = smoothstep(0.30, 0.72, B.g + br), arid = smoothstep(0.30, 0.72, B.b + br);",
    "    float wood = smoothstep(0.32, 0.68, A.b + br * 0.8);",
    "    vec3 R = texture2D(uR, p / uSize).rgb;",
    "    wood = max(wood, smoothstep(0.18, 0.45, R.b + br * 0.35));",
    "    vec3 c = mix(vec3(0.40, 0.48, 0.21), vec3(0.62, 0.64, 0.33), smoothstep(0.32, 0.70, soft + (mid - 0.5) * 0.5));",
    "    c = mix(c, vec3(0.74, 0.68, 0.40), smoothstep(0.58, 0.74, fbm(q / 34.0 + 77.0)) * 0.7);",
    "    c = mix(c, mix(vec3(0.55, 0.38, 0.22), vec3(0.72, 0.55, 0.33), mid), arid);",
    "    vec3 dry = mix(vec3(0.84, 0.66, 0.37), vec3(0.95, 0.83, 0.54), smoothstep(0.3, 0.7, mid + (soft - 0.5)));",
    "    dry += (smoothstep(0.55, 0.95, sin((q.y + fbm(q / 40.0) * 90.0) / 4.2)) - 0.3) * 0.05;",
    "    c = mix(c, dry, sand);",
    "    c = mix(c, mix(vec3(0.83, 0.86, 0.87), vec3(0.97, 0.97, 0.95), smoothstep(0.3, 0.7, mid)), snow);",
    // il rilievo: roccia bruna sotto i monti, ombre da luce che viene da nord ovest
    "    vec3 near = texture2D(uR, p / uSize).rgb + texture2D(uR, (p + 9.0) / uSize).rgb + texture2D(uR, (p - 9.0) / uSize).rgb;",
    "    float high = near.r + near.g;",
    "    float e = elevation(p, high), ex = elevation(p + vec2(1.6, 0.0), high), ey = elevation(p + vec2(0.0, 1.6), high);",
    "    vec3 n = normalize(vec3((e - ex) / 1.6, (e - ey) / 1.6, 1.0));",
    "    float light = dot(n, normalize(vec3(-0.65, -0.55, 0.62)));",
    "    float rock = smoothstep(0.10, 0.55, R.r + (mid - 0.5) * 0.3);",
    "    vec3 stone = mix(vec3(0.53, 0.39, 0.25), vec3(0.74, 0.60, 0.42), fbm(q / 11.0));",
    "    stone = mix(stone, vec3(0.93, 0.94, 0.94), snow * 0.85);",
    "    c = mix(c, stone, rock * 0.85);",
    "    c *= 0.60 + 0.66 * clamp(light, 0.0, 1.0);",
    // boschi fitti, e alberi sparsi nei prati
    "    float open = (1.0 - rock) * (1.0 - sand) * (1.0 - arid * 0.8);",
    "    float scatter = smoothstep(0.56, 0.70, fbm(q / 38.0 + 140.0)) * 0.45;",
    "    float amount = max(wood * (1.0 - sand) * (1.0 - rock * 0.7), scatter * open * (1.0 - snow));",
    "    if (amount > 0.02) {",
    "      vec2 t = canopy(q, 6.4, min(1.0, amount * 1.15));",
    "      vec2 sh = canopy(q - vec2(2.0, 2.2), 6.4, min(1.0, amount * 1.15));",
    "      c = mix(c, c * 0.55, max(sh.x - t.x, 0.0) * 0.8);",
    "      c = mix(c, mix(c, vec3(0.20, 0.30, 0.13), 0.65), wood * (1.0 - sand) * (1.0 - rock) * 0.75);",
    "      vec3 leaf = mix(vec3(0.10, 0.19, 0.09), vec3(0.45, 0.55, 0.22), t.y);",
    "      leaf = mix(leaf, leaf * 0.55 + vec3(0.42, 0.46, 0.46), snow * 0.7);",
    "      c = mix(c, leaf, t.x);",
    "    }",
    "    c += grain * 0.07 + (fine - 0.5) * 0.09;",
    "    c = mix(c, vec3(0.86, 0.75, 0.52), (1.0 - smoothstep(0.503, 0.522, h)) * 0.75);", // spiaggia
    "    c = mix(c, vec3(0.20, 0.14, 0.08), (1.0 - smoothstep(0.503, 0.509, h)) * 0.7);", // filo di costa
    "    col = mix(sea, c, land);",
    "  }",
    // carta vecchia: macchie, pieghe e bordi bruniti
    "  col *= 0.95 + 0.1 * fbm(p / 210.0 + uSeed);",
    "  vec2 u = p / uSize, edge = min(u, 1.0 - u) * uSize;",
    "  float burn = 1.0 - smoothstep(0.0, 150.0, min(edge.x, edge.y) + (fbm(q / 60.0) - 0.5) * 110.0);",
    "  col = mix(col, col * vec3(0.55, 0.43, 0.28), burn * 0.75);",
    "  float fold = min(abs(u.x - 0.5) * uSize.x, abs(u.y - 0.5) * uSize.y);",
    "  col += (1.0 - smoothstep(0.0, 2.0, fold)) * 0.05 - (1.0 - smoothstep(2.0, 9.0, fold)) * step(2.0, fold) * 0.03;",
    "  col += grain * 0.035;",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  var gl = null, glCanvas = null, prog = null, loc = {}, tex = [], failed = false;

  function setup() {
    if (failed) return false;
    if (gl && !gl.isContextLost()) return true;
    glCanvas = document.createElement("canvas");
    gl = glCanvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
    var fp = gl && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    if (!gl || !fp.precision) { failed = true; return false; }
    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var v = shader(gl.VERTEX_SHADER, VERT), f = shader(gl.FRAGMENT_SHADER, FRAG);
    prog = gl.createProgram();
    if (!v || !f) { failed = true; return false; }
    gl.attachShader(prog, v);
    gl.attachShader(prog, f);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { failed = true; return false; }
    gl.useProgram(prog);
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["uA", "uB", "uR", "uN", "uSize", "uGrid", "uK", "uSeed"].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
    tex = [0, 1, 2].map(function (i) {
      var t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); });
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); });
      return t;
    });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    var table = new Uint8Array(256 * 256 * 4), r = M.rng(41);
    for (var i = 0; i < table.length; i++) table[i] = r() * 256;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.REPEAT); });
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
    done = sent = null;
    reliefKey = "";
    return true;
  }

  function upload(i, w, h, data) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex[i]);
    if (data.getContext) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }

  // il clima di ogni cella, dal seme (si calcola una volta per mappa)
  var zones = null;
  function climate(w) {
    if (zones && zones.seed === w.seed && zones.cols === w.cols && zones.rows === w.rows) return zones;
    var at = M.climate(w.seed, w.H), n = w.cols * w.rows;
    zones = { seed: w.seed, cols: w.cols, rows: w.rows, snow: new Uint8Array(n), sand: new Uint8Array(n), arid: new Uint8Array(n), wood: new Uint8Array(n) };
    for (var i = 0; i < n; i++) {
      var z = at((i % w.cols) * M.CELL, Math.floor(i / w.cols) * M.CELL);
      zones.snow[i] = z.snow * 255;
      zones.sand[i] = z.sand * 255;
      zones.arid[i] = z.arid * 255;
      zones.wood[i] = z.wood * (1 - z.snow * 0.5) * (1 - z.sand) * 255;
    }
    return zones;
  }

  // il terreno di base (altezze, costa, zone, anche quelle dipinte a mano): cambia solo con rev
  var dirty = null; // [x0, y0, x1, y1] in unità di mappa: il pezzo da ridipingere
  function touch(x0, y0, x1, y1) {
    dirty = dirty ? [Math.min(dirty[0], x0), Math.min(dirty[1], y0), Math.max(dirty[2], x1), Math.max(dirty[3], y1)] : [x0, y0, x1, y1];
  }

  var sent = null;
  function sendGround(w, rev) {
    if (sent && sent.world === w && sent.rev === rev) return;
    var n = w.cols * w.rows, A = new Uint8Array(n * 4), B = new Uint8Array(n * 4), z = climate(w);
    var far = new Int16Array(n).fill(-1), queue = [], i;
    for (i = 0; i < n; i++) if (w.h[i] >= M.SEA) { far[i] = 0; queue.push(i); }
    for (var k = 0; k < queue.length; k++) {
      var c = queue[k], x = c % w.cols;
      if (far[c] >= 40) continue;
      var nb = [x > 0 ? c - 1 : -1, x < w.cols - 1 ? c + 1 : -1, c - w.cols, c + w.cols];
      for (i = 0; i < 4; i++) if (nb[i] >= 0 && nb[i] < n && far[nb[i]] < 0) { far[nb[i]] = far[c] + 1; queue.push(nb[i]); }
    }
    for (i = 0; i < n; i++) {
      var v = Math.round(w.h[i] * 255), paint = w.paint ? w.paint[i] : 0, o = i * 4;
      A[o] = w.h[i] >= M.SEA ? Math.max(128, v) : Math.min(127, v);
      A[o + 1] = far[i] < 0 ? 255 : far[i] * 255 / 40;
      A[o + 2] = paint ? 0 : z.wood[i];
      B[o] = paint ? (paint === 2 ? 255 : 0) : z.snow[i];
      B[o + 1] = paint ? (paint === 3 ? 255 : 0) : z.sand[i];
      B[o + 2] = paint ? (paint === 4 ? 255 : 0) : z.arid[i];
      A[o + 3] = B[o + 3] = 255;
    }
    if (sent && sent.world === w) { // quali celle sono diverse da prima
      var x0 = w.cols, y0 = w.rows, x1 = -1, y1 = -1;
      for (i = 0; i < n * 4; i++) {
        if (A[i] === sent.A[i] && B[i] === sent.B[i]) continue;
        var cx = (i >> 2) % w.cols, cy = Math.floor((i >> 2) / w.cols);
        if (cx < x0) x0 = cx;
        if (cx > x1) x1 = cx;
        if (cy < y0) y0 = cy;
        if (cy > y1) y1 = cy;
      }
      // il margine copre le coste "stortate" e le sfumature (fino a una ventina di unità)
      if (x1 >= 0) touch(x0 * M.CELL - 24, y0 * M.CELL - 24, x1 * M.CELL + 24, y1 * M.CELL + 24);
    }
    upload(0, w.cols, w.rows, A);
    upload(1, w.cols, w.rows, B);
    sent = { world: w, rev: rev, A: A, B: B };
  }

  // il rilievo segue gli elementi messi sulla mappa: monti (rosso), colline (verde), foreste (blu)
  var relief = document.createElement("canvas"), reliefKey = "", reliefList = {};
  var LIFT = { mountain: [0, 40, 0.85], volcano: [0, 40, 0.9], mine: [0, 34, 0.7], cave: [0, 26, 0.5], hill: [1, 28, 0.8], forest: [2, 27, 0.75] };
  function sendRelief(w) {
    var list = w.stamps.filter(function (s) { return LIFT[s.t]; });
    var key = w.W + "x" + w.H + ":" + list.map(function (s) { return s.t[0] + s.x + "," + s.y + "," + Math.round(s.s * 10); }).join(";");
    if (key === reliefKey) return;
    reliefKey = key;
    var now = {}; // elementi aggiunti o tolti: si ridipinge attorno a loro
    list.forEach(function (s) { now[s.t + "," + s.x + "," + s.y + "," + Math.round(s.s * 10)] = [s.x, s.y, LIFT[s.t][1] * s.s + 30]; });
    [[now, reliefList], [reliefList, now]].forEach(function (p) {
      Object.keys(p[0]).forEach(function (k) {
        var q = p[0][k];
        if (!p[1][k]) touch(q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]);
      });
    });
    reliefList = now;
    relief.width = w.W / 4;
    relief.height = w.H / 4;
    var g = relief.getContext("2d");
    g.fillStyle = "#000000";
    g.fillRect(0, 0, relief.width, relief.height);
    g.globalCompositeOperation = "lighter";
    list.forEach(function (s) {
      var l = LIFT[s.t], x = s.x / 4, y = (s.y - (l[0] === 2 ? 4 : 10 * s.s)) / 4, r = l[1] * s.s / 4;
      var col = ["255,0,0", "0,255,0", "0,0,255"][l[0]];
      var grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(" + col + "," + l[2] + ")");
      grad.addColorStop(0.55, "rgba(" + col + "," + l[2] * 0.5 + ")");
      grad.addColorStop(1, "rgba(" + col + ",0)");
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    });
    g.globalCompositeOperation = "source-over";
    upload(2, 0, 0, relief);
  }

  var done = null;
  // il terreno dipinto, k punti per ogni unità di mappa; torna il canvas, o null se la scheda grafica non ce la fa.
  // Se è la stessa mappa alla stessa finezza, si ridipinge solo il pezzo cambiato.
  M.paintGround = function (w, rev, k) {
    if (!setup()) return null;
    sendGround(w, rev);
    sendRelief(w);
    var whole = !done || done.world !== w || done.k !== k;
    if (whole) {
      glCanvas.width = Math.round(w.W * k);
      glCanvas.height = Math.round(w.H * k);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.disable(gl.SCISSOR_TEST);
      gl.uniform1i(loc.uA, 0);
      gl.uniform1i(loc.uB, 1);
      gl.uniform1i(loc.uR, 2);
      gl.uniform1i(loc.uN, 3);
      gl.uniform2f(loc.uSize, w.W, w.H);
      gl.uniform2f(loc.uGrid, w.cols, w.rows);
      gl.uniform1f(loc.uK, k);
      gl.uniform1f(loc.uSeed, (Math.abs(w.seed) % 997) + 3.5);
    } else if (dirty) {
      var x = Math.max(0, Math.floor(dirty[0] * k)), y = Math.max(0, Math.floor(dirty[1] * k));
      var x2 = Math.min(glCanvas.width, Math.ceil(dirty[2] * k)), y2 = Math.min(glCanvas.height, Math.ceil(dirty[3] * k));
      if (x2 <= x || y2 <= y) dirty = null;
      else {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(x, Math.round(w.H * k) - y2, x2 - x, y2 - y); // WebGL conta le righe dal basso
      }
    }
    if (whole || dirty) gl.drawArrays(gl.TRIANGLES, 0, 3);
    dirty = null;
    if (gl.isContextLost() || gl.drawingBufferWidth < glCanvas.width) return null;
    done = { world: w, k: k };
    return glCanvas;
  };
})(window.TFS_MAP);
