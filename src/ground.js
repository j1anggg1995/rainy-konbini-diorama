import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat, makeMesh, RAMP_3, RAMP_4, addCreaseLines } from './toon.js';
import {
  createRoadBaseTexture,
  createSidewalkTileTexture,
  createTactileBlockTexture,
} from './textures.js';

const WetAsphaltReflectorShader = {
  name: 'WetAsphaltReflectorShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    tRoad: { value: null },
    uTime: { value: 0 },
    uTrafficColor: { value: new THREE.Color(0x2ce69b) },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vReflUv;
    varying vec2 vUv;
    varying vec3 vWorldPos;

    void main() {
      vUv = uv;
      vReflUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform sampler2D tRoad;
    uniform float uTime;
    uniform vec3 uTrafficColor;

    varying vec4 vReflUv;
    varying vec2 vUv;
    varying vec3 vWorldPos;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.04;
        a *= 0.5;
      }
      return v;
    }

    // Concentric anime raindrop ripple rings inside puddles
    float rippleRing(vec2 p, vec2 center, float speed, float phase) {
      float d = length(p - center);
      float t = fract(uTime * speed + phase);
      float radius = t * 0.72;
      float ring = smoothstep(0.045, 0.0, abs(d - radius));
      return ring * (1.0 - t) * (1.0 - t);
    }

    void main() {
      vec2 wp = vWorldPos.xz;
      vec3 roadCol = texture2D(tRoad, vUv).rgb;

      // Rich organic puddle mask focused on street intersection, crosswalks, gutters & parking apron
      float n = fbm(wp * 0.52 + vec2(1.7, -2.3));
      float n2 = fbm(wp * 1.1 - vec2(3.1, 1.4));
      float puddleNoise = n * 0.72 + n2 * 0.28;

      // Bias puddles generously around the hero street corner and parking apron
      float cornerPool = exp(-dot(wp - vec2(5.0, 5.1), wp - vec2(5.0, 5.1)) * 0.14) * 0.34;
      float southPool  = exp(-dot(wp - vec2(-0.2, 5.6), wp - vec2(-0.2, 5.6)) * 0.18) * 0.32;
      float eastPool   = exp(-dot(wp - vec2(5.5, -0.6), wp - vec2(5.5, -0.6)) * 0.18) * 0.28;
      float parkPool   = exp(-dot(wp - vec2(-5.7, 2.7), wp - vec2(-5.7, 2.7)) * 0.28) * 0.30;
      float crossPool  = exp(-dot(wp - vec2(3.3, 6.2), wp - vec2(3.3, 6.2)) * 0.32) * 0.24;
      float puddleRaw = puddleNoise + cornerPool + southPool + eastPool + parkPool + crossPool;
      float puddle = smoothstep(0.50, 0.74, puddleRaw);

      // Subtle concentric rain ripples inside puddles
      float rip = 0.0;
      rip += rippleRing(wp, vec2(4.9, 5.3), 0.72, 0.10);
      rip += rippleRing(wp, vec2(0.1, 5.5), 0.68, 0.42);
      rip += rippleRing(wp, vec2(5.7, -0.3), 0.64, 0.76);
      rip += rippleRing(wp, vec2(3.4, 6.1), 0.78, 0.28);
      rip += rippleRing(wp, vec2(-5.8, 2.9), 0.62, 0.57);
      rip += rippleRing(wp, vec2(-1.4, 6.0), 0.75, 0.85);
      rip += rippleRing(wp, vec2(6.1, 3.0), 0.70, 0.18);
      rip += rippleRing(wp, vec2(5.4, -3.2), 0.66, 0.63);
      rip += rippleRing(wp, vec2(-2.2, 5.1), 0.80, 0.91);
      rip += rippleRing(wp, vec2(2.3, 5.8), 0.64, 0.33);

      // Compute planar reflection UVs with gentle animated ripple distortion
      vec2 wave = vec2(
        sin(wp.y * 5.2 + uTime * 2.8) + sin(wp.x * 3.7 - uTime * 1.9),
        cos(wp.x * 4.8 - uTime * 2.4) + cos(wp.y * 4.1 + uTime * 2.1)
      ) * 0.0022 * (0.35 + puddle * 0.65);

      vec2 ripDir = normalize(vec2(sin(wp.x * 18.0), cos(wp.y * 18.0)) + 0.001);
      vec4 projUv = vReflUv;
      projUv.xy += (wave + ripDir * rip * 0.04) * projUv.w;

      // Soft multi-tap blur outside puddles for damp asphalt sheen
      vec2 uvC = projUv.xy / max(projUv.w, 0.0001);
      vec2 blurOff = vec2(0.006, 0.006) * (1.0 - puddle * 0.82);
      vec3 reflSharp = texture2D(tDiffuse, clamp(uvC, 0.002, 0.998)).rgb;
      vec3 reflBlur = (
        texture2D(tDiffuse, clamp(uvC + blurOff, 0.002, 0.998)).rgb +
        texture2D(tDiffuse, clamp(uvC - blurOff, 0.002, 0.998)).rgb +
        texture2D(tDiffuse, clamp(uvC + vec2(blurOff.x, -blurOff.y), 0.002, 0.998)).rgb +
        texture2D(tDiffuse, clamp(uvC + vec2(-blurOff.x, blurOff.y), 0.002, 0.998)).rgb
      ) * 0.25;

      vec3 refl = mix(reflBlur, reflSharp, puddle);
      // Softly clamp reflection intensity so it harmonizes with anime cel shading
      refl = min(refl, vec3(1.15));

      // Subtle cool anime tint on dark asphalt shadows + warm konbini spill pools
      float storeSpill = exp(-dot(wp - vec2(-0.4, 2.8), wp - vec2(-0.4, 2.8)) * 0.065);
      float eastSpill  = exp(-dot(wp - vec2(3.8, -0.5), wp - vec2(3.8, -0.5)) * 0.09);
      float vendSpill  = exp(-dot(wp - vec2(-3.1, 4.5), wp - vec2(-3.1, 4.5)) * 0.26);
      float sigSpill   = exp(-dot(wp - vec2(5.9, -6.2), wp - vec2(5.9, -6.2)) * 0.38);

      vec3 baseWet = roadCol * 0.72;
      baseWet += vec3(0.46, 0.34, 0.19) * storeSpill * 0.18;
      baseWet += vec3(0.40, 0.30, 0.18) * eastSpill * 0.14;
      baseWet += vec3(0.14, 0.38, 0.56) * vendSpill * 0.16;
      baseWet += uTrafficColor * sigSpill * (0.09 + 0.14 * puddle);

      // Gentle liquid-glass blend so crosswalk stripes & dark asphalt read clearly beneath reflections
      float dampFactor = mix(0.18, 0.64, puddle);
      float puddleEdge = smoothstep(0.48, 0.56, puddleRaw) * (1.0 - smoothstep(0.68, 0.78, puddleRaw));
      vec3 finalCol = mix(baseWet, refl * color * 0.92 + baseWet * 0.34, dampFactor);

      // Subtle pale-blue anime specular rim on puddle borders & raindrop rings
      finalCol += vec3(0.62, 0.76, 0.96) * puddleEdge * 0.055;
      finalCol += vec3(0.84, 0.92, 1.0) * rip * puddle * 0.32;

      gl_FragColor = vec4(finalCol, 1.0);
    }
  `,
};

/**
 * Helper to create the sidewalk Shape with rounded SE corner & cutout for front-west parking bay.
 */
function buildSidewalkShape() {
  const s = new THREE.Shape();
  // Note: When ExtrudeGeometry extrudes in +Z and we rotate X by +Math.PI/2,
  // Shape (x, y) maps to World (x, +y) for z! Wait: let's be exact!
  // rotateX(-Math.PI/2): local (x, y, z) -> world (x, z, -y).
  // So to map shape (x, y) -> world (x, z = +y_world), use y_shape = -z_world!
  // Better: shape coordinates defined directly in (x, -z) and extruded upward in local +Z.
  const pts = (x, z) => [x, -z];

  // Outer perimeter (clockwise in world XZ -> CCW in (x, -z)):
  // Start at far back-west (-8.0, -8.0) -> back-east (4.3, -8.0)
  // -> east curb down to (4.3, 2.8) -> arc around (2.8, 2.8) radius 1.5 to (2.8, 4.3)
  // -> south curb west to (-4.1, 4.3) -> notch up along parking bay east edge (-4.1, 0.85)
  // -> back west along parking bay north edge (-7.65, 0.85) -> south along far west border (-7.65, 4.3)?
  // Wait: let's leave the narrow west curb strip (-8.0 to -7.65) flush with plinth edge!
  const [x0, y0] = pts(-8.0, -8.0);
  s.moveTo(x0, y0);
  s.lineTo(...pts(4.3, -8.0));
  s.lineTo(...pts(4.3, 2.8));
  // Smooth rounded street corner arc centered at (2.8, 2.8) in world XZ -> (2.8, -2.8) in shape
  s.absarc(2.8, -2.8, 1.5, 0, -Math.PI / 2, true);
  s.lineTo(...pts(-4.15, 4.3));
  s.lineTo(...pts(-4.15, 0.85));
  s.lineTo(...pts(-8.0, 0.85));
  s.closePath();
  return s;
}

export function buildGroundAndPlinth() {
  const group = new THREE.Group();
  group.name = 'GroundAndPlinth';

  // ===== 1. Collectible Square Miniature Diorama Plinth (16 × 16) =====
  const plinthLipMat = toonMat(0x2d3547, { ramp: RAMP_4 });
  const plinthBodyMat = toonMat(0x181f2e, { ramp: RAMP_3 });
  const plinthTrimMat = toonMat(0x8a7459, { ramp: RAMP_4 });
  const plinthFootMat = toonMat(0x10141f, { ramp: RAMP_3 });

  // Upper concrete bevel lip directly under road plane
  const lip = makeMesh(
    new RoundedBoxGeometry(16.16, 0.16, 16.16, 2, 0.04),
    plinthLipMat,
    {
      name: 'PlinthLip',
      pos: [0, -0.08, 0],
      castShadow: false,
      receiveShadow: true,
      crease: true,
      creaseColor: 0x0f1422,
      creaseOpacity: 0.55,
    }
  );
  group.add(lip);

  // Thin warm-bronze decorative rim stripe (top & bottom)
  const trimTop = makeMesh(new THREE.BoxGeometry(16.06, 0.055, 16.06), plinthTrimMat, {
    name: 'PlinthTrimTop',
    pos: [0, -0.185, 0],
    castShadow: false,
    receiveShadow: false,
  });
  group.add(trimTop);

  // Main deep charcoal diorama plinth block
  const plinthBody = makeMesh(
    new RoundedBoxGeometry(15.92, 1.0, 15.92, 2, 0.06),
    plinthBodyMat,
    {
      name: 'PlinthBody',
      pos: [0, -0.71, 0],
      castShadow: false,
      receiveShadow: false,
      crease: true,
      creaseColor: 0x2a354d,
      creaseOpacity: 0.35,
    }
  );
  group.add(plinthBody);

  // Subtle recessed architectural side framing bands on plinth
  const trimBot = makeMesh(new THREE.BoxGeometry(16.02, 0.05, 16.02), plinthTrimMat, {
    name: 'PlinthTrimBot',
    pos: [0, -1.21, 0],
    castShadow: false,
    receiveShadow: false,
  });
  group.add(trimBot);

  // Recessed shadow foot pad
  const foot = makeMesh(new THREE.BoxGeometry(15.2, 0.16, 15.2), plinthFootMat, {
    name: 'PlinthFoot',
    pos: [0, -1.31, 0],
    castShadow: false,
    receiveShadow: false,
  });
  group.add(foot);

  // ===== 2. Wet Asphalt Road with Real Planar Reflector Puddle Shader =====
  const roadTex = createRoadBaseTexture();
  const roadGeo = new THREE.PlaneGeometry(16, 16);
  const roadReflector = new Reflector(roadGeo, {
    clipBias: 0.004,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0xd0d9e8,
    multisample: 0,
    shader: WetAsphaltReflectorShader,
  });
  roadReflector.material.uniforms.tRoad = { value: roadTex };
  roadReflector.rotation.x = -Math.PI / 2;
  roadReflector.position.y = 0.004;
  roadReflector.name = 'WetAsphaltRoad';
  group.add(roadReflector);

  // Subtle curb-side shadows & road thickness safety backing under reflector
  const roadBack = makeMesh(new THREE.PlaneGeometry(16, 16), toonMat(0x1f2534), {
    name: 'RoadBack',
    pos: [0, -0.002, 0],
    rot: [-Math.PI / 2, 0, 0],
    castShadow: false,
    receiveShadow: true,
  });
  group.add(roadBack);

  // ===== 3. Raised Rounded-Corner Sidewalk Platform (y = 0.16) =====
  const sidewalkShape = buildSidewalkShape();
  const sidewalkGeo = new THREE.ExtrudeGeometry(sidewalkShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 20,
  });
  sidewalkGeo.rotateX(-Math.PI / 2);

  // Normalize UVs on extruded top surface for crisp paving tiles
  const posAttr = sidewalkGeo.attributes.position;
  const uvAttr = sidewalkGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const pz = posAttr.getZ(i);
    uvAttr.setXY(i, (px + 8) / 16, (pz + 8) / 16);
  }
  uvAttr.needsUpdate = true;

  const sidewalkTex = createSidewalkTileTexture();
  const sidewalkTopMat = toonMat(0xdce2ef, { map: sidewalkTex, ramp: RAMP_4 });
  const sidewalkSideMat = toonMat(0x4b5468, { ramp: RAMP_3 });

  const sidewalk = new THREE.Mesh(sidewalkGeo, [sidewalkTopMat, sidewalkSideMat]);
  sidewalk.position.y = 0.0;
  sidewalk.receiveShadow = true;
  sidewalk.castShadow = true;
  sidewalk.name = 'MainSidewalk';
  addCreaseLines(sidewalk, 35, 0x1a2030, 0.42);
  group.add(sidewalk);

  // Opposite-side small background corner sidewalk island (for distant traffic signal pole!)
  const islandShape = new THREE.Shape();
  islandShape.moveTo(6.55, 8.0);
  islandShape.lineTo(8.0, 8.0);
  islandShape.lineTo(8.0, 5.75);
  islandShape.lineTo(7.4, 5.75);
  islandShape.absarc(7.4, 6.6, 0.85, -Math.PI / 2, Math.PI, true);
  islandShape.lineTo(6.55, 8.0);
  const islandGeo = new THREE.ExtrudeGeometry(islandShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 16,
  });
  islandGeo.rotateX(-Math.PI / 2);
  const islandPos = islandGeo.attributes.position;
  const islandUv = islandGeo.attributes.uv;
  for (let i = 0; i < islandPos.count; i++) {
    islandUv.setXY(i, (islandPos.getX(i) + 8) / 16, (islandPos.getZ(i) + 8) / 16);
  }
  const trafficIsland = new THREE.Mesh(islandGeo, [sidewalkTopMat, sidewalkSideMat]);
  trafficIsland.name = 'TrafficSignalIsland';
  trafficIsland.receiveShadow = true;
  trafficIsland.castShadow = true;
  addCreaseLines(trafficIsland, 35, 0x1a2030, 0.42);
  group.add(trafficIsland);

  // Parking bay curb ramp transitioning road (y=0.0) smoothly onto parking apron (z=0.85)
  const rampGeo = new THREE.BoxGeometry(3.85, 0.08, 0.36);
  const ramp = makeMesh(rampGeo, toonMat(0x4f586b, { ramp: RAMP_3 }), {
    name: 'ParkingCurbRamp',
    pos: [-6.08, 0.04, 0.96],
    rot: [0.18, 0, 0],
    castShadow: false,
    receiveShadow: true,
  });
  group.add(ramp);

  // Concrete parking wheel stops (車止め) inside the parking bay
  const stopMat = toonMat(0xbfc6d4, { ramp: RAMP_3 });
  const reflectorYellowMat = toonMat(0xf0c238, {
    emissive: 0xd9a826,
    emissiveIntensity: 0.25,
    ramp: RAMP_3,
  });
  [-6.55, -5.22].forEach((sx, idx) => {
    const stop = makeMesh(new RoundedBoxGeometry(0.88, 0.14, 0.18, 2, 0.03), stopMat, {
      name: `WheelStop_${idx}`,
      pos: [sx, 0.07, 1.5],
      crease: true,
      creaseOpacity: 0.38,
    });
    group.add(stop);
    // Tiny yellow reflector chips on front of wheel stop
    const chip = makeMesh(new THREE.BoxGeometry(0.18, 0.045, 0.02), reflectorYellowMat, {
      name: `WheelStopChip_${idx}`,
      pos: [sx, 0.085, 1.595],
      castShadow: false,
    });
    group.add(chip);
  });

  // ===== 4. Iconic Japanese Yellow Tactile Paving Blocks (点字ブロック) =====
  const tactileTex = createTactileBlockTexture();
  const tactileMat = toonMat(0xf0cc52, { map: tactileTex, ramp: RAMP_3 });

  // Strip running along south crosswalk approach
  const tTexSouth = tactileTex.clone();
  tTexSouth.needsUpdate = true;
  tTexSouth.repeat.set(16, 1);
  const tactileSouth = makeMesh(
    new THREE.BoxGeometry(5.8, 0.018, 0.34),
    toonMat(0xf5cf4f, { map: tTexSouth, ramp: RAMP_3 }),
    {
      name: 'TactileSouth',
      pos: [-0.25, 0.186, 3.82],
      castShadow: false,
      receiveShadow: true,
    }
  );
  group.add(tactileSouth);

  // Strip running along east crosswalk approach
  const tTexEast = tactileTex.clone();
  tTexEast.needsUpdate = true;
  tTexEast.repeat.set(1, 14);
  const tactileEast = makeMesh(
    new THREE.BoxGeometry(0.34, 0.018, 5.2),
    toonMat(0xf5cf4f, { map: tTexEast, ramp: RAMP_3 }),
    {
      name: 'TactileEast',
      pos: [3.82, 0.186, -0.4],
      castShadow: false,
      receiveShadow: true,
    }
  );
  group.add(tactileEast);

  // Warning tactile pad right in front of South Crosswalk
  const tTexPad = tactileTex.clone();
  tTexPad.needsUpdate = true;
  tTexPad.repeat.set(4, 2);
  const padMat = toonMat(0xf5cf4f, { map: tTexPad, ramp: RAMP_3 });
  const padSouth = makeMesh(new THREE.BoxGeometry(1.48, 0.02, 0.42), padMat, {
    name: 'TactilePadSouth',
    pos: [3.35, 0.186, 3.88],
    castShadow: false,
    receiveShadow: true,
  });
  group.add(padSouth);

  const padEast = makeMesh(new THREE.BoxGeometry(0.42, 0.02, 1.48), padMat, {
    name: 'TactilePadEast',
    pos: [3.88, 0.186, 3.12],
    castShadow: false,
    receiveShadow: true,
  });
  group.add(padEast);

  // ===== 5. Drainage Gutters & Steel Grates (排水沟 & 格栅盖) =====
  const grateFrameMat = toonMat(0x28303e, { ramp: RAMP_3 });
  const grateBarMat = toonMat(0x525d70, { ramp: RAMP_4 });

  const addDrainGrate = (x, z, rotY = 0, len = 1.05, width = 0.34) => {
    const g = new THREE.Group();
    g.position.set(x, 0.008, z);
    g.rotation.y = rotY;

    const frame = makeMesh(new THREE.BoxGeometry(len, 0.022, width), grateFrameMat, {
      castShadow: false,
      receiveShadow: true,
    });
    g.add(frame);

    const bars = 9;
    for (let i = 0; i < bars; i++) {
      const bx = -len * 0.44 + (i / (bars - 1)) * (len * 0.88);
      const bar = makeMesh(new THREE.BoxGeometry(0.036, 0.03, width - 0.06), grateBarMat, {
        pos: [bx, 0.008, 0],
        castShadow: false,
        receiveShadow: true,
      });
      g.add(bar);
    }
    group.add(g);
  };

  // Along south gutter
  addDrainGrate(-2.6, 4.48, 0, 1.15, 0.32);
  addDrainGrate(0.9, 4.48, 0, 1.15, 0.32);
  // Along east gutter
  addDrainGrate(4.48, 0.75, Math.PI / 2, 1.15, 0.32);
  addDrainGrate(4.48, -3.5, Math.PI / 2, 1.15, 0.32);
  // Front of parking bay drain trench
  addDrainGrate(-5.85, 4.46, 0, 2.2, 0.28);

  // Subtle side-alley raised concrete curb strip along narrow alley wall
  const alleyDrain = makeMesh(new THREE.BoxGeometry(0.24, 0.02, 5.4), grateFrameMat, {
    name: 'AlleyDrain',
    pos: [-4.05, 0.184, -2.5],
    castShadow: false,
    receiveShadow: true,
  });
  group.add(alleyDrain);

  // Subtle warm wet sidewalk light-spill overlay decal directly in front of store door/windows
  const spillCanvas = document.createElement('canvas');
  spillCanvas.width = 512;
  spillCanvas.height = 512;
  const sctx = spillCanvas.getContext('2d');
  const grad = sctx.createRadialGradient(256, 200, 30, 256, 260, 250);
  grad.addColorStop(0, 'rgba(255, 224, 155, 0.42)');
  grad.addColorStop(0.45, 'rgba(255, 198, 120, 0.20)');
  grad.addColorStop(1, 'rgba(255, 180, 90, 0.0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 512, 512);
  const spillTex = new THREE.CanvasTexture(spillCanvas);
  spillTex.colorSpace = THREE.SRGBColorSpace;

  const sidewalkSpill = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 3.6),
    new THREE.MeshBasicMaterial({
      map: spillTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.28,
    })
  );
  sidewalkSpill.rotation.x = -Math.PI / 2;
  sidewalkSpill.position.set(-0.6, 0.186, 2.3);
  sidewalkSpill.name = 'FrontSidewalkWarmSpill';
  group.add(sidewalkSpill);

  const eastSpill = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 4.4),
    new THREE.MeshBasicMaterial({
      map: spillTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.2,
    })
  );
  eastSpill.rotation.x = -Math.PI / 2;
  eastSpill.rotation.z = Math.PI / 2;
  eastSpill.position.set(3.4, 0.186, -0.5);
  eastSpill.name = 'EastSidewalkWarmSpill';
  group.add(eastSpill);

  // Subtle soft radial-gradient damp spots on sidewalk (no harsh disc edges!)
  const swPuddleCanvas = document.createElement('canvas');
  swPuddleCanvas.width = 128;
  swPuddleCanvas.height = 128;
  const wpctx = swPuddleCanvas.getContext('2d');
  const wpGrad = wpctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  wpGrad.addColorStop(0, 'rgba(180, 210, 245, 0.22)');
  wpGrad.addColorStop(0.55, 'rgba(160, 195, 235, 0.12)');
  wpGrad.addColorStop(1, 'rgba(160, 195, 235, 0.0)');
  wpctx.fillStyle = wpGrad;
  wpctx.fillRect(0, 0, 128, 128);
  const swPuddleTex = new THREE.CanvasTexture(swPuddleCanvas);
  const swPuddleGeo = new THREE.PlaneGeometry(1.45, 1.45);
  const swPuddleMat = new THREE.MeshBasicMaterial({
    map: swPuddleTex,
    transparent: true,
    depthWrite: false,
  });
  [
    [1.6, 2.65, 1.0, 0.65],
    [-2.5, 3.05, 0.85, 0.55],
    [3.35, 1.15, 0.52, 0.82],
  ].forEach(([px, pz, sx, sz], i) => {
    const p = new THREE.Mesh(swPuddleGeo, swPuddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(sx, sz, 1);
    p.position.set(px, 0.188, pz);
    p.name = `SidewalkPuddle_${i}`;
    group.add(p);
  });

  // Expose uniforms for runtime updates
  return {
    group,
    update(time, trafficColorHex) {
      roadReflector.material.uniforms.uTime.value = time;
      if (trafficColorHex !== undefined) {
        roadReflector.material.uniforms.uTrafficColor.value.set(trafficColorHex);
      }
    },
  };
}
