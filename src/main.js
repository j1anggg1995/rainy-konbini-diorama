import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { buildGroundAndPlinth } from './ground.js';
import { buildStoreExterior } from './storeExterior.js';
import { buildStoreInterior } from './storeInterior.js';
import { buildStreetProps } from './streetProps.js';
import { buildAtmosphereEffects } from './effects.js';

const canvas = document.getElementById('scene');

// ===== Renderer =====
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// ===== Scene =====
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1222);
scene.fog = new THREE.FogExp2(0x101a2f, 0.011);

// ===== Camera & Smooth Collectible Orbit Controls =====
const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 160);
// Hero 3/4 establishing view showcasing front & east windows, crosswalk puddles, alley silhouette & base
const HERO_POS = new THREE.Vector3(16.8, 10.6, 17.6);
const HERO_TARGET = new THREE.Vector3(-0.35, 1.55, -0.35);
camera.position.copy(HERO_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HERO_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.panSpeed = 0.7;
controls.rotateSpeed = 0.78;
controls.zoomSpeed = 0.9;
controls.minDistance = 6.2;
controls.maxDistance = 42.0;
controls.minPolarAngle = 0.12;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// ===== Build Diorama Modules =====
const ground = buildGroundAndPlinth();
scene.add(ground.group);

const storeExt = buildStoreExterior();
scene.add(storeExt.group);

const storeInt = buildStoreInterior();
scene.add(storeInt.group);

const props = buildStreetProps(storeExt.powerAnchor);
scene.add(props.group);

const fx = buildAtmosphereEffects({
  dripPoints: storeExt.dripPoints,
  odenSteamPos: storeInt.odenSteamPos,
  exhaustPos: storeExt.exhaustPos,
  lampHeadPositions: props.lampHeadPositions,
});
scene.add(fx.group);

// ===== Lighting Rig: Cool Rainy Night vs Warm Cozy Konbini =====
// 1. Cool ambient night bounce
const hemi = new THREE.HemisphereLight(0x6d92d4, 0x202a42, 0.72);
scene.add(hemi);

// 2. Moonlight directional key (soft cool blue-white shadows)
const moonKey = new THREE.DirectionalLight(0xa4c6ff, 0.85);
moonKey.position.set(13, 19, 11);
moonKey.castShadow = true;
moonKey.shadow.mapSize.set(2048, 2048);
moonKey.shadow.camera.near = 4;
moonKey.shadow.camera.far = 48;
moonKey.shadow.camera.left = -12;
moonKey.shadow.camera.right = 12;
moonKey.shadow.camera.top = 12;
moonKey.shadow.camera.bottom = -12;
moonKey.shadow.bias = -0.0005;
moonKey.shadow.normalBias = 0.03;
scene.add(moonKey);

// 3. Cool rim fill from rear-west so rear silhouettes & alley concrete pop crisply
const rimLight = new THREE.DirectionalLight(0x7aa6f0, 0.82);
rimLight.position.set(-14, 11, -13);
scene.add(rimLight);

// 4. Warm interior illumination (bright cozy contrast WITHOUT washing out shelves!)
const intCenter = new THREE.PointLight(0xffdfb0, 4.8, 11.5, 1.5);
intCenter.position.set(-0.65, 2.75, -1.65);
scene.add(intCenter);

const intCheckout = new THREE.PointLight(0xffb868, 3.2, 7.5, 1.6);
intCheckout.position.set(1.45, 2.25, -1.15);
scene.add(intCheckout);

const intCoolerTint = new THREE.PointLight(0x68dcff, 0.95, 5.2, 1.8);
intCoolerTint.position.set(1.36, 1.95, -2.65);
scene.add(intCoolerTint);

// Exterior awning warm spill lights onto doormat, umbrella rack, bikes, and wet sidewalk
const doorSpill = new THREE.PointLight(0xffdca0, 2.8, 7.5, 1.65);
doorSpill.position.set(-0.28, 2.55, 1.55);
scene.add(doorSpill);

const westAwningSpill = new THREE.PointLight(0xffdca0, 1.8, 6.2, 1.7);
westAwningSpill.position.set(-2.65, 2.55, 1.65);
scene.add(westAwningSpill);

const eastWindowSpill = new THREE.PointLight(0xffd896, 1.4, 5.8, 1.75);
eastWindowSpill.position.set(3.2, 2.2, -0.5);
scene.add(eastWindowSpill);

// Vending machine soft cyan glow onto east sidewalk (keeps cans & labels razor sharp!)
const vendGlow = new THREE.PointLight(0x7fd8ff, 2.2, 5.5, 1.8);
vendGlow.position.set(3.68, 1.45, -3.0);
scene.add(vendGlow);

// Street lamp pools
props.lampHeadPositions.forEach((pos) => {
  const lp = new THREE.PointLight(0xffe0a4, 4.6, 10.5, 1.6);
  lp.position.set(pos.x, pos.y - 0.15, pos.z);
  scene.add(lp);
});

// Alley warm amber lantern glow
const alleyLight = new THREE.PointLight(0xffa94d, 4.4, 7.0, 1.65);
alleyLight.position.set(-4.85, 2.75, -2.0);
scene.add(alleyLight);

// Distant traffic signal subtle tinting light
const signalLight = new THREE.PointLight(0x2ce69b, 2.2, 7.2, 1.7);
signalLight.position.copy(props.signalWorldPos);
scene.add(signalLight);

// Subtle warm rear service door light
const rearLight = new THREE.PointLight(0xffd28a, 2.8, 5.8, 1.75);
rearLight.position.set(-2.85, 2.3, -5.2);
scene.add(rearLight);

// ===== Post-Processing: Subtle Anime Halation Bloom (only true emissive accents bloom!) =====
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.18, // subtle clean anime halation
  0.38, // tight halo radius
  1.16  // high threshold so walls & snacks NEVER wash out!
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ===== Resize Handling =====
const handleResize = () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
};
window.addEventListener('resize', handleResize);

// ===== Accessibility & Efficient Background Loop =====
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = reducedMotionQuery.matches;
reducedMotionQuery.addEventListener('change', (e) => {
  reducedMotion = e.matches;
});

let isPaused = document.hidden;
document.addEventListener('visibilitychange', () => {
  isPaused = document.hidden;
  if (!isPaused) lastTime = performance.now();
});

// Keep one manual frame render trigger when user orbits during reduced motion
let needsRender = true;
controls.addEventListener('change', () => {
  needsRender = true;
});

let elapsed = 2.6; // Start right at a gorgeous raindrop/steam state
let lastTime = performance.now();

function renderOnce(dt) {
  if (!reducedMotion) {
    elapsed += dt;
    storeExt.update(elapsed, dt);
    const sigColor = props.update(elapsed, dt);
    signalLight.color.setHex(sigColor);
    ground.update(elapsed, sigColor);
    fx.update(elapsed, dt);
  }
  controls.update();
  composer.render();
  needsRender = false;
}

// First draw immediately
storeExt.update(elapsed, 0.016);
const initSig = props.update(elapsed, 0.016);
signalLight.color.setHex(initSig);
ground.update(elapsed, initSig);
composer.render();

function animate(now) {
  requestAnimationFrame(animate);
  if (isPaused) return;

  const dt = Math.min((now - lastTime) * 0.001, 0.05);
  lastTime = now;

  if (!reducedMotion) {
    renderOnce(dt);
  } else {
    const changed = controls.update();
    if (changed || needsRender) {
      composer.render();
      needsRender = false;
    }
  }
}
requestAnimationFrame(animate);

// Minimal non-visual camera & time inspection helper for visual QA
window.__DIORAMA__ = {
  setView(pos, target) {
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(target[0], target[1], target[2]);
    controls.update();
    composer.render();
  },
  setTime(t) {
    elapsed = t;
    storeExt.update(elapsed, 0.016);
    const sigColor = props.update(elapsed, 0.016);
    signalLight.color.setHex(sigColor);
    ground.update(elapsed, sigColor);
    fx.update(elapsed, 0.016);
    composer.render();
  },
  getInfo() {
    return {
      triangles: renderer.info.render.triangles,
      calls: renderer.info.render.calls,
      pos: camera.position.toArray(),
      target: controls.target.toArray(),
    };
  },
};
