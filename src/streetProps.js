import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat, glowMat, makeMesh, createRng, RAMP_3, RAMP_4 } from './toon.js';
import {
  createVendingFrontTexture,
  createBulletinBoardTexture,
  createStopSignTexture,
  createStreetPlateTexture,
  createAlleySignTexture,
  createAlleyWallTexture,
  createBlockWallTexture,
} from './textures.js';

function addCatenaryWire(group, p1, p2, sag, radius, mat) {
  const mid = p1.clone().add(p2).multiplyScalar(0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
  const geo = new THREE.TubeGeometry(curve, 18, radius, 5, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  group.add(mesh);
}

/**
 * Stylized cel-shaded Japanese mamachari bicycle.
 */
function buildBicycle(frameColor, basketColor = 0xdbe3ee) {
  const bike = new THREE.Group();
  const frameMat = toonMat(frameColor, { ramp: RAMP_4 });
  const tireMat = toonMat(0x202634, { ramp: RAMP_3 });
  const chromeMat = toonMat(0xd0d8e4, { ramp: RAMP_4 });
  const seatMat = toonMat(0x5c3e2c, { ramp: RAMP_3 });

  // Wheels (radius 0.30)
  [-0.5, 0.5].forEach((wx) => {
    const tire = makeMesh(new THREE.TorusGeometry(0.3, 0.032, 8, 22), tireMat, {
      pos: [wx, 0.32, 0],
      outline: 0.008,
    });
    bike.add(tire);
    const rim = makeMesh(new THREE.TorusGeometry(0.26, 0.015, 6, 20), chromeMat, {
      pos: [wx, 0.32, 0],
      castShadow: false,
    });
    bike.add(rim);
    // Hub + 4 cross spokes
    bike.add(
      makeMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 8), chromeMat, {
        pos: [wx, 0.32, 0],
        rot: [Math.PI / 2, 0, 0],
        castShadow: false,
      })
    );
    for (let s = 0; s < 4; s++) {
      bike.add(
        makeMesh(new THREE.BoxGeometry(0.52, 0.009, 0.009), chromeMat, {
          pos: [wx, 0.32, 0],
          rot: [0, 0, (s * Math.PI) / 4],
          castShadow: false,
        })
      );
    }
    // Fender arc above wheel
    bike.add(
      makeMesh(new THREE.TorusGeometry(0.335, 0.02, 6, 14, Math.PI * 0.9), frameMat, {
        pos: [wx, 0.32, 0],
        rot: [0, 0, Math.PI * 0.05],
        castShadow: false,
      })
    );
  });

  // Curved step-through frame tubes
  const addBar = (p1, p2, r = 0.02, mat = frameMat) => {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const dir = v2.clone().sub(v1);
    const len = dir.length();
    const mid = v1.clone().add(v2).multiplyScalar(0.5);
    const cyl = makeMesh(new THREE.CylinderGeometry(r, r, len, 7), mat, {
      pos: [mid.x, mid.y, mid.z],
      castShadow: true,
    });
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    bike.add(cyl);
  };

  addBar([-0.5, 0.32, 0], [-0.08, 0.32, 0], 0.018);
  addBar([-0.5, 0.32, 0], [-0.18, 0.72, 0], 0.016);
  addBar([-0.08, 0.32, 0], [-0.22, 0.84, 0], 0.022);
  addBar([-0.08, 0.32, 0], [0.34, 0.66, 0], 0.022);
  addBar([0.5, 0.32, 0], [0.34, 0.88, 0], 0.022);
  addBar([0.34, 0.66, 0], [0.34, 0.96, 0], 0.02, chromeMat);
  // Handlebars
  addBar([0.34, 0.96, -0.24], [0.34, 0.96, 0.24], 0.018, chromeMat);
  addBar([0.34, 0.96, -0.24], [0.22, 0.94, -0.28], 0.022, seatMat);
  addBar([0.34, 0.96, 0.24], [0.22, 0.94, 0.28], 0.022, seatMat);
  // Kickstand
  addBar([-0.14, 0.3, 0.04], [-0.24, 0.0, 0.16], 0.014, chromeMat);

  // Saddle
  bike.add(
    makeMesh(new RoundedBoxGeometry(0.22, 0.07, 0.16, 2, 0.03), seatMat, {
      pos: [-0.22, 0.86, 0],
      castShadow: false,
    })
  );
  // Rear luggage rack
  bike.add(
    makeMesh(new THREE.BoxGeometry(0.36, 0.025, 0.16), chromeMat, {
      pos: [-0.46, 0.68, 0],
      castShadow: false,
    })
  );
  // Front wire basket
  bike.add(
    makeMesh(
      new THREE.BoxGeometry(0.24, 0.2, 0.28),
      toonMat(basketColor, { ramp: RAMP_4, transparent: true, opacity: 0.72 }),
      { pos: [0.5, 0.82, 0], crease: true, creaseColor: 0x3b485c, creaseOpacity: 0.8 }
    )
  );
  // Front dynamo headlight (dim warm lens)
  bike.add(
    makeMesh(new THREE.SphereGeometry(0.036, 8, 8), glowMat(0xffe9b5, { intensity: 0.9 }), {
      pos: [0.58, 0.67, 0],
      castShadow: false,
    })
  );

  return bike;
}

/**
 * Stylized outdoor AC unit with spinning fan visible behind horizontal grille bars.
 */
function buildAcUnit(name, x, y, z, rotY, acFans) {
  const ac = new THREE.Group();
  ac.name = name;
  ac.position.set(x, y, z);
  ac.rotation.y = rotY;

  ac.add(
    makeMesh(new RoundedBoxGeometry(0.84, 0.58, 0.34, 2, 0.03), toonMat(0xcfd5e0, { ramp: RAMP_4 }), {
      pos: [0, 0.29, 0],
      crease: true,
      creaseOpacity: 0.45,
    })
  );
  // Dark fan recess
  ac.add(
    makeMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), toonMat(0x1f2636), {
      pos: [-0.14, 0.29, 0.16],
      rot: [Math.PI / 2, 0, 0],
      castShadow: false,
    })
  );
  // Spinning fan rotor inside
  const rotor = new THREE.Group();
  rotor.position.set(-0.14, 0.29, 0.175);
  for (let i = 0; i < 3; i++) {
    rotor.add(
      makeMesh(new THREE.BoxGeometry(0.32, 0.07, 0.015), toonMat(0x525d73), {
        rot: [0, 0, (i * Math.PI) / 3],
        castShadow: false,
      })
    );
  }
  ac.add(rotor);
  acFans.push(rotor);

  // Protective grille horizontal bars
  for (let i = 0; i < 5; i++) {
    ac.add(
      makeMesh(new THREE.BoxGeometry(0.42, 0.016, 0.016), toonMat(0x8894a8), {
        pos: [-0.14, 0.14 + i * 0.075, 0.19],
        castShadow: false,
      })
    );
  }
  // Right vent louvers panel & control box
  ac.add(
    makeMesh(new THREE.BoxGeometry(0.22, 0.44, 0.02), toonMat(0xaeb6c4), {
      pos: [0.24, 0.29, 0.175],
      castShadow: false,
    })
  );
  return ac;
}

export function buildStreetProps(storePowerAnchor) {
  const group = new THREE.Group();
  group.name = 'StreetProps';
  const rng = createRng(8080);

  const sy = 0.18; // sidewalk top surface
  const darkMetal = toonMat(0x2a3345, { ramp: RAMP_3 });
  const poleGray = toonMat(0x6e788a, { ramp: RAMP_4 });
  const guardrailWhite = toonMat(0xe5eaf2, { ramp: RAMP_4 });
  const acFans = [];

  // ===== 1. Glowing Japanese Vending Machine (East Solid Wall, facing +X road!) =====
  const vendGroup = new THREE.Group();
  vendGroup.name = 'VendingMachine';
  vendGroup.position.set(2.96, sy, -3.0);
  vendGroup.rotation.y = Math.PI / 2;

  vendGroup.add(
    makeMesh(new RoundedBoxGeometry(0.92, 1.88, 0.62, 2, 0.03), toonMat(0xe3ebf2, { ramp: RAMP_4 }), {
      pos: [0, 0.94, 0],
      crease: true,
      creaseOpacity: 0.46,
    })
  );
  // Crisp illuminated display face
  const vendFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 1.80),
    glowMat(0xe6f5ff, { map: createVendingFrontTexture(), intensity: 0.88 })
  );
  vendFront.position.set(0, 0.94, 0.315);
  vendGroup.add(vendFront);
  group.add(vendGroup);

  // ===== 2. Recycling / Trash Bins (Both East beside vending & Front corner!) =====
  const addTrashBin = (x, z, rotY, bodyColor, lidColor, labelColor) => {
    const bin = new THREE.Group();
    bin.position.set(x, sy, z);
    bin.rotation.y = rotY;
    bin.add(
      makeMesh(new RoundedBoxGeometry(0.32, 0.72, 0.34, 2, 0.03), toonMat(bodyColor, { ramp: RAMP_4 }), {
        pos: [0, 0.36, 0],
        crease: true,
        creaseOpacity: 0.4,
      })
    );
    bin.add(
      makeMesh(new RoundedBoxGeometry(0.34, 0.14, 0.36, 2, 0.03), toonMat(lidColor, { ramp: RAMP_3 }), {
        pos: [0, 0.74, 0],
        crease: true,
      })
    );
    // Throw-in slot dark recess
    bin.add(
      makeMesh(new THREE.BoxGeometry(0.2, 0.08, 0.04), toonMat(0x181f2c), {
        pos: [0, 0.73, 0.17],
        castShadow: false,
      })
    );
    // Category sticker stripe
    bin.add(
      makeMesh(new THREE.BoxGeometry(0.22, 0.1, 0.02), toonMat(labelColor), {
        pos: [0, 0.5, 0.175],
        castShadow: false,
      })
    );
    group.add(bin);
  };
  // East side next to vending machine
  addTrashBin(2.86, -3.72, Math.PI / 2, 0xd8dee6, 0x2e85bd, 0x2e85bd); // PET / Bottles
  addTrashBin(2.86, -4.08, Math.PI / 2, 0xd8dee6, 0x2c9e76, 0x2c9e76); // Cans
  // Front-left corner under awning
  addTrashBin(-3.45, 1.32, 0, 0xd8dee6, 0xde6d35, 0xde6d35); // Burnable

  // ===== 3. Community Bulletin / Poster Board (East solid wall) =====
  const board = new THREE.Group();
  board.name = 'BulletinBoard';
  board.position.set(2.63, sy + 1.48, -2.14);
  board.rotation.y = Math.PI / 2;
  board.add(
    makeMesh(new RoundedBoxGeometry(0.76, 0.58, 0.06, 2, 0.02), toonMat(0x6e4f38, { ramp: RAMP_3 }), {
      crease: true,
    })
  );
  board.add(
    makeMesh(
      new THREE.PlaneGeometry(0.68, 0.5),
      toonMat(0xffffff, { map: createBulletinBoardTexture(), ramp: RAMP_4, emissive: 0x262018, emissiveIntensity: 0.15 }),
      { pos: [0, 0, 0.034], castShadow: false }
    )
  );
  // Tiny overhead board drip cap
  board.add(makeMesh(new THREE.BoxGeometry(0.84, 0.04, 0.14), darkMetal, { pos: [0, 0.31, 0.04] }));
  group.add(board);

  // ===== 4. Umbrella Rack (雨伞架) right beside Automatic Doors =====
  const umbRack = new THREE.Group();
  umbRack.name = 'UmbrellaRack';
  umbRack.position.set(-1.38, sy, 1.24);
  // Rectangular wire stand & drip tray
  umbRack.add(makeMesh(new THREE.BoxGeometry(0.54, 0.05, 0.28), darkMetal, { pos: [0, 0.03, 0] }));
  [
    [-0.24, -0.11],
    [0.24, -0.11],
    [-0.24, 0.11],
    [0.24, 0.11],
  ].forEach(([px, pz]) => {
    umbRack.add(
      makeMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 6), darkMetal, {
        pos: [px, 0.28, pz],
        castShadow: false,
      })
    );
  });
  umbRack.add(makeMesh(new THREE.BoxGeometry(0.52, 0.03, 0.03), darkMetal, { pos: [0, 0.52, 0.11], castShadow: false }));
  umbRack.add(makeMesh(new THREE.BoxGeometry(0.52, 0.03, 0.03), darkMetal, { pos: [0, 0.52, -0.11], castShadow: false }));

  // 5 folded colorful & clear vinyl umbrellas sticking out at playful angles!
  const umbColors = [0xdcf0ff, 0xf27b94, 0x2ca58d, 0xf7cf56, 0xe8efff];
  umbColors.forEach((col, i) => {
    const u = new THREE.Group();
    u.position.set(-0.18 + i * 0.09, 0.08, (i % 2 === 0 ? -0.02 : 0.02));
    u.rotation.z = (i - 2) * 0.09;
    u.rotation.x = (i % 2 === 0 ? 0.06 : -0.08);
    // Tapered folded canopy
    u.add(
      makeMesh(
        new THREE.CylinderGeometry(0.024, 0.012, 0.62, 8),
        toonMat(col, { ramp: RAMP_4, transparent: i === 0 || i === 4, opacity: i === 0 || i === 4 ? 0.72 : 1 }),
        { pos: [0, 0.31, 0], castShadow: false }
      )
    );
    // Curved J handle
    u.add(
      makeMesh(
        new THREE.TorusGeometry(0.036, 0.01, 6, 10, Math.PI),
        toonMat(i === 2 ? 0x8b5e3c : 0xf5f5f5),
        { pos: [0.036, 0.66, 0], castShadow: false }
      )
    );
    umbRack.add(u);
  });
  group.add(umbRack);

  // ===== 5. Two Mamachari Bicycles parked neatly outside =====
  const bike1 = buildBicycle(0x3ca391); // mint teal
  bike1.name = 'Bicycle_1';
  bike1.position.set(-3.15, sy, 2.75);
  bike1.rotation.y = 0.22;
  bike1.rotation.x = -0.06; // slight lean on kickstand
  group.add(bike1);

  const bike2 = buildBicycle(0xe8be5a); // mustard cream
  bike2.name = 'Bicycle_2';
  bike2.position.set(-2.35, sy, 3.16);
  bike2.rotation.y = 0.35;
  bike2.rotation.x = -0.06;
  group.add(bike2);

  // ===== 6. Japanese Corner Pipe Guardrails (街角护栏) =====
  const addGuardrailSegment = (x1, z1, x2, z2) => {
    const p1 = new THREE.Vector2(x1, z1);
    const p2 = new THREE.Vector2(x2, z2);
    const len = p1.distanceTo(p2);
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    const angle = -Math.atan2(z2 - z1, x2 - x1);

    const rail = new THREE.Group();
    rail.position.set(mid.x, sy, mid.y);
    rail.rotation.y = angle;
    // Two vertical posts
    [-len / 2, len / 2].forEach((px) => {
      rail.add(
        makeMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.72, 10), guardrailWhite, {
          pos: [px, 0.36, 0],
          outline: 0.008,
        })
      );
    });
    // Top and mid horizontal rails
    [0.72, 0.42].forEach((ry) => {
      rail.add(
        makeMesh(new THREE.CylinderGeometry(0.032, 0.032, len + 0.02, 10), guardrailWhite, {
          pos: [0, ry, 0],
          rot: [0, 0, Math.PI / 2],
          outline: 0.008,
        })
      );
    });
    group.add(rail);
  };

  // Curved arc corner segments around (2.8, 2.8) radius 1.18
  const arcPts = [];
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2);
    arcPts.push([2.8 + Math.cos(a) * 1.18, 2.8 + Math.sin(a) * 1.18]);
  }
  // Wait: leave clean crosswalk openings at south (x:2.65..4.15) & east (z:2.45..3.95)!
  // So place a crisp guardrail along the south sidewalk west of crosswalk:
  addGuardrailSegment(-1.55, 4.02, -0.35, 4.02);
  addGuardrailSegment(-0.1, 4.02, 1.1, 4.02);
  // Corner bollard pair framing the crosswalk entry cleanly
  [
    [2.32, 4.02],
    [4.02, 2.15],
  ].forEach(([bx, bz], i) => {
    const bollard = makeMesh(new THREE.CylinderGeometry(0.075, 0.085, 0.72, 12), guardrailWhite, {
      name: `CornerBollard_${i}`,
      pos: [bx, sy + 0.36, bz],
      outline: 0.012,
    });
    bollard.add(
      makeMesh(
        new THREE.CylinderGeometry(0.082, 0.082, 0.08, 12),
        glowMat(0xf0b83a, { intensity: 0.7 }),
        { pos: [0, 0.16, 0], castShadow: false }
      )
    );
    group.add(bollard);
  });
  // East sidewalk guardrail north of crosswalk
  addGuardrailSegment(4.02, 0.45, 4.02, 1.55);
  addGuardrailSegment(4.02, -1.65, 4.02, -0.55);

  // ===== 7. Road Sign (止まれ STOP + あおば通り street plate) & Convex Curve Mirror =====
  const signPole = new THREE.Group();
  signPole.name = 'RoadSignPole';
  signPole.position.set(2.48, sy, 3.96);
  signPole.add(
    makeMesh(new THREE.CylinderGeometry(0.036, 0.04, 2.48, 10), poleGray, {
      pos: [0, 1.24, 0],
      outline: 0.01,
    })
  );
  // Inverted red STOP triangle facing approaching south road viewers (below fascia!)
  const stopTex = createStopSignTexture();
  const stopPlate = makeMesh(
    new THREE.PlaneGeometry(0.64, 0.64),
    toonMat(0xffffff, { map: stopTex, alphaTest: 0.4, side: THREE.DoubleSide, ramp: RAMP_4 }),
    { pos: [0, 2.22, 0.055], rot: [0, 0.25, 0], castShadow: false }
  );
  signPole.add(stopPlate);
  // Blue street direction plate below triangle
  const streetPlate = makeMesh(
    new THREE.BoxGeometry(0.84, 0.2, 0.035),
    toonMat(0xffffff, { map: createStreetPlateTexture(), ramp: RAMP_4 }),
    { pos: [0.3, 1.72, 0.04], rot: [0, 0.2, 0], castShadow: true }
  );
  signPole.add(streetPlate);
  group.add(signPole);

  // Classic Japanese orange-hood convex curve mirror near parking/alley entrance!
  const mirrorPole = new THREE.Group();
  mirrorPole.name = 'ConvexMirrorPole';
  mirrorPole.position.set(-4.02, sy, 0.72);
  mirrorPole.rotation.y = -0.35;
  mirrorPole.add(
    makeMesh(new THREE.CylinderGeometry(0.042, 0.048, 2.85, 10), poleGray, {
      pos: [0, 1.425, 0],
      outline: 0.01,
    })
  );
  mirrorPole.add(
    makeMesh(new THREE.BoxGeometry(0.28, 0.06, 0.06), poleGray, {
      pos: [-0.14, 2.66, 0],
      castShadow: false,
    })
  );
  const mirrorRim = makeMesh(new THREE.CylinderGeometry(0.31, 0.31, 0.08, 20), toonMat(0xe86c25, { ramp: RAMP_3 }), {
    pos: [-0.26, 2.66, 0.06],
    rot: [Math.PI / 2, 0, -0.15],
    outline: 0.012,
  });
  // Reflective dome glass facing +Z outward toward street & parking bay!
  mirrorRim.add(
    makeMesh(
      new THREE.SphereGeometry(0.26, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.35),
      toonMat(0xaad2ff, { emissive: 0x3b608c, emissiveIntensity: 0.45, ramp: RAMP_4 }),
      { pos: [0, 0.02, 0], castShadow: false }
    )
  );
  mirrorPole.add(mirrorRim);
  group.add(mirrorPole);

  // ===== 8. Street Lamp (路灯) with warm-cool glow cone =====
  const lampHeadPositions = [];
  const addStreetLamp = (x, z, rotY) => {
    const lamp = new THREE.Group();
    lamp.position.set(x, sy, z);
    lamp.rotation.y = rotY;
    lamp.add(
      makeMesh(new THREE.CylinderGeometry(0.065, 0.095, 0.45, 10), darkMetal, { pos: [0, 0.225, 0] })
    );
    lamp.add(
      makeMesh(new THREE.CylinderGeometry(0.045, 0.062, 4.45, 10), darkMetal, {
        pos: [0, 2.65, 0],
        outline: 0.01,
      })
    );
    // Curved neck arm
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 4.82, 0),
      new THREE.Vector3(0.35, 5.18, 0),
      new THREE.Vector3(0.95, 5.08, 0)
    );
    lamp.add(makeMesh(new THREE.TubeGeometry(curve, 12, 0.036, 8, false), darkMetal, { castShadow: true }));
    // Sleek Japanese LED cobra fixture hood
    lamp.add(
      makeMesh(new RoundedBoxGeometry(0.48, 0.12, 0.26, 2, 0.03), toonMat(0x4b5568, { ramp: RAMP_4 }), {
        pos: [1.05, 5.07, 0],
        crease: true,
      })
    );
    // Glowing bulb diffuser
    const bulb = makeMesh(
      new THREE.BoxGeometry(0.38, 0.04, 0.2),
      glowMat(0xffe7b8, { intensity: 1.75 }),
      { pos: [1.05, 5.0, 0], castShadow: false }
    );
    lamp.add(bulb);
    group.add(lamp);

    const worldBulb = new THREE.Vector3(1.05, 4.98, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, sy, z));
    lampHeadPositions.push(worldBulb);
  };

  // Street lamp near front-west parking curb pointing cleanly over parking bay & road!
  addStreetLamp(-3.88, 3.85, -Math.PI * 0.62);
  // Second street lamp tucked north of vending machine along utility pole line (keeps east window & vending wide open!)
  addStreetLamp(3.96, -4.18, -0.08);

  // ===== 9. Concrete Utility Poles (电线杆) & Overhead Sagging Power Lines =====
  const concreteMat = toonMat(0x8891a2, { ramp: RAMP_4 });
  const insulatorMat = toonMat(0xeff4fa, { ramp: RAMP_4 });
  const cableMat = toonMat(0x141928, { ramp: RAMP_3 });

  const buildUtilityPole = (name, x, z, height = 8.2, rotY = 0) => {
    const p = new THREE.Group();
    p.name = name;
    p.position.set(x, sy, z);
    p.rotation.y = rotY;
    // Tapered concrete column
    p.add(
      makeMesh(new THREE.CylinderGeometry(0.11, 0.175, height, 12), concreteMat, {
        pos: [0, height / 2, 0],
        outline: 0.014,
      })
    );
    // Yellow/black safety warning collar near base
    p.add(
      makeMesh(new THREE.CylinderGeometry(0.176, 0.18, 0.72, 12), toonMat(0x28303e), {
        pos: [0, 0.56, 0],
        castShadow: false,
      })
    );
    p.add(
      makeMesh(new THREE.CylinderGeometry(0.179, 0.179, 0.16, 12), toonMat(0xf0c238), {
        pos: [0, 0.74, 0],
        castShadow: false,
      })
    );
    p.add(
      makeMesh(new THREE.CylinderGeometry(0.179, 0.179, 0.16, 12), toonMat(0xf0c238), {
        pos: [0, 0.42, 0],
        castShadow: false,
      })
    );
    // Alternating iron climbing pegs
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      p.add(
        makeMesh(new THREE.BoxGeometry(0.14, 0.025, 0.025), darkMetal, {
          pos: [side * 0.17, 1.9 + i * 0.54, 0],
          castShadow: false,
        })
      );
    }
    // Cylindrical pole transformer drum
    p.add(
      makeMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.68, 12), toonMat(0x707b8e, { ramp: RAMP_4 }), {
        pos: [0.34, height - 2.25, 0],
        outline: 0.012,
      })
    );
    p.add(makeMesh(new THREE.BoxGeometry(0.32, 0.06, 0.1), darkMetal, { pos: [0.18, height - 2.25, 0] }));
    // Twin steel crossarms with white porcelain insulators
    const armYs = [height - 0.55, height - 1.35];
    const anchors = [];
    armYs.forEach((ay, idx) => {
      const armW = idx === 0 ? 1.75 : 1.45;
      p.add(
        makeMesh(new THREE.BoxGeometry(armW, 0.075, 0.075), darkMetal, {
          pos: [0, ay, 0],
          crease: true,
        })
      );
      [-armW * 0.42, 0, armW * 0.42].forEach((ix) => {
        p.add(
          makeMesh(new THREE.CylinderGeometry(0.036, 0.048, 0.13, 8), insulatorMat, {
            pos: [ix, ay + 0.09, 0],
            castShadow: false,
          })
        );
        const wp = new THREE.Vector3(ix, ay + 0.13, 0)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
          .add(new THREE.Vector3(x, sy, z));
        anchors.push(wp);
      });
    });
    group.add(p);
    return anchors;
  };

  const pole1Anchors = buildUtilityPole('UtilityPoleEast', 3.92, -4.65, 8.2, Math.PI * 0.48);
  const pole2Anchors = buildUtilityPole('UtilityPoleWest', -7.25, -1.05, 7.9, Math.PI * 0.48);

  // Gracefully sagging overhead Japanese power lines connecting poles & store weatherhead!
  for (let i = 0; i < 3; i++) {
    addCatenaryWire(group, pole1Anchors[i], pole2Anchors[i], 0.55 + i * 0.14, 0.017, cableMat);
  }
  addCatenaryWire(group, pole1Anchors[3], pole2Anchors[3], 0.72, 0.016, cableMat);
  addCatenaryWire(group, pole1Anchors[5], pole2Anchors[5], 0.65, 0.016, cableMat);
  // Secondary drop line to convenience store roof power mast
  if (storePowerAnchor) {
    addCatenaryWire(group, pole1Anchors[4], storePowerAnchor, 0.42, 0.015, cableMat);
  }

  // ===== 10. Narrow Japanese Alleyway (小巷入口) & Neighboring 2-Story Cutaway Wall =====
  const alleyBldg = new THREE.Group();
  alleyBldg.name = 'AlleyNeighborBuilding';
  const alleyWallTex = createAlleyWallTexture();
  const alleyWallMat = toonMat(0xcfd9ec, { map: alleyWallTex, ramp: RAMP_4, emissive: 0x161f33, emissiveIntensity: 0.16 });

  // Sits at back-west edge x∈[-8.0, -5.75], z∈[-7.85, -1.65], rising taller for great miniature silhouette!
  const bW = 2.25;
  const bH = 6.2;
  const bD = 6.2;
  const bCenterX = -6.88;
  const bCenterZ = -4.75;
  alleyBldg.add(
    makeMesh(new THREE.BoxGeometry(bW, bH, bD), alleyWallMat, {
      pos: [bCenterX, sy + bH / 2, bCenterZ],
      crease: true,
      creaseColor: 0x181f2e,
      creaseOpacity: 0.52,
    })
  );
  // Horizontal floor-divider concrete band around building for crisp miniature architecture!
  alleyBldg.add(
    makeMesh(new THREE.BoxGeometry(bW + 0.08, 0.16, bD + 0.08), toonMat(0x566278, { ramp: RAMP_4 }), {
      pos: [bCenterX, sy + 3.25, bCenterZ],
      castShadow: false,
    })
  );
  // Rear small window louver + wall light so 360° back view is rich & cozy!
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(0.95, 0.62, 0.1), toonMat(0x283142), { pos: [bCenterX, sy + 4.35, -7.86] }));
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(0.78, 0.46, 0.11), glowMat(0xffd28a, { intensity: 0.52 }), { pos: [bCenterX, sy + 4.35, -7.86], castShadow: false }));
  // West street-side tiny high bathroom/vent window
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(0.1, 0.55, 0.72), toonMat(0x283142), { pos: [-8.0, sy + 4.4, -4.4] }));
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(0.11, 0.4, 0.56), glowMat(0xaad2f5, { intensity: 0.45 }), { pos: [-8.0, sy + 4.4, -4.4], castShadow: false }));
  // Rooftop coping parapet & recessed slate deck + tiny water tank box
  alleyBldg.add(
    makeMesh(new THREE.BoxGeometry(bW + 0.14, 0.24, bD + 0.14), toonMat(0x465166), {
      pos: [bCenterX, sy + bH + 0.08, bCenterZ],
      crease: true,
    })
  );
  alleyBldg.add(
    makeMesh(new THREE.BoxGeometry(bW - 0.16, 0.05, bD - 0.16), toonMat(0x69768e, { ramp: RAMP_4 }), {
      pos: [bCenterX, sy + bH + 0.19, bCenterZ],
      receiveShadow: true,
      castShadow: false,
    })
  );
  alleyBldg.add(
    makeMesh(new THREE.CylinderGeometry(0.38, 0.38, 0.72, 14), toonMat(0xb2bac9), {
      pos: [bCenterX - 0.15, sy + bH + 0.5, bCenterZ - 1.2],
      outline: 0.012,
    })
  );
  // Subtle upper warm glowing shuttered apartment window (curtain slit, NO people!)
  const winGlowMat = glowMat(0xffd28a, { intensity: 0.62 });
  // South face window facing parking/street
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(1.1, 0.92, 0.1), toonMat(0x262f3f), { pos: [bCenterX, sy + 4.35, -1.64] }));
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(0.92, 0.76, 0.11), winGlowMat, { pos: [bCenterX, sy + 4.35, -1.64], castShadow: false }));
  // East alley-facing upper window + tiny Juliet rail
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(0.1, 0.88, 1.0), toonMat(0x262f3f), { pos: [-5.74, sy + 4.35, -3.55] }));
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(0.11, 0.72, 0.84), winGlowMat, { pos: [-5.74, sy + 4.35, -3.55], castShadow: false }));
  alleyBldg.add(makeMesh(new THREE.BoxGeometry(0.32, 0.08, 1.28), toonMat(0x4b5568), { pos: [-5.62, sy + 3.85, -3.55] }));
  // Vertical alley downpipe + gas meter box + conduit
  alleyBldg.add(
    makeMesh(new THREE.CylinderGeometry(0.045, 0.045, bH - 0.2, 10), poleGray, {
      pos: [-5.69, sy + bH / 2, -1.92],
    })
  );
  alleyBldg.add(
    makeMesh(new RoundedBoxGeometry(0.24, 0.36, 0.32, 2, 0.02), toonMat(0x9ea8ba), {
      pos: [-5.64, sy + 1.35, -2.55],
      crease: true,
    })
  );
  // Subtle lower shop shutter gate on south edge facing parking bay
  alleyBldg.add(
    makeMesh(new THREE.BoxGeometry(1.75, 2.25, 0.08), toonMat(0x4a556a, { ramp: RAMP_3 }), {
      pos: [bCenterX, sy + 1.12, -1.62],
      crease: true,
    })
  );
  // Small glowing horizontal retro alley lantern sign ("喫茶 星 / 路地裏")!
  const alleySign = new THREE.Group();
  alleySign.name = 'AlleyLanternSign';
  alleySign.position.set(-5.36, sy + 2.75, -1.95);
  alleySign.add(makeMesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), darkMetal, { pos: [-0.22, 0.32, 0] }));
  alleySign.add(makeMesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), darkMetal, { pos: [-0.22, -0.32, 0] }));
  const signBox = makeMesh(new RoundedBoxGeometry(0.42, 0.88, 0.22, 2, 0.03), toonMat(0x3a241b), {
    crease: true,
  });
  const alleyFaceMat = glowMat(0xffe0ad, { map: createAlleySignTexture(), intensity: 1.12 });
  const af1 = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.8), alleyFaceMat);
  af1.position.z = 0.115;
  signBox.add(af1);
  const af2 = af1.clone();
  af2.rotation.y = Math.PI;
  af2.position.z = -0.115;
  signBox.add(af2);
  alleySign.add(signBox);
  alleyBldg.add(alleySign);
  group.add(alleyBldg);

  // Drop wire connecting Pole 2 into neighboring alley building
  addCatenaryWire(
    group,
    pole2Anchors[4],
    new THREE.Vector3(-5.76, sy + 5.65, -1.95),
    0.35,
    0.014,
    cableMat
  );

  // ===== 11. AC Outdoor Units, Crates, Rear Block Wall & Wet Hydrangea Shrubs =====
  // AC units along narrow alley wall & rear service yard
  group.add(buildAcUnit('AlleyAC_1', -5.54, sy, -4.6, Math.PI / 2, acFans));
  group.add(buildAcUnit('AlleyAC_2', -5.54, sy + 0.72, -4.6, Math.PI / 2, acFans));
  group.add(buildAcUnit('StoreRearAC_1', -1.25, sy, -4.82, Math.PI, acFans));
  group.add(buildAcUnit('StoreRearAC_2', -0.22, sy, -4.82, Math.PI, acFans));

  // Stacked blue & yellow beer/beverage crates in the alley & rear service yard
  const addCrateStack = (x, z, rotY, colors) => {
    const cg = new THREE.Group();
    cg.position.set(x, sy, z);
    cg.rotation.y = rotY;
    colors.forEach((col, i) => {
      cg.add(
        makeMesh(new RoundedBoxGeometry(0.46, 0.28, 0.34, 1, 0.02), toonMat(col, { ramp: RAMP_3 }), {
          pos: [0, 0.14 + i * 0.285, 0],
          crease: true,
          creaseOpacity: 0.48,
        })
      );
    });
    group.add(cg);
  };
  addCrateStack(-4.48, -2.55, 0.12, [0x2a69a8, 0x2a69a8, 0xd8a832]);
  addCrateStack(-4.52, -3.12, -0.08, [0xbf4739, 0x2a69a8]);
  addCrateStack(-1.95, -5.05, 0.05, [0x2a69a8, 0x3b8a62]);
  addCrateStack(0.95, -5.02, -0.18, [0xd8a832, 0xd8a832]);

  // Rear Concrete Block Wall (ブロック塀) along z = -7.65 framing the back alley cleanly!
  const blockWallTex = createBlockWallTexture();
  const blockWall = makeMesh(
    new THREE.BoxGeometry(9.8, 1.55, 0.26),
    toonMat(0xc4cbd9, { map: blockWallTex, ramp: RAMP_3 }),
    {
      name: 'RearBlockWall',
      pos: [-0.9, sy + 0.775, -7.65],
      crease: true,
      creaseOpacity: 0.48,
    }
  );
  group.add(blockWall);
  // Wall concrete coping cap
  group.add(
    makeMesh(new THREE.BoxGeometry(9.92, 0.12, 0.34), toonMat(0x4f586b), {
      pos: [-0.9, sy + 1.58, -7.65],
      crease: true,
    })
  );

  // Stylized wet anime hydrangea bushes (紫陽花) tucked into planters!
  const addHydrangeaPlanter = (x, z, w, d) => {
    const pg = new THREE.Group();
    pg.position.set(x, sy, z);
    pg.add(
      makeMesh(new THREE.BoxGeometry(w, 0.32, d), toonMat(0x6c7382, { ramp: RAMP_3 }), {
        pos: [0, 0.16, 0],
        crease: true,
      })
    );
    const leafMat1 = toonMat(0x2d5e4c, { ramp: RAMP_3 });
    const leafMat2 = toonMat(0x3a735c, { ramp: RAMP_4 });
    const flowerCols = [0x8aa2e8, 0xa892e6, 0x7cb8ed, 0xc49be6];
    const clusters = Math.floor(w * 5);
    for (let i = 0; i < clusters; i++) {
      const lx = -w * 0.38 + (i / Math.max(clusters - 1, 1)) * w * 0.76 + (rng() - 0.5) * 0.1;
      const lz = (rng() - 0.5) * d * 0.45;
      const r = 0.24 + rng() * 0.12;
      pg.add(
        makeMesh(new THREE.DodecahedronGeometry(r, 1), i % 2 === 0 ? leafMat1 : leafMat2, {
          pos: [lx, 0.38 + rng() * 0.14, lz],
          outline: 0.012,
        })
      );
      if (i % 2 === 0) {
        pg.add(
          makeMesh(
            new THREE.IcosahedronGeometry(0.11 + rng() * 0.04, 0),
            toonMat(flowerCols[Math.floor(rng() * flowerCols.length)], { ramp: RAMP_4 }),
            { pos: [lx + (rng() - 0.5) * 0.12, 0.58 + rng() * 0.08, lz + (rng() - 0.5) * 0.12], castShadow: false }
          )
        );
      }
    }
    group.add(pg);
  };
  addHydrangeaPlanter(2.4, -6.55, 1.85, 0.72);
  addHydrangeaPlanter(-0.4, -7.02, 2.2, 0.65);

  // ===== 12. Distant Japanese Traffic Signal Light (far east-north island!) =====
  const trafficGroup = new THREE.Group();
  trafficGroup.name = 'TrafficSignalPole';
  trafficGroup.position.set(7.42, sy, -6.75);
  // Slender steel pole
  trafficGroup.add(
    makeMesh(new THREE.CylinderGeometry(0.068, 0.085, 5.4, 12), poleGray, {
      pos: [0, 2.7, 0],
      outline: 0.012,
    })
  );
  // Cantilevered arm reaching westward over the east street
  trafficGroup.add(
    makeMesh(new THREE.BoxGeometry(2.35, 0.09, 0.09), poleGray, {
      pos: [-1.12, 4.95, 0],
      crease: true,
    })
  );
  // Horizontal 3-aspect Japanese traffic signal head housing
  const sigHead = makeMesh(new RoundedBoxGeometry(1.06, 0.36, 0.28, 2, 0.04), toonMat(0x28303e), {
    pos: [-1.62, 4.92, 0.12],
    crease: true,
  });
  // Visor hoods + 3 lens materials (Green / Yellow / Red)
  const matGreen = glowMat(0x2ce69b, { intensity: 1.9 });
  const matYellow = glowMat(0xffc940, { intensity: 0.16 });
  const matRed = glowMat(0xff4a55, { intensity: 0.16 });

  const lensGeo = new THREE.CircleGeometry(0.115, 18);
  const lensPositions = [
    [-0.31, matGreen],
    [0.0, matYellow],
    [0.31, matRed],
  ];
  lensPositions.forEach(([lx, lMat]) => {
    const lens = new THREE.Mesh(lensGeo, lMat);
    lens.position.set(lx, 0, 0.146);
    sigHead.add(lens);
    const hood = makeMesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.12, 14, 1, true, 0, Math.PI),
      toonMat(0x1f2634, { side: THREE.DoubleSide }),
      { pos: [lx, 0, 0.19], rot: [Math.PI / 2, 0, 0], castShadow: false }
    );
    sigHead.add(hood);
  });
  trafficGroup.add(sigHead);

  // Small vertical pedestrian walk signal box on lower mast
  const pedBox = makeMesh(new BoxGeoHelper(0.28, 0.56, 0.22), toonMat(0x28303e), {
    pos: [-0.22, 3.05, 0.05],
    crease: true,
  });
  const pedTop = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.2), glowMat(0x301618, { intensity: 0.3 }));
  pedTop.position.set(0, 0.12, 0.115);
  pedBox.add(pedTop);
  const pedBot = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.2), glowMat(0x2ce69b, { intensity: 1.5 }));
  pedBot.position.set(0, -0.12, 0.115);
  pedBox.add(pedBot);
  trafficGroup.add(pedBox);

  group.add(trafficGroup);

  const signalWorldPos = new THREE.Vector3(7.42 - 1.62, sy + 4.92, -6.75 + 0.35);

  return {
    group,
    lampHeadPositions,
    alleySignPos: new THREE.Vector3(-5.36, sy + 2.75, -1.95),
    signalWorldPos,
    update(time, dt) {
      // Spin outdoor AC fans gently
      for (const f of acFans) f.rotation.z -= dt * 4.2;

      // Subtle slow traffic light cycle (14s cycle: 7s green -> 2s yellow -> 5s red)
      const c = time % 14.0;
      let activeColor = 0x2ce69b;
      if (c < 7.0) {
        matGreen.color.setHex(0x2ce69b).multiplyScalar(1.9);
        matYellow.color.setHex(0x453512).multiplyScalar(0.35);
        matRed.color.setHex(0x4a161a).multiplyScalar(0.35);
        pedBot.material.color.setHex(0x2ce69b).multiplyScalar(1.5);
        pedTop.material.color.setHex(0x301618).multiplyScalar(0.3);
        activeColor = 0x2ce69b;
      } else if (c < 9.0) {
        matGreen.color.setHex(0x0c3024).multiplyScalar(0.35);
        matYellow.color.setHex(0xffc940).multiplyScalar(1.9);
        matRed.color.setHex(0x4a161a).multiplyScalar(0.35);
        pedBot.material.color.setHex(0x0c3024).multiplyScalar(0.3);
        pedTop.material.color.setHex(0xff4a55).multiplyScalar(1.4);
        activeColor = 0xffc940;
      } else {
        matGreen.color.setHex(0x0c3024).multiplyScalar(0.35);
        matYellow.color.setHex(0x453512).multiplyScalar(0.35);
        matRed.color.setHex(0xff4a55).multiplyScalar(1.95);
        pedBot.material.color.setHex(0x0c3024).multiplyScalar(0.3);
        pedTop.material.color.setHex(0xff4a55).multiplyScalar(1.45);
        activeColor = 0xff4a55;
      }
      return activeColor;
    },
  };
}

function BoxGeoHelper(w, h, d) {
  return new RoundedBoxGeometry(w, h, d, 2, 0.025);
}
