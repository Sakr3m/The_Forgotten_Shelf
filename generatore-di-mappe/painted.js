/* Generatore di mappe: la tipologia "A colori", dipinta. Il terreno (mare, prati, boschi, neve, sabbia, terra arida e
   il rilievo sotto le montagne) lo calcola la scheda grafica punto per punto (WebGL); sopra, disegnati a mano uno per uno,
   ci sono fiumi, campi, strade, montagne, alberi e paesi (painted-stamps.js). Nessuna immagine esterna.
   Senza WebGL, render.js disegna la vecchia versione piatta. */

window.TFS_MAP = window.TFS_MAP || {};

(function (M) {
  var VERT = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";
  var FRAG = [
    "precision highp float;",
    "uniform sampler2D uA, uB, uR, uN, uC, uD, uE, uF;", // A: altezza, distanza dalla costa, bosco, acqua profonda/cristallina; B: neve, sabbia, arido, ghiaccio/palude; C: spiaggia, scogliera, scogli, distanza dal mare; D: neve, arido, verde e E: sabbia, cenere portati dagli elementi; R: monti, colline, foreste
    "uniform vec2 uSize, uGrid; uniform float uK, uSeed, uArt, uSeason; uniform vec2 uOff;",
    // il rumore è già pronto in uF (preparato una volta all'apertura): una lettura al posto di decine di calcoli per punto
    "vec4 FB(vec2 p) { return texture2D(uF, p / 32.0); }", // r e g: rumore a più ottave; b: a creste; a: grana fine
    "float fbm(vec2 p) { return FB(p).r; }",
    "vec2 cell(vec2 p) { return (p / 4.0 + 0.5) / uGrid; }",
    // uB e uC sono alte il doppio: sopra (k = 0) i dati di sempre, sotto (k = 1) i biomi aggiunti
    "vec2 part(vec2 c, float k) { return vec2(c.x, (clamp(c.y, 0.5 / uGrid.y, 1.0 - 0.5 / uGrid.y) + k) * 0.5); }",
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
    "  vec4 base = FB(p / 46.0);",
    "  float e = base.r * 7.0 + FB(p / 17.0).b * 1.1;",
    "  if (high > 0.0) {",
    "    vec2 w = p + (FB(p / 23.0).rg - 0.5) * 16.0;",
    "    vec3 m = texture2D(uR, w / uSize).rgb;",
    "    e += m.r * (0.25 + 1.25 * FB(w / 30.0).b) * 26.0 + m.g * (0.5 + FB(w / 14.0).r) * 7.0;",
    "  }",
    "  return e;",
    "}",
    "void main() {",
    "  vec2 p = vec2(gl_FragCoord.x + uOff.x, uOff.y - gl_FragCoord.y) / uK;",
    "  vec2 q = p + uSeed;",
    "  vec2 warp = (FB(q / 13.0).rg - 0.5) * 7.0;",
    "  vec4 A = texture2D(uA, cell(p + warp));",
    "  float h = A.r + (fbm(q / 7.0) - 0.5) * 0.022;",
    "  float land = smoothstep(0.497, 0.503, h);",
    "  vec4 soft4 = FB(q / 70.0), mid4 = FB(q / 19.0), fine4 = FB(q / 4.5);",
    "  float grain = texture2D(uF, q * 0.9 / 256.0).a - 0.5, soft = soft4.r, mid = mid4.r, fine = fine4.r;",
    "  vec4 C = texture2D(uC, part(cell(p + warp), 0.0));",
    "  vec3 sea = vec3(0.0);",
    // mare: chiaro e verdastro sotto costa, blu profondo al largo, a chiazze come un acquerello
    "  if (land < 0.999) {",
    "    float far = texture2D(uA, cell(p + warp * 3.0)).g * 0.6;",
    "    vec2 swirl = q / 130.0 + FB(q / 90.0).rg * 1.6;",
    "    float cloud = fbm(swirl);",
    "    sea = mix(vec3(0.36, 0.55, 0.56), vec3(0.17, 0.36, 0.45), smoothstep(0.02, 0.22, far + (mid - 0.5) * 0.12));",
    "    sea = mix(sea, vec3(0.08, 0.21, 0.31), smoothstep(0.18, 0.60, far + (soft - 0.5) * 0.4));",
    // acque dipinte: profonda, cristallina, ghiacciata, di palude
    "    vec2 at = p + warp * 2.0, wet = vec2(0.0);", // si guarda un po' attorno: un'acqua sfuma nell'altra
    "    wet += vec2(texture2D(uA, cell(at)).a, texture2D(uB, part(cell(at), 0.0)).a) * 0.2;",
    "    wet += vec2(texture2D(uA, cell(at + vec2(11.0, 4.0))).a, texture2D(uB, part(cell(at + vec2(11.0, 4.0)), 0.0)).a) * 0.2;",
    "    wet += vec2(texture2D(uA, cell(at - vec2(11.0, 4.0))).a, texture2D(uB, part(cell(at - vec2(11.0, 4.0)), 0.0)).a) * 0.2;",
    "    wet += vec2(texture2D(uA, cell(at + vec2(-4.0, 11.0))).a, texture2D(uB, part(cell(at + vec2(-4.0, 11.0)), 0.0)).a) * 0.2;",
    "    wet += vec2(texture2D(uA, cell(at - vec2(-4.0, 11.0))).a, texture2D(uB, part(cell(at - vec2(-4.0, 11.0)), 0.0)).a) * 0.2;",
    "    wet = (wet - 0.502) * 2.0 + (mid - 0.5) * 0.35;",
    "    float deep = smoothstep(0.08, 0.85, -wet.x), clear = smoothstep(0.08, 0.85, wet.x), ice = smoothstep(0.32, 0.62, wet.y), murk = smoothstep(0.08, 0.85, -wet.y);",
    "    sea = mix(sea, vec3(0.035, 0.10, 0.21), deep);",
    "    sea = mix(sea, mix(vec3(0.42, 0.80, 0.74), vec3(0.12, 0.55, 0.66), smoothstep(0.02, 0.4, far + (soft - 0.5) * 0.3)), clear);",
    "    sea = mix(sea, mix(vec3(0.30, 0.37, 0.22), vec3(0.19, 0.27, 0.19), mid), murk);",
    "    sea += (cloud - 0.5) * vec3(0.22, 0.25, 0.25) * (1.0 - deep * 0.5) + (mid - 0.5) * 0.07 + (fine - 0.5) * 0.05;",
    "    sea = mix(sea, vec3(0.62, 0.74, 0.70), smoothstep(0.62, 0.80, cloud) * 0.30 * (1.0 - deep) * (1.0 - murk));",
    "    float wave = smoothstep(0.93, 1.0, sin((far * 40.0 + (mid - 0.5) * 2.2) * 6.2832 / 2.4));",
    "    sea += wave * (1.0 - smoothstep(0.03, 0.2, far)) * 0.10 * (1.0 - ice);",
    "    sea = mix(sea, vec3(0.80, 0.84, 0.74), smoothstep(0.455, 0.497, h) * (0.45 + 0.4 * mid) * (1.0 - murk * 0.7));",
    "    if (ice > 0.01) {", // banchisa: lastre chiare con le crepe
    "      float crack = smoothstep(0.82, 0.97, FB(q / 26.0).b + (fine - 0.5) * 0.2);",
    "      vec3 frozen = mix(vec3(0.72, 0.82, 0.87), vec3(0.93, 0.96, 0.97), smoothstep(0.3, 0.7, mid + (soft - 0.5)));",
    "      sea = mix(sea, mix(frozen, vec3(0.36, 0.52, 0.63), crack * 0.8) + grain * 0.05, ice);",
    "    }",
    // lava: roccia fusa, con le colate più chiare
    "    float lava = 0.2 * (texture2D(uC, part(cell(at), 1.0)).g + texture2D(uC, part(cell(at + vec2(11.0, 4.0)), 1.0)).g + texture2D(uC, part(cell(at - vec2(11.0, 4.0)), 1.0)).g",
    "      + texture2D(uC, part(cell(at + vec2(-4.0, 11.0)), 1.0)).g + texture2D(uC, part(cell(at - vec2(-4.0, 11.0)), 1.0)).g);",
    "    lava = smoothstep(0.15, 0.80, lava + (mid - 0.5) * 0.3);",
    "    if (lava > 0.01) {",
    "      vec3 melt = mix(vec3(0.42, 0.06, 0.03), vec3(0.88, 0.27, 0.05), smoothstep(0.3, 0.72, fbm(q / 23.0 + FB(q / 40.0).rg)));",
    "      float run = FB((q + FB(q / 31.0).rg * 24.0) / 21.0).b;",
    "      melt = mix(melt, vec3(1.0, 0.62, 0.10), smoothstep(0.74, 0.88, run));",
    "      melt = mix(melt, vec3(1.0, 0.93, 0.52), smoothstep(0.88, 0.97, run));",
    "      sea = mix(sea, melt + grain * 0.06, lava);",
    "    }",
    "    float shoal = A.g * 24.0;", // celle di distanza dalla costa
    "    if (C.b > 0.02 && h < 0.5 && shoal < 9.0) {", // scogli: sassi sparsi davanti alla costa, con la schiuma attorno
    "      vec2 g = q / 8.0, i = floor(g);",
    "      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {",
    "        vec2 c = i + vec2(float(x), float(y)); vec4 k = texture2D(uN, (c + 57.5) / 256.0);",
    "        if (k.a > 0.62 * (1.0 - shoal / 11.0)) continue;",
    "        vec2 d = g - c - 0.15 - k.gb * 0.7; float r = 0.16 + 0.3 * k.r; float l = length(d * vec2(1.0, 1.35)) + (fine - 0.5) * 0.22;",
    "        float on = smoothstep(0.02, 0.4, C.b);",
    "        sea = mix(sea, vec3(0.86, 0.91, 0.88), (1.0 - smoothstep(r, r + 0.2, l)) * 0.75 * on);",
    "        vec3 stone = mix(vec3(0.24, 0.18, 0.12), vec3(0.72, 0.62, 0.45), clamp(0.5 - (d.x + d.y) / r * 0.45, 0.0, 1.0));",
    "        sea = mix(sea, stone, (1.0 - smoothstep(r - 0.07, r, l)) * on);",
    "      }",
    "    }",
    "  }",
    // terra
    "  vec3 col = sea;",
    "  if (land > 0.001) {",
    "    vec4 B = texture2D(uB, part(cell(p + warp * 2.0), 0.0));",
    "    float br = (fbm(q / 26.0) - 0.5) * 1.1 + (fine - 0.5) * 0.5;",
    "    vec2 spot = p + warp * 2.0; float wooded = A.b * 0.36;", // si guarda attorno: un terreno sfuma nell'altro
    "    B *= 0.36;",
    "    vec4 G = texture2D(uB, part(cell(spot), 1.0)) * 0.36;", // tundra, savana, steppa, vulcanico
    "    float K = texture2D(uC, part(cell(spot), 1.0)).r * 0.36;", // corrotto
    "    for (int i = 0; i < 4; i++) { vec2 off = i == 0 ? vec2(9.0, 4.0) : i == 1 ? vec2(-9.0, -4.0) : i == 2 ? vec2(-4.0, 9.0) : vec2(4.0, -9.0);",
    "      B += texture2D(uB, part(cell(spot + off), 0.0)) * 0.16; G += texture2D(uB, part(cell(spot + off), 1.0)) * 0.16; K += texture2D(uC, part(cell(spot + off), 1.0)).r * 0.16; wooded += texture2D(uA, cell(p + warp + off * 0.7)).b * 0.16; }",
    "    float snow = smoothstep(0.14, 0.82, B.r + br * 0.85), sand = smoothstep(0.22, 0.78, B.g + br * 0.85), arid = smoothstep(0.08, 0.95, B.b + br * 0.8);",
    "    float wood = smoothstep(0.12, 0.85, wooded + br * 0.55 + (mid - 0.5) * 1.3);",
    "    float shingle = smoothstep(0.55, 0.85, min(B.r, B.g) + br * 0.3);", // spiaggia dipinta
    "    snow *= 1.0 - shingle; sand = max(sand, shingle);",
    "    vec3 R = texture2D(uR, p / uSize).rgb;",
    "    vec3 D = texture2D(uD, (p + warp * 2.0) / uSize).rgb; vec2 E = texture2D(uE, (p + warp * 2.0) / uSize).rg;",
    "    float green = smoothstep(0.12, 0.45, D.b + br * 0.3), cold = smoothstep(0.12, 0.45, D.r + br * 0.3);",
    "    float dust = smoothstep(0.04, 0.70, D.g + br * 0.3), dune = smoothstep(0.12, 0.45, E.r + br * 0.3), ash = smoothstep(0.12, 0.5, E.g + br * 0.35);",
    "    snow *= 1.0 - green; sand *= 1.0 - green; arid *= 1.0 - green;",
    "    snow = max(snow, cold); sand *= 1.0 - cold; arid *= 1.0 - cold; wood *= 1.0 - cold * 0.5;",
    "    arid = max(arid, dust); snow *= 1.0 - dust; sand *= 1.0 - dust; wood *= 1.0 - dust;",
    "    sand = max(sand, dune); snow *= 1.0 - dune; arid *= 1.0 - dune; wood *= 1.0 - dune;",
    "    snow *= 1.0 - ash; sand *= 1.0 - ash; wood *= 1.0 - ash;",
    // le stagioni
    "    if (uSeason > 2.5) snow = max(snow, smoothstep(0.18, 0.62, fbm(q / 55.0) + (fine - 0.5) * 0.3 + 0.12) * (1.0 - sand));",
    "    vec3 c = mix(vec3(0.50, 0.57, 0.27), vec3(0.58, 0.63, 0.32), smoothstep(0.35, 0.65, mid + (soft - 0.5) * 0.4));",
    "    c = mix(c, mix(vec3(0.21, 0.32, 0.15), vec3(0.31, 0.42, 0.19), mid) + (fine4.g - 0.5) * 0.2 + (soft - 0.5) * 0.12, wood * 0.94);",
    "    if (uSeason > 0.5 && uSeason < 1.5) c = mix(c, c * vec3(1.20, 1.04, 0.72), 0.75 * (1.0 - wood));",
    "    if (uSeason > 1.5 && uSeason < 2.5) c = mix(c, mix(c * vec3(1.14, 0.93, 0.70), mix(vec3(0.55, 0.22, 0.08), vec3(0.80, 0.52, 0.14), smoothstep(0.3, 0.7, mid + (fine - 0.5))), wood), 0.85);",
    "    c = mix(c, mix(vec3(0.56, 0.43, 0.23), vec3(0.70, 0.58, 0.33), mid) + (fine4.g - 0.5) * 0.14, arid * (0.78 + 0.22 * soft));",
    "    vec3 dry = mix(vec3(0.84, 0.66, 0.37), vec3(0.95, 0.83, 0.54), smoothstep(0.3, 0.7, mid + (soft - 0.5)));",
    "    dry += (smoothstep(0.55, 0.95, sin((q.y + fbm(q / 40.0) * 90.0) / 4.2)) - 0.3) * 0.05;",
    "    c = mix(c, dry, sand);",
    "    c = mix(c, mix(vec3(0.83, 0.86, 0.87), vec3(0.97, 0.97, 0.95), smoothstep(0.3, 0.7, mid)), snow);",
    "    c = mix(c, mix(vec3(0.93, 0.82, 0.55), vec3(0.98, 0.91, 0.69), fine) + grain * 0.08, shingle);",
    "    c = mix(c, mix(vec3(0.20, 0.17, 0.16), vec3(0.38, 0.31, 0.27), fine), ash * 0.85);",
    // i biomi aggiunti coprono il colore di sotto, qualunque elemento ci sia sopra
    "    vec4 more = smoothstep(vec4(0.15), vec4(0.85), G + br * 0.55);",
    "    float rot = smoothstep(0.15, 0.85, K + br * 0.55);",
    "    vec3 tundra = mix(vec3(0.43, 0.50, 0.45), vec3(0.62, 0.68, 0.64), smoothstep(0.3, 0.7, mid));",
    "    tundra = mix(tundra, vec3(0.93, 0.95, 0.95), smoothstep(0.62, 0.74, fine4.g + (soft - 0.5) * 0.4) * 0.9);",
    "    c = mix(c, tundra, more.x);",
    "    if (more.y > 0.01) {", // savana: erba dorata e qualche acacia
    "      vec3 gold = mix(vec3(0.72, 0.52, 0.18), vec3(0.85, 0.68, 0.30), smoothstep(0.3, 0.7, mid + (soft - 0.5))) + (fine4.g - 0.5) * 0.22;",
    "      vec2 bush = canopy(q, 19.0, 0.22);",
    "      gold = mix(gold, mix(vec3(0.20, 0.27, 0.09), vec3(0.40, 0.46, 0.16), bush.y), bush.x);",
    "      c = mix(c, gold, more.y);",
    "    }",
    "    vec3 steppe = mix(vec3(0.67, 0.61, 0.39), vec3(0.82, 0.75, 0.51), smoothstep(0.3, 0.7, mid));",
    "    steppe -= smoothstep(0.55, 0.95, sin((q.y + fbm(q / 24.0) * 46.0) / 1.9)) * 0.15;",
    "    c = mix(c, steppe, more.z);",
    "    if (uSeason > 2.5) c = mix(c, vec3(0.94, 0.95, 0.94), smoothstep(0.30, 0.70, fbm(q / 55.0) + (fine - 0.5) * 0.3 + 0.12) * max(more.x, max(more.y, more.z)) * 0.8);",
    "    if (more.w > 0.01) {", // vulcanico: roccia nera e crepe di fuoco
    "      vec3 burnt = mix(vec3(0.14, 0.12, 0.13), vec3(0.29, 0.25, 0.25), mid) + (fine4.g - 0.5) * 0.14;",
    "      float crack = FB((q + FB(q / 11.0).rg * 9.0) / 15.0).b;",
    "      burnt = mix(burnt, vec3(0.86, 0.25, 0.10), smoothstep(0.80, 0.90, crack));",
    "      burnt = mix(burnt, vec3(1.0, 0.70, 0.22), smoothstep(0.91, 0.97, crack));",
    "      c = mix(c, burnt, more.w);",
    "    }",
    "    if (rot > 0.01) {", // corrotto: viola, con chiazze annerite e spore
    "      vec3 sick = mix(vec3(0.27, 0.12, 0.34), vec3(0.47, 0.22, 0.55), mid);",
    "      sick = mix(sick, vec3(0.10, 0.02, 0.14), smoothstep(0.55, 0.70, fbm(q / 8.0)));",
    "      sick = mix(sick, vec3(0.78, 0.45, 0.88), smoothstep(0.73, 0.80, fine4.g) * 0.8);",
    "      c = mix(c, sick, rot);",
    "    }",
    // il rilievo: roccia bruna sotto i monti, ombre da luce che viene da nord ovest
    "    vec3 near = texture2D(uR, p / uSize).rgb + texture2D(uR, (p + 9.0) / uSize).rgb + texture2D(uR, (p - 9.0) / uSize).rgb;",
    "    float high = near.r + near.g;",
    "    float e = elevation(p, high), ex = elevation(p + vec2(1.6, 0.0), high), ey = elevation(p + vec2(0.0, 1.6), high);",
    "    vec3 n = normalize(vec3((e - ex) / 1.6, (e - ey) / 1.6, 1.0));",
    "    float light = dot(n, normalize(vec3(-0.65, -0.55, 0.62)));",
    "    float rock = smoothstep(0.10, 0.55, R.r + (mid - 0.5) * 0.3);",
    "    vec3 stone = mix(vec3(0.53, 0.39, 0.25), vec3(0.74, 0.60, 0.42), fbm(q / 11.0));",
    "    stone = mix(stone, vec3(0.93, 0.94, 0.94), snow * 0.85);",
    "    stone = mix(stone, stone * vec3(0.40, 0.36, 0.38), more.w);",
    "    stone = mix(stone, stone * vec3(0.70, 0.45, 0.90), rot);",
    "    c = mix(c, stone, rock * 0.85);",
    "    c *= 0.60 + 0.66 * clamp(light, 0.0, 1.0);",
    // boschi fitti, e alberi sparsi nei prati
    "    float grove = smoothstep(0.18, 0.45, R.b + br * 0.35);", // gli alberi ci sono solo dove qualcuno ha messo un bosco
    "    float amount = grove * (1.0 - sand) * (1.0 - rock * 0.7) * (1.0 - more.w);",
    "    if (amount > 0.02) {",
    "      vec2 t = canopy(q, 6.4, min(1.0, amount * 1.15));",
    "      vec2 sh = canopy(q - vec2(2.0, 2.2), 6.4, min(1.0, amount * 1.15));",
    "      c = mix(c, c * 0.55, max(sh.x - t.x, 0.0) * 0.8);",
    "      c = mix(c, mix(c, vec3(0.20, 0.30, 0.13), 0.65), grove * (1.0 - sand) * (1.0 - rock) * 0.75);",
    "      vec3 leaf = mix(vec3(0.10, 0.19, 0.09), vec3(0.45, 0.55, 0.22), t.y);",
    "      leaf = mix(leaf, leaf * 0.55 + vec3(0.42, 0.46, 0.46), snow * 0.7);",
    "      if (uSeason > 1.5 && uSeason < 2.5) leaf = mix(leaf, mix(vec3(0.50, 0.16, 0.06), vec3(0.93, 0.62, 0.15), t.y), smoothstep(0.25, 0.75, mid + (fine - 0.5) * 0.6));",
    "      leaf = mix(leaf, leaf * vec3(1.5, 0.6, 1.9), rot);",
    "      c = mix(c, leaf, t.x);",
    "    }",
    "    c += grain * 0.07 + (fine - 0.5) * 0.09;",
    "    c = mix(c, vec3(0.20, 0.14, 0.08), (1.0 - smoothstep(0.503, 0.509, h)) * 0.7);", // filo di costa
    "    float inland = C.a * 10.0 + (mid - 0.5) * 2.4 + (fine - 0.5);", // celle di distanza dal mare
    "    float beach = smoothstep(0.1, 0.5, C.r) * (1.0 - smoothstep(2.8, 4.2, inland));",
    "    c = mix(c, mix(vec3(0.93, 0.82, 0.55), vec3(0.98, 0.91, 0.69), fine) + grain * 0.08, beach);",
    "    float cliff = smoothstep(0.1, 0.5, C.g);",
    "    if (cliff > 0.01) {", // parete alta dove guarda a sud (si vede di fronte), orlo di roccia altrove
    "      float low = texture2D(uA, cell(p + warp + vec2(0.0, 13.0 + (mid - 0.5) * 10.0))).r;",
    "      float face = max(1.0 - smoothstep(0.47, 0.51, low), 1.0 - smoothstep(1.2, 2.2, inland));",
    "      vec3 wall = mix(vec3(0.23, 0.16, 0.11), vec3(0.62, 0.50, 0.34), smoothstep(0.25, 0.75, texture2D(uF, vec2(q.x / 2.6, q.y / 17.0) / 256.0).a + (fine - 0.5) * 0.5));",
    "      c = mix(c, wall, face * cliff);",
    "      float up = 1.0 - smoothstep(0.47, 0.51, texture2D(uA, cell(p + warp + vec2(0.0, 17.0 + (mid - 0.5) * 10.0))).r);",
    "      c = mix(c, vec3(0.87, 0.77, 0.54), clamp(up - face, 0.0, 1.0) * cliff * 0.9);", // il ciglio in luce
    "    }",
    "    col = mix(sea, c, land);",
    "  }",
    // carta vecchia: macchie e bordi appena in ombra
    "  if (uArt > 0.5) {",
    "    float lum = dot(col, vec3(0.30, 0.59, 0.11));",
    "    float shoal = texture2D(uA, cell(p + warp)).g * 24.0 + (mid - 0.5) * 0.8;",
    "    float rim = 1.0 - smoothstep(0.004, 0.016, abs(h - 0.5));",
    "    if (uArt < 1.5) {", // acquerello: colori stemperati, carta che traspare, pigmento raccolto sui bordi
    "      vec3 wash = mix(vec3(lum), col, 1.25);",
    "      wash = mix(wash, vec3(0.97, 0.95, 0.89), clamp(0.24 + (fbm(q / 150.0) - 0.5) * 0.45 + (soft - 0.5) * 0.12, 0.0, 0.55));",
    "      wash *= 1.0 - (1.0 - smoothstep(0.004, 0.05, abs(h - 0.5))) * 0.22;",
    "      col = wash + (fine - 0.5) * 0.06 + grain * 0.07;",
    "    } else if (uArt < 2.5) {", // atlante antico: seppia con un ricordo dei colori, mare chiaro con le linee di costa
    "      vec3 old = mix(vec3(0.33, 0.22, 0.12), vec3(0.95, 0.86, 0.63), smoothstep(0.08, 0.88, lum));",
    "      vec3 ground = mix(old, col * vec3(1.18, 1.02, 0.74), 0.38);",
    "      vec3 tide = mix(vec3(0.63, 0.68, 0.56), vec3(0.77, 0.73, 0.55), smoothstep(0.0, 14.0, shoal)) + (soft - 0.5) * 0.10;",
    "      tide = mix(tide, vec3(0.30, 0.28, 0.20), smoothstep(0.80, 0.97, sin(shoal * 3.6)) * (1.0 - smoothstep(1.0, 6.0, shoal)) * 0.55);",
    "      col = mix(tide, ground, land);",
    "      col = mix(col, vec3(0.24, 0.15, 0.07), rim * 0.8) + grain * 0.06;",
    "    } else {", // incisione: inchiostro su carta, tratteggio più fitto dove il terreno è scuro
    "      vec3 paper = vec3(0.93, 0.89, 0.78) + (soft - 0.5) * 0.08, black = vec3(0.16, 0.12, 0.09);",
    "      float dark = smoothstep(0.62, 0.22, lum);",
    "      float one = smoothstep(0.55, 0.90, sin((p.x + p.y + (mid - 0.5) * 6.0) * 1.25));",
    "      float two = smoothstep(0.55, 0.90, sin((p.x - p.y + (mid - 0.5) * 6.0) * 1.25));",
    "      float ink = one * dark * 0.75 + two * smoothstep(0.55, 1.0, dark) * 0.65;",
    "      vec3 ground = mix(paper * (0.80 + 0.25 * smoothstep(0.2, 0.75, lum)), black, clamp(ink, 0.0, 0.85));",
    "      float wave = smoothstep(0.82, 0.98, sin(shoal * 3.2)) * (1.0 - smoothstep(0.8, 7.0, shoal));",
    "      vec3 tide = mix(paper * 0.93, black, wave * 0.6);",
    "      col = mix(tide, ground, land);",
    "      col = mix(col, black, rim * 0.95) + grain * 0.08;",
    "    }",
    "  }",
    "  col *= 0.95 + 0.1 * fbm(p / 210.0 + uSeed);",
    "  vec2 u = p / uSize, edge = min(u, 1.0 - u) * uSize;",
    "  float burn = 1.0 - smoothstep(0.0, 150.0, min(edge.x, edge.y) + (fbm(q / 60.0) - 0.5) * 110.0);",
    "  col *= 1.0 - burn * 0.28;",
    "  col += grain * 0.035;",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  // Prepara le texture di rumore: si disegna una volta sola, all'apertura, e poi si legge soltanto
  var BAKE = [
    "precision highp float;",
    "uniform sampler2D uN;",
    "float val(vec2 p, float period, vec2 off) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);",
    "  vec2 a = mod(i, period), b = mod(i + 1.0, period);",
    "  float v00 = texture2D(uN, (a + off + 0.5) / 256.0).r, v10 = texture2D(uN, (vec2(b.x, a.y) + off + 0.5) / 256.0).r;",
    "  float v01 = texture2D(uN, (vec2(a.x, b.y) + off + 0.5) / 256.0).r, v11 = texture2D(uN, (b + off + 0.5) / 256.0).r;",
    "  return mix(mix(v00, v10, f.x), mix(v01, v11, f.x), f.y); }",
    "float sum(vec2 p, vec2 off) { float s = 0.0, a = 0.5, f = 1.0; for (int i = 0; i < 4; i++) { s += a * val(p * f, 32.0 * f, off + float(i) * 17.0); f *= 2.0; a *= 0.5; } return s / 0.9375; }",
    "float crest(vec2 p) { float s = 0.0, a = 0.55, f = 1.0; for (int i = 0; i < 4; i++) { float n = 1.0 - abs(val(p * f, 32.0 * f, vec2(61.0 + float(i) * 13.0, 5.0)) * 2.0 - 1.0); s += a * n * n; f *= 2.0; a *= 0.5; } return s; }",
    "void main() { vec2 p = gl_FragCoord.xy / 1024.0 * 32.0;",
    "  gl_FragColor = vec4(sum(p, vec2(0.0)), sum(p, vec2(97.0, 43.0)), crest(p), val(p * 8.0, 256.0, vec2(11.0, 131.0))); }"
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
    var v = shader(gl.VERTEX_SHADER, VERT);
    function program(src) {
      var f = shader(gl.FRAGMENT_SHADER, src), p = gl.createProgram();
      if (!v || !f) return null;
      gl.attachShader(p, v);
      gl.attachShader(p, f);
      gl.bindAttribLocation(p, 0, "a");
      gl.linkProgram(p);
      return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    }
    prog = program(FRAG);
    var bake = program(BAKE);
    if (!prog || !bake) { failed = true; return false; }
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    ["uA", "uB", "uR", "uN", "uC", "uD", "uE", "uF", "uSize", "uGrid", "uK", "uSeed", "uArt", "uSeason", "uOff"].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
    tex = [0, 1, 2, 4, 5, 6].map(function (i) { // la 3 è la tavoletta del caso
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
    // la texture del rumore pronto (unità 7)
    var baked = gl.createTexture(), buffer = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, baked);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.REPEAT); });
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, baked, 0);
    gl.activeTexture(gl.TEXTURE0); // mentre si scrive nella texture non la si deve leggere
    gl.useProgram(bake);
    gl.uniform1i(gl.getUniformLocation(bake, "uN"), 3);
    gl.viewport(0, 0, 1024, 1024);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(prog);
    done = sent = null;
    reliefKey = "";
    return true;
  }

  function upload(i, w, h, data) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex[i < 3 ? i : i - 1]);
    if (data.getContext) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }

  var part = null;
  function uploadPart(i, cols, x0, y0, x1, y1, data) {
    var w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (!part || part.length < w * h * 4) part = new Uint8Array(data.length);
    for (var y = 0; y < h; y++) part.set(data.subarray(((y0 + y) * cols + x0) * 4, ((y0 + y) * cols + x1 + 1) * 4), y * w * 4);
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex[i < 3 ? i : i - 1]);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, part);
  }

  // il terreno di base (altezze, costa, zone, anche quelle dipinte a mano): cambia solo con rev
  var dirty = null; // [x0, y0, x1, y1] in unità di mappa: il pezzo da ridipingere
  function touch(x0, y0, x1, y1) {
    dirty = dirty ? [Math.min(dirty[0], x0), Math.min(dirty[1], y0), Math.max(dirty[2], x1), Math.max(dirty[3], y1)] : [x0, y0, x1, y1];
  }

  // Distanza (in celle, circa) dalle celle di partenza e quale di esse è la più vicina: due passate, molto più svelto
  // di un'esplorazione cella per cella
  function nearest(cols, rows, from, dist, src) {
    var n = cols * rows, i, x, y;
    for (i = 0; i < n; i++) { dist[i] = from(i) ? 0 : 30000; src[i] = i; }
    function look(j, cost) { if (dist[j] + cost < dist[i]) { dist[i] = dist[j] + cost; src[i] = src[j]; } }
    for (y = 0, i = 0; y < rows; y++) for (x = 0; x < cols; x++, i++) {
      if (!dist[i]) continue;
      if (x) look(i - 1, 5);
      if (y) { look(i - cols, 5); if (x) look(i - cols - 1, 7); if (x < cols - 1) look(i - cols + 1, 7); }
    }
    for (y = rows - 1, i = n - 1; y >= 0; y--) for (x = cols - 1; x >= 0; x--, i--) {
      if (!dist[i]) continue;
      if (x < cols - 1) look(i + 1, 5);
      if (y < rows - 1) { look(i + cols, 5); if (x) look(i + cols - 1, 7); if (x < cols - 1) look(i + cols + 1, 7); }
    }
  }

  var sent = null, work = null;
  var SIGN = [[128, 128], [0, 128], [255, 128], [128, 255], [128, 0], [128, 128]]; // mare, profondo, cristallino, ghiacciato, palude, lava (canale suo)
  // Mentre si dipinge cambia un angolo di mappa: si rifà solo quello. Oltre REACH celle un cambiamento non si sente più
  // (la distanza più lunga che conta è di 24 celle).
  var REACH = 26;
  function sendGround(w, rev) {
    var view = M.visualGround(w, rev); // con gli estuari alle foci (water.js)
    if (sent && sent.world === w && sent.rev === rev && sent.mouths === view.key) return;
    var cols = w.cols, rows = w.rows, n = cols * rows, i, x, y, h = view.h, SEA = M.SEA;
    var paint = w.paint, water = view.water, coast = w.coast;
    var same = sent && sent.world === w && sent.h.length === n;
    var ux0 = 0, uy0 = 0, ux1 = cols - 1, uy1 = rows - 1; // le celle da rifare
    if (same) {
      var ph = sent.h, pp = sent.paint, pw = sent.water, pc = sent.coast;
      var x0 = cols, y0 = rows, x1 = -1, y1 = -1;
      for (i = 0; i < n; i++) {
        if (h[i] === ph[i] && (paint ? paint[i] : 0) === pp[i] && (water ? water[i] : 0) === pw[i] && (coast ? coast[i] : 0) === pc[i]) continue;
        x = i % cols; y = (i - x) / cols;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      if (x1 < 0) { sent.rev = rev; sent.mouths = view.key; return; }
      ux0 = Math.max(0, x0 - REACH); uy0 = Math.max(0, y0 - REACH);
      ux1 = Math.min(cols - 1, x1 + REACH); uy1 = Math.min(rows - 1, y1 + REACH);
    }
    // per le distanze si guarda anche un giro più in là
    var ox = Math.max(0, ux0 - REACH), oy = Math.max(0, uy0 - REACH);
    var cw = Math.min(cols, ux1 + REACH + 1) - ox, ch = Math.min(rows, uy1 + REACH + 1) - oy;
    if (!work || work.n !== n) work = { n: n, far: new Int16Array(n), dry: new Int32Array(n), deep: new Int16Array(n), wet: new Int32Array(n) };
    var far = work.far, dry = work.dry, deep = work.deep, wet = work.wet;
    function at(l) { var lx = l % cw; return ((l - lx) / cw + oy) * cols + ox + lx; }
    nearest(cw, ch, function (l) { return h[at(l)] >= SEA; }, far, dry);
    nearest(cw, ch, function (l) { return h[at(l)] < SEA; }, deep, wet);
    var A = same ? sent.A : new Uint8Array(n * 4), B = same ? sent.B : new Uint8Array(n * 8), C = same ? sent.C : new Uint8Array(n * 8), half = n * 4;
    var tx0 = cols, ty0 = rows, tx1 = -1, ty1 = -1; // le celle che risultano diverse da prima
    for (y = uy0; y <= uy1; y++) {
      for (x = ux0; x <= ux1; x++) {
        i = y * cols + x;
        var l = (y - oy) * cw + x - ox, o = i * 4, land = h[i] >= SEA, v = Math.round(h[i] * 255);
        // il bioma e il tipo d'acqua continuano oltre la riva, così sfumando non spunta un altro colore
        // (se nel riquadro guardato quella riva non c'è, è lontanissima: resta com'era)
        var found = !same || land || far[l] < 30000, ground = found && paint ? paint[land ? i : at(dry[l])] : 0;
        var a0 = land ? Math.max(128, v) : Math.min(127, v);
        var a1 = far[l] >= 120 ? 255 : far[l] * 255 / 120 | 0; // fino a 24 celle
        var a2 = found ? (ground === 5 ? 255 : 0) : A[o + 2];
        var b0 = found ? (ground === 2 || ground === 6 ? 255 : 0) : B[o]; // la spiaggia (6) accende neve e sabbia insieme
        var b1 = found ? (ground === 3 || ground === 6 ? 255 : 0) : B[o + 1];
        var b2 = found ? (ground === 4 ? 255 : 0) : B[o + 2];
        var a3 = A[o + 3], b3 = B[o + 3];
        if (!same || !land || deep[l] < 30000) {
          var sea = SIGN[water ? water[land ? at(wet[l]) : i] : 0];
          a3 = sea[0]; b3 = sea[1];
        }
        // la seconda metà: tundra, savana, steppa, vulcanico (B) e corrotto, lava (C)
        var p = o + half, changed = false, k, value;
        for (k = 0; k < 4; k++) {
          value = found ? (ground === 7 + k ? 255 : 0) : B[p + k];
          if (value !== B[p + k]) { B[p + k] = value; changed = true; }
        }
        value = found ? (ground === 11 ? 255 : 0) : C[p];
        if (value !== C[p]) { C[p] = value; changed = true; }
        if (!same || !land || deep[l] < 30000) {
          value = water && water[land ? at(wet[l]) : i] === 5 ? 255 : 0;
          if (value !== C[p + 1]) { C[p + 1] = value; changed = true; }
        }
        var shore = coast ? coast[i] : 0;
        var c0 = shore === 1 ? 255 : 0, c1 = shore === 2 ? 255 : 0, c2 = shore === 3 ? 255 : 0;
        var c3 = deep[l] >= 50 ? 255 : deep[l] * 255 / 50 | 0; // fino a 10 celle
        if (same && (changed || a0 !== A[o] || a1 !== A[o + 1] || a2 !== A[o + 2] || a3 !== A[o + 3] || b0 !== B[o] || b1 !== B[o + 1] || b2 !== B[o + 2] || b3 !== B[o + 3]
          || c0 !== C[o] || c1 !== C[o + 1] || c2 !== C[o + 2] || c3 !== C[o + 3])) {
          if (x < tx0) tx0 = x;
          if (x > tx1) tx1 = x;
          if (y < ty0) ty0 = y;
          if (y > ty1) ty1 = y;
        }
        A[o] = a0; A[o + 1] = a1; A[o + 2] = a2; A[o + 3] = a3;
        B[o] = b0; B[o + 1] = b1; B[o + 2] = b2; B[o + 3] = b3;
        C[o] = c0; C[o + 1] = c1; C[o + 2] = c2; C[o + 3] = c3;
      }
    }
    if (same) {
      // il margine copre le coste "stortate" e le sfumature (fino a una quarantina di unità)
      if (tx1 >= 0) {
        touch(tx0 * M.CELL - 40, ty0 * M.CELL - 40, tx1 * M.CELL + 40, ty1 * M.CELL + 40);
        uploadPart(0, cols, tx0, ty0, tx1, ty1, A);
        uploadPart(1, cols, tx0, ty0, tx1, ty1, B);
        uploadPart(1, cols, tx0, ty0 + rows, tx1, ty1 + rows, B);
        uploadPart(4, cols, tx0, ty0, tx1, ty1, C);
        uploadPart(4, cols, tx0, ty0 + rows, tx1, ty1 + rows, C);
      }
    } else {
      upload(0, cols, rows, A);
      upload(1, cols, rows * 2, B);
      upload(4, cols, rows * 2, C);
    }
    function copy(a) { return a ? Uint8Array.from(a) : new Uint8Array(n); }
    sent = { world: w, rev: rev, mouths: view.key, A: A, B: B, C: C, h: Float32Array.from(h), paint: copy(paint), water: copy(water), coast: copy(coast) };
  }

  // il rilievo segue gli elementi messi sulla mappa: monti (rosso), colline (verde), foreste (blu)
  var LIFT = { mountain: [0, 40, 0.85], volcano: [0, 40, 0.9], mine: [0, 34, 0.7], cave: [0, 26, 0.5], hill: [1, 28, 0.8], forest: [2, 27, 0.75] };
  // e il terreno che portano con sé: [immagine, canale, raggio] (immagine 0: neve, arido, verde; 1: sabbia, cenere)
  var SNOW = [0, 0], ARID = [0, 1], GREEN = [0, 2], SAND = [1, 0], ASH = [1, 1];
  // Ogni elemento tinge un po'; vicini si sommano: un monte solo lascia una chiazza, tanti coprono la zona
  function ground(s) {
    var peak = { snow: SNOW, cap: ARID, arid: ARID, green: GREEN }[s.k];
    if (s.t === "mountain") return peak ? [[peak, 60, 0.5]] : [];
    if (s.t === "hill") return peak ? [[peak, 40, 0.5]] : [];
    if (s.t === "forest") return [[s.k === "snow" ? SNOW : GREEN, 42, 0.6]];
    if (s.t === "tree") return [[s.k === "palm" ? SAND : GREEN, 26, 0.5]];
    if (s.t === "volcano") return s.k === "dormant" ? [[GREEN, 80, 0.9]] : [[ARID, 105, 0.95], [ASH, 68, 0.95]];
    if (s.t === "dunes") return [[SAND, 72, 0.72]];
    if (s.t === "swamp") return [[GREEN, 66, 0.85]];
    if (s.t === "crater") return [[ARID, 84, 0.75]];
    return [];
  }

  var layers = [0, 1, 2].map(function () { return document.createElement("canvas"); }); // rilievo, terreno A, terreno B
  var reliefKey = "", reliefList = {};
  function sendRelief(w) {
    var list = M.shown(w).stamps.filter(function (s) { return LIFT[s.t] || ground(s).length; });
    var now = {}; // elementi aggiunti, tolti o cambiati: si ridipinge attorno a loro
    list.forEach(function (s) {
      var reach = Math.max.apply(null, ground(s).map(function (g) { return g[1]; }).concat(LIFT[s.t] ? LIFT[s.t][1] : 0));
      now[s.t + "," + s.x + "," + s.y + "," + Math.round(s.s * 10) + "," + (s.k || "")] = [s.x, s.y, reach * s.s + 40];
    });
    var key = w.W + "x" + w.H + ":" + Object.keys(now).join(";");
    if (key === reliefKey) return;
    reliefKey = key;
    [[now, reliefList], [reliefList, now]].forEach(function (p) {
      Object.keys(p[0]).forEach(function (k) {
        var q = p[0][k];
        if (!p[1][k]) touch(q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]);
      });
    });
    reliefList = now;
    var pens = layers.map(function (cv) {
      cv.width = w.W / 4;
      cv.height = w.H / 4;
      var g = cv.getContext("2d");
      g.fillStyle = "#000000";
      g.fillRect(0, 0, cv.width, cv.height);
      g.globalCompositeOperation = "lighter";
      return g;
    });
    function spot(g, channel, x, y, r, a) {
      var col = ["255,0,0", "0,255,0", "0,0,255"][channel];
      x /= 4; y /= 4; r /= 4;
      var grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(" + col + "," + a + ")");
      grad.addColorStop(0.55, "rgba(" + col + "," + a * 0.5 + ")");
      grad.addColorStop(1, "rgba(" + col + ",0)");
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    list.forEach(function (s) {
      var l = LIFT[s.t];
      if (l) spot(pens[0], l[0], s.x, s.y - (l[0] === 2 ? 4 : 10 * s.s), l[1] * s.s, l[2]);
      ground(s).forEach(function (g) { spot(pens[1 + g[0][0]], g[0][1], s.x, s.y - 8, g[1] * s.s, g[2]); });
    });
    upload(2, 0, 0, layers[0]);
    upload(5, 0, 0, layers[1]);
    upload(6, 0, 0, layers[2]);
  }

  var done = null;
  function setUniforms(w, k) {
    ["uA", "uB", "uR", "uN", "uC", "uD", "uE", "uF"].forEach(function (n, i) { gl.uniform1i(loc[n], i); });
    gl.uniform2f(loc.uSize, w.W, w.H);
    gl.uniform2f(loc.uGrid, w.cols, w.rows);
    gl.uniform1f(loc.uK, k);
    gl.uniform1f(loc.uSeed, (Math.abs(w.seed) % 997) + 3.5);
    gl.uniform1f(loc.uArt, M.ARTS.indexOf(M.art));
    gl.uniform1f(loc.uSeason, M.SEASONS.indexOf(M.season(w)));
  }
  // lo stesso terreno per l'immagine da scaricare: la scheda grafica lo dipinge a tasselli, poi si ricompongono
  M.paintLarge = function (w, rev, k) {
    if (!setup()) return null;
    sendGround(w, rev);
    sendRelief(w);
    var W = Math.round(w.W * k), H = Math.round(w.H * k), T = 1024;
    var out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    var og = out.getContext("2d");
    glCanvas.width = glCanvas.height = T;
    gl.viewport(0, 0, T, T);
    gl.disable(gl.SCISSOR_TEST);
    setUniforms(w, k);
    for (var y = 0; y < H; y += T) {
      for (var x = 0; x < W; x += T) {
        gl.uniform2f(loc.uOff, x, y + T);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        og.drawImage(glCanvas, x, y);
      }
    }
    done = null; // allo schermo si ridipinge tutto
    dirty = null;
    return gl.isContextLost() ? null : out;
  };
  // il terreno dipinto, k punti per ogni unità di mappa; torna il canvas, o null se la scheda grafica non ce la fa.
  // Se è la stessa mappa alla stessa finezza, si ridipinge solo il pezzo cambiato.
  M.paintGround = function (w, rev, k) {
    if (!setup()) return null;
    sendGround(w, rev);
    sendRelief(w);
    var look = M.art + M.season(w);
    var whole = !done || done.world !== w || done.k !== k || done.look !== look;
    if (whole) {
      glCanvas.width = Math.round(w.W * k);
      glCanvas.height = Math.round(w.H * k);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.disable(gl.SCISSOR_TEST);
      setUniforms(w, k);
      gl.uniform2f(loc.uOff, 0, w.H * k);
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
    done = { world: w, k: k, look: look };
    return glCanvas;
  };
})(window.TFS_MAP);
