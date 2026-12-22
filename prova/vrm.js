// Libreria "VRoid": modelli anime 3D (cartella vrm/) resi come tavola a inchiostro e retino.
// Motore 3D e modelli stanno nel sito e si caricano solo quando servono. Stessa origine degli altri: fra i piedi.
(function () {
  const FILES = ["shino", "fumiriya", "shibu", "darkness", "sample-f", "sample-m"];
  const NAMES = ["Shino, divisa", "Fumiriya, divisa", "Shibu, divisa", "Darkness, abito scuro", "Ragazza, abito chiaro", "Ragazzo, felpa"];
  const HAIRS = ["Lunghi lisci", "Corti a ciuffi", "Caschetto", "Caschetto scuro", "Codini con orecchie", "Spettinati"];
  const TONES = [["", "Originale"], ["white", "Bianco"], ["light", "Retino chiaro"], ["dark", "Retino scuro"], ["black", "Nero"]];
  const HEIGHTS = [[1, "Normale"], [0.82, "Bassa"], [1.12, "Alta"]];
  const HEADS = [[1, "Normale"], [1.22, "Grande"], [0.92, "Piccola"]];
  const names = (list) => list.map((e) => e[1]);

  const PARTS = [
    ["base", "Modello", NAMES], ["hair", "Capelli", HAIRS],
    ["hairTone", "Tono capelli", names(TONES)], ["topTone", "Tono sopra", names(TONES)],
    ["bottomTone", "Tono sotto", names(TONES)], ["tieTone", "Tono cravatta", names(TONES)],
    ["height", "Altezza", names(HEIGHTS)], ["head", "Testa", names(HEADS)]
  ];
  // un pezzo a caso: di solito capelli del modello, toni e misure originali
  function random(key, picks) {
    const list = PARTS.find(([k]) => k === key)[2];
    if (key === "hair" && picks && Math.random() < 0.5) return picks.base;
    if (/Tone|height|head/.test(key) && Math.random() < 0.6) return 0;
    return Math.floor(Math.random() * list.length);
  }

  // pose: direzioni di braccia e gambe nello spazio del personaggio (x = la sua sinistra, y = su, z = avanti).
  // aL/aR = [braccio, avambraccio], gL/gR = [coscia, gamba]; lean = busto avanti, lift = stacco da terra
  const side = (s) => [[0.22 * s, -1, 0], [0.14 * s, -1, 0.12]];
  const leg = (s) => [[0.05 * s, -1, 0], [0.03 * s, -1, 0]];
  const BASE = { aL: side(1), aR: side(-1), gL: leg(1), gR: leg(-1) };
  const POSES = {
    stand: {},
    cross: { aL: [[0.12, -1, 0.22], [-1, 0.22, 0.2]], aR: [[-0.12, -1, 0.34], [1, 0.08, 0.14]] },
    hips:  { aL: [[0.8, -0.65, -0.15], [-0.75, -0.65, 0.15]], aR: [[-0.8, -0.65, -0.15], [0.75, -0.65, 0.15]], gL: [[0.14, -1, 0], [0.1, -1, 0]], gR: [[-0.14, -1, 0], [-0.1, -1, 0]] },
    talk:  { aR: [[-0.3, -1, 0.15], [-0.1, 0.45, 0.9]] },
    point: { aR: [[-0.2, 0, 1], [-0.12, 0.02, 1]] },
    guard: { aL: [[0.35, -0.8, 0.5], [-0.3, 0.9, 0.4]], aR: [[-0.35, -0.85, 0.25], [0.3, 0.9, 0.45]], gL: [[0.18, -1, 0.4], [0.15, -1, 0]], gR: [[-0.2, -1, -0.3], [-0.2, -1, -0.35]], lean: 0.12 },
    punch: { aR: [[-0.15, 0, 1], [0, 0, 1]], aL: [[0.5, -0.7, -0.45], [-0.2, 0.6, 0.7]], gL: [[0.12, -0.8, 0.6], [0.1, -1, 0]], gR: [[-0.12, -0.85, -0.55], [-0.1, -0.75, -0.65]], lean: 0.25 },
    kick:  { gR: [[-0.08, 0.05, 1], [-0.05, 0.12, 1]], gL: [[0.08, -1, -0.08], [0.05, -1, -0.05]], aL: [[0.8, -0.45, 0.35], [0.3, 0.3, 0.8]], aR: [[-0.6, -0.55, -0.5], [-0.4, -0.6, -0.4]], lean: -0.3 },
    run:   { gL: [[0.05, -0.55, 0.85], [0.05, -1, -0.05]], gR: [[-0.05, -0.85, -0.5], [-0.05, -0.15, -1]], aL: [[0.2, -0.65, -0.75], [0.1, -0.75, 0.2]], aR: [[-0.2, -0.7, 0.65], [-0.05, 0.65, 0.75]], lean: 0.3, lift: 0.06 },
    jump:  { aL: [[0.7, 0.55, 0.1], [0.3, 1, 0.1]], aR: [[-0.7, 0.55, 0.1], [-0.3, 1, 0.1]], gL: [[0.15, -0.45, 0.9], [0.1, -0.75, -0.65]], gR: [[-0.12, -0.95, 0.25], [-0.1, -0.4, -0.9]], lift: 0.3 },
    hit:   { aL: [[0.85, -0.1, 0.5], [0.6, 0.45, 0.65]], aR: [[-0.85, 0.15, 0.4], [-0.5, 0.6, 0.6]], gL: [[0.18, -1, 0.25], [0.18, -1, -0.15]], gR: [[-0.12, -0.75, 0.65], [-0.1, -1, 0.05]], lean: -0.4, lift: 0.08 },
    kneel: { gL: [[0.12, -0.12, 1], [0.08, -1, 0]], gR: [[-0.08, -1, 0.05], [-0.08, -0.06, -1]] }
  };
  // le facce sono le espressioni del modello, a volte sommate
  const MOODS = {
    neutral: {}, happy: { happy: 1 }, angry: { angry: 1 }, shout: { angry: 1, aa: 0.9 }, sad: { sad: 1 },
    surprised: { oh: 0.8 }, grit: { angry: 1, ih: 0.8 }, closed: { blink: 1 }
  };
  const YAW = { front: 0, side: 0.85, back: Math.PI };

  const UNITS = 430 / 1.6; // unità della vignetta per metro
  const HALF = 1.15, TOP = 2.2, SIZE = 2.3; // finestra inquadrata, in metri
  const BUCKETS = [600, 1100, 1700];

  const models = new Map(), sprites = new Map(), heads = new Map();
  let engine = null, enginePromise = null;

  function loadEngine() {
    enginePromise = enginePromise || new Promise((done, fail) => {
      const s = document.createElement("script");
      s.src = "vrm/three-vrm.min.js?v=1";
      s.onload = () => { engine = window.PV_THREE; done(); };
      s.onerror = () => { enginePromise = null; fail(); };
      document.head.append(s);
    });
    return enginePromise;
  }

  // il modello se è pronto, altrimenti lo mette in caricamento e avvisa la pagina quando arriva
  function model(i) {
    const file = FILES[i % FILES.length];
    let m = models.get(file);
    if (!m) {
      m = { vrm: null, failed: false };
      models.set(file, m);
      loadEngine().then(() => {
        const loader = new engine.GLTFLoader();
        loader.register((p) => new engine.VRMLoaderPlugin(p));
        return loader.loadAsync(`vrm/models/${file}.vrm?v=1`);
      }).then((gltf) => {
        m.vrm = gltf.userData.vrm;
        m.vrm.scene.traverse((o) => { o.frustumCulled = false; });
        measure(m);
        document.dispatchEvent(new Event("pv:ready"));
      }).catch((e) => {
        console.error(e);
        m.failed = true;
        document.dispatchEvent(new Event("pv:ready"));
      });
    }
    return m;
  }

  const CHAINS = { aL: ["leftUpperArm", "leftLowerArm", "leftHand"], aR: ["rightUpperArm", "rightLowerArm", "rightHand"], gL: ["leftUpperLeg", "leftLowerLeg", "leftFoot"], gR: ["rightUpperLeg", "rightLowerLeg", "rightFoot"] };

  // a riposo: direzione di ogni osso e altezza dei piedi
  function measure(m) {
    const { THREE } = engine, h = m.vrm.humanoid;
    m.vrm.scene.updateMatrixWorld(true);
    const at = (name) => h.getRawBoneNode(name).getWorldPosition(new THREE.Vector3());
    m.rest = {};
    for (const [a, b, c] of Object.values(CHAINS)) { m.rest[a] = at(b).sub(at(a)).normalize(); m.rest[b] = at(c).sub(at(b)).normalize(); }
    m.ankle = at("leftFoot").y;
  }

  // mette in posa il modello, lo gira e lo appoggia a terra
  function pose(m, poseKey, view, head) {
    const { THREE } = engine, vrm = m.vrm, h = vrm.humanoid, p = Object.assign({}, BASE, POSES[poseKey] || {});
    const flip = vrm.meta.metaVersion === "0" ? -1 : 1; // i modelli vecchi guardano dalla parte opposta
    vrm.scene.position.set(0, 0, 0); vrm.scene.rotation.set(0, 0, 0);
    h.resetNormalizedPose();
    h.getRawBoneNode("head").scale.setScalar(head);
    h.getNormalizedBoneNode("spine").quaternion.setFromAxisAngle(new THREE.Vector3(flip, 0, 0), p.lean || 0);
    for (const [key, chain] of Object.entries(CHAINS)) {
      for (let i = 0; i < 2; i++) {
        const bone = h.getNormalizedBoneNode(chain[i]), [x, y, z] = p[key][i];
        const world = new THREE.Quaternion().setFromUnitVectors(m.rest[chain[i]], new THREE.Vector3(x * flip, y, z * flip).normalize());
        bone.parent.updateWorldMatrix(true, false);
        bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
      }
    }
    h.update();
    vrm.scene.rotation.y = (flip < 0 ? Math.PI : 0) + view;
    vrm.scene.updateMatrixWorld(true);
    const y = (name) => h.getRawBoneNode(name).getWorldPosition(new THREE.Vector3()).y;
    const low = Math.min(y("leftFoot") - m.ankle, y("rightFoot") - m.ankle, y("leftLowerLeg") - 0.06, y("rightLowerLeg") - 0.06);
    vrm.scene.position.y = (p.lift || 0) - low;
    vrm.scene.updateMatrixWorld(true);
  }

  const headPoint = (m, scale) => m.vrm.humanoid.getRawBoneNode("head").getWorldPosition(new engine.THREE.Vector3()).add(new engine.THREE.Vector3(0, 0.07 * scale, 0));

  // ---------- resa: colore, rilievo e mappa delle parti, poi inchiostro e retini ----------
  let renderer = null, camera = null;
  const overrides = new WeakMap();
  const list = (mesh) => (Array.isArray(mesh.material) ? mesh.material : [mesh.material]);
  const isHair = (n) => /HairBack|_Hair_/.test(n);
  const PIECES = [null, "hair", "top", "bottom", "tie"];
  const piece = (n) => (isHair(n) ? 1 : /Tops/.test(n) ? 2 : /Bottoms/.test(n) ? 3 : /AccessoryNeck/.test(n) ? 4 : 0);

  function override(mat) {
    let o = overrides.get(mat);
    if (!o) {
      const { THREE } = engine;
      const normal = new THREE.MeshNormalMaterial({ side: mat.side });
      const map = mat.map || (mat.uniforms && mat.uniforms.map && mat.uniforms.map.value) || null;
      const id = new THREE.MeshBasicMaterial({ map, side: mat.side, toneMapped: false });
      id.color.setRGB(piece(mat.name) * 40 / 255, 0, 0, THREE.LinearSRGBColorSpace);
      id.onBeforeCompile = (s) => { // conta solo la sagoma del disegno, non il suo colore
        s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "#ifdef USE_MAP\n if (texture2D(map, vMapUv).a < 0.5) discard;\n#endif");
      };
      o = { normal, id };
      overrides.set(mat, o);
    }
    return o;
  }

  function render(base, donor, picks, o, size) {
    const { THREE } = engine;
    const ss = size > 1100 ? 1.5 : 2, w = Math.round(size * ss);
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true });
      renderer.setClearColor(0, 0);
      camera = new THREE.OrthographicCamera(-HALF, HALF, TOP, TOP - SIZE, 0.1, 20);
      camera.position.set(0, 0, 8);
    }
    renderer.setSize(w, w, false);
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-1, 1.5, 1.5);
    scene.add(sun, new THREE.AmbientLight(0xffffff, 0.7));
    const scale = HEADS[picks.head][0], view = YAW[o.view] ?? YAW.side;

    const prepare = (m, hairOnly, hideHair, mood) => {
      scene.add(m.vrm.scene);
      pose(m, o.pose, view, scale);
      const faces = m.vrm.expressionManager;
      faces.resetValues();
      for (const [name, v] of Object.entries(mood)) faces.setValue(name, v);
      m.vrm.scene.traverse((x) => { if (x.isMesh) for (const t of list(x)) t.visible = hairOnly ? isHair(t.name) : !(hideHair && isHair(t.name)); });
    };
    const settle = (m) => { if (m.vrm.springBoneManager) m.vrm.springBoneManager.reset(); for (let i = 0; i < 40; i++) m.vrm.update(1 / 30); };
    prepare(base, false, !!donor, MOODS[o.mood] || {});
    settle(base);
    if (donor) { // i capelli di un altro modello, portati sulla stessa testa
      prepare(donor, true, false, {});
      donor.vrm.scene.position.add(headPoint(base, scale).sub(headPoint(donor, scale)));
      donor.vrm.scene.updateMatrixWorld(true);
      settle(donor);
    }
    const head = headPoint(base, scale);

    const flat = document.createElement("canvas"); flat.width = flat.height = w;
    const fx = flat.getContext("2d", { willReadFrequently: true });
    const grab = () => { fx.clearRect(0, 0, w, w); fx.drawImage(renderer.domElement, 0, 0); return fx.getImageData(0, 0, w, w).data; };
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.render(scene, camera);
    const color = grab();

    const meshes = [];
    scene.traverse((x) => { if (x.isMesh) meshes.push([x, x.material]); });
    const swap = (kind) => {
      for (const [mesh, original] of meshes) {
        const made = (Array.isArray(original) ? original : [original]).map((t) => {
          const n = override(t)[kind];
          // gli strati di occhi e ciglia sporcherebbero il rilievo
          n.visible = t.visible && !t.isOutline && !(kind === "normal" && /Eye|Brow|Eyeline|Eyelash/.test(t.name));
          return n;
        });
        mesh.material = Array.isArray(original) ? made : made[0];
      }
    };
    swap("normal"); renderer.render(scene, camera);
    const normal = grab();
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    swap("id"); renderer.render(scene, camera);
    const ids = grab();
    for (const [mesh, original] of meshes) mesh.material = original;
    scene.remove(base.vrm.scene);
    if (donor) scene.remove(donor.vrm.scene);

    ink(fx, color, normal, ids, picks, w, Math.max(1, Math.round(ss)));
    const sprite = document.createElement("canvas"); sprite.width = sprite.height = size;
    sprite.getContext("2d").drawImage(flat, 0, 0, size, size);
    return { sprite, head };
  }

  // contorni dove cambiano rilievo, luce o pezzo; il resto diventa nero, retino o bianco
  function ink(ctx, color, normal, ids, picks, w, step) {
    const out = ctx.createImageData(w, w), o = out.data;
    const tones = PIECES.map((name) => (name ? TONES[picks[name + "Tone"]][0] : ""));
    const lum = (i) => (color[i + 3] < 60 ? 255 : 0.3 * color[i] + 0.59 * color[i + 1] + 0.11 * color[i + 2]);
    const dot = (x, y, pitch, r) => (((x % pitch) - pitch / 2) ** 2 + ((y % pitch) - pitch / 2) ** 2 < r ? 0 : 255);
    for (let y = step; y < w - step; y++) {
      for (let x = step; x < w - step; x++) {
        const i = (y * w + x) * 4;
        let line = false;
        for (const j of [i + step * 4, i + step * w * 4]) {
          if (Math.abs(normal[i + 3] - normal[j + 3]) > 100 ||
              Math.abs(normal[i] - normal[j]) + Math.abs(normal[i + 1] - normal[j + 1]) + Math.abs(normal[i + 2] - normal[j + 2]) > 90 ||
              Math.abs(lum(i) - lum(j)) > 42 || Math.abs(ids[i] - ids[j]) > 20) { line = true; break; }
        }
        if (!line && color[i + 3] < 100) continue; // fuori dalla figura resta trasparente
        const L = lum(i), tone = tones[Math.round(ids[i] / 40)], shade = L < 50;
        let v = 255;
        if (tone === "white") v = shade ? dot(x, y, 7, 6) : 255;
        else if (tone === "light") v = dot(x, y, 8, shade ? 11 : 4);
        else if (tone === "dark") v = dot(x, y, 5, shade ? 9 : 5);
        else if (tone === "black") v = L > 235 ? 255 : 15;
        else if (L < 55) v = 20;
        else if (L < 115) v = dot(x, y, 6, 5);
        else if (L < 165) v = dot(x, y, 8, 3);
        o[i] = o[i + 1] = o[i + 2] = line ? 0 : v;
        o[i + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  }

  // figura grigia mentre il modello arriva
  function waiting(ctx, failed) {
    ctx.save();
    ctx.fillStyle = "#ddd";
    ctx.beginPath(); ctx.arc(0, -370, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-55, -320, 110, 320);
    ctx.fillStyle = "#555"; ctx.textAlign = "center"; ctx.font = "700 26px sans-serif";
    ctx.fillText(failed ? "Errore" : "Carico…", 0, -170);
    ctx.restore();
  }

  function draw(ctx, t, o) {
    const picks = t.picks, k = t.body.h;
    const base = model(picks.base);
    const donor = picks.hair !== picks.base ? model(picks.hair) : null;
    if (!base.vrm || (donor && !donor.vrm)) {
      if (o.px !== undefined) waiting(ctx, base.failed || !!(donor && donor.failed));
      return { head: [0, -370 * k] };
    }
    const unit = UNITS * k;
    const id = [picks.base, picks.hair, picks.hairTone, picks.topTone, picks.bottomTone, picks.tieTone, picks.head, o.pose, o.mood, o.view].join();
    if (o.px === undefined) { // serve solo sapere dove sta la testa: niente resa
      let p = heads.get(id);
      if (!p) { pose(base, o.pose, YAW[o.view] ?? YAW.side, HEADS[picks.head][0]); p = headPoint(base, HEADS[picks.head][0]); heads.set(id, p); }
      return { head: [p.x * unit, -p.y * unit] };
    }
    const need = SIZE * unit * o.px;
    const size = BUCKETS.find((b) => b >= need * 0.9) || BUCKETS[BUCKETS.length - 1];
    let made = sprites.get(id + size);
    if (!made) {
      made = render(base, donor, picks, o, size);
      sprites.set(id + size, made);
      let pixels = 0;
      for (const [key, s] of [...sprites].reverse()) { pixels += s.sprite.width ** 2; if (pixels > 3e7) sprites.delete(key); } // memoria: restano le ultime
    }
    ctx.drawImage(made.sprite, -HALF * unit, -TOP * unit, SIZE * unit, SIZE * unit);
    return { head: [made.head.x * unit, -made.head.y * unit] };
  }

  const traits = (picks) => ({ lib: "vrm", picks, body: { h: HEIGHTS[picks.height][0] } });

  window.PV_VRM_LIB = { PARTS, random, draw, traits };
})();
