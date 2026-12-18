import * as THREE from 'three';

// Deterministic PRNG so layout & props remain reproducible
export function createRng(seed = 20261219) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Create crisp stepped cel-shading gradient maps (NearestFilter = sharp anime bands)
function makeToonRamp(levels) {
  const data = new Uint8Array(levels.length * 4);
  for (let i = 0; i < levels.length; i++) {
    const v = levels[i];
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, levels.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export const RAMP_2 = makeToonRamp([118, 255]);
export const RAMP_3 = makeToonRamp([96, 178, 255]);
export const RAMP_4 = makeToonRamp([82, 146, 208, 255]);
export const RAMP_SOFT = makeToonRamp([112, 162, 214, 255]);

// Shared dark-indigo anime ink material for inverted hull outlines
const outlineMatCache = new Map();
export function getOutlineMaterial(color = 0x13192a, thickness = 0.02, opacity = 1.0) {
  const key = `${color}_${thickness.toFixed(4)}_${opacity.toFixed(2)}`;
  if (outlineMatCache.has(key)) return outlineMatCache.get(key);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uThickness: { value: thickness },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      uniform float uThickness;
      void main() {
        vec3 n = normalize(normal);
        vec3 displaced = position + n * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
      }
    `,
    side: THREE.BackSide,
    transparent: opacity < 1.0,
    depthWrite: opacity >= 1.0,
  });

  outlineMatCache.set(key, mat);
  return mat;
}

const creaseMatCache = new Map();
export function getCreaseMaterial(color = 0x161d30, opacity = 0.48) {
  const key = `${color}_${opacity.toFixed(2)}`;
  if (creaseMatCache.has(key)) return creaseMatCache.get(key);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1.0,
    opacity,
  });
  creaseMatCache.set(key, mat);
  return mat;
}

/**
 * Create a clean cel-shaded material tuned for Japanese anime 3D.
 */
export function toonMat(color, opts = {}) {
  const {
    ramp = RAMP_3,
    map = null,
    emissive = 0x000000,
    emissiveIntensity = 0,
    emissiveMap = null,
    transparent = false,
    opacity = 1,
    side = THREE.FrontSide,
    alphaTest = 0,
    depthWrite = true,
  } = opts;

  return new THREE.MeshToonMaterial({
    color,
    gradientMap: ramp,
    map,
    emissive,
    emissiveIntensity,
    emissiveMap,
    transparent,
    opacity,
    side,
    alphaTest,
    depthWrite,
  });
}

/**
 * Self-lit unshaded anime emissive material (for signs, lightboxes, bulbs).
 */
export function glowMat(color, opts = {}) {
  const { map = null, opacity = 1, transparent = false, side = THREE.FrontSide } = opts;
  const col = new THREE.Color(color);
  if (opts.intensity !== undefined) {
    col.multiplyScalar(opts.intensity);
  }
  return new THREE.MeshBasicMaterial({
    color: col,
    map,
    opacity,
    transparent,
    side,
    toneMapped: false,
  });
}

/**
 * Add an inverted-hull anime outline child mesh.
 * Note: For sharp boxes, prefer addCreaseLines so corners stay razor clean!
 */
export function addOutline(mesh, thickness = 0.02, color = 0x13192a) {
  const outline = new THREE.Mesh(mesh.geometry, getOutlineMaterial(color, thickness));
  outline.name = `${mesh.name || 'mesh'}_outline`;
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

/**
 * Add crisp illustrated comic/anime edge lines onto architectural geometry.
 */
export function addCreaseLines(mesh, thresholdAngle = 24, color = 0x151c2e, opacity = 0.5) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const lines = new THREE.LineSegments(edges, getCreaseMaterial(color, opacity));
  lines.name = `${mesh.name || 'mesh'}_creases`;
  lines.castShadow = false;
  lines.receiveShadow = false;
  mesh.add(lines);
  return lines;
}

/**
 * Helper to create a positioned mesh with optional outline / crease lines / shadows.
 */
export function makeMesh(geometry, material, opts = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  if (opts.name) mesh.name = opts.name;
  if (opts.pos) mesh.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  if (opts.scale) {
    if (Array.isArray(opts.scale)) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
    else mesh.scale.setScalar(opts.scale);
  }
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  if (opts.outline) addOutline(mesh, opts.outline, opts.outlineColor ?? 0x13192a);
  if (opts.crease) {
    addCreaseLines(
      mesh,
      opts.creaseAngle ?? 24,
      opts.creaseColor ?? 0x151c2e,
      opts.creaseOpacity ?? 0.5
    );
  }
  return mesh;
}

/**
 * Create a curved anime rain-on-glass shader material that stays super clear
 * while rendering animated vertical glistening rain streaks & subtle Fresnel rim.
 */
export function createRainGlassMaterial({
  tint = 0x8cc8ff,
  baseOpacity = 0.13,
  streakStrength = 0.65,
  uvScale = [2.2, 1.8],
  seed = 0.0,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(tint) },
      uBaseOpacity: { value: baseOpacity },
      uStreakStrength: { value: streakStrength },
      uUvScale: { value: new THREE.Vector2(uvScale[0], uvScale[1]) },
      uSeed: { value: seed },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTint;
      uniform float uBaseOpacity;
      uniform float uStreakStrength;
      uniform vec2 uUvScale;
      uniform float uSeed;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDirW;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      // Single layer of anime rain drops & slim vertical sliding trails
      float rainLayer(vec2 uv, float cols, float speed, float t, float seedOffset) {
        vec2 st = vec2(uv.x * cols, uv.y);
        float colId = floor(st.x);
        float h = hash21(vec2(colId, seedOffset));
        float f = fract(st.x) - 0.5;
        float wobble = sin(st.y * 12.0 + h * 18.0) * 0.06;
        float dx = abs(f - wobble);

        float scroll = st.y + t * (speed * (0.75 + 0.5 * h)) + h * 7.3;
        float cell = floor(scroll);
        float cy = fract(scroll);
        float ch = hash21(vec2(colId, cell + seedOffset * 3.7));
        if (ch < 0.36) return 0.0;

        // Leading bright bead
        float beadY = cy - 0.14;
        float bead = smoothstep(0.06, 0.0, length(vec2(dx * 2.2, beadY * 1.15)));
        // Tapered wet trail above bead
        float inTrail = step(0.14, cy) * smoothstep(0.88, 0.16, cy);
        float trail = smoothstep(0.09, 0.0, dx) * inTrail * 0.48;
        return max(bead, trail);
      }

      // Static tiny condensation beads clinging to glass
      float microDrops(vec2 uv, float density, float t) {
        vec2 g = uv * density;
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        float h = hash21(id);
        if (h < 0.62) return 0.0;
        vec2 offset = (vec2(hash21(id + 1.3), hash21(id + 7.1)) - 0.5) * 0.55;
        float r = 0.07 + 0.06 * fract(h * 11.7);
        float d = length(f - offset);
        float shimmer = 0.78 + 0.22 * sin(t * 1.8 + h * 40.0);
        return smoothstep(r, r * 0.25, d) * shimmer * 0.45;
      }

      void main() {
        vec2 uv = vUv * uUvScale;
        float d1 = rainLayer(uv, 11.0, 0.42, uTime, uSeed + 1.0);
        float d2 = rainLayer(uv + vec2(0.37, 0.19), 18.0, 0.68, uTime, uSeed + 9.4);
        float micro = microDrops(uv, 14.0, uTime);

        float drops = clamp(d1 + d2 * 0.75 + micro, 0.0, 1.0);

        // Anime diagonal reflection glare stripe (very subtle)
        float sheenCoord = vUv.x * 0.9 + vUv.y * 0.6;
        float sheen = smoothstep(0.46, 0.50, sheenCoord) * smoothstep(0.57, 0.50, sheenCoord) * 0.06;
        float sheen2 = smoothstep(0.60, 0.62, sheenCoord) * smoothstep(0.66, 0.62, sheenCoord) * 0.035;

        // Edge Fresnel rim highlight
        float fresnel = pow(1.0 - max(abs(dot(normalize(vNormalW), normalize(vViewDirW))), 0.0), 3.0);

        // Slight top-edge rain condensation tint
        float topMist = smoothstep(0.82, 1.0, vUv.y) * 0.03;

        vec3 baseCol = mix(uTint, vec3(1.0, 0.96, 0.88), drops * 0.55 + (sheen + sheen2) * 1.4);
        vec3 col = baseCol * (0.42 + 0.72 * fresnel + 1.05 * drops);

        float alpha = uBaseOpacity + fresnel * 0.16 + (sheen + sheen2) + topMist + drops * uStreakStrength;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
