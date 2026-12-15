import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

await MeshoptSimplifier.ready;

const GLB_PATH = path.resolve('public/assets/map2_official.glb');
const BACKUP_PATH = '/tmp/map2_official.orig.glb';
const META_PATH = path.resolve('public/assets/map2_official.meta.json');

if (!fs.existsSync(BACKUP_PATH)) {
  fs.copyFileSync(GLB_PATH, BACKUP_PATH);
  console.log('Backed up original untextured GLB to', BACKUP_PATH);
}

const origBuf = fs.readFileSync(BACKUP_PATH);
const magic = origBuf.toString('ascii', 0, 4);
if (magic !== 'glTF') throw new Error('Invalid GLB');

const origJsonLen = origBuf.readUInt32LE(12);
const gltf = JSON.parse(origBuf.subarray(20, 20 + origJsonLen).toString('utf8'));
const origBinHeaderOffset = 20 + origJsonLen;
const origBinLen = origBuf.readUInt32LE(origBinHeaderOffset);
const origBin = origBuf.subarray(origBinHeaderOffset + 8, origBinHeaderOffset + 8 + origBinLen);

const prim = gltf.meshes[0].primitives[0];
const posAcc = gltf.accessors[prim.attributes.POSITION];
const normAcc = gltf.accessors[prim.attributes.NORMAL];
const idxAcc = gltf.accessors[prim.indices];
const posBV = gltf.bufferViews[posAcc.bufferView];
const normBV = gltf.bufferViews[normAcc.bufferView];
const idxBV = gltf.bufferViews[idxAcc.bufferView];
const count = posAcc.count;

const posOffset = (posBV.byteOffset || 0) + (posAcc.byteOffset || 0);
const normOffset = (normBV.byteOffset || 0) + (normAcc.byteOffset || 0);
const idxOffset = (idxBV.byteOffset || 0) + (idxAcc.byteOffset || 0);

// Exact world alignment constants matching sceneBuilder.ts
const sizeX = posAcc.max[0] - posAcc.min[0];
const sizeZ = posAcc.max[2] - posAcc.min[2];
const s = Math.min(36 / sizeX, 32 / sizeZ);
const cx = (posAcc.min[0] + posAcc.max[0]) / 2;
const cz = (posAcc.min[2] + posAcc.max[2]) / 2;
const plateauY = -0.09024525433778763;
const posY = 0.08 - plateauY * s;

// Fast sRGB hex -> linear [r, g, b] in [0..1]
function hexToLin(hex) {
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  return [Math.pow(r, 2.2), Math.pow(g, 2.2), Math.pow(b, 2.2)];
}

const C = {
  baseDark: hexToLin(0x474f5c),
  baseRim: hexToLin(0xa3acb8),
  asphalt: hexToLin(0x3f4550),
  roadWhite: hexToLin(0xf4f6f9),
  roadYellow: hexToLin(0xf4b400),
  paverA: hexToLin(0xe3ded3),
  paverB: hexToLin(0xdcd6ca),
  paverGrout: hexToLin(0xcbc4b7),
  curbStone: hexToLin(0xbec4ce),
  curbYellow: hexToLin(0xe8ad18),
  grass: hexToLin(0x52a642),
  grassDark: hexToLin(0x3b8636),
  bushDark: hexToLin(0x286f38),
  bushMid: hexToLin(0x3f9d4a),
  bushBright: hexToLin(0x63be56),
  trunk: hexToLin(0x6e4726),
  soil: hexToLin(0x59412e),
  flowerPink: hexToLin(0xff4f86),
  flowerYellow: hexToLin(0xffc928),
  flowerOrange: hexToLin(0xff7722),
  flowerWhite: hexToLin(0xf8fafc),

  // Vehicles
  busBlue: hexToLin(0x1673cc),
  busRoof: hexToLin(0x74b3ec),
  tire: hexToLin(0x20242a),
  windowDark: hexToLin(0x1f3247),
  glassLight: hexToLin(0x9bd0ee),
  carWhite: hexToLin(0xf1f5f9),
  carBlue: hexToLin(0x1e66c4),

  // SW Props
  metalDark: hexToLin(0x374151),
  wood: hexToLin(0xc88b4b),
  shirtOrange: hexToLin(0xf77f00),
  shirtBlue: hexToLin(0x2563eb),
  shirtPink: hexToLin(0xec4899),
  shirtTeal: hexToLin(0x0d9488),
  skin: hexToLin(0xe6b48a),
  stallBlue: hexToLin(0x1b6ec2),
  stallYellow: hexToLin(0xffd23f),
  kioskCream: hexToLin(0xf5e8cf),
  kioskRed: hexToLin(0xdc2626),
  kioskWhite: hexToLin(0xf8fafc),
  bookGreen: hexToLin(0x198754),
  bookWall: hexToLin(0xf5efe2),
  binGreen: hexToLin(0x1d8348),
  lampWarm: hexToLin(0xfff1a8),

  // SE Construction & Pads
  fenceBlue: hexToLin(0x1967b2),
  fenceYellow: hexToLin(0xffb703),
  beaconOrange: hexToLin(0xff5a1f),
  dirt: hexToLin(0xc89e64),
  sand: hexToLin(0xddb874),
  pipeGray: hexToLin(0x9aa4b2),
  cabinWall: hexToLin(0xe2e8f0),
  excavYellow: hexToLin(0xf2b705),
  steelGray: hexToLin(0x64748b),
  waitYellow: hexToLin(0xffd23f),
  hazardDark: hexToLin(0x1f2937),
  blindRed: hexToLin(0xdc2626),
  blindLight: hexToLin(0xf3d4d4),
  truckBlue: hexToLin(0x1d68b0),
  coneOrange: hexToLin(0xff6b1a),

  // NE School
  schoolWall: hexToLin(0xf4e4bc),
  schoolRoof: hexToLin(0xc84b31),
  schoolRoofDark: hexToLin(0xa33721),
  gateWall: hexToLin(0xe6d09c),
  gateWallTrim: hexToLin(0xcba86e),
  bannerBlue: hexToLin(0x1565c0),
  bannerRed: hexToLin(0xc62828),
  railGreen: hexToLin(0x1e8449),
};

const PENNANTS = [
  hexToLin(0xdc2626),
  hexToLin(0xf59e0b),
  hexToLin(0x10b981),
  hexToLin(0x2563eb),
  hexToLin(0xec4899),
];

const SNACK_COLORS = [
  hexToLin(0xffb703),
  hexToLin(0xef476f),
  hexToLin(0x06d6a0),
  hexToLin(0x118ab2),
  hexToLin(0xf77f00),
];

// Tree list: [tx, tz, trunkR, canopyR, minCanopyY]
const TREES = [
  // Median
  [-15.35, 3.65, 0.22, 1.25, 0.90],
  [-9.80, 3.65, 0.22, 1.25, 0.90],
  [-4.85, 3.45, 0.24, 1.35, 0.90],
  [2.75, 3.50, 0.24, 1.35, 0.90],
  [6.80, 3.40, 0.24, 1.35, 0.90],
  [11.25, 3.50, 0.24, 1.35, 0.90],
  [16.30, 3.65, 0.22, 1.20, 0.90],
  // NW
  [-13.25, -3.10, 0.24, 1.35, 0.95],
  [-8.85, -3.15, 0.24, 1.35, 0.95],
  [-6.25, -6.00, 0.22, 1.15, 0.90],
  [-6.75, -9.15, 0.24, 1.30, 0.95],
  [-6.50, -11.75, 0.24, 1.25, 0.95],
  [-5.85, -13.70, 0.20, 0.90, 0.75],
  // SW
  [-15.55, 8.35, 0.22, 1.15, 0.90],
  [-15.85, 12.25, 0.22, 1.12, 0.88],
  [-14.35, 15.05, 0.22, 1.12, 0.88],
  [-10.85, 15.10, 0.22, 1.00, 0.88],
  [-8.80, 9.80, 0.24, 1.25, 0.95],
  [-4.85, 10.25, 0.24, 1.20, 0.95],
  [-0.50, 12.25, 0.22, 1.05, 0.90],
  [-0.50, 14.75, 0.22, 1.05, 0.90],
  // SE
  [16.50, 8.85, 0.22, 1.15, 0.90],
  [16.50, 13.00, 0.22, 1.15, 0.90],
  [16.25, 14.75, 0.20, 0.95, 0.85],
  // NE
  [1.05, -5.30, 0.26, 1.38, 0.95],
  [2.65, -2.85, 0.24, 1.20, 0.90],
  [8.30, -2.95, 0.24, 1.20, 0.90],
  [12.70, -2.95, 0.24, 1.20, 0.90],
  [15.15, -4.65, 0.24, 1.25, 0.95],
  [1.60, -9.60, 0.24, 1.15, 0.95],
  [2.95, -11.10, 0.28, 1.35, 1.00],
  [12.05, -10.95, 0.28, 1.35, 1.00],
  [14.00, -9.05, 0.26, 1.25, 0.95],
  [15.60, -9.10, 0.24, 1.15, 0.95],
  [15.30, -11.45, 0.26, 1.25, 0.95],
  [15.30, -13.95, 0.26, 1.55, 0.80],
  [0.00, -12.25, 0.24, 1.15, 0.90],
];

// Streetlamps: [lx, lz]
const LAMPS = [
  [-14.55, 11.35],
  [-5.90, 10.80],
  [-2.25, 9.50],
  [-1.30, 2.88],
  [-6.20, -3.90],
  [16.45, -2.75],
  [14.65, 12.25],
];

// Green trash bins: [bx, bz]
const BINS = [
  [-10.5, -2.1],
  [-7.4, 11.8],
  [4.6, 15.3],
  [15.9, 10.7],
  [4.8, -5.0],
  [11.1, -5.2],
];

// Construction fence corner beacon posts: [bx, bz]
const SITE_BEACONS = [
  [3.45, 12.45],
  [6.55, 12.45],
  [9.70, 12.45],
  [12.90, 12.45],
  [3.45, 8.45],
  [12.90, 8.45],
];

function hash2(x, z) {
  const s1 = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s1 - Math.floor(s1);
}

function hash3(x, y, z) {
  const s1 = Math.sin(x * 12.9898 + y * 37.719 + z * 78.233) * 43758.5453;
  return s1 - Math.floor(s1);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function mixColor(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function isOnRoad(x, z) {
  if (z >= -1.62 && z <= 8.18 && (z < 2.18 || z > 4.72)) return true;
  if (x >= -5.68 && x <= -0.52 && z <= -1.50) return true;
  if (x >= -0.45 && x <= 3.18 && z >= 8.10) return true;
  return false;
}

function classifyVertex(x, y, z, nx, ny, nz) {
  const n2 = hash2(Math.floor(x * 8), Math.floor(z * 8));
  const n3 = hash3(Math.floor(x * 6), Math.floor(y * 6), Math.floor(z * 6));

  // 1. Cutaway Diorama Slab & Rim
  if (y < 0.035) return { col: C.baseDark, shade: 0.92 };
  const nearOuterRim =
    x < -17.68 || x > 17.68 || z < -15.68 || z > 15.68 ||
    (x < -8.0 && z > 4.6 && z < 4.95 && y < 0.14);
  if (y < 0.14 && Math.abs(ny) < 0.55) {
    return { col: y < 0.07 ? C.baseDark : C.baseRim, shade: 0.96 };
  }
  if (nearOuterRim && y < 0.15) {
    return { col: C.baseRim, shade: 0.95 };
  }

  // 2. Streetlamps (above y > 0.35; protect SE warning sign face from lamp spill)
  for (let i = 0; i < LAMPS.length; i++) {
    const [lx, lz] = LAMPS[i];
    if (lx > 13.0 && z > 12.35 && y < 3.65) continue;
    if (lx < 0 && lx > -2 && lz > 2 && y < 1.38) continue;
    const d = Math.hypot(x - lx, z - lz);
    if (y > 2.05 && d < 0.65) {
      if (y > 2.15 && d < 0.45 && ny < 0.35) return { col: C.lampWarm, shade: 1.05 };
      return { col: C.metalDark, shade: 0.95 + 0.08 * ny };
    }
    if (y > 0.26 && d < 0.22) {
      return { col: C.metalDark, shade: 0.95 };
    }
  }

  // 3. Trees (check foliage canopy & trunk, avoiding building footprints)
  const insideBuildingFootprint =
    (z < -13.1 && x > 1.8 && x < 13.75) ||
    (z > 12.8 && x >= -13.55 && x <= -11.5) ||
    (z > 12.4 && x >= -10.35 && x <= -1.0);
  if (!insideBuildingFootprint) {
    for (let i = 0; i < TREES.length; i++) {
      const [tx, tz, tr, cr, minCY] = TREES[i];
      const d = Math.hypot(x - tx, z - tz);
      if (d < cr && y >= minCY) {
        const topMix = clamp((ny + 0.35) * 0.65 + (y - minCY) * 0.18, 0, 1);
        let col = mixColor(C.bushDark, C.bushMid, clamp(topMix * 1.15, 0, 1));
        if (ny > 0.25 && n3 > 0.42) col = mixColor(col, C.bushBright, 0.55);
        return { col, shade: 0.92 + 0.16 * ny };
      }
      if (d < tr && y >= 0.24 && y < minCY + 0.15) {
        return { col: C.trunk, shade: 0.88 + 0.12 * n3 };
      }
      if (d < 0.44 && y >= 0.16 && y < 0.28) {
        return { col: d < 0.32 ? C.soil : C.curbStone, shade: 0.95 };
      }
    }
  }

  // 4. Trash bins
  for (let i = 0; i < BINS.length; i++) {
    const [bx, bz] = BINS[i];
    if (Math.abs(x - bx) < 0.42 && Math.abs(z - bz) < 0.42 && y > 0.24 && y < 0.98) {
      return { col: C.binGreen, shade: 0.92 + 0.1 * ny };
    }
  }

  // 5. Road Vehicles (above road level y > 0.13)
  // 5a. Westbound Blue Bus
  if (x >= -14.3 && x <= -8.35 && z >= 0.72 && z <= 2.35 && y > 0.12) {
    if (y < 0.46 && (x < -12.1 || x > -10.3) && Math.abs(nz) > 0.25) return { col: C.tire, shade: 0.95 };
    if (y >= 0.48 && y < 0.59 && Math.abs(ny) < 0.72) return { col: C.roadYellow, shade: 1.0 };
    if (y >= 0.96 && y < 1.50 && Math.abs(ny) < 0.72) return { col: C.windowDark, shade: 0.98 };
    if (y >= 1.94 && Math.abs(z - 1.56) < 0.46 && x > -13.1 && x < -9.5) return { col: C.busRoof, shade: 0.98 };
    return { col: C.busBlue, shade: 0.94 + 0.1 * ny };
  }
  // 5b. Eastbound White Sedan
  if (x >= 10.1 && x <= 12.9 && z >= -1.05 && z <= 0.28 && y > 0.12 && y < 1.25) {
    if (y < 0.34) return { col: C.tire, shade: 0.95 };
    if (y >= 0.60 && y < 0.92 && Math.abs(ny) < 0.78) return { col: C.windowDark, shade: 0.96 };
    return { col: C.carWhite, shade: 0.94 + 0.08 * ny };
  }
  // 5c. Eastbound Motorbike & Rider (X in [14.3, 16.8], Z in [1.45, 2.18])
  if (x >= 14.3 && x <= 16.8 && z >= 1.45 && z <= 2.18 && y > 0.13 && y < 1.35) {
    if (y < 0.36) return { col: C.tire, shade: 0.95 };
    if (y < 0.72) return { col: C.carBlue, shade: 0.95 };
    if (y < 1.05) return { col: C.metalDark, shade: 0.96 };
    return { col: C.carWhite, shade: 0.98 };
  }
  // 5d. North Road White Car
  if (x >= -5.1 && x <= -3.55 && z >= -13.55 && z <= -11.85 && y > 0.12 && y < 1.25) {
    if (y < 0.34) return { col: C.tire, shade: 0.95 };
    if (y >= 0.58 && y < 0.92 && Math.abs(ny) < 0.78) return { col: C.windowDark, shade: 0.96 };
    return { col: C.carWhite, shade: 0.94 + 0.08 * ny };
  }
  // 5e. North Road Blue Car
  if (x >= -5.35 && x <= -3.45 && z >= -9.05 && z <= -6.55 && y > 0.12 && y < 1.25) {
    if (y < 0.34) return { col: C.tire, shade: 0.95 };
    if (y >= 0.56 && y < 0.92 && Math.abs(ny) < 0.78) return { col: C.windowDark, shade: 0.96 };
    return { col: C.carBlue, shade: 0.94 + 0.08 * ny };
  }
  // 5f. North Road STOP octagon sign
  if (x >= -0.6 && x <= 0.8 && z >= -4.4 && z <= -3.4 && y > 0.25 && y < 2.4) {
    if (y > 1.55) return { col: C.kioskRed, shade: 1.0 };
    return { col: C.metalDark, shade: 0.95 };
  }

  // 6. Central Median Strip (Z in [2.18, 4.72])
  if (z >= 2.18 && z <= 4.72 && x >= -17.5 && x <= 17.5) {
    const isRefuge = x >= -3.15 && x <= 0.45;
    const isCrossGap = (x > -3.7 && x < -3.15) || (x > 0.45 && x < 1.1) || (x > 13.7 && x < 15.8);
    if (isCrossGap && y < 0.14) {
      return { col: C.asphalt, shade: 0.96 + 0.05 * n2 };
    }
    const distFromCenter = Math.abs(z - 3.45);
    if (!isRefuge && distFromCenter > 1.02 && y >= 0.08 && y < 0.34) {
      return { col: C.curbYellow, shade: 0.95 + 0.06 * ny };
    }
    if (distFromCenter > 0.86 && y >= 0.14 && y < 0.34) {
      return { col: C.curbStone, shade: 0.96 };
    }
    if (isRefuge) {
      if (y < 0.34) return { col: C.paverA, shade: 0.96 };
      if (x > 0.05 && z > 3.3 && y > 0.95) return { col: C.bannerBlue, shade: 1.0 };
      if (x < -2.15 || x > -0.25 || z > 3.65) {
        return { col: C.railGreen, shade: 0.95 + 0.08 * ny };
      }
      if (y > 1.38) return { col: C.metalDark, shade: 0.95 };
      if (y > 1.18) return { col: C.skin, shade: 0.96 };
      if (y > 0.72) return { col: x < -1.45 ? C.shirtBlue : C.shirtTeal, shade: 0.95 };
      return { col: C.metalDark, shade: 0.95 };
    }
    // Median grass, bushes & flowers
    if (y < 0.34) return { col: C.grass, shade: 0.95 + 0.08 * n2 };
    if (y >= 0.34 && y < 0.85) {
      if (ny > 0.35 && n3 > 0.76) {
        const fl = [C.flowerPink, C.flowerYellow, C.flowerOrange, C.flowerWhite][
          Math.floor(hash2(Math.floor(x * 3), Math.floor(z * 3)) * 4)
        ];
        return { col: fl, shade: 1.0 };
      }
      return {
        col: mixColor(C.bushDark, C.bushBright, clamp(0.25 + ny * 0.5 + n3 * 0.35, 0, 1)),
        shade: 0.94 + 0.12 * ny,
      };
    }
  }

  // 7. Roads & Embossed Markings (y in [0.04, 0.15])
  if (isOnRoad(x, z) && y >= 0.04 && y < 0.15) {
    // North road double yellow center line around X in [-3.05, -2.68], Z in [-15.8, -5.2]
    if (z <= -5.2 && x >= -3.08 && x <= -2.65 && (Math.abs(x + 2.95) < 0.09 || Math.abs(x + 2.75) < 0.09)) {
      return { col: C.roadYellow, shade: 1.0 };
    }
    // Raised embossed markings (zebras, arrows, STOP, dashed lines)
    if (y > 0.0825) {
      // North road center line if slightly offset
      if (z <= -5.2 && x >= -3.2 && x <= -2.5) return { col: C.roadYellow, shade: 1.0 };
      return { col: C.roadWhite, shade: 1.0 };
    }
    // Fallback crisp white zebra stripes where road mesh sits slightly flat
    if (x >= -1.2 && x <= 0.55 && z >= 4.75 && z <= 7.85) {
      const stripe = ((z - 4.75) / 0.55) % 1;
      if (stripe < 0.52 && y > 0.079) return { col: C.roadWhite, shade: 1.0 };
    }
    if (x >= 0.05 && x <= 2.85 && z >= 9.2 && z <= 14.8) {
      const stripe = ((z - 9.2) / 0.92) % 1;
      if (stripe < 0.52 && y > 0.079) return { col: C.roadWhite, shade: 1.0 };
    }
    return { col: C.asphalt, shade: 0.95 + 0.07 * n2 };
  }

  // 8. SW Block (X < -0.5, Z > 8.1)
  if (x < -0.5 && z > 8.1) {
    // 8a. Bus Shelter (X in [-15.2, -10.5], Z in [8.3, 11.4])
    if (x >= -15.2 && x <= -10.5 && z >= 8.3 && z <= 11.4 && y > 0.27) {
      if (y > 1.88) return { col: C.busBlue, shade: 0.96 + 0.08 * ny };
      if (y > 1.68 && z < 9.3) return { col: C.kioskWhite, shade: 1.0 };
      if (z > 10.65 && y > 0.65) return { col: C.glassLight, shade: 0.96 };
      if (z > 9.7 && z < 10.65 && y > 0.38 && y < 0.72) return { col: C.wood, shade: 0.95 };
      if (y > 0.65 && y < 1.55 && Math.abs(x + 12.8) < 1.4 && z < 10.5) {
        return { col: y > 1.22 ? C.skin : x < -12.8 ? C.shirtOrange : C.shirtBlue, shade: 0.96 };
      }
      return { col: C.metalDark, shade: 0.95 };
    }
    // 8b. Bus Stop Totem (X < -16.1, Z in [11.2, 12.7])
    if (x >= -16.65 && x <= -16.1 && z >= 11.2 && z <= 12.7 && y > 0.27 && y < 1.65) {
      if (y < 0.85) return { col: C.metalDark, shade: 0.95 };
      return { col: y > 1.15 && y < 1.50 && Math.abs(nx) < 0.8 ? C.kioskWhite : C.stallBlue, shade: 0.98 };
    }
    // 8c. Blue Stall (X in [-13.5, -11.45], Z in [13.0, 15.5])
    if (x >= -13.5 && x <= -11.45 && z >= 13.0 && z <= 15.5 && y > 0.27) {
      if (y > 1.35 && y < 1.62 && z < 13.8) return { col: C.stallYellow, shade: 1.0 };
      if (y > 0.65 && y < 1.25 && z < 13.6) return { col: SNACK_COLORS[Math.floor(Math.abs(x * 3)) % SNACK_COLORS.length], shade: 0.98 };
      return { col: C.stallBlue, shade: 0.94 + 0.08 * ny };
    }
    // 8d. KIOSK (X in [-10.35, -8.5], Z in [12.45, 15.5])
    if (x >= -10.35 && x <= -8.5 && z >= 12.45 && z <= 15.5 && y > 0.27) {
      if (y > 1.72) return { col: C.kioskRed, shade: 0.98 };
      if (y >= 1.28 && y <= 1.72 && z < 14.3) {
        const stripeIdx = Math.floor((x + 10.4) / 0.32);
        return { col: stripeIdx % 2 === 0 ? C.kioskRed : C.kioskWhite, shade: 1.0 };
      }
      if (y > 0.65 && y < 1.22 && z < 13.6) {
        return { col: SNACK_COLORS[Math.floor(Math.abs(x * 4 + y * 3)) % SNACK_COLORS.length], shade: 0.98 };
      }
      return { col: C.kioskCream, shade: 0.95 + 0.06 * ny };
    }
    // 8e. Umbrella Cart (X in [-8.5, -6.35], Z in [12.1, 14.9])
    if (x >= -8.5 && x <= -6.35 && z >= 12.1 && z <= 14.9 && y > 0.27) {
      if (y > 1.45) {
        const ang = Math.atan2(z - 13.56, x - -7.79) + Math.PI;
        const sector = Math.floor((ang / (Math.PI * 2)) * 8);
        return { col: sector % 2 === 0 ? C.busBlue : C.kioskWhite, shade: 0.98 };
      }
      if (y < 0.98) return { col: C.wood, shade: 0.95 };
      return { col: C.metalDark, shade: 0.95 };
    }
    // 8f. Pedestrian walking near NHÀ SÁCH (X in [-6.3, -4.4], Z in [10.6, 12.0])
    if (x >= -6.3 && x <= -4.4 && z >= 10.6 && z <= 12.0 && y > 0.27 && y < 1.65) {
      if (y > 1.25) return { col: C.skin, shade: 0.96 };
      if (y > 0.72) return { col: C.kioskRed, shade: 0.95 };
      return { col: C.metalDark, shade: 0.95 };
    }
    // 8g. NHÀ SÁCH Bookstore (X in [-6.3, -0.9], Z in [12.05, 15.75])
    if (x >= -6.3 && x <= -0.9 && z >= 12.05 && z <= 15.75 && y > 0.27) {
      if (y > 1.55) return { col: C.bookGreen, shade: 0.96 + 0.08 * ny };
      if (z < 13.2 && y > 0.4 && y < 1.48) {
        if (Math.abs(nx) < 0.5 && ny < 0.5) {
          return { col: SNACK_COLORS[Math.floor(Math.abs(x * 3 + y * 5)) % SNACK_COLORS.length], shade: 0.95 };
        }
        return { col: C.windowDark, shade: 0.95 };
      }
      return { col: C.bookWall, shade: 0.95 + 0.06 * ny };
    }
  }

  // 9. SE Block (X > 3.2, Z > 8.1)
  if (x > 3.2 && z > 8.1) {
    // 9a. Construction worker standing on Yellow Safe Waiting Pad (X in [4.9, 6.2], Z in [13.2, 14.8])
    if (x >= 4.9 && x <= 6.2 && z >= 13.2 && z <= 14.8 && y >= 0.42 && y < 1.65) {
      if (y > 1.28) return { col: C.waitYellow, shade: 0.98 };
      if (y > 1.12) return { col: C.skin, shade: 0.96 };
      if (y > 0.72) return { col: C.shirtBlue, shade: 0.95 };
      return { col: C.metalDark, shade: 0.95 };
    }
    // 9b. Yellow Safe Waiting Pad (X in [3.6, 9.4], Z in [12.7, 15.8], y < 0.42)
    if (x >= 3.6 && x <= 9.4 && z >= 12.7 && z <= 15.8 && y < 0.42) {
      const border = x < 3.92 || x > 9.08 || z < 13.0 || z > 15.5;
      if (border) {
        const h = ((x + z) * 1.6) % 1;
        return { col: h < 0.5 ? C.hazardDark : C.waitYellow, shade: 1.0 };
      }
      return { col: C.waitYellow, shade: 0.98 };
    }
    // 9c. Red Blind Spot Pad & Parked Truck (X in [9.5, 15.3], Z in [12.7, 15.8])
    if (x >= 9.5 && x <= 15.3 && z >= 12.7 && z <= 15.8) {
      if (y < 0.36) {
        const stripe = ((x + z) * 1.7) % 1;
        return { col: stripe < 0.55 ? C.blindRed : C.blindLight, shade: 1.0 };
      }
      // Parked Truck (front cab facing south-southeast z > 13.85, cargo box z <= 13.85)
      if (y >= 0.36 && y < 2.2) {
        if (y < 0.54) return { col: C.tire, shade: 0.95 };
        if (z > 13.85 && y > 0.74 && y < 1.16 && Math.abs(ny) < 0.75) return { col: C.windowDark, shade: 0.96 };
        if (z > 13.85 && y < 1.38) return { col: C.carWhite, shade: 0.96 + 0.05 * ny };
        return { col: C.truckBlue, shade: 0.95 + 0.08 * ny };
      }
    }
    // 9d. Warning Sign "CHÚ Ý ĐIỂM MÙ XE TẢI" & Traffic Cones (X in [12.7, 15.3], Z in [11.1, 13.5])
    if (x >= 12.7 && x <= 15.3 && z >= 11.1 && z <= 13.5 && y >= 0.28) {
      if (y < 0.95 && x < 14.5 && z < 12.5) return { col: C.coneOrange, shade: 0.98 };
      if (y >= 0.92 && y <= 3.65 && z >= 11.8) {
        if (y < 1.40) return { col: C.metalDark, shade: 0.95 };
        const isEdge = y > 3.38 || y < 1.52 || x < 13.15 || x > 14.85;
        return { col: isEdge ? C.kioskRed : C.waitYellow, shade: 1.0 };
      }
    }
    // 9e. Construction Fence Perimeter (X in [3.3, 13.1], Z in [8.25, 12.65])
    const onFence =
      (Math.abs(z - 12.45) < 0.36 && x >= 3.3 && x <= 13.1) ||
      (Math.abs(z - 8.45) < 0.36 && x >= 3.3 && x <= 13.1) ||
      (Math.abs(x - 3.45) < 0.36 && z >= 8.3 && z <= 12.6) ||
      (Math.abs(x - 12.95) < 0.36 && z >= 8.3 && z <= 12.6);
    if (onFence && y > 0.28 && y < 2.05) {
      for (let bi = 0; bi < SITE_BEACONS.length; bi++) {
        if (Math.hypot(x - SITE_BEACONS[bi][0], z - SITE_BEACONS[bi][1]) < 0.35 && y > 1.72) {
          return { col: C.beaconOrange, shade: 1.05 };
        }
      }
      if (y < 0.48 || y > 1.48) return { col: C.fenceYellow, shade: 0.98 };
      return { col: C.fenceBlue, shade: 0.95 + 0.06 * ny };
    }
    // 9f. Inside Construction Site (X in [3.5, 12.8], Z in [8.5, 12.3])
    if (x >= 3.5 && x <= 12.8 && z >= 8.5 && z <= 12.3) {
      if (y < 0.36) return { col: C.dirt, shade: 0.94 + 0.08 * n2 };
      // Site Cabin
      if (x < 6.2 && z > 8.8 && z < 11.8 && y >= 0.36) {
        if (y > 1.52) return { col: C.fenceBlue, shade: 0.96 };
        if (y > 0.92 && y < 1.30 && Math.abs(nx) < 0.5 && Math.abs(ny) < 0.7) return { col: C.windowDark, shade: 0.96 };
        return { col: C.cabinWall, shade: 0.96 };
      }
      // Yellow Excavator (including boom extending to X <= 11.2)
      if (x >= 6.2 && x <= 11.2 && z >= 9.0 && z <= 11.8 && y >= 0.36) {
        if (y < 0.50 && x < 9.5) return { col: C.tire, shade: 0.95 };
        if (y > 1.05 && y < 1.46 && x >= 7.1 && x <= 8.2 && z >= 9.8 && z <= 11.0 && Math.abs(ny) < 0.7) {
          return { col: C.windowDark, shade: 0.96 };
        }
        if (x > 9.95 && y < 1.32 && y > 0.55) return { col: C.steelGray, shade: 0.95 };
        if (y > 0.95 || x < 9.5) return { col: C.excavYellow, shade: 0.96 + 0.08 * ny };
      }
      // Sand Pile & Concrete Pipes & Blue Container
      if (x >= 9.8 && x <= 12.7 && z >= 8.55 && z <= 10.35 && y >= 0.36) {
        if (x >= 11.25 && y > 0.48) return { col: C.truckBlue, shade: 0.96 };
        return { col: C.sand, shade: 0.92 + 0.1 * n3 };
      }
      if (x >= 8.8 && x <= 12.6 && z >= 10.35 && z <= 12.2 && y >= 0.36) {
        return { col: C.pipeGray, shade: 0.92 + 0.08 * ny };
      }
    }
  }

  // 10. NW Park (X < -5.8, Z < -1.6)
  if (x < -5.8 && z < -1.6) {
    if (x >= -15.6 && x <= -13.4 && z >= -4.1 && z <= -2.4 && y >= 0.28 && y < 1.05) {
      return { col: C.wood, shade: 0.95 };
    }
    if (x >= -16.2 && x <= -7.8 && z >= -4.9 && z <= -2.4 && y < 0.36) {
      return { col: C.grass, shade: 0.94 + 0.08 * n2 };
    }
  }

  // 11. NE School & Courtyard (X > -0.4, Z < -1.6)
  if (x > -0.4 && z < -1.6) {
    // 11a. School Building (Z in [-16.0, -13.0], X in [1.6, 13.75])
    if (z <= -13.0 && x >= 1.6 && x <= 13.75 && y > 0.28) {
      const isCenterWingRoof = x >= 6.0 && x <= 11.5 && z <= -14.7 && y > 1.95;
      const isSideWingRoof = y > 2.25 && (x < 6.0 || x > 11.5 || z <= -14.1);
      if (isCenterWingRoof || isSideWingRoof) {
        const ridgeWave = Math.sin(x * 16) * 0.04;
        return { col: ridgeWave > 0 ? C.schoolRoof : C.schoolRoofDark, shade: 0.94 + 0.1 * ny };
      }
      if (nz > 0.7 && ((y > 0.85 && y < 1.55) || (y > 1.78 && y < 2.20))) {
        const bay = Math.abs((x * 0.72) % 1 - 0.5);
        if (bay < 0.26) return { col: C.windowDark, shade: 0.96 };
      }
      return { col: C.schoolWall, shade: 0.95 + 0.06 * ny };
    }
    // 11b. Low decorative bushes in front of school perimeter wall
    if (z >= -7.65 && z <= -6.35 && x >= 1.8 && x <= 16.0 && y > 0.30 && y < 1.02) {
      const isPillar =
        x < 2.05 || (x > 5.15 && x < 6.45) || (x > 10.15 && x < 11.45) || x > 15.85;
      if (!isPillar) {
        return {
          col: mixColor(C.bushDark, C.bushMid, clamp(0.35 + ny * 0.55, 0, 1)),
          shade: 0.93 + 0.12 * ny,
        };
      }
    }
    // 11c. Perimeter Wall & CỔNG TRƯỜNG Arch (Z in [-8.8, -6.9], X in [1.0, 17.2])
    if (z >= -8.8 && z <= -6.9 && x >= 1.0 && y > 0.28) {
      // Pennants along top of side walls (above y > 2.95 outside center arch)
      if (y > 2.95 && (x < 5.3 || x > 11.3)) {
        const pi = Math.abs(Math.floor(x * 1.15)) % PENNANTS.length;
        return { col: PENNANTS[pi], shade: 1.0 };
      }
      // CỔNG TRƯỜNG blue lintel
      if (x >= 5.3 && x <= 11.3 && y >= 2.15 && y <= 3.68) {
        return { col: C.bannerBlue, shade: 0.98 };
      }
      // Iron gates in center opening
      if (x >= 6.45 && x <= 10.15 && y < 2.1) {
        return { col: C.metalDark, shade: 0.95 };
      }
      // Left blue banner
      if (x >= 1.9 && x <= 5.2 && y >= 0.65 && y <= 1.98 && z > -8.1) {
        const border = y > 1.84 || y < 0.78 || x < 2.1 || x > 5.0;
        return { col: border ? C.bannerRed : C.bannerBlue, shade: 0.98 };
      }
      // Right red banner
      if (x >= 11.4 && x <= 16.0 && y >= 0.65 && y <= 1.98 && z > -8.1) {
        const border = y > 1.84 || y < 0.78 || x < 11.6 || x > 15.8;
        return { col: border ? C.fenceYellow : C.bannerRed, shade: 0.98 };
      }
      return { col: y > 2.1 ? C.gateWallTrim : C.gateWall, shade: 0.95 + 0.06 * ny };
    }
    // 11d. Students in school courtyard (above floor y > 0.52)
    if (z < -8.6 && z > -13.1 && x >= 4.8 && x <= 12.5 && y > 0.52 && y < 1.85) {
      if (y > 1.25) return { col: C.skin, shade: 0.96 };
      if (y > 0.85) return { col: C.kioskWhite, shade: 0.98 };
      return { col: C.shirtBlue, shade: 0.95 };
    }
    // 11e. School Lawn Strips (behind gate wall Z in [-13.1, -8.5] outside center walkway X in [5.5, 10.8])
    if (z < -8.5 && z > -13.2 && (x < 5.5 || x > 10.8) && y < 0.42) {
      return { col: C.grass, shade: 0.94 + 0.08 * n2 };
    }
  }

  // 12. Fallback Sidewalk Pavers (clean stone pavers with subtle grout)
  const gx = Math.abs((((x % 0.9) + 0.9) % 0.9) - 0.45);
  const gz = Math.abs((((z % 0.9) + 0.9) % 0.9) - 0.45);
  if (gx > 0.425 || gz > 0.425) {
    return { col: C.paverGrout, shade: 0.98 };
  }
  const tileOdd = (Math.floor(x / 0.9) + Math.floor(z / 0.9)) & 1;
  return { col: tileOdd ? C.paverA : C.paverB, shade: 0.95 + 0.06 * ny };
}

// Extract raw Float32/Uint32 arrays for meshopt simplification
const origPositions = new Float32Array(count * 3);
const origNormals = new Float32Array(count * 3);
for (let i = 0; i < count * 3; i++) {
  origPositions[i] = origBin.readFloatLE(posOffset + i * 4);
  origNormals[i] = origBin.readFloatLE(normOffset + i * 4);
}
const origIndices = new Uint32Array(idxAcc.count);
for (let i = 0; i < idxAcc.count; i++) {
  origIndices[i] = idxAcc.componentType === 5125
    ? origBin.readUInt32LE(idxOffset + i * 4)
    : origBin.readUInt16LE(idxOffset + i * 2);
}

// Bake COLOR_0 first on original dense vertices so simplifyWithAttributes preserves color edges cleanly
const origColorsFloat = new Float32Array(count * 3);
const origColorsU8 = new Uint8Array(count * 3);
for (let i = 0; i < count; i++) {
  const vx = (origPositions[i * 3] - cx) * s;
  const vy = origPositions[i * 3 + 1] * s + posY;
  const vz = (origPositions[i * 3 + 2] - cz) * s;

  const nx = origNormals[i * 3];
  const ny = origNormals[i * 3 + 1];
  const nz = origNormals[i * 3 + 2];

  const { col, shade } = classifyVertex(vx, vy, vz, nx, ny, nz);
  const rLin = Math.min(1, Math.max(0, col[0] * shade));
  const gLin = Math.min(1, Math.max(0, col[1] * shade));
  const bLin = Math.min(1, Math.max(0, col[2] * shade));
  origColorsFloat[i * 3] = rLin;
  origColorsFloat[i * 3 + 1] = gLin;
  origColorsFloat[i * 3 + 2] = bLin;
  origColorsU8[i * 3] = Math.round(rLin * 255);
  origColorsU8[i * 3 + 1] = Math.round(gLin * 255);
  origColorsU8[i * 3 + 2] = Math.round(bLin * 255);
}

// Target ~580k triangles (~15 MB GLB, well below 32 MiB limit) while protecting color boundaries
const targetIndexCount = Math.min(origIndices.length, 580000 * 3);
const [simplifiedIndices, simplifyErr] = MeshoptSimplifier.simplifyWithAttributes(
  origIndices,
  origPositions,
  3,
  origColorsFloat,
  3,
  [4.0, 4.0, 4.0],
  null,
  targetIndexCount,
  0.03,
  ['LockBorder'],
);
const [remap, uniqueVerts] = MeshoptSimplifier.compactMesh(simplifiedIndices);

const newPositions = new Float32Array(uniqueVerts * 3);
const newNormals = new Float32Array(uniqueVerts * 3);
const colorBytesLen = uniqueVerts * 3;
const colorPad = (4 - (colorBytesLen % 4)) % 4;
const colorBuf = Buffer.alloc(colorBytesLen + colorPad);
const pMin = [Infinity, Infinity, Infinity];
const pMax = [-Infinity, -Infinity, -Infinity];

for (let i = 0; i < count; i++) {
  const dst = remap[i];
  if (dst === 0xffffffff) continue;
  const px = origPositions[i * 3];
  const py = origPositions[i * 3 + 1];
  const pz = origPositions[i * 3 + 2];
  newPositions[dst * 3] = px;
  newPositions[dst * 3 + 1] = py;
  newPositions[dst * 3 + 2] = pz;
  newNormals[dst * 3] = origNormals[i * 3];
  newNormals[dst * 3 + 1] = origNormals[i * 3 + 1];
  newNormals[dst * 3 + 2] = origNormals[i * 3 + 2];
  colorBuf[dst * 3] = origColorsU8[i * 3];
  colorBuf[dst * 3 + 1] = origColorsU8[i * 3 + 1];
  colorBuf[dst * 3 + 2] = origColorsU8[i * 3 + 2];
  if (px < pMin[0]) pMin[0] = px;
  if (py < pMin[1]) pMin[1] = py;
  if (pz < pMin[2]) pMin[2] = pz;
  if (px > pMax[0]) pMax[0] = px;
  if (py > pMax[1]) pMax[1] = py;
  if (pz > pMax[2]) pMax[2] = pz;
}

const posBuf = Buffer.from(newPositions.buffer, newPositions.byteOffset, newPositions.byteLength);
const normBuf = Buffer.from(newNormals.buffer, newNormals.byteOffset, newNormals.byteLength);
const idxBuf = Buffer.from(simplifiedIndices.buffer, simplifiedIndices.byteOffset, simplifiedIndices.byteLength);

const posOffsetOut = 0;
const normOffsetOut = posBuf.length;
const idxOffsetOut = normOffsetOut + normBuf.length;
const colOffsetOut = idxOffsetOut + idxBuf.length;
const totalBinLen = colOffsetOut + colorBuf.length;

gltf.bufferViews = [
  { buffer: 0, byteOffset: posOffsetOut, byteLength: posBuf.length, target: 34962 },
  { buffer: 0, byteOffset: normOffsetOut, byteLength: normBuf.length, target: 34962 },
  { buffer: 0, byteOffset: idxOffsetOut, byteLength: idxBuf.length, target: 34963 },
  { buffer: 0, byteOffset: colOffsetOut, byteLength: colorBytesLen, target: 34962 },
];

gltf.accessors = [
  { bufferView: 0, componentType: 5126, count: uniqueVerts, type: 'VEC3', min: pMin, max: pMax },
  { bufferView: 1, componentType: 5126, count: uniqueVerts, type: 'VEC3' },
  { bufferView: 2, componentType: 5125, count: simplifiedIndices.length, type: 'SCALAR' },
  { bufferView: 3, componentType: 5121, normalized: true, count: uniqueVerts, type: 'VEC3' },
];

prim.attributes = { POSITION: 0, NORMAL: 1, COLOR_0: 3 };
prim.indices = 2;
gltf.materials[0].pbrMetallicRoughness = {
  baseColorFactor: [1, 1, 1, 1],
  metallicFactor: 0.0,
  roughnessFactor: 0.82,
};
gltf.buffers[0].byteLength = totalBinLen;

let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
if (jsonPad > 0) {
  jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
}

const totalFileLen = 12 + 8 + jsonBuf.length + 8 + totalBinLen;
const outHeader = Buffer.alloc(12);
outHeader.write('glTF', 0, 4, 'ascii');
outHeader.writeUInt32LE(2, 4);
outHeader.writeUInt32LE(totalFileLen, 8);

const jsonChunkHdr = Buffer.alloc(8);
jsonChunkHdr.writeUInt32LE(jsonBuf.length, 0);
jsonChunkHdr.writeUInt32LE(0x4e4f534a, 4); // JSON

const binChunkHdr = Buffer.alloc(8);
binChunkHdr.writeUInt32LE(totalBinLen, 0);
binChunkHdr.writeUInt32LE(0x004e4942, 4); // BIN

const outBuf = Buffer.concat([
  outHeader,
  jsonChunkHdr,
  jsonBuf,
  binChunkHdr,
  posBuf,
  normBuf,
  idxBuf,
  colorBuf,
]);

fs.writeFileSync(GLB_PATH, outBuf);

if (fs.existsSync(META_PATH)) {
  const meta = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
  meta.size = outBuf.length;
  meta.updatedAt = Date.now();
  fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2));
}

console.log('Simplified & Baked COLOR_0 successfully:', {
  origVerts: count,
  uniqueVerts,
  origTris: origIndices.length / 3,
  newTris: simplifiedIndices.length / 3,
  simplifyErr,
  outBytes: outBuf.length,
  outMB: (outBuf.length / (1024 * 1024)).toFixed(2),
});
