import * as THREE from 'three';
import { createRng } from './toon.js';

export function buildAtmosphereEffects({ dripPoints, odenSteamPos, exhaustPos, lampHeadPositions }) {
  const group = new THREE.Group();
  group.name = 'AtmosphereEffects';
  const rng = createRng(2026);

  // ===== 1. Rich Midnight Rain-Haze Gradient Sky Dome =====
  const skyGeo = new THREE.SphereGeometry(85, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x070c19) },
      uMid: { value: new THREE.Color(0x132038) },
      uBottom: { value: new THREE.Color(0x090f1d) },
      uGlow: { value: new THREE.Color(0x283a5e) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBottom;
      uniform vec3 uGlow;
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 col = y >= 0.0
          ? mix(uMid, uTop, pow(clamp(y, 0.0, 1.0), 0.7))
          : mix(uMid, uBottom, pow(clamp(-y, 0.0, 1.0), 0.65));
        float band = exp(-abs(y + 0.04) * 5.2);
        col += uGlow * band * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'SkyDome';
  group.add(skyDome);

  // ===== 2. Continuous Falling Anime Rain Streaks (scoped gracefully over diorama!) =====
  const rainCount = 460;
  const rainPositions = new Float32Array(rainCount * 2 * 3);
  const rainDrops = [];
  const slantX = 0.22;
  const slantZ = 0.09;

  for (let i = 0; i < rainCount; i++) {
    const x = (rng() - 0.5) * 16.4;
    const z = (rng() - 0.5) * 16.4;
    const y = rng() * 12.0;
    const speed = 10.5 + rng() * 5.5;
    const len = 0.52 + rng() * 0.42;
    rainDrops.push({ x, y, z, speed, len });
  }

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xaad4ff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.name = 'FallingRain';
  group.add(rainLines);

  // ===== 3. Awning Drip Droplets (屋檐滴水) =====
  const drips = [];
  const dripGeo = new THREE.CylinderGeometry(0.012, 0.022, 0.14, 6);
  const dripMat = new THREE.MeshBasicMaterial({
    color: 0xcbe8ff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });

  // 2 staggered droplets per awning drip edge point
  dripPoints.forEach((pt, idx) => {
    for (let k = 0; k < 2; k++) {
      const m = new THREE.Mesh(dripGeo, dripMat);
      m.position.set(pt[0], pt[1], pt[2]);
      group.add(m);
      drips.push({
        mesh: m,
        startX: pt[0],
        startY: pt[1],
        startZ: pt[2],
        targetY: 0.19,
        phase: (idx * 0.31 + k * 0.52 + rng() * 0.25) % 1.0,
        rate: 0.58 + rng() * 0.28,
      });
    }
  });

  // ===== 4. Expanding Crisp Puddle & Sidewalk Ripple Rings =====
  const rippleGeo = new THREE.RingGeometry(0.06, 0.088, 20);
  const ripples = [];
  const rippleSpots = [
    // Under awning drips (sidewalk y=0.192)
    ...dripPoints.map((pt) => [pt[0], 0.192, pt[2], 0.28]),
    // Big reflective road puddles (road y=0.012)
    [4.95, 0.012, 5.2, 0.55],
    [0.2, 0.012, 5.65, 0.52],
    [5.6, 0.012, -0.35, 0.48],
    [3.35, 0.012, 6.1, 0.5],
    [-5.8, 0.012, 2.85, 0.45],
    [-1.4, 0.012, 6.0, 0.48],
    [6.1, 0.012, 3.0, 0.42],
    [2.3, 0.012, 5.7, 0.44],
    [5.35, 0.012, -3.1, 0.42],
    [-2.4, 0.012, 5.2, 0.4],
  ];

  rippleSpots.forEach(([x, y, z, maxScale], idx) => {
    const rMat = new THREE.MeshBasicMaterial({
      color: y > 0.1 ? 0xdbeeff : 0xcce4ff,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(rippleGeo, rMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    group.add(m);
    ripples.push({
      mesh: m,
      mat: rMat,
      maxScale: maxScale * 5.2,
      speed: 0.52 + (idx % 5) * 0.08,
      phase: (idx * 0.27) % 1.0,
    });
  });

  // ===== 5. Soft Volumetric Street Lamp Light Cones =====
  const coneGeo = new THREE.ConeGeometry(1.95, 4.9, 20, 1, true);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xffe1a6) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vFade;
      void main() {
        vUv = uv;
        vec3 n = normalize(normalMatrix * normal);
        vec3 v = normalize(-(modelViewMatrix * vec4(position, 1.0)).xyz);
        vFade = pow(abs(dot(n, v)), 1.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vFade;
      void main() {
        float vertical = smoothstep(0.0, 0.92, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float alpha = vertical * vFade * 0.14;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  lampHeadPositions.forEach((pos, idx) => {
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(pos.x, pos.y - 2.45, pos.z);
    cone.name = `LampCone_${idx}`;
    group.add(cone);
  });

  // ===== 6. Soft Curling Steam Wisps (radial-gradient alpha billboard sprites!) =====
  const puffCanvas = document.createElement('canvas');
  puffCanvas.width = 128;
  puffCanvas.height = 128;
  const pctx = puffCanvas.getContext('2d');
  const pgrad = pctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  pgrad.addColorStop(0, 'rgba(255, 248, 236, 0.65)');
  pgrad.addColorStop(0.45, 'rgba(240, 240, 250, 0.28)');
  pgrad.addColorStop(1, 'rgba(240, 240, 250, 0.0)');
  pctx.fillStyle = pgrad;
  pctx.fillRect(0, 0, 128, 128);
  const puffTex = new THREE.CanvasTexture(puffCanvas);
  const wisps = [];
  const spawnSteamGroup = (origin, count, scaleMul, heightRise) => {
    for (let i = 0; i < count; i++) {
      const sMat = new THREE.SpriteMaterial({
        map: puffTex,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      });
      const m = new THREE.Sprite(sMat);
      group.add(m);
      wisps.push({
        mesh: m,
        mat: sMat,
        origin: origin.clone(),
        phase: i / count,
        speed: 0.26 + rng() * 0.12,
        scaleMul,
        heightRise,
        driftX: (rng() - 0.5) * 0.22,
        driftZ: (rng() - 0.5) * 0.22,
      });
    }
  };
  if (odenSteamPos) spawnSteamGroup(odenSteamPos, 5, 0.28, 0.72);
  if (exhaustPos) spawnSteamGroup(exhaustPos, 7, 0.58, 1.45);

  // Helper to update rain geometry at current time/dt
  const updateState = (time, dt) => {
    // 1. Update falling rain lines
    const arr = rainGeo.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      const d = rainDrops[i];
      d.y -= d.speed * dt;
      d.x -= slantX * d.speed * dt;
      d.z -= slantZ * d.speed * dt;

      if (d.y < 0.08) {
        d.y = 11.4 + rng() * 1.4;
        d.x = (rng() - 0.5) * 16.4;
        d.z = (rng() - 0.5) * 16.4;
      }

      const o = i * 6;
      arr[o + 0] = d.x;
      arr[o + 1] = d.y;
      arr[o + 2] = d.z;
      arr[o + 3] = d.x + slantX * d.len;
      arr[o + 4] = d.y + d.len;
      arr[o + 5] = d.z + slantZ * d.len;
    }
    rainGeo.attributes.position.needsUpdate = true;

    // 2. Update awning drip droplets (gravity fall curve)
    for (const dr of drips) {
      const t = (time * dr.rate + dr.phase) % 1.0;
      // Pause clinging gently on edge 0..0.35, then accelerate falling 0.35..1.0
      if (t < 0.35) {
        const grow = t / 0.35;
        dr.mesh.position.set(dr.startX, dr.startY - 0.02 * grow, dr.startZ);
        dr.mesh.scale.set(0.7 + grow * 0.5, 0.35 + grow * 0.35, 0.7 + grow * 0.5);
      } else {
        const f = (t - 0.35) / 0.65;
        const y = THREE.MathUtils.lerp(dr.startY, dr.targetY, f * f);
        dr.mesh.position.set(dr.startX, y, dr.startZ);
        dr.mesh.scale.set(0.85, 0.9 + f * 1.25, 0.85);
      }
    }

    // 3. Update expanding ripples
    for (const r of ripples) {
      const t = (time * r.speed + r.phase) % 1.0;
      const s = 0.25 + t * r.maxScale;
      r.mesh.scale.set(s, s, 1);
      r.mat.opacity = Math.sin(t * Math.PI) * (1 - t * 0.5) * 0.42;
    }

    // 4. Update steam wisps
    for (const w of wisps) {
      const t = (time * w.speed + w.phase) % 1.0;
      w.mesh.position.set(
        w.origin.x + w.driftX * t + Math.sin(time * 1.6 + w.phase * 10) * 0.06,
        w.origin.y + t * w.heightRise,
        w.origin.z + w.driftZ * t + Math.cos(time * 1.4 + w.phase * 8) * 0.05
      );
      const s = (0.4 + t * 1.4) * w.scaleMul;
      w.mesh.scale.setScalar(s);
      w.mat.opacity = Math.sin(t * Math.PI) * 0.26;
    }
  };

  // Run one initial step so rain/ripples look alive even on frame 0 / reduced motion
  updateState(1.2, 0.016);

  return {
    group,
    update: updateState,
  };
}
