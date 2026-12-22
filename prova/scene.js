// Il personaggio 3D: caricamento, pose, espressioni, inquadrature. Restituisce il disegno di una vignetta.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";

// Modello di esempio di pixiv (licenza VRM 1.0: uso e redistribuzione permessi, credito non richiesto)
const MODEL = "https://cdn.jsdelivr.net/gh/pixiv/three-vrm@v3.7.0/packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm";

// Rotazioni delle ossa (radianti, x y z). La posa di partenza del modello è a braccia aperte.
const POSES = {
  stand: { leftUpperArm: [0, 0, -1.25], rightUpperArm: [0, 0, 1.25] },
  wave:  { leftUpperArm: [0, 0, -1.25], rightUpperArm: [0, 0, -0.25], rightLowerArm: [0, 0, -1.7], head: [0, 0, -0.12] },
  hips:  { leftUpperArm: [0, 0, -0.8], leftLowerArm: [0, 0, -1.6], rightUpperArm: [0, 0, 0.8], rightLowerArm: [0, 0, 1.6] },
  point: { leftUpperArm: [0, 0, -1.25], rightUpperArm: [0, 0.6, 0.05], spine: [0, 0.15, 0] }
};
// inquadrature: altezza del punto guardato rispetto alla testa e altezza di scena visibile (metri)
const SHOTS = { full: null, half: { drop: 0.14, height: 1.05 }, face: { drop: -0.04, height: 0.42 } };

export async function createActor(onProgress) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(1, 1.5, 2);
  scene.add(sun, new THREE.AmbientLight(0xffffff, 0.7));

  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.loadAsync(MODEL, onProgress);
  const vrm = gltf.userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse((o) => { o.frustumCulled = false; });
  scene.add(vrm.scene);

  function setPose(name) {
    vrm.humanoid.resetNormalizedPose();
    for (const [bone, r] of Object.entries(POSES[name])) vrm.humanoid.getNormalizedBoneNode(bone).rotation.set(...r);
  }

  return function draw(panel, width, height) {
    setPose(panel.pose);
    for (const m of ["happy", "angry", "sad", "surprised"]) vrm.expressionManager.setValue(m, m === panel.mood ? 1 : 0);
    vrm.scene.rotation.y = panel.turn;
    vrm.scene.updateMatrixWorld(true);
    vrm.humanoid.update();
    // capelli e stoffe: si fanno assestare nella nuova posa
    vrm.springBoneManager?.reset();
    for (let i = 0; i < 45; i++) vrm.update(1 / 30);

    const head = vrm.humanoid.getNormalizedBoneNode("head").getWorldPosition(new THREE.Vector3());
    const shot = SHOTS[panel.shot];
    const visible = shot ? shot.height : head.y + 0.42;
    const y = shot ? head.y - shot.drop : (head.y + 0.24) / 2;
    const dist = visible / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.aspect = width / height;
    camera.position.set(0, y, dist);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
    return renderer.domElement;
  };
}
