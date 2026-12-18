import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat, glowMat, makeMesh, createRng, RAMP_3, RAMP_4 } from './toon.js';
import { STORE } from './storeExterior.js';
import {
  createInteriorFloorTexture,
  createFloorGuideTexture,
  createInteriorSignTexture,
  createShelfBackTexture,
  createMagazineRackTexture,
  createPosScreenTexture,
  createAtmScreenTexture,
  createStaffDoorSignTexture,
  createMiniTagTexture,
} from './textures.js';

export function buildStoreInterior() {
  const group = new THREE.Group();
  group.name = 'StoreInterior';
  const rng = createRng(4242);

  const fy = STORE.floorY; // 0.24
  const cy = STORE.ceilingY; // 3.16
  const innerW = STORE.xMax - STORE.xMin - 0.36; // 6.04
  const innerD = STORE.zMax - STORE.zMin - 0.36; // 5.14
  const cx = (STORE.xMin + STORE.xMax) / 2; // -0.6
  const cz = (STORE.zMin + STORE.zMax) / 2; // -1.85

  // ===== 1. Bright Warm Ceramic Tile Floor + Checkout Queue Decal =====
  const floorTex = createInteriorFloorTexture();
  const floor = makeMesh(
    new THREE.PlaneGeometry(innerW + 0.14, innerD + 0.14),
    toonMat(0xf5e8cf, { map: floorTex, ramp: RAMP_4, emissive: 0x3b2a16, emissiveIntensity: 0.09 }),
    {
      name: 'InteriorFloor',
      pos: [cx, fy + 0.004, cz],
      rot: [-Math.PI / 2, 0, 0],
      castShadow: false,
      receiveShadow: true,
    }
  );
  group.add(floor);

  // Subtle green aisle runner mats/strips & queue guide decal
  const queueDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.36),
    new THREE.MeshBasicMaterial({
      map: createFloorGuideTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  queueDecal.rotation.x = -Math.PI / 2;
  queueDecal.position.set(0.32, fy + 0.01, -0.58);
  group.add(queueDecal);

  // Small safety guide stripe near entrance
  const entryStrip = makeMesh(
    new THREE.PlaneGeometry(1.55, 0.09),
    new THREE.MeshBasicMaterial({ color: 0x158f74, transparent: true, opacity: 0.65 }),
    { pos: [STORE.doorCenterX, fy + 0.009, 0.52], rot: [-Math.PI / 2, 0, 0], castShadow: false }
  );
  group.add(entryStrip);

  // ===== 2. Bright Ceiling Deck & Glowing LED Tube Fixtures =====
  const ceiling = makeMesh(
    new THREE.PlaneGeometry(innerW + 0.2, innerD + 0.2),
    toonMat(0xf7ecd7, { emissive: 0x5c472e, emissiveIntensity: 0.14, ramp: RAMP_4 }),
    {
      name: 'InteriorCeiling',
      pos: [cx, cy, cz],
      rot: [Math.PI / 2, 0, 0],
      castShadow: false,
      receiveShadow: false,
    }
  );
  group.add(ceiling);

  const ledTubeMat = glowMat(0xfff3d4, { intensity: 1.24 });
  const fixtureBodyMat = toonMat(0xd5cec2, { ramp: RAMP_3 });
  [-2.45, -0.58, 1.25].forEach((lx) => {
    [-3.15, -1.65, -0.25].forEach((lz) => {
      group.add(
        makeMesh(new THREE.BoxGeometry(0.24, 0.06, 1.05), fixtureBodyMat, {
          pos: [lx, cy - 0.03, lz],
          castShadow: false,
          receiveShadow: false,
        })
      );
      group.add(
        makeMesh(new THREE.BoxGeometry(0.16, 0.03, 0.96), ledTubeMat, {
          pos: [lx, cy - 0.07, lz],
          castShadow: false,
          receiveShadow: false,
        })
      );
    });
  });

  // Hanging interior lightbox signs (clearly legible through front panoramic glass!)
  const addHangingSign = (text, bg, accent, x, z, rotY = 0, w = 1.28) => {
    const signTex = createInteriorSignTexture(text, bg, accent);
    const body = makeMesh(new THREE.BoxGeometry(w, 0.28, 0.06), toonMat(0x3a4354), {
      pos: [x, 2.66, z],
      rot: [0, rotY, 0],
      castShadow: false,
    });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.04, 0.24),
      glowMat(0xfff8ec, { map: signTex, intensity: 1.02 })
    );
    face.position.set(0, 0, 0.034);
    body.add(face);
    const back = face.clone();
    back.position.z = -0.034;
    back.rotation.y = Math.PI;
    body.add(back);
    // Suspension rods up to ceiling
    [-w * 0.36, w * 0.36].forEach((rx) => {
      body.add(
        makeMesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 6), toonMat(0x6e788a), {
          pos: [rx, 0.34, 0],
          castShadow: false,
        })
      );
    });
    group.add(body);
  };

  addHangingSign('お弁当・おにぎり', '#fff4e0', '#ee7430', -0.95, -2.55, 0, 1.48);
  addHangingSign('ドリンク・冷菓', '#e6f7f2', '#158f74', 1.15, -2.95, 0, 1.32);
  addHangingSign('レジ・ホットスナック', '#ffe8df', '#d95338', 1.48, -0.85, -Math.PI / 2, 1.35);
  addHangingSign('雑誌・コミック', '#e8f1fc', '#2c72b5', -1.85, -0.35, 0, 1.18);

  // ===== 3. Back Wall: Staff Door, Lockers, Bento/Onigiri Showcase, Drink Coolers =====
  const bz = STORE.zMin + 0.25; // -4.35
  const cabinetWhite = toonMat(0xe8e2d5, { ramp: RAMP_4, emissive: 0x2a2012, emissiveIntensity: 0.06 });
  const cabinetGray = toonMat(0xb9c0cc, { ramp: RAMP_3 });
  const shelfSteel = toonMat(0xe2ddd2, { ramp: RAMP_4 });

  // Staff Backroom Door (inside back-left)
  const staffDoor = makeMesh(new THREE.BoxGeometry(0.86, 2.02, 0.06), cabinetGray, {
    name: 'InteriorStaffDoor',
    pos: [-2.88, fy + 1.01, bz + 0.04],
    crease: true,
    creaseOpacity: 0.45,
  });
  group.add(staffDoor);
  group.add(
    makeMesh(new THREE.BoxGeometry(0.3, 0.3, 0.07), glowMat(0xb5d6f0, { intensity: 0.5 }), {
      pos: [-2.88, fy + 1.5, bz + 0.04],
      castShadow: false,
    })
  );
  group.add(
    makeMesh(
      new THREE.PlaneGeometry(0.46, 0.17),
      toonMat(0xffffff, { map: createStaffDoorSignTexture(), ramp: RAMP_4 }),
      { pos: [-2.88, fy + 1.24, bz + 0.08], castShadow: false }
    )
  );
  // Push bar handle
  group.add(
    makeMesh(new THREE.BoxGeometry(0.55, 0.05, 0.06), toonMat(0x525d70), {
      pos: [-2.88, fy + 0.94, bz + 0.09],
      castShadow: false,
    })
  );

  // Storage Lockers next to staff door (x = -2.18)
  const locker = makeMesh(new RoundedBoxGeometry(0.62, 1.88, 0.46, 2, 0.02), toonMat(0x8e9aab, { ramp: RAMP_3 }), {
    name: 'StorageLockers',
    pos: [-2.06, fy + 0.94, bz + 0.25],
    crease: true,
    creaseOpacity: 0.48,
  });
  group.add(locker);
  // 2×3 locker door seams + handles
  for (let col = 0; col < 2; col++) {
    for (let row = 0; row < 3; row++) {
      const lx = -2.21 + col * 0.3;
      const ly = fy + 0.36 + row * 0.58;
      group.add(
        makeMesh(new THREE.BoxGeometry(0.24, 0.5, 0.02), toonMat(0xa5b1c2, { ramp: RAMP_4 }), {
          pos: [lx, ly, bz + 0.49],
          castShadow: false,
        })
      );
      group.add(
        makeMesh(new THREE.BoxGeometry(0.03, 0.08, 0.03), toonMat(0x364152), {
          pos: [lx + 0.08, ly, bz + 0.505],
          castShadow: false,
        })
      );
    }
  }

  // Open-Front Chilled Bento & Onigiri Case (x: -1.65 to +0.35, width = 2.0)
  const bentoGroup = new THREE.Group();
  bentoGroup.name = 'BentoOnigiriCase';
  bentoGroup.position.set(-0.65, fy, bz + 0.42);
  // Outer housing
  bentoGroup.add(
    makeMesh(new THREE.BoxGeometry(2.04, 2.02, 0.14), cabinetWhite, { pos: [0, 1.01, -0.34], crease: true })
  );
  bentoGroup.add(
    makeMesh(new THREE.BoxGeometry(0.1, 2.02, 0.72), cabinetWhite, { pos: [-0.97, 1.01, 0], crease: true })
  );
  bentoGroup.add(
    makeMesh(new THREE.BoxGeometry(0.1, 2.02, 0.72), cabinetWhite, { pos: [0.97, 1.01, 0], crease: true })
  );
  // Base deck & bright canopy hood
  bentoGroup.add(
    makeMesh(new THREE.BoxGeometry(2.04, 0.42, 0.74), toonMat(0x1e6f5c, { ramp: RAMP_3 }), {
      pos: [0, 0.21, 0],
      crease: true,
    })
  );
  bentoGroup.add(
    makeMesh(new THREE.BoxGeometry(2.04, 0.22, 0.74), toonMat(0x1e6f5c, { ramp: RAMP_3 }), {
      pos: [0, 1.94, 0],
      crease: true,
    })
  );
  // Internal cool-warm LED strip lighting the bento & onigiri rows!
  bentoGroup.add(
    makeMesh(new THREE.BoxGeometry(1.82, 0.04, 0.14), glowMat(0xfff4d6, { intensity: 1.5 }), {
      pos: [0, 1.81, 0.2],
      castShadow: false,
    })
  );
  // 4 interior shelves
  const bShelfYs = [0.46, 0.84, 1.18, 1.5];
  bShelfYs.forEach((sy) => {
    bentoGroup.add(
      makeMesh(new THREE.BoxGeometry(1.86, 0.04, 0.62), shelfSteel, {
        pos: [0, sy, -0.02],
        castShadow: false,
      })
    );
  });

  // Populate crisp colorful Bento Boxes (lower 2 shelves)
  const bentoGeo = new THREE.BoxGeometry(0.21, 0.055, 0.18);
  const bentoTopColors = [0xe86b42, 0xf2b544, 0xd94b3d, 0x5ea85b, 0xeee4ce, 0xf28d6b];
  const bentoMats = bentoTopColors.map((c) => toonMat(c, { ramp: RAMP_4 }));
  const trayMat = toonMat(0x282b34, { ramp: RAMP_3 });
  for (let sIdx = 0; sIdx < 2; sIdx++) {
    const sy = bShelfYs[sIdx] + 0.05;
    for (let i = 0; i < 7; i++) {
      for (let row = 0; row < 2; row++) {
        const bx = -0.78 + i * 0.26;
        const bzLocal = -0.14 + row * 0.24;
        bentoGroup.add(makeMesh(bentoGeo, trayMat, { pos: [bx, sy, bzLocal], castShadow: false }));
        const top = makeMesh(
          new THREE.BoxGeometry(0.18, 0.02, 0.15),
          bentoMats[Math.floor(rng() * bentoMats.length)],
          { pos: [bx, sy + 0.032, bzLocal], castShadow: false }
        );
        bentoGroup.add(top);
      }
    }
  }

  // Populate iconic Triangular Onigiri rows (3rd shelf)
  const onigiriGeo = new THREE.ConeGeometry(0.068, 0.105, 3);
  const noriMat = toonMat(0x1f362c, { ramp: RAMP_3 });
  const wrapAccent = [0xe85242, 0x3b86d4, 0xf0be42, 0xf5f5f5];
  for (let i = 0; i < 11; i++) {
    for (let row = 0; row < 2; row++) {
      const ox = -0.82 + i * 0.164;
      const oz = -0.1 + row * 0.19;
      bentoGroup.add(
        makeMesh(onigiriGeo, noriMat, {
          pos: [ox, bShelfYs[2] + 0.072, oz],
          rot: [0, Math.PI / 6, 0],
          castShadow: false,
        })
      );
      bentoGroup.add(
        makeMesh(
          new THREE.BoxGeometry(0.05, 0.04, 0.04),
          toonMat(wrapAccent[(i + row) % wrapAccent.length]),
          { pos: [ox, bShelfYs[2] + 0.085, oz + 0.032], castShadow: false }
        )
      );
    }
  }

  // Sandwiches & pasta trays (top shelf)
  for (let i = 0; i < 10; i++) {
    const sx = -0.8 + i * 0.178;
    const col = i % 3 === 0 ? 0xf7df86 : i % 3 === 1 ? 0x67b875 : 0xf2a799;
    bentoGroup.add(
      makeMesh(new THREE.BoxGeometry(0.12, 0.14, 0.1), toonMat(col, { ramp: RAMP_4 }), {
        pos: [sx, bShelfYs[3] + 0.09, 0.05],
        castShadow: false,
      })
    );
  }
  group.add(bentoGroup);

  // Tall 4-Bay Illuminated Glass-Door Refrigerated Drink Coolers (x: +0.44 to +2.28)
  const coolerGroup = new THREE.Group();
  coolerGroup.name = 'DrinkCoolers';
  coolerGroup.position.set(1.36, fy, bz + 0.36);

  const coolerGlowBack = glowMat(0xbceeff, { intensity: 0.72 });
  coolerGroup.add(makeMesh(new THREE.BoxGeometry(1.88, 2.22, 0.62), cabinetWhite, { pos: [0, 1.11, -0.02], crease: true }));
  // Glowing cool-cyan interior back plane (dramatic warm-vs-cool jewel accent inside the warm store!)
  coolerGroup.add(
    makeMesh(new THREE.PlaneGeometry(1.72, 1.88), coolerGlowBack, {
      pos: [0, 1.12, 0.24],
      castShadow: false,
    })
  );
  // Shelf bars + instanced colorful beverage cans & PET bottles!
  const bottleColors = [
    0x27b56b, 0xe44b42, 0x2f8ed9, 0xf5b93b, 0x8f5938, 0x7ac7ed, 0xec78a1, 0xfcfcfc, 0x5d9c48,
  ];
  const canGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.115, 8);
  const canCount = 5 * 14;
  const canInst = new THREE.InstancedMesh(canGeo, toonMat(0xffffff, { ramp: RAMP_4 }), canCount);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  let cIdx = 0;

  for (let r = 0; r < 5; r++) {
    const sy = 0.42 + r * 0.36;
    coolerGroup.add(
      makeMesh(new THREE.BoxGeometry(1.74, 0.035, 0.12), toonMat(0xcfdce6), {
        pos: [0, sy, 0.26],
        castShadow: false,
      })
    );
    for (let col = 0; col < 14; col++) {
      const bx = -0.78 + col * 0.12;
      const isTall = r < 2;
      dummy.position.set(bx, sy + (isTall ? 0.095 : 0.075), 0.27);
      dummy.scale.set(1, isTall ? 1.45 : 1.0, 1);
      dummy.updateMatrix();
      canInst.setMatrixAt(cIdx, dummy.matrix);
      cTmp.setHex(bottleColors[Math.floor(rng() * bottleColors.length)]);
      canInst.setColorAt(cIdx, cTmp);
      cIdx++;
    }
  }
  canInst.instanceMatrix.needsUpdate = true;
  if (canInst.instanceColor) canInst.instanceColor.needsUpdate = true;
  coolerGroup.add(canInst);

  // Subtle vertical door frames across the 4 glass bays + handles
  for (let d = 0; d <= 4; d++) {
    const dx = -0.88 + d * 0.44;
    coolerGroup.add(
      makeMesh(new THREE.BoxGeometry(0.04, 1.92, 0.04), toonMat(0x8c9eb0), {
        pos: [dx, 1.12, 0.32],
        castShadow: false,
      })
    );
    if (d < 4) {
      coolerGroup.add(
        makeMesh(new THREE.BoxGeometry(0.025, 0.34, 0.035), toonMat(0x3a4858), {
          pos: [dx + 0.36, 1.1, 0.34],
          castShadow: false,
        })
      );
    }
  }
  group.add(coolerGroup);

  // ===== 4. West Wall: ATM Kiosk, Ice Cream Freezer Chest, Cup Ramen Wall =====
  const wx = STORE.xMin + 0.48; // -3.32

  // ATM Kiosk near front-left inside corner (facing east + slightly visible from front glass!)
  const atm = new THREE.Group();
  atm.name = 'ATMKiosk';
  atm.position.set(wx + 0.08, fy, -0.05);
  atm.rotation.y = Math.PI / 2;
  atm.add(
    makeMesh(new RoundedBoxGeometry(0.76, 1.66, 0.56, 2, 0.04), toonMat(0xeef2f7, { ramp: RAMP_4 }), {
      pos: [0, 0.83, 0],
      crease: true,
      creaseOpacity: 0.45,
    })
  );
  // Bright blue ATM header cap
  atm.add(
    makeMesh(new THREE.BoxGeometry(0.78, 0.24, 0.58), glowMat(0x1f85c4, { intensity: 1.05 }), {
      pos: [0, 1.56, 0],
      castShadow: false,
    })
  );
  // Glowing ATM Screen
  const atmScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.44),
    glowMat(0xdcf5ff, { map: createAtmScreenTexture(), intensity: 1.15 })
  );
  atmScreen.position.set(0, 1.12, 0.285);
  atm.add(atmScreen);
  // Keypad shelf
  atm.add(
    makeMesh(new THREE.BoxGeometry(0.56, 0.08, 0.22), toonMat(0x9caab8), {
      pos: [0, 0.84, 0.3],
      castShadow: false,
    })
  );
  group.add(atm);

  // Ice Cream Freezer Chest (冰柜) with pastel tubs visible beneath glass top!
  const freezer = new THREE.Group();
  freezer.name = 'IceCreamFreezer';
  freezer.position.set(wx + 0.14, fy, -1.32);
  freezer.add(
    makeMesh(new RoundedBoxGeometry(0.76, 0.82, 1.24, 2, 0.04), cabinetWhite, {
      pos: [0, 0.41, 0],
      crease: true,
      creaseOpacity: 0.42,
    })
  );
  // Mint-blue rim stripe
  freezer.add(
    makeMesh(new THREE.BoxGeometry(0.79, 0.1, 1.27), toonMat(0x47b5cf, { ramp: RAMP_4 }), {
      pos: [0, 0.72, 0],
      castShadow: false,
    })
  );
  // Pastel ice cream tubs inside top well
  const iceColors = [0xf7b2c4, 0x9be3d1, 0xfff0b5, 0xc99c7b, 0xa8d8ff, 0xe8b4f2];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      freezer.add(
        makeMesh(
          new THREE.BoxGeometry(0.24, 0.06, 0.22),
          toonMat(iceColors[(r * 2 + c) % iceColors.length], { ramp: RAMP_4 }),
          { pos: [-0.14 + c * 0.28, 0.81, -0.4 + r * 0.265], castShadow: false }
        )
      );
    }
  }
  // Translucent sliding glass lid
  freezer.add(
    makeMesh(
      new THREE.BoxGeometry(0.68, 0.02, 1.16),
      new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.28, depthWrite: false }),
      { pos: [0, 0.855, 0], castShadow: false }
    )
  );
  group.add(freezer);

  // West wall cup-noodle / snack rack (z: -3.2 to -2.1)
  const shelfTexA = createShelfBackTexture(11);
  const shelfTexB = createShelfBackTexture(29);
  const westRack = makeMesh(new THREE.BoxGeometry(0.46, 1.72, 1.38), cabinetWhite, {
    name: 'WestSnackRack',
    pos: [wx - 0.02, fy + 0.86, -2.75],
    crease: true,
    creaseOpacity: 0.42,
  });
  group.add(westRack);
  const westFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.56),
    toonMat(0xffffff, { map: shelfTexA, ramp: RAMP_4 })
  );
  westFace.rotation.y = Math.PI / 2;
  westFace.position.set(wx + 0.22, fy + 0.88, -2.75);
  group.add(westFace);

  // ===== 5. Twin Center Double-Sided Gondola Aisles (stocked with 3D snacks!) =====
  const buildGondola = (name, gx, gz, len, tex) => {
    const gg = new THREE.Group();
    gg.name = name;
    gg.position.set(gx, fy, gz);

    // Core spine panel + crisp texture backing on both sides
    gg.add(makeMesh(new THREE.BoxGeometry(0.1, 1.36, len), cabinetWhite, { pos: [0, 0.68, 0], crease: true }));
    // Base kickplate
    gg.add(makeMesh(new THREE.BoxGeometry(0.66, 0.14, len), toonMat(0x218068, { ramp: RAMP_3 }), { pos: [0, 0.07, 0] }));
    // Top cap trim
    gg.add(makeMesh(new THREE.BoxGeometry(0.56, 0.05, len + 0.04), shelfSteel, { pos: [0, 1.38, 0] }));

    const faceMat = toonMat(0xffffff, { map: tex, ramp: RAMP_4 });
    const fRight = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.06, 1.18), faceMat);
    fRight.rotation.y = Math.PI / 2;
    fRight.position.set(0.06, 0.74, 0);
    gg.add(fRight);

    const fLeft = fRight.clone();
    fLeft.rotation.y = -Math.PI / 2;
    fLeft.position.x = -0.06;
    gg.add(fLeft);

    // 3 protruding horizontal shelves on each side with tiny 3D snack boxes!
    const snackPalette = [0xe85646, 0xf5ab3d, 0x2cb583, 0x3b91d9, 0xf2dc5d, 0xf7f2e6, 0xd96ea3, 0x7a5fc2];
    const boxGeo = new THREE.BoxGeometry(0.16, 0.16, 0.14);
    const itemsPerSide = Math.floor(len / 0.21);
    const total = 3 * 2 * itemsPerSide;
    const inst = new THREE.InstancedMesh(boxGeo, toonMat(0xffffff, { ramp: RAMP_4 }), total);
    let idx = 0;

    [0.34, 0.68, 1.02].forEach((sy) => {
      gg.add(makeMesh(new THREE.BoxGeometry(0.62, 0.035, len), shelfSteel, { pos: [0, sy, 0], castShadow: false }));
      // Green price tag strips
      gg.add(makeMesh(new THREE.BoxGeometry(0.02, 0.035, len), toonMat(0x219b7d), { pos: [0.31, sy, 0], castShadow: false }));
      gg.add(makeMesh(new THREE.BoxGeometry(0.02, 0.035, len), toonMat(0x219b7d), { pos: [-0.31, sy, 0], castShadow: false }));

      [-1, 1].forEach((side) => {
        for (let k = 0; k < itemsPerSide; k++) {
          const zLoc = -len / 2 + 0.14 + k * 0.21;
          const hScale = 0.72 + rng() * 0.52;
          dummy.position.set(side * 0.21, sy + 0.018 + 0.08 * hScale, zLoc);
          dummy.scale.set(0.85 + rng() * 0.3, hScale, 0.8 + rng() * 0.45);
          dummy.updateMatrix();
          inst.setMatrixAt(idx, dummy.matrix);
          cTmp.setHex(snackPalette[Math.floor(rng() * snackPalette.length)]);
          inst.setColorAt(idx, cTmp);
          idx++;
        }
      });
    });
    inst.count = idx;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    gg.add(inst);

    // Front promotional end-cap facing the entrance glass!
    gg.add(
      makeMesh(new THREE.BoxGeometry(0.56, 1.04, 0.24), toonMat(0xfff1d6, { ramp: RAMP_4 }), {
        pos: [0, 0.52, len / 2 + 0.13],
        crease: true,
        creaseOpacity: 0.36,
      })
    );
    gg.add(
      makeMesh(new THREE.BoxGeometry(0.46, 0.18, 0.04), toonMat(0xee7430), {
        pos: [0, 1.0, len / 2 + 0.26],
        castShadow: false,
      })
    );

    group.add(gg);
  };

  buildGondola('GondolaA', -1.68, -1.65, 1.85, shelfTexA);
  buildGondola('GondolaB', -0.44, -1.78, 1.65, shelfTexB);

  // ===== 6. Classic Window-Side Magazine Rack (杂志架) =====
  const magTex = createMagazineRackTexture();
  const magGroup = new THREE.Group();
  magGroup.name = 'MagazineRack';
  magGroup.position.set(1.42, fy, 0.46);

  magGroup.add(
    makeMesh(new THREE.BoxGeometry(1.52, 0.96, 0.38), toonMat(0x8c6d52, { ramp: RAMP_3 }), {
      pos: [0, 0.48, 0],
      crease: true,
      creaseOpacity: 0.42,
    })
  );
  // Slanted outward-facing covers (visible from the front-right window!)
  const magOut = new THREE.Mesh(
    new THREE.PlaneGeometry(1.44, 0.72),
    toonMat(0xffffff, { map: magTex, ramp: RAMP_4, emissive: 0x2a2018, emissiveIntensity: 0.18 })
  );
  magOut.position.set(0, 0.62, 0.2);
  magOut.rotation.x = -0.2;
  magGroup.add(magOut);

  // Inward-facing covers (visible from inside aisles!)
  const magIn = magOut.clone();
  magIn.rotation.y = Math.PI;
  magIn.rotation.x = 0.2;
  magIn.position.z = -0.2;
  magGroup.add(magIn);
  group.add(magGroup);

  // ===== 7. Warm Wood-Paneled Checkout Counter, POS, Oden, Hot Snacks & Coffee Machine =====
  const counterGroup = new THREE.Group();
  counterGroup.name = 'CheckoutCounter';
  const woodMat = toonMat(0xc48b5c, { ramp: RAMP_4 });
  const counterTopMat = toonMat(0xf5efe4, { ramp: RAMP_4 });
  const darkUnitMat = toonMat(0x283142, { ramp: RAMP_3 });

  // Main north-south checkout counter facing aisles (-X) & easily seen through east window!
  counterGroup.add(
    makeMesh(new THREE.BoxGeometry(0.68, 0.9, 2.38), woodMat, {
      pos: [1.38, fy + 0.45, -1.55],
      crease: true,
      creaseOpacity: 0.45,
    })
  );
  counterGroup.add(
    makeMesh(new THREE.BoxGeometry(0.76, 0.06, 2.44), counterTopMat, {
      pos: [1.38, fy + 0.92, -1.55],
      crease: true,
      creaseOpacity: 0.35,
    })
  );
  // Subtle green konbini front counter accent strip
  counterGroup.add(
    makeMesh(new THREE.BoxGeometry(0.03, 0.14, 2.38), toonMat(0x158f74), {
      pos: [1.03, fy + 0.72, -1.55],
      castShadow: false,
    })
  );

  // Short L-return bar near coffee machine
  counterGroup.add(
    makeMesh(new THREE.BoxGeometry(0.84, 0.9, 0.56), woodMat, {
      pos: [1.82, fy + 0.45, -0.58],
      crease: true,
      creaseOpacity: 0.45,
    })
  );
  counterGroup.add(
    makeMesh(new THREE.BoxGeometry(0.9, 0.06, 0.62), counterTopMat, {
      pos: [1.82, fy + 0.92, -0.58],
    })
  );

  // Twin POS Cash Registers with glowing mini touchscreens!
  const posTex = createPosScreenTexture();
  [-1.92, -1.28].forEach((pz, i) => {
    const reg = new THREE.Group();
    reg.name = `POSRegister_${i}`;
    reg.position.set(1.38, fy + 0.95, pz);
    reg.add(makeMesh(new THREE.BoxGeometry(0.32, 0.1, 0.34), darkUnitMat, { pos: [0, 0.05, 0] }));
    const screen = makeMesh(new THREE.BoxGeometry(0.04, 0.22, 0.28), darkUnitMat, {
      pos: [-0.08, 0.22, 0],
      rot: [0, 0, 0.22],
    });
    const screenFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.18),
      glowMat(0xdcf5ff, { map: posTex, intensity: 1.08 })
    );
    screenFace.rotation.y = -Math.PI / 2;
    screenFace.position.x = -0.022;
    screen.add(screenFace);
    const screenBack = screenFace.clone();
    screenBack.rotation.y = Math.PI / 2;
    screenBack.position.x = 0.022;
    screen.add(screenBack);
    reg.add(screen);
    counterGroup.add(reg);
  });

  // Shopping baskets stacked under the front edge of counter
  [-0.78, -0.66, -0.54].forEach((byOff, i) => {
    counterGroup.add(
      makeMesh(new THREE.BoxGeometry(0.36, 0.14, 0.26), toonMat(0x219b7d), {
        pos: [0.85, fy + 0.07 + i * 0.08, -2.55],
        castShadow: false,
      })
    );
  });

  // Back-counter display rack (tobacco/lottery boxes behind cashier)
  counterGroup.add(
    makeMesh(new THREE.BoxGeometry(0.34, 1.56, 1.65), toonMat(0xd8cfc2, { ramp: RAMP_4 }), {
      pos: [2.22, fy + 0.92, -2.58],
      crease: true,
      creaseOpacity: 0.4,
    })
  );
  const backPack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.1),
    toonMat(0xffffff, { map: shelfTexB, ramp: RAMP_4 })
  );
  backPack.rotation.y = -Math.PI / 2;
  backPack.position.set(2.04, fy + 1.05, -2.58);
  counterGroup.add(backPack);

  // Hot Snack Warming Showcase (炸物柜) on counter (z = -2.42)
  const hotCase = new THREE.Group();
  hotCase.name = 'HotSnackCase';
  hotCase.position.set(1.36, fy + 0.95, -2.42);
  hotCase.add(makeMesh(new THREE.BoxGeometry(0.46, 0.06, 0.52), toonMat(0xb8472e), { pos: [0, 0.03, 0] }));
  hotCase.add(makeMesh(new THREE.BoxGeometry(0.46, 0.08, 0.52), toonMat(0xb8472e), { pos: [0, 0.44, 0] }));
  // Glowing golden karaage / nikuman trays!
  hotCase.add(
    makeMesh(new THREE.BoxGeometry(0.34, 0.08, 0.4), glowMat(0xffbe5e, { intensity: 1.0 }), {
      pos: [0, 0.14, 0],
      castShadow: false,
    })
  );
  hotCase.add(
    makeMesh(new THREE.BoxGeometry(0.34, 0.07, 0.36), glowMat(0xffd28a, { intensity: 0.95 }), {
      pos: [0, 0.28, 0],
      castShadow: false,
    })
  );
  // Glass enclosure
  hotCase.add(
    makeMesh(
      new THREE.BoxGeometry(0.44, 0.36, 0.5),
      new THREE.MeshBasicMaterial({ color: 0xffe4b5, transparent: true, opacity: 0.22, depthWrite: false }),
      { pos: [0, 0.24, 0], castShadow: false }
    )
  );
  // Tiny "HOT" sign cap
  const hotTag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.12),
    glowMat(0xfff5e4, { map: createMiniTagTexture('HOT', '#d9452d'), intensity: 1.0 })
  );
  hotTag.rotation.y = -Math.PI / 2;
  hotTag.position.set(-0.235, 0.44, 0);
  hotCase.add(hotTag);
  counterGroup.add(hotCase);

  // Iconic Glowing Oden Counter (关东煮柜台) (z = -0.82)
  const odenWorldPos = new THREE.Vector3(1.38, fy + 1.08, -0.82);
  const odenGroup = new THREE.Group();
  odenGroup.name = 'OdenCounter';
  odenGroup.position.set(1.38, fy + 0.95, -0.82);
  // Stainless steel pot surround
  odenGroup.add(makeMesh(new THREE.BoxGeometry(0.48, 0.14, 0.58), toonMat(0xcfd6e0), { pos: [0, 0.07, 0] }));
  // Glowing rich amber broth surface!
  odenGroup.add(
    makeMesh(new THREE.PlaneGeometry(0.38, 0.48), glowMat(0xffb84d, { intensity: 1.15 }), {
      pos: [0, 0.145, 0],
      rot: [-Math.PI / 2, 0, 0],
      castShadow: false,
    })
  );
  // Grid dividers
  odenGroup.add(makeMesh(new THREE.BoxGeometry(0.38, 0.03, 0.02), toonMat(0x8c96a6), { pos: [0, 0.14, 0], castShadow: false }));
  odenGroup.add(makeMesh(new THREE.BoxGeometry(0.02, 0.03, 0.48), toonMat(0x8c96a6), { pos: [0, 0.14, 0], castShadow: false }));
  // Tiny oden ingredients (daikon, tamago, konnyaku)
  odenGroup.add(makeMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), toonMat(0xfff1c9), { pos: [-0.09, 0.155, -0.12], castShadow: false }));
  odenGroup.add(makeMesh(new THREE.SphereGeometry(0.042, 8, 8), toonMat(0xf5c878), { pos: [0.09, 0.15, -0.1], castShadow: false }));
  odenGroup.add(makeMesh(new THREE.ConeGeometry(0.055, 0.04, 3), toonMat(0x807972), { pos: [-0.09, 0.155, 0.12], castShadow: false }));
  odenGroup.add(makeMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 8), toonMat(0xd49658), { pos: [0.1, 0.155, 0.11], rot: [Math.PI / 2, 0, 0.4], castShadow: false }));
  // Clear glass sneeze hood
  odenGroup.add(
    makeMesh(
      new THREE.BoxGeometry(0.48, 0.24, 0.58),
      new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0.2, depthWrite: false }),
      { pos: [0, 0.26, 0], castShadow: false }
    )
  );
  // Warm "おでん" tag facing both front & east windows
  const odenTag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.13),
    glowMat(0xfff7e6, { map: createMiniTagTexture('おでん', '#b94426'), intensity: 1.05 })
  );
  odenTag.position.set(0, 0.34, 0.295);
  odenGroup.add(odenTag);
  const odenTagEast = odenTag.clone();
  odenTagEast.rotation.y = Math.PI / 2;
  odenTagEast.position.set(0.245, 0.34, 0);
  odenGroup.add(odenTagEast);
  counterGroup.add(odenGroup);

  // Self-Serve Fresh Coffee Machine (咖啡机) tucked cleanly on L-return so East window stays wide open!
  const coffee = new THREE.Group();
  coffee.name = 'CoffeeMachine';
  coffee.position.set(1.94, fy + 0.95, -0.58);
  coffee.rotation.y = -Math.PI / 2;
  coffee.add(
    makeMesh(new RoundedBoxGeometry(0.38, 0.48, 0.36, 2, 0.03), toonMat(0x3a404f, { ramp: RAMP_4 }), {
      pos: [0, 0.24, 0],
      crease: true,
      creaseOpacity: 0.42,
    })
  );
  // Silver brew faceplate + bean hopper
  coffee.add(makeMesh(new THREE.BoxGeometry(0.3, 0.2, 0.04), toonMat(0xd5dce6), { pos: [0, 0.22, 0.175], castShadow: false }));
  coffee.add(makeMesh(new THREE.CylinderGeometry(0.095, 0.07, 0.15, 12), toonMat(0x523928, { ramp: RAMP_3 }), { pos: [-0.07, 0.54, -0.02], castShadow: false }));
  coffee.add(makeMesh(new THREE.CylinderGeometry(0.095, 0.07, 0.13, 12), toonMat(0x6e4a32, { ramp: RAMP_3 }), { pos: [0.09, 0.53, -0.02], castShadow: false }));
  // Glowing "CAFÉ" badge + cup dispenser stack
  const cafeTag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.1),
    glowMat(0xfff5e0, { map: createMiniTagTexture('CAFÉ', '#3b2820', '#ffd37a'), intensity: 0.95 })
  );
  cafeTag.position.set(0, 0.41, 0.19);
  coffee.add(cafeTag);
  // Tiny paper cup under nozzle
  coffee.add(makeMesh(new THREE.CylinderGeometry(0.038, 0.028, 0.08, 10), toonMat(0xfffaf0), { pos: [0, 0.07, 0.19], castShadow: false }));
  counterGroup.add(coffee);

  group.add(counterGroup);

  return {
    group,
    odenSteamPos: odenWorldPos,
  };
}
