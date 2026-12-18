import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  toonMat,
  glowMat,
  makeMesh,
  createRainGlassMaterial,
  RAMP_3,
  RAMP_4,
} from './toon.js';
import {
  createFasciaTexture,
  createBladeSignTexture,
  createWindowDecalTexture,
  createDoormatTexture,
  createStoreCladdingTexture,
  createWainscotTexture,
  createStaffDoorSignTexture,
} from './textures.js';

export const STORE = {
  xMin: -3.8,
  xMax: 2.6,
  zMin: -4.6,
  zMax: 0.9,
  floorY: 0.24,
  ceilingY: 3.16,
  roofY: 3.92,
  parapetY: 4.24,
  doorCenterX: -0.3,
  doorWidth: 1.6,
};

export function buildStoreExterior() {
  const group = new THREE.Group();
  group.name = 'StoreExterior';

  const claddingTex = createStoreCladdingTexture();
  const wainscotTex = createWainscotTexture();

  const wallMat = toonMat(0xe5e8ee, { map: claddingTex, ramp: RAMP_4 });
  const innerWallMat = toonMat(0xf7efe0, { ramp: RAMP_4 });
  const wainscotMat = toonMat(0xd5cec4, { map: wainscotTex, ramp: RAMP_3 });
  const frameMat = toonMat(0x283142, { ramp: RAMP_3 });
  const darkMetalMat = toonMat(0x364154, { ramp: RAMP_4 });
  const roofMat = toonMat(0x4b5364, { ramp: RAMP_3 });
  const fasciaBoxMat = toonMat(0x262f3e, { ramp: RAMP_3 });

  const W = STORE.xMax - STORE.xMin; // 6.4
  const D = STORE.zMax - STORE.zMin; // 5.5
  const cx = (STORE.xMin + STORE.xMax) / 2; // -0.6
  const cz = (STORE.zMin + STORE.zMax) / 2; // -1.85
  const tWall = 0.22;

  // Rain glass materials (tracked to animate uTime)
  const rainGlasses = [];
  const makeRainPane = (w, h, seed, uvScale = [2.2, 1.8]) => {
    const mat = createRainGlassMaterial({
      tint: 0x99d0ff,
      baseOpacity: 0.03,
      streakStrength: 0.36,
      uvScale,
      seed,
    });
    rainGlasses.push(mat);
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  };

  // ===== 1. Concrete Foundation Base Slab (y = 0.16 to 0.24) =====
  const foundation = makeMesh(new THREE.BoxGeometry(W + 0.08, 0.12, D + 0.08), wainscotMat, {
    name: 'StoreFoundation',
    pos: [cx, 0.19, cz],
    castShadow: true,
    receiveShadow: true,
    crease: true,
    creaseOpacity: 0.35,
  });
  group.add(foundation);

  // Small metal threshold plate under automatic sliding doors
  const threshold = makeMesh(new THREE.BoxGeometry(1.72, 0.03, 0.28), darkMetalMat, {
    name: 'DoorThreshold',
    pos: [STORE.doorCenterX, 0.245, STORE.zMax + 0.02],
    castShadow: false,
    receiveShadow: true,
  });
  group.add(threshold);

  // ===== 2. Solid Back (-Z) and West (-X) Walls =====
  const backWall = makeMesh(new THREE.BoxGeometry(W, 3.68, tWall), wallMat, {
    name: 'BackWall',
    pos: [cx, 2.08, STORE.zMin + tWall / 2],
    crease: true,
    creaseOpacity: 0.42,
  });
  group.add(backWall);

  // Warm inner liner for back wall
  group.add(
    makeMesh(new THREE.PlaneGeometry(W - 0.3, 2.94), innerWallMat, {
      name: 'BackInnerWall',
      pos: [cx, 1.71, STORE.zMin + tWall + 0.01],
      castShadow: false,
    })
  );

  // West solid wall
  const westWall = makeMesh(new THREE.BoxGeometry(tWall, 3.68, D), wallMat, {
    name: 'WestWall',
    pos: [STORE.xMin + tWall / 2, 2.08, cz],
    crease: true,
    creaseOpacity: 0.42,
  });
  group.add(westWall);

  group.add(
    makeMesh(new THREE.PlaneGeometry(D - 0.3, 2.94), innerWallMat, {
      name: 'WestInnerWall',
      pos: [STORE.xMin + tWall + 0.01, 1.71, cz],
      rot: [0, Math.PI / 2, 0],
      castShadow: false,
    })
  );

  // Rear wainscot strips outside back & west walls
  group.add(
    makeMesh(new THREE.BoxGeometry(W + 0.04, 0.44, 0.06), wainscotMat, {
      pos: [cx, 0.44, STORE.zMin - 0.01],
      castShadow: false,
    })
  );
  group.add(
    makeMesh(new THREE.BoxGeometry(0.06, 0.44, D + 0.04), wainscotMat, {
      pos: [STORE.xMin - 0.01, 0.44, cz],
      castShadow: false,
    })
  );

  // Rear exterior steel service backdoor + small rain hood (z = -4.6)
  const backDoor = makeMesh(new THREE.BoxGeometry(0.88, 2.06, 0.08), darkMetalMat, {
    name: 'RearServiceDoor',
    pos: [-2.85, 1.25, STORE.zMin - 0.03],
    crease: true,
    creaseOpacity: 0.5,
  });
  group.add(backDoor);
  const backDoorWindow = makeMesh(
    new THREE.BoxGeometry(0.32, 0.32, 0.09),
    glowMat(0xffe0a8, { intensity: 0.85 }),
    { pos: [-2.85, 1.75, STORE.zMin - 0.03], castShadow: false }
  );
  group.add(backDoorWindow);
  const backDoorHood = makeMesh(new THREE.BoxGeometry(1.16, 0.07, 0.52), frameMat, {
    pos: [-2.85, 2.38, STORE.zMin - 0.25],
    rot: [-0.14, 0, 0],
    crease: true,
    creaseOpacity: 0.45,
  });
  group.add(backDoorHood);
  // Rear exterior sconce lamp above backdoor
  const backLamp = makeMesh(
    new RoundedBoxGeometry(0.24, 0.14, 0.16, 2, 0.03),
    glowMat(0xffe7b8, { intensity: 1.35 }),
    { pos: [-2.85, 2.54, STORE.zMin - 0.08], castShadow: false }
  );
  group.add(backLamp);
  // Rear door sign
  group.add(
    makeMesh(
      new THREE.PlaneGeometry(0.5, 0.18),
      toonMat(0xffffff, { map: createStaffDoorSignTexture(), ramp: RAMP_4 }),
      { pos: [-2.85, 1.44, STORE.zMin - 0.08], rot: [0, Math.PI, 0], castShadow: false }
    )
  );

  // Small exterior conduit & rain downpipe running down the west-front & rear corners
  const pipeMat = toonMat(0x6c778b, { ramp: RAMP_4 });
  [
    [STORE.xMin - 0.06, STORE.zMax - 0.22],
    [STORE.xMin - 0.06, STORE.zMin + 0.35],
    [STORE.xMax + 0.05, STORE.zMin + 0.35],
  ].forEach(([px, pz], i) => {
    group.add(
      makeMesh(new THREE.CylinderGeometry(0.042, 0.042, 3.65, 10), pipeMat, {
        name: `Downpipe_${i}`,
        pos: [px, 2.02, pz],
        outline: 0.01,
      })
    );
  });

  // ===== 3. Front (+Z) Storefront Wall with Panoramic Glass & Auto-Doors =====
  const fz = STORE.zMax - 0.08;
  // Corner structural pillars
  const pillarGeo = new THREE.BoxGeometry(0.32, 2.86, 0.32);
  [
    [STORE.xMin + 0.16, STORE.zMax - 0.16],
    [STORE.xMax - 0.16, STORE.zMax - 0.16],
    [STORE.xMax - 0.16, -1.78],
  ].forEach(([px, pz], idx) => {
    group.add(
      makeMesh(pillarGeo, wallMat, {
        name: `CornerPillar_${idx}`,
        pos: [px, 1.62, pz],
        crease: true,
        creaseOpacity: 0.45,
      })
    );
  });

  // Left front window low wainscot wall (x: -3.48 to -1.12)
  group.add(
    makeMesh(new THREE.BoxGeometry(2.38, 0.42, 0.18), wainscotMat, {
      pos: [-2.3, 0.42, fz],
      crease: true,
      creaseOpacity: 0.38,
    })
  );
  // Right front window low wainscot wall (x: +0.52 to +2.28)
  group.add(
    makeMesh(new THREE.BoxGeometry(1.78, 0.42, 0.18), wainscotMat, {
      pos: [1.4, 0.42, fz],
      crease: true,
      creaseOpacity: 0.38,
    })
  );
  // Front upper transom header above glass
  group.add(
    makeMesh(new THREE.BoxGeometry(W, 0.28, 0.22), wallMat, {
      pos: [cx, 2.86, fz],
      crease: true,
      creaseOpacity: 0.42,
    })
  );

  // Dark anodized aluminum mullions around front glass bays
  const addMullion = (x, y, z, w, h, d) => {
    group.add(
      makeMesh(new THREE.BoxGeometry(w, h, d), frameMat, {
        pos: [x, y, z],
        castShadow: true,
        receiveShadow: true,
      })
    );
  };
  // Left bay frame & center divider
  addMullion(-3.46, 1.68, fz, 0.08, 2.12, 0.14);
  addMullion(-2.30, 1.68, fz, 0.055, 2.12, 0.11);
  addMullion(-1.12, 1.50, fz, 0.09, 2.52, 0.16);
  addMullion(-2.30, 0.65, fz, 2.38, 0.07, 0.14);
  addMullion(-2.30, 2.71, fz, 2.38, 0.07, 0.14);

  // Door header frame
  addMullion(-0.30, 2.58, fz, 1.72, 0.11, 0.18);
  addMullion(0.52, 1.50, fz, 0.09, 2.52, 0.16);

  // Automatic door overhead black infrared motion sensor
  const sensor = makeMesh(new RoundedBoxGeometry(0.32, 0.08, 0.12, 2, 0.02), frameMat, {
    pos: [-0.30, 2.66, fz + 0.1],
    castShadow: false,
  });
  group.add(sensor);
  const sensorLed = makeMesh(
    new THREE.SphereGeometry(0.018, 8, 8),
    glowMat(0x52ffb8, { intensity: 1.4 }),
    { pos: [-0.30, 2.645, fz + 0.16], castShadow: false }
  );
  group.add(sensorLed);

  // Right front bay frame & center divider
  addMullion(1.40, 1.68, fz, 0.055, 2.12, 0.11);
  addMullion(2.28, 1.68, fz, 0.08, 2.12, 0.14);
  addMullion(1.40, 0.65, fz, 1.78, 0.07, 0.14);
  addMullion(1.40, 2.71, fz, 1.78, 0.07, 0.14);

  // Front crystal-clear rain glass panes
  const leftGlass = makeRainPane(2.30, 2.02, 1.3, [2.4, 2.0]);
  leftGlass.position.set(-2.3, 1.68, fz + 0.02);
  group.add(leftGlass);

  const rightGlass = makeRainPane(1.70, 2.02, 4.7, [1.8, 2.0]);
  rightGlass.position.set(1.4, 1.68, fz + 0.02);
  group.add(rightGlass);

  // Subtle promotional window corner stickers (80%+ wide open!)
  const decalLeft = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 2.0),
    new THREE.MeshBasicMaterial({
      map: createWindowDecalTexture('left'),
      transparent: true,
      depthWrite: false,
    })
  );
  decalLeft.position.set(-2.3, 1.68, fz + 0.035);
  group.add(decalLeft);

  const decalRight = new THREE.Mesh(
    new THREE.PlaneGeometry(1.68, 2.0),
    new THREE.MeshBasicMaterial({
      map: createWindowDecalTexture('right'),
      transparent: true,
      depthWrite: false,
    })
  );
  decalRight.position.set(1.4, 1.68, fz + 0.035);
  group.add(decalRight);

  // Animated Automatic Sliding Glass Doors (center x = -0.30, total opening 1.56)
  const doorDecalTex = createWindowDecalTexture('door');
  const buildDoorLeaf = (name, seed) => {
    const leaf = new THREE.Group();
    leaf.name = name;
    const lw = 0.78;
    const lh = 2.28;
    // Slim perimeter frame
    leaf.add(makeMesh(new THREE.BoxGeometry(lw, 0.07, 0.05), frameMat, { pos: [0, lh - 0.035, 0], castShadow: false }));
    leaf.add(makeMesh(new THREE.BoxGeometry(lw, 0.14, 0.05), frameMat, { pos: [0, 0.07, 0], castShadow: false }));
    leaf.add(makeMesh(new THREE.BoxGeometry(0.055, lh, 0.05), frameMat, { pos: [-lw / 2 + 0.028, lh / 2, 0], castShadow: false }));
    leaf.add(makeMesh(new THREE.BoxGeometry(0.055, lh, 0.05), frameMat, { pos: [lw / 2 - 0.028, lh / 2, 0], castShadow: false }));

    const pane = makeRainPane(lw - 0.1, lh - 0.22, seed, [0.9, 2.1]);
    pane.position.set(0, lh / 2 + 0.03, 0);
    leaf.add(pane);

    const sticker = new THREE.Mesh(
      new THREE.PlaneGeometry(lw - 0.08, lh - 0.26),
      new THREE.MeshBasicMaterial({ map: doorDecalTex, transparent: true, depthWrite: false })
    );
    sticker.position.set(0, lh / 2 + 0.03, 0.026);
    leaf.add(sticker);

    return leaf;
  };

  const doorLeft = buildDoorLeaf('AutoDoorLeft', 7.1);
  doorLeft.position.set(-0.69, 0.24, fz - 0.01);
  group.add(doorLeft);

  const doorRight = buildDoorLeaf('AutoDoorRight', 9.3);
  doorRight.position.set(0.09, 0.24, fz - 0.01);
  group.add(doorRight);

  // ===== 4. East (+X) Storefront Wall (Glass corner + rear solid panel) =====
  const ex = STORE.xMax - 0.08;
  // Solid rear-east section (z: -4.6 to -1.78)
  const eastSolid = makeMesh(new THREE.BoxGeometry(0.22, 3.68, 2.84), wallMat, {
    name: 'EastSolidWall',
    pos: [ex - 0.03, 2.08, -3.19],
    crease: true,
    creaseOpacity: 0.42,
  });
  group.add(eastSolid);
  group.add(
    makeMesh(new THREE.BoxGeometry(0.06, 0.44, 2.88), wainscotMat, {
      pos: [STORE.xMax + 0.01, 0.44, -3.19],
      castShadow: false,
    })
  );
  // Warm interior liner on solid east wall
  group.add(
    makeMesh(new THREE.PlaneGeometry(2.74, 2.94), innerWallMat, {
      pos: [STORE.xMax - 0.23, 1.71, -3.19],
      rot: [0, -Math.PI / 2, 0],
      castShadow: false,
    })
  );

  // East window wainscot base (z: -1.62 to +0.62)
  group.add(
    makeMesh(new THREE.BoxGeometry(0.18, 0.42, 2.26), wainscotMat, {
      pos: [ex, 0.42, -0.52],
      crease: true,
      creaseOpacity: 0.38,
    })
  );
  // East upper transom above glass
  group.add(
    makeMesh(new THREE.BoxGeometry(0.22, 0.28, 2.7), wallMat, {
      pos: [ex, 2.86, -0.45],
      crease: true,
      creaseOpacity: 0.42,
    })
  );
  // East mullions
  addMullion(ex, 1.68, -1.62, 0.14, 2.12, 0.08);
  addMullion(ex, 1.68, -0.52, 0.11, 2.12, 0.055);
  addMullion(ex, 1.68, 0.60, 0.14, 2.12, 0.08);
  addMullion(ex, 0.65, -0.52, 0.14, 0.07, 2.26);
  addMullion(ex, 2.71, -0.52, 0.14, 0.07, 2.26);

  const eastGlass = makeRainPane(2.18, 2.02, 12.6, [2.2, 2.0]);
  eastGlass.rotation.y = Math.PI / 2;
  eastGlass.position.set(ex + 0.02, 1.68, -0.52);
  group.add(eastGlass);

  // ===== 5. Wraparound Illuminated Fascia Lightbox Sign =====
  const fasciaFrontTex = createFasciaTexture('front');
  const fasciaSideTex = createFasciaTexture('side');

  const fasciaFrontMat = glowMat(0xfff5e4, { map: fasciaFrontTex, intensity: 0.94 });
  const fasciaEastMat = glowMat(0xfff5e4, { map: fasciaSideTex, intensity: 0.92 });
  const fasciaWestMat = glowMat(0xfff5e4, { map: fasciaSideTex, intensity: 0.80 });

  // Solid fascia backing box overhanging storefront slightly
  const fasciaCore = makeMesh(new THREE.BoxGeometry(W + 0.34, 0.94, D + 0.36), fasciaBoxMat, {
    name: 'FasciaCore',
    pos: [cx, 3.45, cz + 0.04],
    crease: true,
    creaseColor: 0x101624,
    creaseOpacity: 0.55,
  });
  group.add(fasciaCore);

  // Front glowing sign face
  const fasciaFront = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.30, 0.86), fasciaFrontMat);
  fasciaFront.position.set(cx, 3.45, STORE.zMax + 0.228);
  fasciaFront.name = 'FasciaFrontSign';
  group.add(fasciaFront);

  // East glowing sign face
  const fasciaEast = new THREE.Mesh(new THREE.PlaneGeometry(D + 0.30, 0.86), fasciaEastMat);
  fasciaEast.rotation.y = Math.PI / 2;
  fasciaEast.position.set(STORE.xMax + 0.178, 3.45, cz + 0.04);
  fasciaEast.name = 'FasciaEastSign';
  group.add(fasciaEast);

  // West glowing sign face (subtle, visible down the alley side!)
  const fasciaWest = new THREE.Mesh(new THREE.PlaneGeometry(D + 0.30, 0.86), fasciaWestMat);
  fasciaWest.rotation.y = -Math.PI / 2;
  fasciaWest.position.set(STORE.xMin - 0.178, 3.45, cz + 0.04);
  fasciaWest.name = 'FasciaWestSign';
  group.add(fasciaWest);

  // Subtle green/orange accent stripes continuing across back parapet so 360° orbit looks cohesive
  group.add(
    makeMesh(new THREE.BoxGeometry(W + 0.34, 0.14, 0.06), toonMat(0x158f74, { ramp: RAMP_3 }), {
      pos: [cx, 3.84, STORE.zMin - 0.15],
      castShadow: false,
    })
  );
  group.add(
    makeMesh(new THREE.BoxGeometry(W + 0.34, 0.09, 0.06), toonMat(0xee7430, { ramp: RAMP_3 }), {
      pos: [cx, 3.12, STORE.zMin - 0.15],
      castShadow: false,
    })
  );

  // ===== 6. Vertical Projecting Blade Sign (East Side Corner) =====
  const bladeTex = createBladeSignTexture();
  const bladeMat = glowMat(0xfff5e4, { map: bladeTex, intensity: 0.95 });
  const bladeGroup = new THREE.Group();
  bladeGroup.name = 'VerticalBladeSign';
  bladeGroup.position.set(STORE.xMax + 0.56, 4.45, -1.9);

  const bladeBody = makeMesh(new RoundedBoxGeometry(0.18, 2.75, 0.92, 2, 0.04), fasciaBoxMat, {
    crease: true,
    creaseOpacity: 0.48,
  });
  bladeGroup.add(bladeBody);

  // Two-sided glowing faces (+Z and -Z facing street viewers clearly!)
  // Wait: mounted perpendicular to East wall means faces point along +/-Z so front-right & rear street see it!
  const bladeFaceFront = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 2.66), bladeMat);
  bladeFaceFront.position.set(0, 0, 0.095);
  bladeFaceFront.rotation.y = 0;
  // Swap orientation: box is wide along X if faces point +/-Z!
  bladeBody.rotation.y = Math.PI / 2;
  bladeGroup.add(bladeFaceFront);

  const bladeFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 2.66), bladeMat);
  bladeFaceBack.position.set(0, 0, -0.095);
  bladeFaceBack.rotation.y = Math.PI;
  bladeGroup.add(bladeFaceBack);

  // Steel mounting brackets connecting blade sign into east wall
  [-0.85, 0.85].forEach((by) => {
    bladeGroup.add(
      makeMesh(new THREE.BoxGeometry(0.6, 0.1, 0.12), darkMetalMat, {
        pos: [-0.55, by, 0],
        castShadow: true,
      })
    );
  });
  group.add(bladeGroup);

  // ===== 7. Angled Rain Awning Canopy (屋檐雨棚) with Recessed Soffit LEDs =====
  const canopyMat = toonMat(0x284e4c, { ramp: RAMP_4 });
  const canopyRimMat = toonMat(0x1b2434, { ramp: RAMP_3 });
  const soffitLightMat = glowMat(0xfff0cc, { intensity: 1.45 });

  // Front awning (x: -4.02 to +3.48, z: +0.98 to +2.25)
  const frontAwning = makeMesh(new THREE.BoxGeometry(7.52, 0.1, 1.32), canopyMat, {
    name: 'FrontAwning',
    pos: [-0.26, 2.94, 1.64],
    rot: [0.09, 0, 0],
    crease: true,
    creaseOpacity: 0.45,
  });
  group.add(frontAwning);

  // Dark front rain gutter lip
  group.add(
    makeMesh(new THREE.BoxGeometry(7.56, 0.11, 0.11), canopyRimMat, {
      pos: [-0.26, 2.88, 2.29],
      crease: true,
      creaseOpacity: 0.4,
    })
  );

  // East wrapping awning (x: +2.68 to +3.52, z: -1.78 to +1.12)
  const eastAwning = makeMesh(new THREE.BoxGeometry(0.88, 0.1, 2.92), canopyMat, {
    name: 'EastAwning',
    pos: [3.08, 2.94, -0.32],
    rot: [0, 0, -0.09],
    crease: true,
    creaseOpacity: 0.45,
  });
  group.add(eastAwning);
  group.add(
    makeMesh(new THREE.BoxGeometry(0.11, 0.11, 3.92), canopyRimMat, {
      pos: [3.51, 2.88, 0.34],
      crease: true,
      creaseOpacity: 0.4,
    })
  );

  // Diagonal slim steel tie rods anchoring canopy back to wall
  [-3.2, -1.2, 0.8, 2.4].forEach((tx) => {
    const rod = makeMesh(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 6), darkMetalMat, {
      pos: [tx, 3.16, 1.66],
      rot: [-1.18, 0, 0],
      castShadow: false,
    });
    group.add(rod);
  });

  // Recessed warm LED soffit downlights under awning
  [-3.1, -1.7, -0.3, 1.1, 2.4].forEach((lx, i) => {
    group.add(
      makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), soffitLightMat, {
        name: `AwningLight_${i}`,
        pos: [lx, 2.89, 1.6],
        castShadow: false,
      })
    );
  });
  [-0.95, 0.25].forEach((lz, i) => {
    group.add(
      makeMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 14), soffitLightMat, {
        name: `EastAwningLight_${i}`,
        pos: [3.06, 2.89, lz],
        castShadow: false,
      })
    );
  });

  // Subtle entrance doormat right outside sliding automatic doors
  const matMesh = makeMesh(
    new THREE.BoxGeometry(1.58, 0.024, 0.88),
    toonMat(0xffffff, { map: createDoormatTexture(), ramp: RAMP_4 }),
    {
      name: 'EntranceDoormat',
      pos: [STORE.doorCenterX, 0.194, 1.56],
      castShadow: false,
      receiveShadow: true,
    }
  );
  group.add(matMesh);

  // Exact world coordinates along the awning drip edge for dripping water droplets!
  const dripPoints = [
    [-3.6, 2.82, 2.31],
    [-2.4, 2.82, 2.31],
    [-1.1, 2.82, 2.31],
    [0.25, 2.82, 2.31],
    [1.45, 2.82, 2.31],
    [2.75, 2.82, 2.31],
    [3.52, 2.82, 1.85],
    [3.52, 2.82, 0.55],
    [3.52, 2.82, -0.75],
  ];

  // ===== 8. Rooftop Deck, Parapet Lip, HVAC Units & Exhaust Duct =====
  const roofDeck = makeMesh(new THREE.BoxGeometry(W + 0.18, 0.14, D + 0.18), roofMat, {
    name: 'RoofDeck',
    pos: [cx, STORE.roofY + 0.05, cz + 0.04],
    receiveShadow: true,
    castShadow: true,
  });
  group.add(roofDeck);

  // Raised parapet coping lips around all 4 edges
  const parapetMat = toonMat(0x2f384a, { ramp: RAMP_3 });
  group.add(makeMesh(new THREE.BoxGeometry(W + 0.4, 0.28, 0.2), parapetMat, { pos: [cx, 4.06, STORE.zMax + 0.15], crease: true }));
  group.add(makeMesh(new THREE.BoxGeometry(W + 0.4, 0.28, 0.2), parapetMat, { pos: [cx, 4.06, STORE.zMin - 0.08], crease: true }));
  group.add(makeMesh(new THREE.BoxGeometry(0.2, 0.28, D + 0.4), parapetMat, { pos: [STORE.xMin - 0.1, 4.06, cz + 0.04], crease: true }));
  group.add(makeMesh(new THREE.BoxGeometry(0.2, 0.28, D + 0.4), parapetMat, { pos: [STORE.xMax + 0.1, 4.06, cz + 0.04], crease: true }));

  // Wet rooftop sheen puddles
  const roofPuddleMat = new THREE.MeshBasicMaterial({
    color: 0x7ba4d9,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  [
    [-1.4, -1.2, 1.35, 0.85],
    [1.1, -0.4, 0.9, 0.65],
  ].forEach(([px, pz, sx, sz]) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.8, 20), roofPuddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(sx, sz, 1);
    p.position.set(px, STORE.roofY + 0.13, pz);
    group.add(p);
  });

  // Two commercial rooftop HVAC units with circular fan shrouds & spinning blades
  const roofFans = [];
  const hvacMat = toonMat(0x8892a6, { ramp: RAMP_4 });
  const ventDarkMat = toonMat(0x1f2636, { ramp: RAMP_3 });
  [
    [-2.05, -2.9],
    [-0.45, -3.1],
  ].forEach(([hx, hz], idx) => {
    const box = makeMesh(new RoundedBoxGeometry(1.18, 0.72, 0.88, 2, 0.04), hvacMat, {
      name: `RoofHVAC_${idx}`,
      pos: [hx, STORE.roofY + 0.46, hz],
      crease: true,
      creaseOpacity: 0.45,
    });
    group.add(box);
    // Top circular shroud
    group.add(
      makeMesh(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 18), ventDarkMat, {
        pos: [hx, STORE.roofY + 0.84, hz],
        castShadow: true,
      })
    );
    // Fan rotor blades
    const rotor = new THREE.Group();
    rotor.position.set(hx, STORE.roofY + 0.86, hz);
    for (let b = 0; b < 3; b++) {
      const blade = makeMesh(new THREE.BoxGeometry(0.52, 0.02, 0.1), toonMat(0x4c566b), {
        rot: [0, (b * Math.PI) / 3, 0],
        castShadow: false,
      });
      rotor.add(blade);
    }
    group.add(rotor);
    roofFans.push(rotor);
  });

  // Roof maintenance access hatch
  group.add(
    makeMesh(new RoundedBoxGeometry(0.92, 0.24, 0.92, 2, 0.03), darkMetalMat, {
      name: 'RoofHatch',
      pos: [1.35, STORE.roofY + 0.22, -3.2],
      crease: true,
      creaseOpacity: 0.45,
    })
  );

  // Small galvanized kitchen/fryer exhaust vent pipe (emits soft steam!)
  const ventPipe = makeMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 12), pipeMat, {
    name: 'RoofExhaustVent',
    pos: [1.35, STORE.roofY + 0.56, -1.65],
    outline: 0.015,
  });
  group.add(ventPipe);
  group.add(
    makeMesh(new THREE.ConeGeometry(0.24, 0.16, 12), darkMetalMat, {
      pos: [1.35, STORE.roofY + 1.09, -1.65],
    })
  );

  // Roof weatherhead power mast (receives incoming utility pole wire!)
  const mast = makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 8), darkMetalMat, {
    name: 'RoofPowerMast',
    pos: [2.22, STORE.roofY + 0.72, -3.95],
  });
  group.add(mast);

  // Precompute animated door closed/open offsets
  const leftClosedX = -0.69;
  const rightClosedX = 0.09;
  const openShift = 0.64;

  return {
    group,
    dripPoints,
    exhaustPos: new THREE.Vector3(1.35, STORE.roofY + 1.08, -1.65),
    powerAnchor: new THREE.Vector3(2.22, STORE.roofY + 1.32, -3.95),
    update(time, dt) {
      // Animate rain sliding down all storefront glass
      for (const m of rainGlasses) {
        m.uniforms.uTime.value = time;
      }

      // Spin rooftop HVAC fans gently
      for (const fan of roofFans) {
        fan.rotation.y += dt * 2.8;
      }

      // Subtle nostalgic fluorescent sign hum/flicker on blade sign & fascia front
      // Calm 95% of the time, brief tasteful dips every ~15s
      const cyc = time % 15.5;
      let flicker = 1.0;
      if (cyc > 11.2 && cyc < 11.55) {
        flicker = 0.76 + 0.24 * Math.sin((cyc - 11.2) * 58.0);
      } else if (cyc > 11.7 && cyc < 11.82) {
        flicker = 0.84;
      }
      bladeMat.color.setRGB(0.95 * flicker, 0.91 * flicker, 0.84 * flicker);
      const fasciaPulse = 0.985 + 0.015 * Math.sin(time * 2.4);
      fasciaFrontMat.color.setRGB(0.94 * fasciaPulse, 0.91 * fasciaPulse, 0.85 * fasciaPulse);

      // Automatic sliding doors occasionally opening & closing smoothly (every 10.5s)
      const dc = (time + 2.5) % 10.5;
      let openAmt = 0;
      if (dc > 5.0 && dc < 6.0) {
        const p = (dc - 5.0) / 1.0;
        openAmt = p * p * (3 - 2 * p);
      } else if (dc >= 6.0 && dc < 8.1) {
        openAmt = 1;
      } else if (dc >= 8.1 && dc < 9.2) {
        const p = 1 - (dc - 8.1) / 1.1;
        openAmt = p * p * (3 - 2 * p);
      }
      doorLeft.position.x = leftClosedX - openAmt * openShift;
      doorRight.position.x = rightClosedX + openAmt * openShift;
      sensorLed.material.color.setHex(openAmt > 0.08 ? 0xffae52 : 0x52ffb8);
    },
  };
}
