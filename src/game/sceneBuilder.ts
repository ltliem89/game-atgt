import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CROSS, DRIVE, GATE_ZONE, MapId, ROAD, START_POS, TRUCK_HOME, WAIT_ZONE } from './types';
import {
  CircleObstacle,
  CyclistEntity,
  MovingVehicle,
  ObstacleBox,
  SharedSceneHelpers,
  WalkerEntity,
  WorldMapBundle,
} from './sceneTypes';
import { createMap2Bundle } from './map2Builder';

export type {
  ObstacleBox,
  CircleObstacle,
  MovingVehicle,
  WalkerEntity,
  CyclistEntity,
} from './sceneTypes';

export interface WorldScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  activeMapId: MapId;
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  skyTexDay: THREE.CanvasTexture;
  skyTexRain: THREE.CanvasTexture;
  skyTexMap2: THREE.CanvasTexture;
  sunGlow: THREE.Sprite;
  motes: THREE.Points;
  moteGeo: THREE.BufferGeometry;
  moteBase: Float32Array;
  moteCount: number;
  clouds: Array<{ g: THREE.Group; speed: number }>;
  birds: Array<{ g: THREE.Group; w1: THREE.Mesh; w2: THREE.Mesh; ph: number }>;
  treeTops: THREE.Object3D[];
  flag: THREE.Mesh;
  flagBase: Float32Array;
  excavator: {
    cab: THREE.Group | null;
    arm1: THREE.Group | null;
    arm2: THREE.Group | null;
  };
  workers: Array<{ g: THREE.Group; arm: THREE.Mesh; wave: boolean }>;
  teacher: { g: THREE.Group; paddle: THREE.Group };
  walkers: WalkerEntity[];
  cyclists: CyclistEntity[];
  player: THREE.Group;
  playerLimbs: {
    legL: THREE.Group;
    legR: THREE.Group;
    armL: THREE.Group;
    armR: THREE.Group;
    headG: THREE.Group;
  };
  dustGeo: THREE.BufferGeometry;
  dustPos: Float32Array;
  truck: THREE.Group;
  truckData: {
    wheels: THREE.Object3D[];
    lampMat: THREE.MeshStandardMaterial;
    blindMat: THREE.MeshBasicMaterial;
    blindMat2: THREE.MeshBasicMaterial;
    blindEdge: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  };
  beaconMat: THREE.MeshStandardMaterial;
  beaconLight: THREE.PointLight;
  warnSign: THREE.Mesh;
  warnSignMainMat: THREE.MeshStandardMaterial;
  warnSignAltMat: THREE.MeshStandardMaterial;
  pedLight: {
    t: number;
    phase: 'green' | 'red';
    greenMat: THREE.MeshStandardMaterial;
    redMat: THREE.MeshStandardMaterial;
  };
  waitMat: THREE.MeshStandardMaterial;
  crossRing: THREE.Mesh;
  goalRing: THREE.Mesh;
  goalStar: THREE.Mesh;
  sparks: THREE.Points;
  guideGroup: THREE.Group;
  guideDots: THREE.Mesh[];
  guideArrow: THREE.Group;
  puddles: THREE.Mesh[];
  puddleRings: THREE.Mesh[];
  ripples: THREE.Mesh[];
  rain: THREE.Points;
  rainGeo: THREE.BufferGeometry;
  rainCount: number;
  obstacles: ObstacleBox[];
  staticCircles: CircleObstacle[];
  cars: MovingVehicle[];
  bikes: MovingVehicle[];
  spawnCars: (count: number, jam: boolean) => void;
  spawnBikes: (count: number, jam: boolean, level: number) => void;
  setActiveMap: (mapId: MapId) => void;
  loadMap2Glb: (file: File) => Promise<void>;
  loadMap2GlbBuffer: (buffer: ArrayBuffer) => Promise<void>;
  setMap2VisualMode: (useCustomGlb: boolean) => void;
  clearMap2Glb: () => void;
  hasCustomMap2Glb: () => boolean;
  dispose: () => void;
}

export function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const rStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|softpipe|software/i.test(rStr)) return true;
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    if (/swiftshader|llvmpipe|softpipe/i.test(baseRenderer)) return true;
  } catch {
    // ignore
  }
  return false;
}

function makeSkyTexture(top: string, mid: string, bottom: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const g2 = c.getContext('2d')!;
  const gr = g2.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top);
  gr.addColorStop(0.55, mid);
  gr.addColorStop(1, bottom);
  g2.fillStyle = gr;
  g2.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSoftDotTexture(inner: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g2 = c.getContext('2d')!;
  const gr = g2.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g2.fillStyle = gr;
  g2.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeStoneTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g2 = c.getContext('2d')!;
  g2.fillStyle = '#f0e4c4';
  g2.fillRect(0, 0, 256, 256);
  for (let v = 0; v < 15; v++) {
    g2.strokeStyle = `rgba(178,158,118,${0.1 + Math.random() * 0.14})`;
    g2.lineWidth = 1.5 + Math.random() * 2.5;
    g2.beginPath();
    const vy = Math.random() * 256;
    g2.moveTo(-10, vy);
    g2.bezierCurveTo(
      70,
      vy + (Math.random() * 36 - 18),
      180,
      vy + (Math.random() * 36 - 18),
      266,
      vy + (Math.random() * 24 - 12),
    );
    g2.stroke();
  }
  for (let sp = 0; sp < 500; sp++) {
    g2.fillStyle = Math.random() < 0.5 ? 'rgba(160,140,100,0.13)' : 'rgba(255,252,240,0.16)';
    g2.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function noiseTexture(
  base: string,
  flecks: Array<[string, number, number, number]>,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  extra?: (g: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  flecks.forEach((f) => {
    g.fillStyle = f[0];
    for (let i = 0; i < f[1]; i++) {
      const s = f[2] + Math.random() * f[3];
      g.globalAlpha = 0.22 + Math.random() * 0.4;
      g.fillRect(Math.random() * 256, Math.random() * 256, s, s * (0.5 + Math.random()));
    }
  });
  g.globalAlpha = 1;
  if (extra) extra(g);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function textTexture(
  lines: Array<{ text: string; size?: number }>,
  opts: { bg?: string; border?: string; fg?: string } = {},
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = opts.bg || '#1463a8';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = opts.border || '#ffffff';
  g.lineWidth = 14;
  g.strokeRect(10, 10, 492, 236);
  g.fillStyle = opts.fg || '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const n = lines.length;
  lines.forEach((ln, i) => {
    g.font = `700 ${ln.size || 64}px Fredoka, Nunito, sans-serif`;
    g.fillText(ln.text, 256, (256 * (i + 1)) / (n + 1) + 4);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWorldScene(container: HTMLElement): WorldScene {
  const scene = new THREE.Scene();

  // Probe renderer options & software WebGL detection
  const testCanvas = document.createElement('canvas');
  const probeRenderer = new THREE.WebGLRenderer({ canvas: testCanvas, antialias: false });
  const isSoftwareGl = detectSoftwareWebGL(probeRenderer);
  probeRenderer.dispose();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
  });
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  container.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(
    50,
    Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
    0.1,
    300,
  );

  // Environment IBL (RoomEnvironment + PMREM) kept populated on all devices
  let envRT: THREE.WebGLRenderTarget | null = null;
  window.setTimeout(() => {
    try {
      const pmremGen = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      envRT = pmremGen.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.55;
      envScene.dispose();
      pmremGen.dispose();
    } catch {
      // ignore if context already lost
    }
  }, 120);

  const skyTexDay = makeSkyTexture('#3f9be0', '#87ceeb', '#fff3d6');
  const skyTexRain = makeSkyTexture('#4d647c', '#7d99b5', '#c3d2de');
  const skyTexMap2 = makeSkyTexture('#cce4f7', '#e9f2fa', '#f6f8fb');
  const softDotTex = makeSoftDotTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');

  scene.background = skyTexDay;
  scene.fog = new THREE.Fog(0xafe3ff, 34, 85);

  const hemi = new THREE.HemisphereLight(0xd6ecff, 0x7fae62, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe0ae, 1.35);
  sun.position.set(-14, 26, 10);
  sun.castShadow = !isSoftwareGl;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -26;
  sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 26;
  sun.shadow.camera.bottom = -26;
  sun.shadow.camera.far = 70;
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xbfe0ff, 0.3);
  fill.position.set(16, 12, -14);
  scene.add(fill);

  const mat = (color: number, rough = 0.85, metal = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xa9d6f5,
    roughness: 0.06,
    metalness: 0.85,
    envMapIntensity: 1.6,
  });

  const tileMats = [0xb44a2e, 0xc85a38, 0xa83e24, 0xcf6a35].map(
    (c, i) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: i % 2 ? 0.42 : 0.28,
        metalness: 0.05,
        envMapIntensity: 1.1,
      }),
  );

  const stoneTex = makeStoneTexture();

  const grassMat = new THREE.MeshStandardMaterial({
    map: noiseTexture(
      '#77b255',
      [
        ['#5d9c42', 900, 2, 4],
        ['#8cc168', 700, 2, 5],
        ['#6aa84f', 500, 3, 6],
      ],
      24,
      16,
      maxAniso,
      (g) => {
        for (let b = 0; b < 9; b++) {
          g.fillStyle = b % 2 ? 'rgba(70,130,52,0.13)' : 'rgba(160,210,110,0.12)';
          g.beginPath();
          g.ellipse(
            Math.random() * 256,
            Math.random() * 256,
            26 + Math.random() * 46,
            16 + Math.random() * 30,
            Math.random() * 3,
            0,
            Math.PI * 2,
          );
          g.fill();
        }
      },
    ),
    roughness: 1,
  });

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: noiseTexture(
      '#3d4450',
      [
        ['#4a5260', 500, 1, 3],
        ['#333a44', 500, 1, 3],
        ['#5a6270', 200, 1, 2],
      ],
      16,
      2,
      maxAniso,
      (g) => {
        for (let p = 0; p < 4; p++) {
          g.fillStyle = 'rgba(18,20,26,0.20)';
          g.fillRect(
            Math.random() * 190,
            Math.random() * 190,
            40 + Math.random() * 55,
            30 + Math.random() * 45,
          );
        }
        g.fillStyle = 'rgba(22,25,31,0.16)';
        g.fillRect(0, 52, 256, 26);
        g.fillRect(0, 178, 256, 26);
        g.strokeStyle = 'rgba(16,18,22,0.55)';
        g.lineWidth = 1.4;
        for (let ck = 0; ck < 5; ck++) {
          g.beginPath();
          let cx0 = Math.random() * 256;
          let cy0 = Math.random() * 256;
          g.moveTo(cx0, cy0);
          for (let cs = 0; cs < 4; cs++) {
            cx0 += Math.random() * 34 - 17;
            cy0 += Math.random() * 22 - 4;
            g.lineTo(cx0, cy0);
          }
          g.stroke();
        }
      },
    ),
    roughness: 0.95,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    map: noiseTexture(
      '#cfc8b6',
      [
        ['#bfb7a4', 600, 2, 4],
        ['#ddd6c4', 400, 2, 4],
      ],
      8,
      4,
      maxAniso,
      (g) => {
        g.strokeStyle = 'rgba(96,90,74,0.6)';
        g.lineWidth = 3;
        for (let gx = 0; gx <= 256; gx += 64) {
          g.beginPath();
          g.moveTo(gx, 0);
          g.lineTo(gx, 256);
          g.stroke();
        }
        for (let gy = 0; gy <= 256; gy += 64) {
          g.beginPath();
          g.moveTo(0, gy);
          g.lineTo(256, gy);
          g.stroke();
        }
        g.strokeStyle = 'rgba(255,252,240,0.35)';
        g.lineWidth = 1;
        for (let hx2 = 3; hx2 <= 256; hx2 += 64) {
          g.beginPath();
          g.moveTo(hx2, 0);
          g.lineTo(hx2, 256);
          g.stroke();
        }
        for (let hy2 = 3; hy2 <= 256; hy2 += 64) {
          g.beginPath();
          g.moveTo(0, hy2);
          g.lineTo(256, hy2);
          g.stroke();
        }
      },
    ),
    roughness: 0.9,
  });

  const dirtMat = new THREE.MeshStandardMaterial({
    map: noiseTexture(
      '#a9825a',
      [
        ['#8a6844', 500, 2, 5],
        ['#d9b878', 350, 2, 4],
      ],
      4,
      2,
      maxAniso,
    ),
    roughness: 1,
  });

  const map1Group = new THREE.Group();
  scene.add(map1Group);

  function box(
    w: number,
    h: number,
    d: number,
    material: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    parent: THREE.Object3D = map1Group,
    castShadow = true,
  ): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function cyl(
    rt: number,
    rb: number,
    h: number,
    material: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    parent: THREE.Object3D = map1Group,
    seg = 20,
    castShadow = true,
  ): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function flat(
    w: number,
    d: number,
    material: THREE.Material,
    x: number,
    z: number,
    y = 0.02,
    parent: THREE.Object3D = map1Group,
  ): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function sign(
    lines: Array<{ text: string; size?: number }>,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    opts: { bg?: string; border?: string; fg?: string } = {},
    parent: THREE.Object3D = map1Group,
  ): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: textTexture(lines, opts), roughness: 0.6 }),
    );
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  /* ----- Bầu trời: mây 3D phồng + quầng nắng + hạt bụi + chim bay ----- */
  const clouds: Array<{ g: THREE.Group; speed: number }> = [];
  const cloudTopMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    transparent: true,
    opacity: 0.96,
  });
  const cloudShadeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e6f2,
    roughness: 1,
    transparent: true,
    opacity: 0.92,
  });

  function makeCloud(x: number, y: number, z: number, s: number): void {
    const g = new THREE.Group();
    const puffs: Array<[number, number, number, number, number]> = [
      [0, 0.1, 0, 1.5, 0],
      [1.35, -0.05, 0.25, 1.05, 0],
      [-1.3, 0, -0.15, 1.12, 0],
      [0.45, 0.5, -0.3, 0.92, 0],
      [-0.55, 0.42, 0.3, 0.8, 0],
      [2.15, -0.28, 0.05, 0.72, 1],
      [-2.05, -0.25, 0.1, 0.78, 1],
      [0.1, -0.42, 0.35, 1.15, 1],
      [0.95, 0.28, -0.45, 0.66, 0],
    ];
    puffs.forEach((p) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(p[3], 14, 10), p[4] ? cloudShadeMat : cloudTopMat);
      b.position.set(p[0], p[1], p[2]);
      b.scale.y = 0.58;
      g.add(b);
    });
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    scene.add(g);
    clouds.push({ g, speed: 0.25 + Math.random() * 0.35 });
  }
  makeCloud(-18, 15, -14, 1.6);
  makeCloud(6, 17, -20, 2.1);
  makeCloud(20, 14, -8, 1.3);
  makeCloud(-6, 18, 6, 1.8);
  makeCloud(14, 16, 14, 1.4);
  makeCloud(-24, 16, 10, 1.2);
  makeCloud(-2, 19, -26, 2.4);
  makeCloud(26, 18, 18, 1.7);

  const sunGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeSoftDotTexture('rgba(255,244,200,1)', 'rgba(255,190,80,0)'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sunGlow.position.set(-32, 31, -58);
  sunGlow.scale.set(46, 46, 1);
  scene.add(sunGlow);

  const moteCount = 130;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  const moteBase = new Float32Array(moteCount * 3);
  for (let moi = 0; moi < moteCount; moi++) {
    moteBase[moi * 3] = -20 + Math.random() * 40;
    moteBase[moi * 3 + 1] = 0.4 + Math.random() * 5.5;
    moteBase[moi * 3 + 2] = -6 + Math.random() * 20;
  }
  motePos.set(moteBase);
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      size: 0.17,
      map: softDotTex,
      transparent: true,
      opacity: 0.5,
      color: 0xffe9a8,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  );
  scene.add(motes);

  const birds: Array<{ g: THREE.Group; w1: THREE.Mesh; w2: THREE.Mesh; ph: number }> = [];
  for (let bi = 0; bi < 5; bi++) {
    const bg = new THREE.Group();
    const bm = mat(0x33415c, 0.8);
    const w1 = box(0.55, 0.05, 0.16, bm, -0.28, 0, 0, bg, false);
    const w2 = box(0.55, 0.05, 0.16, bm, 0.28, 0, 0, bg, false);
    bg.position.set(-26 + bi * 4, 11 + (bi % 3), -6 + bi * 2);
    scene.add(bg);
    birds.push({ g: bg, w1, w2, ph: bi * 1.3 });
  }

  /* ----- Mặt đất, đường, vỉa hè (đưa cỏ vào map1Group để không tràn sang Màn 2) ----- */
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(110, 70), grassMat);
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.02, 4);
  grass.receiveShadow = true;
  map1Group.add(grass);

  box(64, 0.12, ROAD.z2 - ROAD.z1, asphaltMat, 0, 0.0, (ROAD.z1 + ROAD.z2) / 2, map1Group, false);
  const roadLineMat = mat(0xf7f7f7, 0.7);
  const centerYellowMat = mat(0xf4b400, 0.65);
  for (let lx = -30; lx <= 30; lx += 4) {
    if (lx > CROSS.x1 - 2.2 && lx < CROSS.x2 + 1.2) continue;
    flat(3.6, 0.12, centerYellowMat, lx, 4.71, 0.075);
    flat(3.6, 0.12, centerYellowMat, lx, 4.89, 0.075);
    flat(1.5, 0.14, roadLineMat, lx, 3.05, 0.075);
    flat(1.5, 0.14, roadLineMat, lx, 6.55, 0.075);
  }
  flat(0.35, 2.6, roadLineMat, CROSS.x1 - 1.1, 3.3, 0.075);
  flat(0.35, 2.6, roadLineMat, CROSS.x2 + 1.1, 6.3, 0.075);
  const zebraMat = mat(0xffffff, 0.65);
  for (let cz = ROAD.z1 + 0.55; cz < ROAD.z2 - 0.2; cz += 1.05) {
    flat(CROSS.x2 - CROSS.x1 - 0.3, 0.62, zebraMat, CROSS.cx, cz, 0.08);
  }

  box(64, 0.22, 4.7, concreteMat, 0, 0.05, 10.15, map1Group, false);
  box(64, 0.22, 5.0, concreteMat, 0, 0.05, -0.7, map1Group, false);
  const tileJointMat = mat(0xa7aeb5, 0.95);
  for (let tx = -15; tx <= 15; tx += 2.5) {
    flat(0.07, 4.4, tileJointMat, tx, 10.15, 0.18);
    flat(0.07, 4.7, tileJointMat, tx, -0.7, 0.18);
  }
  flat(17.4, 1.7, mat(0x57b368, 0.8), 3.3, 10.4, 0.18);
  flat(2.6, 1.7, mat(0x57b368, 0.8), CROSS.cx, 8.9, 0.18);
  flat(16.4, 2.35, mat(0x8fd0ff, 0.8), 2.2, 0.625, 0.18);
  flat(DRIVE.x2 - DRIVE.x1, 5.6, mat(0x9a938a, 0.95), DRIVE.cx, -0.4, 0.17);

  const waitMat = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    roughness: 0.7,
    transparent: true,
    opacity: 0.9,
  });
  flat(
    WAIT_ZONE.x2 - WAIT_ZONE.x1,
    WAIT_ZONE.z2 - WAIT_ZONE.z1,
    waitMat,
    (WAIT_ZONE.x1 + WAIT_ZONE.x2) / 2,
    (WAIT_ZONE.z1 + WAIT_ZONE.z2) / 2,
    0.2,
  );
  sign([{ text: 'Ô CHỜ AN TOÀN', size: 56 }], 2.2, 0.8, 1.2, 0.75, -0.35, { bg: '#e0a800' });
  cyl(0.045, 0.045, 0.75, mat(0x555555, 0.6), 0.3, 0.37, -0.35, map1Group, 8);
  cyl(0.045, 0.045, 0.75, mat(0x555555, 0.6), 2.1, 0.37, -0.35, map1Group, 8);

  /* Vũng nước mưa */
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x5b84ad,
    roughness: 0.05,
    metalness: 0.9,
    transparent: true,
    opacity: 0.85,
  });
  const puddles: THREE.Mesh[] = [];
  const puddleRings: THREE.Mesh[] = [];
  const ripples: THREE.Mesh[] = [];
  [
    [-2, 9.6],
    [7.5, 10.8],
    [-9, 0.6],
    [12, 1.1],
  ].forEach((p) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.9, 22), puddleMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(p[0], 0.19, p[1]);
    m.visible = false;
    map1Group.add(m);
    puddles.push(m);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.05, 26),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(p[0], 0.195, p[1]);
    ring.visible = false;
    map1Group.add(ring);
    puddleRings.push(ring);

    const rp = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.3, 18),
      new THREE.MeshBasicMaterial({
        color: 0xd6ecff,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      }),
    );
    rp.rotation.x = -Math.PI / 2;
    rp.position.set(p[0], 0.21, p[1]);
    rp.visible = false;
    map1Group.add(rp);
    ripples.push(rp);
  });

  /* Hoa ven vỉa hè & bụi cỏ 3D */
  const flowerColors = [0xef476f, 0xffd166, 0xffffff, 0x9b5de5, 0xff8fab];
  const petalGeo = new THREE.SphereGeometry(0.085, 8, 6);
  const petalMats = flowerColors.map((c) => mat(c, 0.55));
  const centerMat = mat(0xffb703, 0.5);
  const leafSmallMat = mat(0x3e8e4f, 0.9);
  function makeFlower(x: number, z: number, ci: number, s = 1): THREE.Group {
    const g = new THREE.Group();
    cyl(0.02, 0.02, 0.3, leafSmallMat, 0, 0.15, 0, g, 6, false);
    const lf = new THREE.Mesh(petalGeo, leafSmallMat);
    lf.scale.set(1.3, 0.35, 0.6);
    lf.position.set(0.09, 0.16, 0);
    lf.rotation.z = 0.5;
    g.add(lf);
    for (let pt = 0; pt < 5; pt++) {
      const pa = (pt / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, petalMats[ci % petalMats.length]);
      petal.scale.set(1.15, 0.38, 0.7);
      petal.position.set(Math.cos(pa) * 0.105, 0.32, Math.sin(pa) * 0.105);
      petal.rotation.y = -pa;
      petal.rotation.z = Math.cos(pa) * 0.45;
      petal.rotation.x = -Math.sin(pa) * 0.45;
      g.add(petal);
    }
    const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), centerMat);
    ctr.position.y = 0.35;
    ctr.scale.y = 0.6;
    g.add(ctr);
    g.position.set(x, 0.14, z);
    g.scale.setScalar(s);
    map1Group.add(g);
    return g;
  }
  for (let fi = 0; fi < 26; fi++) {
    const fx = -15 + fi * 1.25 + (fi % 2) * 0.4;
    const fz = fi % 2 ? 12.15 : -3.05;
    if (fx > 1 && fx < 9.5 && fz < 0) continue;
    makeFlower(fx, fz, fi, 0.95 + (fi % 3) * 0.12);
  }

  {
    const tuftGeo = new THREE.ConeGeometry(0.1, 0.4, 5);
    tuftGeo.translate(0, 0.2, 0);
    const zones = [
      { x1: -15.5, x2: 16, z1: 12.62, z2: 14.3 },
      { x1: -16, x2: 0.4, z1: -5.6, z2: -3.5 },
    ];
    [mat(0x4da75e, 1), mat(0x6abe30, 1)].forEach((tm, tmi) => {
      const inst = new THREE.InstancedMesh(tuftGeo, tm, 75);
      const dummy = new THREE.Object3D();
      for (let ti = 0; ti < 75; ti++) {
        const zn = zones[(ti + tmi) % zones.length];
        dummy.position.set(
          zn.x1 + Math.random() * (zn.x2 - zn.x1),
          0.02,
          zn.z1 + Math.random() * (zn.z2 - zn.z1),
        );
        dummy.rotation.set(
          (Math.random() - 0.5) * 0.35,
          Math.random() * 3.14,
          (Math.random() - 0.5) * 0.35,
        );
        const ts = 0.7 + Math.random() * 0.8;
        dummy.scale.set(ts, ts * (0.8 + Math.random() * 0.5), ts);
        dummy.updateMatrix();
        inst.setMatrixAt(ti, dummy.matrix);
      }
      inst.receiveShadow = true;
      map1Group.add(inst);
    });
  }

  // Bồn hoa điểm xuất phát
  box(2.0, 0.35, 0.8, mat(0xa8482f, 0.95), 12, 0.33, 11);
  for (let bf = 0; bf < 5; bf++) {
    const bfG = makeFlower(11.3 + bf * 0.35, 11 + (bf % 2 ? 0.14 : -0.14), bf, 1.05);
    bfG.position.y = 0.5;
  }

  /* Dãy phố Việt Nam phía Nam (xoay 180 độ để mặt tiền hướng ra đường -Z) */
  const vnFlagTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 84;
    const g = c.getContext('2d')!;
    g.fillStyle = '#da251d';
    g.fillRect(0, 0, 128, 84);
    g.fillStyle = '#ffdf00';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? 22 : 9;
      const px = 64 + Math.cos(a) * r;
      const py = 42 + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  function addStreetSignFacingRoad(
    lines: Array<{ text: string; size?: number }>,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    opts: { bg?: string; border?: string; fg?: string },
    parent: THREE.Object3D = map1Group,
  ): void {
    const mFront = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: textTexture(lines, opts), roughness: 0.6 }),
    );
    mFront.position.set(x, y, z);
    mFront.rotation.y = Math.PI; // hướng mặt chữ ra đường (-Z)
    mFront.castShadow = true;
    parent.add(mFront);
  }

  function buildTownhouse(cfg: {
    x: number;
    w?: number;
    wall: number;
    roof: number;
    awning?: number;
    label?: string;
    labelBg?: string;
    isGrocery?: boolean;
    hasFlag?: boolean;
  }): void {
    const w = cfg.w ?? 3.6;
    const d = 2.8;
    const g = new THREE.Group();
    // Mặt tiền cục bộ dựng theo +Z, sau đó xoay cả nhà 180 độ (Math.PI) để quay mặt tiền ra đường (-Z)
    g.position.set(cfg.x, 0.12, 15.45);
    g.rotation.y = Math.PI;
    map1Group.add(g);

    // Thân nhà 2 tầng (tỉ lệ gọn để không che góc nhìn camera từ trên xuống)
    box(w, 3.35, d, mat(cfg.wall, 0.88), 0, 1.675, 0, g);
    // Mái tôn nghiêng về mặt trước
    const roofMesh = box(w + 0.25, 0.16, d + 0.52, mat(cfg.roof, 0.65), 0, 3.58, 0.1, g);
    roofMesh.rotation.x = 0.18;
    // Tam giác đầu hồi
    box(w - 0.1, 0.32, d - 0.1, mat(cfg.wall, 0.9), 0, 3.38, 0, g, false);

    // Tầng 1: cửa mặt tiền
    if (cfg.isGrocery) {
      // Quầy tạp hóa mở + kệ hàng sặc sỡ bên trong
      box(w - 0.5, 1.55, 0.14, mat(0x2a2d34, 0.8), 0, 0.8, d / 2 - 0.04, g, false);
      const shelfColors = [0xffb703, 0xef476f, 0x06d6a0, 0x118ab2, 0xf77f00];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 5; col++) {
          box(
            0.42,
            0.28,
            0.12,
            mat(shelfColors[(row + col) % shelfColors.length], 0.6),
            -1.15 + col * 0.58,
            0.42 + row * 0.42,
            d / 2 + 0.04,
            g,
            false,
          );
        }
      }
      // Mái tôn hiên xanh phía trước quán tạp hóa
      const gRoof = box(w + 0.3, 0.11, 1.3, mat(cfg.roof, 0.6), 0, 2.02, d / 2 + 0.52, g);
      gRoof.rotation.x = 0.16;
    } else {
      // Cửa sắt / cửa gỗ + cửa sổ
      box(1.1, 1.72, 0.08, mat(0x5c6773, 0.6, 0.3), -w * 0.18, 0.87, d / 2 + 0.02, g, false);
      box(0.85, 0.95, 0.08, glassMat, w * 0.24, 1.12, d / 2 + 0.02, g, false);
      box(0.95, 0.08, 0.14, mat(0xffffff, 0.6), w * 0.24, 1.62, d / 2 + 0.05, g, false);
      if (cfg.awning) {
        const awn = box(w - 0.2, 0.08, 0.85, mat(cfg.awning, 0.65), 0, 1.85, d / 2 + 0.38, g);
        awn.rotation.x = 0.22;
      }
    }

    // Tầng 2: cửa sổ, ban công & chậu hoa
    box(1.05, 0.95, 0.08, glassMat, -w * 0.2, 2.62, d / 2 + 0.02, g, false);
    box(0.9, 0.88, 0.08, glassMat, w * 0.22, 2.62, d / 2 + 0.02, g, false);
    box(w * 0.65, 0.09, 0.5, mat(0xe5e7eb, 0.8), -w * 0.05, 2.02, d / 2 + 0.24, g, false);
    box(w * 0.65, 0.42, 0.05, mat(0x4b5563, 0.5, 0.4), -w * 0.05, 2.25, d / 2 + 0.48, g, false);
    // Chậu cây ban công + trước cửa
    [-0.55, 0.25].forEach((px, pi) => {
      box(0.28, 0.18, 0.22, mat(0xa8482f, 0.9), px, 2.15, d / 2 + 0.3, g, false);
      const bush = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 6),
        mat(pi % 2 ? 0x2e7d43 : 0x43a854, 0.9),
      );
      bush.position.set(px, 2.3, d / 2 + 0.3);
      g.add(bush);
    });
    [-w * 0.36, w * 0.36].forEach((px) => {
      box(0.32, 0.3, 0.32, mat(0xb55d3b, 0.9), px, 0.15, d / 2 + 0.26, g, false);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mat(0x3e8e4f, 0.9));
      b.position.set(px, 0.42, d / 2 + 0.26);
      g.add(b);
    });

    if (cfg.hasFlag) {
      const pole = cyl(0.025, 0.025, 0.85, mat(0xd1d5db, 0.4, 0.5), -w * 0.35, 2.35, d / 2 + 0.35, g, 8, false);
      pole.rotation.x = 0.45;
      const fl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.58, 0.38),
        new THREE.MeshStandardMaterial({ map: vnFlagTex, side: THREE.DoubleSide, roughness: 0.7 }),
      );
      fl.position.set(-w * 0.35, 2.52, d / 2 + 0.64);
      fl.rotation.y = Math.PI / 2;
      g.add(fl);
    }

    if (cfg.label) {
      const signM = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.35, 0.68),
        new THREE.MeshStandardMaterial({
          map: textTexture([{ text: cfg.label, size: 70 }], {
            bg: cfg.labelBg ?? '#1b7f4b',
            fg: '#ffffff',
            border: '#ffffff',
          }),
          roughness: 0.55,
        }),
      );
      signM.position.set(0, 2.08, d / 2 + 1.12);
      g.add(signM);
    }
  }

  // Dãy nhà phố theo đúng ảnh Màn 2, quay mặt tiền ra lòng đường (-Z)
  buildTownhouse({ x: -14.8, w: 3.4, wall: 0xf5efe2, roof: 0x2b7a9e, awning: 0x3a8fb7, hasFlag: true });
  buildTownhouse({ x: -4.4, w: 3.6, wall: 0xfaebd7, roof: 0x2a8c62, awning: 0x3ca374 });
  buildTownhouse({ x: -0.6, w: 3.6, wall: 0xfff3e0, roof: 0xc84b31 });
  buildTownhouse({
    x: 3.6,
    w: 4.4,
    wall: 0xe6f4ea,
    roof: 0x1e8449,
    isGrocery: true,
    label: 'TẠP HÓA',
    labelBg: '#198754',
    hasFlag: true,
  });
  buildTownhouse({ x: 8.2, w: 3.6, wall: 0xf0f4f8, roof: 0x2b7a9e, awning: 0x3898c8 });
  buildTownhouse({ x: 12.2, w: 3.6, wall: 0xfaedcd, roof: 0xc84b31 });

  // Vài chiếc xe máy dựng gọn sát thềm quán Tạp hóa (quay đầu hướng ra đường)
  [2.5, 4.7].forEach((mx, mi) => {
    const parkedBike = new THREE.Group();
    parkedBike.position.set(mx, 0.12, 13.05);
    parkedBike.rotation.y = Math.PI + (mi === 0 ? 0.15 : -0.15);
    map1Group.add(parkedBike);
    const wm = mat(0x222222, 0.9);
    [-0.42, 0.42].forEach((wz) => {
      const wh = cyl(0.22, 0.22, 0.06, wm, 0, 0.22, wz, parkedBike, 10);
      wh.rotation.z = Math.PI / 2;
    });
    box(0.2, 0.26, 0.95, mat(mi === 0 ? 0xc1121f : 0x1d4e89, 0.4, 0.2), 0, 0.45, 0, parkedBike);
    box(0.32, 0.06, 0.06, mat(0x444444, 0.6), 0, 0.72, 0.46, parkedBike, false);
  });

  // Xe đẩy Bánh mì - Trà tắc (quay mặt ra đường -Z, sát vỉa hè phía Nam)
  {
    const cart = new THREE.Group();
    cart.position.set(-8.2, 0.12, 13.15);
    cart.rotation.y = Math.PI;
    map1Group.add(cart);
    box(1.5, 0.9, 0.72, mat(0xd99b52, 0.75), 0, 0.55, 0, cart);
    box(1.4, 0.45, 0.64, glassMat, 0, 1.2, 0, cart, false);
    box(1.65, 0.1, 0.95, mat(0xc84b31, 0.7), 0, 1.85, 0.06, cart);
    box(1.65, 0.12, 0.2, mat(0xffffff, 0.7), 0, 1.84, 0.48, cart, false);
    cyl(0.03, 0.03, 0.9, mat(0x555555, 0.5), -0.7, 1.4, 0.3, cart, 8, false);
    cyl(0.03, 0.03, 0.9, mat(0x555555, 0.5), 0.7, 1.4, 0.3, cart, 8, false);
    const bmSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.48),
      new THREE.MeshStandardMaterial({
        map: textTexture([{ text: 'BÁNH MÌ', size: 68 }], { bg: '#f4a259', fg: '#2b1b12' }),
        roughness: 0.6,
      }),
    );
    bmSign.position.set(0, 0.58, 0.38);
    cart.add(bmSign);
    // Bàn ghế nhựa nhỏ bên cạnh
    box(0.55, 0.42, 0.55, mat(0x118ab2, 0.6), 1.2, 0.21, 0.1, cart);
    box(0.28, 0.28, 0.28, mat(0xef476f, 0.6), 1.2, 0.14, 0.62, cart);
    box(0.28, 0.28, 0.28, mat(0x118ab2, 0.6), 1.7, 0.14, 0.1, cart);
  }

  // Trạm dừng xe buýt (sát mép vỉa hè ngoài, quay mặt ra đường -Z)
  const busStop = new THREE.Group();
  map1Group.add(busStop);
  busStop.position.set(-11.8, 0.12, 12.1);
  busStop.rotation.y = Math.PI;
  cyl(0.05, 0.05, 2.2, mat(0x555f6b, 0.5, 0.4), -1.1, 1.1, -0.35, busStop, 8);
  cyl(0.05, 0.05, 2.2, mat(0x555f6b, 0.5, 0.4), 1.1, 1.1, -0.35, busStop, 8);
  box(2.7, 0.1, 1.15, mat(0x1463a8, 0.55), 0, 2.25, 0, busStop);
  box(2.3, 1.5, 0.06, glassMat, 0, 1.25, -0.35, busStop, false);
  box(2.0, 0.08, 0.42, mat(0xd99b52, 0.75), 0, 0.52, -0.05, busStop);
  // Thùng rác xanh lá cạnh trạm xe buýt
  box(0.42, 0.65, 0.42, mat(0x2a9d8f, 0.7), 1.65, 0.33, 0, busStop);
  addStreetSignFacingRoad(
    [{ text: 'ĐIỂM DỪNG XE BUÝT', size: 46 }],
    2.2,
    0.55,
    -11.8,
    2.02,
    11.52,
    { bg: '#1463a8' },
  );

  /* ----- Đèn tín hiệu cho người đi bộ ----- */
  const pedLight = {
    t: 0,
    phase: 'green' as 'green' | 'red',
    redMat: new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff3b30,
      emissiveIntensity: 0.1,
    }),
    greenMat: new THREE.MeshStandardMaterial({
      color: 0x2ee66b,
      emissive: 0x2ee66b,
      emissiveIntensity: 1.6,
    }),
  };
  {
    const g = new THREE.Group();
    g.position.set(CROSS.x2 + 0.75, 0.1, 8.35);
    map1Group.add(g);
    cyl(0.055, 0.055, 2.5, mat(0x333a42, 0.5, 0.5), 0, 1.25, 0, g, 10);
    box(0.52, 1.05, 0.3, mat(0x23272e, 0.5), 0, 2.35, 0, g);
    const r = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), pedLight.redMat);
    r.position.set(0, 2.62, 0.16);
    g.add(r);
    const gr = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), pedLight.greenMat);
    gr.position.set(0, 2.12, 0.16);
    g.add(gr);
    sign([{ text: 'ĐÈN ĐI BỘ', size: 58 }], 1.15, 0.5, CROSS.x2 + 0.75, 3.25, 8.35, { bg: '#23272e' });
  }

  /* ----- Đường chấm sáng chỉ đường + mũi tên vàng ----- */
  const guideGroup = new THREE.Group();
  map1Group.add(guideGroup);
  const guideDots: THREE.Mesh[] = [];
  {
    const path: Array<[number, number]> = [];
    for (let x = 11.6; x >= -5.5; x -= 1.15) path.push([x, 10.4]);
    for (let z = 9.6; z >= 2.2; z -= 1.05) path.push([-5.5, z]);
    for (let z = 1.2; z >= 0.95; z -= 0.3) path.push([-5.5, z]);
    for (let x = -4.6; x <= 9.6; x += 1.15) path.push([x, 1.02]);
    path.push([10.1, 0.2]);
    path.push([10.1, -1.2]);
    const dm = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.95 });
    path.forEach((p, i) => {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), dm.clone());
      d.rotation.x = -Math.PI / 2;
      d.position.set(p[0], 0.23, p[1]);
      d.userData.i = i;
      guideGroup.add(d);
      guideDots.push(d);
    });
  }
  const guideArrow = new THREE.Group();
  {
    const am = new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0xa86e00, roughness: 0.35 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 4), am);
    cone.rotation.x = Math.PI;
    guideArrow.add(cone);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.68, 24),
      new THREE.MeshBasicMaterial({ color: 0xffb703, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.75;
    guideArrow.add(ring);
    guideArrow.position.set(CROSS.cx, 2.6, 8.9);
    map1Group.add(guideArrow);
  }

  /* ----- Trường học + cổng ("CỔNG TRƯỜNG" — tuyệt đối không ghi tên trường cụ thể) ----- */
  const school = new THREE.Group();
  map1Group.add(school);
  flat(19, 6.4, concreteMat, 10.1, -6.6, 0.045);
  flat(3.2, 6.4, mat(0xbfb7a4, 1), 10.1, -6.6, 0.055);
  box(15, 5.4, 3.4, mat(0xf3ead2, 0.85), 10.1, 2.7, -7.6, school);
  box(15.6, 0.7, 4.2, mat(0x7f96ad, 0.8), 10.1, 5.75, -7.6, school);
  {
    const roofMat2 = tileMats[1];
    const r1 = box(16.2, 0.18, 2.6, roofMat2, 10.1, 6.75, -8.55, school);
    r1.rotation.x = 0.42;
    const r2 = box(16.2, 0.18, 2.6, roofMat2, 10.1, 6.75, -6.65, school);
    r2.rotation.x = -0.42;
    box(16.3, 0.28, 0.5, mat(0x6d879e, 0.8), 10.1, 7.28, -7.6, school);
    box(0.12, 1.5, 4.3, mat(0x6d879e, 0.8), 10.1 - 8.15, 6.35, -7.6, school);
    box(0.12, 1.5, 4.3, mat(0x6d879e, 0.8), 10.1 + 8.15, 6.35, -7.6, school);
    box(1.3, 2.3, 0.12, mat(0x7a5230, 0.75), 10.1, 1.15, -5.86, school, false);
    box(0.55, 1.8, 0.04, glassMat, 9.78, 1.15, -5.77, school, false);
    box(0.55, 1.8, 0.04, glassMat, 10.42, 1.15, -5.77, school, false);
    box(0.09, 0.09, 0.06, mat(0xffd23f, 0.4, 0.6), 10.5, 1.15, -5.77, school, false);
    box(1.0, 1.5, 0.1, mat(0x8a6844, 0.8), 6.2, 0.75, -5.86, school, false);
    box(1.0, 1.5, 0.1, mat(0x8a6844, 0.8), 14.0, 0.75, -5.86, school, false);
  }
  const winFrameMat = mat(0xffffff, 0.6);
  const winSillMat = mat(0xdcc9a0, 0.8);
  for (let wx = 0; wx < 5; wx++) {
    const wxp = 4.6 + wx * 2.8;
    box(1.9, 1.7, 0.06, winFrameMat, wxp, 3.6, -5.87, school, false);
    box(1.7, 1.5, 0.1, glassMat, wxp, 3.6, -5.85, school, false);
    box(0.06, 1.5, 0.04, winFrameMat, wxp, 3.6, -5.79, school, false);
    box(1.7, 0.06, 0.04, winFrameMat, wxp, 3.6, -5.79, school, false);
    if (wx !== 2) {
      box(1.9, 1.5, 0.06, winFrameMat, wxp, 1.5, -5.87, school, false);
      box(1.7, 1.3, 0.1, glassMat, wxp, 1.5, -5.85, school, false);
      box(0.06, 1.3, 0.04, winFrameMat, wxp, 1.5, -5.79, school, false);
      box(1.7, 0.06, 0.04, winFrameMat, wxp, 1.5, -5.79, school, false);
      box(1.9, 0.08, 0.15, winSillMat, wxp, 0.81, -5.82, school, false);
    }
  }
  box(15.2, 0.35, 0.25, mat(0xe3d5b5, 0.85), 10.1, 2.55, -5.82, school, false);
  sign(
    [
      { text: 'TRƯỜNG HỌC', size: 74 },
      { text: 'AN TOÀN GIAO THÔNG', size: 50 },
    ],
    8.4,
    2.0,
    10.1,
    7.5,
    -5.8,
    { bg: '#1463a8' },
  );
  box(0.08, 1.0, 0.08, mat(0x555555, 0.6, 0.4), 7.0, 6.9, -5.9, school, false);
  box(0.08, 1.0, 0.08, mat(0x555555, 0.6, 0.4), 13.2, 6.9, -5.9, school, false);
  cyl(0.05, 0.07, 5.6, mat(0xd7dde2, 0.35, 0.6), 6.4, 2.8, -4.6, school, 10);
  const flagMat = new THREE.MeshStandardMaterial({
    map: vnFlagTex,
    side: THREE.DoubleSide,
    roughness: 0.7,
  });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.8, 6, 1), flagMat);
  flag.position.set(7.05, 5.15, -4.6);
  school.add(flag);
  const flagBase = new Float32Array(flag.geometry.attributes.position.array as Float32Array);

  const creamMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.62,
    envMapIntensity: 0.7,
  });
  const creamDark = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xd8c49a,
    roughness: 0.7,
    envMapIntensity: 0.6,
  });
  const ironMat = mat(0xf2f4f5, 0.4, 0.5);

  // Bốt bảo vệ mái xanh dương ở cổng trường phải + bảng khẩu hiệu sân trường
  box(1.3, 1.8, 1.3, creamMat, 12.2, 0.9, -2.55, school);
  box(0.8, 0.7, 0.08, glassMat, 12.2, 1.2, -1.88, school, false);
  const guardRoof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.65, 4), mat(0x1d70b8, 0.6));
  guardRoof.rotation.y = Math.PI / 4;
  guardRoof.position.set(12.2, 2.12, -2.55);
  guardRoof.castShadow = true;
  school.add(guardRoof);
  sign(
    [
      { text: 'HỌC TỐT', size: 64 },
      { text: 'RÈN LUYỆN TỐT', size: 46 },
    ],
    1.6,
    1.25,
    15.2,
    1.35,
    -3.85,
    { bg: '#1463a8' },
  );

  // Công viên góc Tây Bắc đối diện (ghế gỗ, bảng tin, thùng rác, bồn hoa đá)
  flat(11.5, 1.6, mat(0x69a84f, 0.95), -8.5, -2.0, 0.175);
  box(1.9, 0.12, 0.55, mat(0xc48b55, 0.8), -9.6, 0.45, -2.15);
  box(1.9, 0.42, 0.1, mat(0xc48b55, 0.8), -9.6, 0.7, -2.4, map1Group, false);
  cyl(0.04, 0.04, 1.4, mat(0x4b5563, 0.6), -13.1, 0.7, -1.9, map1Group, 8, false);
  cyl(0.04, 0.04, 1.4, mat(0x4b5563, 0.6), -11.9, 0.7, -1.9, map1Group, 8, false);
  sign([{ text: 'CÔNG VIÊN XANH', size: 50 }], 1.45, 0.75, -12.5, 1.35, -1.88, { bg: '#2a9d8f' });
  box(0.42, 0.65, 0.42, mat(0x2a9d8f, 0.7), -4.2, 0.42, -1.65);

  function tileRoof(w: number, d: number, h: number, x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    box(w + 0.4, 0.17, d + 0.4, mat(0xf8f4e9, 0.7), 0, -h / 2 + 0.03, 0, g);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1, h, 4), tileMats[1]);
    cone.rotation.y = Math.PI / 4;
    cone.scale.set(w / 1.414, 1, d / 1.414);
    cone.castShadow = true;
    g.add(cone);

    // Individual tile tubes do NOT cast shadows to preserve smooth FPS on weak GPUs
    const tileRows = [0.32, 0.52, 0.72, 0.9];
    const tileFace = (faceAxis: 'z' | 'x', sgn: number) => {
      const across = faceAxis === 'z' ? w : d;
      const out = faceAxis === 'z' ? d : w;
      const slopeLen = Math.sqrt(h * h + (out / 2) * (out / 2));
      const nY = out / 2 / slopeLen;
      const nO = h / slopeLen;
      tileRows.forEach((t, ri) => {
        const r = 0.085;
        const cy = h / 2 - t * h + nY * r * 0.35;
        const co = t * (out / 2) + nO * r * 0.35;
        const rowLen = Math.max(0.2, t * across * 0.96);
        const nSeg = Math.max(1, Math.round(rowLen / 0.28));
        const segLen = rowLen / nSeg;
        for (let sg = 0; sg < nSeg; sg++) {
          const tube = new THREE.Mesh(
            new THREE.CylinderGeometry(r, r, segLen * 0.97, 8),
            tileMats[(sg + ri) % tileMats.length],
          );
          const off = -rowLen / 2 + (sg + 0.5) * segLen;
          if (faceAxis === 'z') {
            tube.rotation.z = Math.PI / 2;
            tube.position.set(off, cy, sgn * co);
          } else {
            tube.rotation.x = Math.PI / 2;
            tube.position.set(sgn * co, cy, off);
          }
          tube.castShadow = false;
          g.add(tube);
        }
      });
      const eave = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, across * 0.98, 10),
        tileMats[2],
      );
      if (faceAxis === 'z') {
        eave.rotation.z = Math.PI / 2;
        eave.position.set(0, -h / 2 + 0.01, sgn * (out / 2 + 0.12));
      } else {
        eave.rotation.x = Math.PI / 2;
        eave.position.set(sgn * (out / 2 + 0.12), -h / 2 + 0.01, 0);
      }
      eave.castShadow = false;
      g.add(eave);
    };
    tileFace('z', 1);
    tileFace('z', -1);
    tileFace('x', 1);
    tileFace('x', -1);
    box(0.28, 0.18, d * 0.5, mat(0x8f3a24, 0.9), 0, h / 2 + 0.05, 0, g, false);
    g.position.set(x, y, z);
    school.add(g);
    return g;
  }

  function pillar(x: number, h: number, w: number): void {
    box(w, h, w, creamMat, x, h / 2, -3.4, school);
    box(w + 0.14, 0.2, w + 0.14, creamDark, x, 0.35, -3.4, school);
    box(w + 0.14, 0.18, w + 0.14, creamDark, x, h * 0.55, -3.4, school);
    box(w + 0.22, 0.24, w + 0.22, creamDark, x, h - 0.05, -3.4, school);
    const capCone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.35, 4), mat(0xc0563a, 0.9));
    capCone.rotation.y = Math.PI / 4;
    capCone.position.set(x, h + 0.17, -3.4);
    capCone.castShadow = true;
    school.add(capCone);
  }
  pillar(8.85, 3.3, 0.58);
  pillar(11.35, 3.3, 0.58);
  pillar(7.3, 2.5, 0.46);
  pillar(12.9, 2.5, 0.46);
  box(3.6, 1.15, 0.5, creamMat, 10.1, 3.05, -3.4, school);
  // Biển cổng BẮT BUỘC chỉ ghi "CỔNG TRƯỜNG"
  sign([{ text: 'CỔNG TRƯỜNG', size: 84 }], 3.3, 0.95, 10.1, 3.05, -3.08, {
    bg: '#ffffff',
    fg: '#23272e',
    border: '#8f979e',
  });
  tileRoof(4.9, 1.9, 1.15, 10.1, 4.25, -3.4);
  box(2.9, 0.75, 0.45, creamMat, 8.05, 2.55, -3.4, school);
  box(2.9, 0.75, 0.45, creamMat, 12.15, 2.55, -3.4, school);
  tileRoof(3.1, 1.6, 0.72, 8.05, 3.25, -3.4);
  tileRoof(3.1, 1.6, 0.72, 12.15, 3.25, -3.4);

  function ironGate(w: number, h: number): THREE.Group {
    const g = new THREE.Group();
    box(w, 0.08, 0.06, creamMat, 0, h - 0.06, 0, g, false);
    box(w, 0.08, 0.06, creamMat, 0, 0.32, 0, g, false);
    box(w, 0.07, 0.06, creamMat, 0, h * 0.58, 0, g, false);
    box(0.08, h, 0.06, ironMat, -w / 2 + 0.05, h / 2, 0, g, false);
    box(0.08, h, 0.06, ironMat, w / 2 - 0.05, h / 2, 0, g, false);
    const bars = Math.max(3, Math.floor(w / 0.24));
    for (let i = 1; i < bars; i++) {
      box(0.05, h - 0.18, 0.045, ironMat, -w / 2 + i * (w / bars), h / 2, 0, g, false);
    }
    box(w, 0.5, 0.04, mat(0xdfe5e8, 0.5, 0.4), 0, 0.28, 0, g, false);
    school.add(g);
    return g;
  }
  const gateL = ironGate(1.18, 2.0);
  gateL.position.set(9.16, 0.12, -3.4);
  gateL.rotation.y = 0.95;
  gateL.children.forEach((ch) => {
    ch.position.x += 0.59;
  });
  const gateR = ironGate(1.18, 2.0);
  gateR.position.set(11.04, 0.12, -3.4);
  gateR.rotation.y = -0.95;
  gateR.children.forEach((ch) => {
    ch.position.x -= 0.59;
  });
  const sideL = ironGate(1.45, 1.9);
  sideL.position.set(8.07, 0.12, -3.4);
  const sideR = ironGate(1.45, 1.9);
  sideR.position.set(12.13, 0.12, -3.4);
  const fenceL = ironGate(23.3, 1.55);
  fenceL.position.set(-4.35, 0.12, -3.4);
  const fenceR = ironGate(7.2, 1.55);
  fenceR.position.set(16.6, 0.12, -3.4);

  const goalRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.5, 36),
    new THREE.MeshBasicMaterial({
      color: 0xffb703,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    }),
  );
  goalRing.rotation.x = -Math.PI / 2;
  goalRing.position.set(10.1, 0.22, -2.4);
  map1Group.add(goalRing);

  const starShape = new THREE.Shape();
  for (let si = 0; si < 10; si++) {
    const ang = (si * Math.PI) / 5 - Math.PI / 2;
    const r = si % 2 === 0 ? 0.62 : 0.27;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (si === 0) starShape.moveTo(px, py);
    else starShape.lineTo(px, py);
  }
  starShape.closePath();
  const goalStar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape, { depth: 0.18, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({
      color: 0xffb703,
      emissive: 0xa86e00,
      roughness: 0.35,
      metalness: 0.4,
    }),
  );
  goalStar.position.set(10.1, 2.2, -2.4);
  goalStar.castShadow = true;
  map1Group.add(goalStar);

  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(60 * 3);
  for (let spi = 0; spi < 60; spi++) {
    sparkPos[spi * 3] = 10.1 + (Math.random() - 0.5) * 3;
    sparkPos[spi * 3 + 1] = 0.4 + Math.random() * 3;
    sparkPos[spi * 3 + 2] = -2.4 + (Math.random() - 0.5) * 3;
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      color: 0xffd23f,
      size: 0.16,
      map: softDotTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  map1Group.add(sparks);

  /* ----- Công trình thi công cống + máy xúc ----- */
  const siteGroup = new THREE.Group();
  map1Group.add(siteGroup);
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x2667a8, roughness: 0.45, metalness: 0.4 });
  const fenceStripe = mat(0xffb703, 0.55);
  function fenceRun(x1: number, z1: number, x2: number, z2: number): void {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const g = new THREE.Group();
    box(len, 1.7, 0.08, fenceMat, 0, 0.85, 0, g, true);
    box(len, 0.22, 0.1, fenceStripe, 0, 1.45, 0, g, false);
    box(len, 0.22, 0.1, fenceStripe, 0, 0.3, 0, g, false);
    g.position.set((x1 + x2) / 2, 0.1, (z1 + z2) / 2);
    g.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    siteGroup.add(g);
  }
  fenceRun(1.6, -0.65, DRIVE.x1, -0.65);
  fenceRun(DRIVE.x2, -0.65, 9.0, -0.65);
  fenceRun(1.6, -0.65, 1.6, -3.3);
  fenceRun(9.0, -0.65, 9.0, -3.3);
  fenceRun(1.6, -3.3, 9.0, -3.3);

  const dirtShape = new THREE.Shape();
  dirtShape.moveTo(-3.7, -1.32);
  dirtShape.lineTo(3.7, -1.32);
  dirtShape.lineTo(3.7, 1.32);
  dirtShape.lineTo(-3.7, 1.32);
  dirtShape.closePath();
  const dirtHole = new THREE.Path();
  dirtHole.absarc(-2.3, 0.28, 1.05, 0, Math.PI * 2, true);
  dirtShape.holes.push(dirtHole);
  const dirtGeo = new THREE.ShapeGeometry(dirtShape, 24);
  const uv = dirtGeo.attributes.uv;
  for (let ui = 0; ui < uv.count; ui++) {
    uv.setXY(ui, (uv.getX(ui) + 3.7) / 7.4, (uv.getY(ui) + 1.32) / 2.64);
  }
  const dirt = new THREE.Mesh(dirtGeo, dirtMat);
  dirt.rotation.x = -Math.PI / 2;
  dirt.position.set(5.3, 0.16, -1.98);
  dirt.receiveShadow = true;
  siteGroup.add(dirt);

  [
    [2.0, -0.9, 0.3],
    [4.15, -1.1, -0.25],
    [2.1, -2.85, 0.15],
    [4.15, -2.7, -0.35],
  ].forEach((bk) => {
    const brick = box(0.25, 0.12, 0.18, mat(0x8a6844, 1), bk[0], 0.22, bk[1], siteGroup, false);
    brick.rotation.y = bk[2];
    brick.rotation.z = bk[2] * 0.5;
  });

  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.72, 26), mat(0x17100b, 1));
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(3.0, -0.72, -1.7);
  siteGroup.add(hole);
  const pitWall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 0.74, 0.92, 26, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x6b4e30, roughness: 1, side: THREE.BackSide }),
  );
  pitWall.position.set(3.0, -0.28, -1.7);
  siteGroup.add(pitWall);
  const pitWallIn = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 0.76, 0.9, 26, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x8a6844, roughness: 1, side: THREE.DoubleSide }),
  );
  pitWallIn.position.set(3.0, -0.27, -1.7);
  siteGroup.add(pitWallIn);
  const pitPipe = cyl(0.3, 0.3, 1.15, mat(0x9a9a9a, 0.8), 3.0, -0.62, -1.7, siteGroup, 18, false);
  pitPipe.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 8, 24), mat(0x8a6844, 1));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(3.0, 0.16, -1.7);
  siteGroup.add(rim);

  const sand = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.85, 18), mat(0xd9b878, 1));
  sand.position.set(7.6, 0.55, -2.2);
  sand.castShadow = true;
  siteGroup.add(sand);
  const pipe1 = cyl(0.42, 0.42, 1.7, mat(0xcccccc, 0.7), 7.4, 0.55, -1.45, siteGroup);
  pipe1.rotation.z = Math.PI / 2;
  const pipe2 = cyl(0.42, 0.42, 1.7, mat(0xbbbbbb, 0.7), 7.4, 0.55, -0.95, siteGroup);
  pipe2.rotation.z = Math.PI / 2;
  sign(
    [
      { text: '⚠ CÔNG TRÌNH', size: 66 },
      { text: 'ĐANG THI CÔNG', size: 52 },
    ],
    2.4,
    1.15,
    2.75,
    1.0,
    -0.55,
    { bg: '#ffb703', fg: '#14324a' },
  );
  sign(
    [
      { text: 'AN TOÀN', size: 66 },
      { text: 'LÀ TRÊN HẾT', size: 50 },
    ],
    2.4,
    1.15,
    7.6,
    1.0,
    -0.55,
    { bg: '#1463a8' },
  );
  // Máy trộn bê tông nhỏ màu cam bên trong công trường
  {
    const mixer = new THREE.Group();
    mixer.position.set(7.9, 0.16, -1.25);
    siteGroup.add(mixer);
    const drum = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 12, 10),
      mat(0xf77f00, 0.5, 0.2),
    );
    drum.scale.set(1.25, 0.95, 0.95);
    drum.position.y = 0.62;
    drum.rotation.z = 0.45;
    mixer.add(drum);
    box(0.85, 0.12, 0.55, mat(0x374151, 0.7), 0, 0.2, 0, mixer);
    [-0.3, 0.3].forEach((wx) => {
      const mw = cyl(0.18, 0.18, 0.08, mat(0x222222, 0.9), wx, 0.18, 0.32, mixer, 10);
      mw.rotation.x = Math.PI / 2;
    });
  }

  const coneMat = mat(0xff6d1f, 0.6);
  const coneWhite = mat(0xffffff, 0.6);
  function cone(x: number, z: number): void {
    const g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 14), coneMat);
    c.position.y = 0.36;
    c.castShadow = true;
    g.add(c);
    cyl(0.155, 0.19, 0.13, coneWhite, 0, 0.38, 0, g, 14, false);
    box(0.55, 0.06, 0.55, coneMat, 0, 0.03, 0, g, false);
    g.position.set(x, 0.12, z);
    map1Group.add(g);
  }
  cone(3.7, -0.45);
  cone(6.3, -0.45);
  cone(3.7, -3.1);
  cone(8.6, -0.45);
  cone(CROSS.x1 - 0.8, 8.6);
  cone(CROSS.x2 + 0.8, 8.6);

  box(1.9, 0.16, 0.12, fenceStripe, 3.0, 0.75, -0.9, siteGroup, false);
  box(0.12, 0.8, 0.12, mat(0x555555, 0.6), 2.15, 0.4, -0.9, siteGroup, false);
  box(0.12, 0.8, 0.12, mat(0x555555, 0.6), 3.85, 0.4, -0.9, siteGroup, false);

  const excavator: {
    cab: THREE.Group | null;
    arm1: THREE.Group | null;
    arm2: THREE.Group | null;
  } = { cab: null, arm1: null, arm2: null };
  {
    const g = new THREE.Group();
    g.position.set(6.9, 0.16, -2.5);
    g.rotation.y = -0.7;
    siteGroup.add(g);
    const trackMat = mat(0x333333, 0.9);
    const bodyMat = mat(0xf2b705, 0.5, 0.15);
    box(1.5, 0.42, 0.9, trackMat, 0, 0.21, 0, g);
    const cabPivot = new THREE.Group();
    cabPivot.position.y = 0.42;
    g.add(cabPivot);
    box(1.35, 0.62, 1.0, bodyMat, 0, 0.31, 0, cabPivot);
    box(0.55, 0.55, 0.6, glassMat, 0.32, 0.85, 0.28, cabPivot);
    const arm1 = new THREE.Group();
    arm1.position.set(0.75, 0.55, 0);
    cabPivot.add(arm1);
    const a1 = box(1.35, 0.2, 0.16, bodyMat, 0.62, 0.28, 0, arm1);
    a1.rotation.z = 0.5;
    const arm2 = new THREE.Group();
    arm2.position.set(1.28, 0.62, 0);
    arm1.add(arm2);
    const a2 = box(1.05, 0.14, 0.12, bodyMat, 0.42, -0.2, 0, arm2);
    a2.rotation.z = -0.85;
    box(0.42, 0.3, 0.4, mat(0x666666, 0.6, 0.3), 0.92, -0.5, 0, arm2);
    excavator.cab = cabPivot;
    excavator.arm1 = arm1;
    excavator.arm2 = arm2;
  }

  function buildWorker(x: number, z: number, wave: boolean) {
    const g = new THREE.Group();
    box(0.16, 0.5, 0.18, mat(0x5a4632, 0.85), -0.12, 0.25, 0, g);
    box(0.16, 0.5, 0.18, mat(0x5a4632, 0.85), 0.12, 0.25, 0, g);
    box(0.44, 0.58, 0.24, mat(0xff6d1f, 0.7), 0, 0.8, 0, g);
    const arm = box(0.12, 0.46, 0.14, mat(0xff6d1f, 0.7), 0.34, 0.85, 0, g);
    box(0.12, 0.46, 0.14, mat(0xff6d1f, 0.7), -0.34, 0.8, 0, g);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), mat(0xf2c49b, 0.65));
    hd.position.y = 1.28;
    hd.castShadow = true;
    g.add(hd);
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0xffd23f, 0.45),
    );
    helm.position.y = 1.32;
    g.add(helm);
    g.position.set(x, 0.16, z);
    siteGroup.add(g);
    return { g, arm, wave };
  }
  const workers = [buildWorker(2.1, -0.6, true), buildWorker(8.3, -1.4, false)];

  /* ----- Cột đèn chớp + biển "XE RA · DỪNG LẠI" ----- */
  const beaconGroup = new THREE.Group();
  map1Group.add(beaconGroup);
  cyl(0.06, 0.06, 2.3, mat(0x444444, 0.5, 0.5), 6.45, 1.15, -0.55, beaconGroup, 10);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff3b30,
    emissiveIntensity: 0.15,
    roughness: 0.3,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), beaconMat);
  beacon.position.set(6.45, 2.45, -0.55);
  beaconGroup.add(beacon);
  const beaconLight = new THREE.PointLight(0xff5040, 0, 9);
  beaconLight.position.set(6.45, 2.5, -0.55);
  map1Group.add(beaconLight);

  const warnSign = sign(
    [
      { text: 'CẢNH BÁO', size: 58 },
      { text: 'XE RA · DỪNG LẠI', size: 52 },
    ],
    1.7,
    0.95,
    6.45,
    1.55,
    -0.58,
    { bg: '#d62828' },
  );
  warnSign.rotation.y = 0.12;
  const warnSignMainMat = warnSign.material as THREE.MeshStandardMaterial;
  const warnSignAltMat = new THREE.MeshStandardMaterial({
    map: textTexture(
      [
        { text: 'CÒI CẢNH BÁO', size: 58 },
        { text: 'XE RA · DỪNG LẠI', size: 52 },
      ],
      { bg: '#ffffff', fg: '#d62828', border: '#d62828' },
    ),
    roughness: 0.6,
  });

  /* ----- Cây xanh + đèn đường ----- */
  const treeTops: THREE.Object3D[] = [];
  let treeIdx = 0;
  const leafMats = [mat(0x2e7d43, 0.95), mat(0x43a854, 0.95), mat(0x66bb6a, 0.9), mat(0x81c784, 0.9)];
  const fruitMats = [mat(0xff8f00, 0.55), mat(0xe53935, 0.55)];
  function leafBall(g: THREE.Group, x: number, y: number, z: number, r: number, mi: number): void {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 13, 10), leafMats[mi]);
    m.position.set(x, y, z);
    m.castShadow = mi === 0;
    g.add(m);
    treeTops.push(m);
  }
  function tree(x: number, z: number, s: number): void {
    const g = new THREE.Group();
    cyl(0.13 * s, 0.19 * s, 1.25 * s, mat(0x7a5230, 0.95), 0, 0.62 * s, 0, g, 10);
    const variant = treeIdx++ % 3;
    if (variant === 1) {
      const coneTop = new THREE.Mesh(new THREE.ConeGeometry(0.95 * s, 1.9 * s, 9), leafMats[0]);
      coneTop.position.y = 1.95 * s;
      coneTop.castShadow = true;
      g.add(coneTop);
      treeTops.push(coneTop);
      const coneTop2 = new THREE.Mesh(new THREE.ConeGeometry(0.66 * s, 1.35 * s, 9), leafMats[1]);
      coneTop2.position.y = 2.5 * s;
      g.add(coneTop2);
      treeTops.push(coneTop2);
      leafBall(g, 0.42 * s, 1.35 * s, 0.3 * s, 0.34 * s, 2);
      leafBall(g, -0.4 * s, 1.3 * s, -0.25 * s, 0.3 * s, 2);
    } else if (variant === 2) {
      leafBall(g, 0, 1.75 * s, 0, 0.68 * s, 0);
      leafBall(g, 0.52 * s, 1.55 * s, 0.2 * s, 0.47 * s, 1);
      leafBall(g, -0.47 * s, 1.6 * s, -0.16 * s, 0.5 * s, 1);
      leafBall(g, 0.12 * s, 2.2 * s, -0.1 * s, 0.42 * s, 2);
      leafBall(g, -0.3 * s, 2.05 * s, 0.28 * s, 0.3 * s, 3);
    } else {
      leafBall(g, 0, 1.72 * s, 0, 0.98 * s, 0);
      leafBall(g, 0.52 * s, 2.2 * s, 0.16 * s, 0.64 * s, 1);
      leafBall(g, -0.55 * s, 1.95 * s, -0.3 * s, 0.55 * s, 1);
      leafBall(g, 0.1 * s, 2.5 * s, -0.15 * s, 0.45 * s, 2);
      leafBall(g, 0.62 * s, 1.6 * s, -0.42 * s, 0.36 * s, 3);
      leafBall(g, -0.15 * s, 1.45 * s, 0.55 * s, 0.38 * s, 2);
    }
    if (variant !== 1) {
      for (let fr = 0; fr < 5; fr++) {
        const fruit = new THREE.Mesh(
          new THREE.SphereGeometry(0.065 * s, 8, 6),
          fruitMats[(treeIdx + fr) % 2],
        );
        const fa = fr * 2.4 + treeIdx;
        fruit.position.set(
          Math.cos(fa) * 0.85 * s,
          (1.55 + (fr % 3) * 0.3) * s,
          Math.sin(fa) * 0.85 * s,
        );
        g.add(fruit);
      }
    }
    g.position.set(x, 0.1, z);
    map1Group.add(g);
  }
  tree(-11, -1.4, 1.15);
  tree(-13.5, 10.6, 1.3);
  tree(14.5, -1.2, 1.0);
  tree(-9.5, 11, 0.95);
  tree(13.8, 10.2, 1.2);
  tree(-14.8, -1.8, 0.9);
  tree(0.2, -2.2, 0.8);
  tree(4.3, -4.9, 1.25);
  tree(15.9, -4.9, 1.25);
  tree(13.9, -2.1, 1.1);

  function lampPost(x: number, z: number): void {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    map1Group.add(g);
    cyl(0.05, 0.06, 3.4, mat(0x3c4650, 0.5, 0.5), 0, 1.7, 0, g, 8);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfff3b0,
        emissive: 0xffedb0,
        emissiveIntensity: 0.5,
      }),
    );
    bulb.position.set(0, 3.45, 0);
    g.add(bulb);
  }
  lampPost(-9, 8.3);
  lampPost(2, 8.3);
  lampPost(13, 8.3);
  lampPost(-2, -0.55);

  /* ----- Xe đạp trong sân, cô giáo, học sinh đi bộ ----- */
  function buildCyclist(shirtColor: number): { g: THREE.Group; wheels: THREE.Object3D[] } {
    const g = new THREE.Group();
    const wheelMat = mat(0x333333, 0.8);
    const wheels: THREE.Object3D[] = [];
    [-0.42, 0.42].forEach((wz) => {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 8, 20), wheelMat);
      w.rotation.y = Math.PI / 2;
      w.position.set(0, 0.33, wz);
      w.castShadow = true;
      g.add(w);
      wheels.push(w);
    });
    const frameMat = mat(0x2a9d8f, 0.5, 0.3);
    const bar = cyl(0.035, 0.035, 0.78, frameMat, 0, 0.55, 0, g, 8, false);
    bar.rotation.x = Math.PI / 2 - 0.25;
    const post = cyl(0.035, 0.035, 0.5, frameMat, 0, 0.6, 0.38, g, 8, false);
    post.rotation.x = 0.25;
    box(0.3, 0.06, 0.08, mat(0x444444, 0.6), 0, 0.86, 0.44, g, false);
    box(0.2, 0.06, 0.24, mat(0x444444, 0.6), 0, 0.82, -0.18, g, false);
    box(0.16, 0.42, 0.18, mat(0x33415c, 0.8), -0.1, 0.95, -0.05, g, false).rotation.x = 0.5;
    box(0.16, 0.42, 0.18, mat(0x33415c, 0.8), 0.1, 0.95, 0.12, g, false).rotation.x = -0.6;
    const torso = box(0.34, 0.5, 0.2, mat(shirtColor, 0.7), 0, 1.28, 0.02, g);
    torso.rotation.x = 0.28;
    box(0.12, 0.4, 0.13, mat(shirtColor, 0.7), -0.24, 1.22, 0.28, g, false).rotation.x = -0.7;
    box(0.12, 0.4, 0.13, mat(shirtColor, 0.7), 0.24, 1.22, 0.28, g, false).rotation.x = -0.7;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mat(0xf2c49b, 0.65));
    hd.position.set(0, 1.68, 0.12);
    hd.castShadow = true;
    g.add(hd);
    return { g, wheels };
  }

  const cyclists: CyclistEntity[] = [];
  (
    [
      [0xef476f, -4.55, 1, 1.15],
      [0x118ab2, -5.35, -1, 0.95],
    ] as Array<[number, number, number, number]>
  ).forEach((cfg) => {
    const built = buildCyclist(cfg[0]);
    const cyc: CyclistEntity = {
      g: built.g,
      wheels: built.wheels,
      dir: cfg[2],
      speed: cfg[3],
      z: cfg[1],
      x: cfg[2] > 0 ? 4 : 16,
      minX: 3.2,
      maxX: 17,
    };
    built.g.position.set(cyc.x, 0.1, cyc.z);
    built.g.rotation.y = cfg[2] > 0 ? Math.PI / 2 : -Math.PI / 2;
    map1Group.add(built.g);
    cyclists.push(cyc);
  });

  const teacher = (() => {
    const g = new THREE.Group();
    box(0.17, 0.62, 0.19, mat(0x6a4c93, 0.8), -0.13, 0.31, 0, g);
    box(0.17, 0.62, 0.19, mat(0x6a4c93, 0.8), 0.13, 0.31, 0, g);
    box(0.46, 0.62, 0.24, mat(0xef476f, 0.7), 0, 0.93, 0, g);
    const armR = box(0.12, 0.5, 0.14, mat(0xef476f, 0.7), 0.36, 1.05, 0, g);
    armR.rotation.z = -0.9;
    box(0.12, 0.5, 0.14, mat(0xef476f, 0.7), -0.34, 0.9, 0, g);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(0xf2c49b, 0.65));
    hd.position.y = 1.48;
    hd.castShadow = true;
    g.add(hd);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0x3a2a1a, 0.9),
    );
    hair.position.y = 1.52;
    g.add(hair);
    const paddle = new THREE.Group();
    paddle.position.set(0.62, 1.45, 0);
    g.add(paddle);
    cyl(0.025, 0.025, 0.5, mat(0x8a6844, 0.8), 0, -0.2, 0, paddle, 8, false);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20),
      new THREE.MeshStandardMaterial({
        map: textTexture([{ text: 'STOP', size: 92 }], { bg: '#d62828' }),
        roughness: 0.5,
      }),
    );
    disc.rotation.x = Math.PI / 2;
    disc.rotation.z = Math.PI / 2;
    paddle.add(disc);
    g.position.set(CROSS.x1 - 1.15, 0.16, 9.3);
    g.rotation.y = 0.5;
    map1Group.add(g);
    return { g, paddle };
  })();

  function buildWalker(shirt: number): { g: THREE.Group; l1: THREE.Group; l2: THREE.Group } {
    const g = new THREE.Group();
    const wLeg = (x: number) => {
      const p = new THREE.Group();
      p.position.set(x, 0.48, 0);
      g.add(p);
      box(0.15, 0.46, 0.17, mat(0x33415c, 0.8), 0, -0.23, 0, p);
      return p;
    };
    const l1 = wLeg(-0.11);
    const l2 = wLeg(0.11);
    box(0.4, 0.55, 0.22, mat(shirt, 0.7), 0, 0.75, 0, g);
    box(0.3, 0.36, 0.16, mat(0x2a9d8f, 0.7), 0, 0.8, -0.2, g);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), mat(0xf2c49b, 0.65));
    hd.position.y = 1.22;
    hd.castShadow = true;
    g.add(hd);
    map1Group.add(g);
    return { g, l1, l2 };
  }
  const walkers: WalkerEntity[] = [
    (() => {
      const w = buildWalker(0xffd166);
      w.g.position.set(-12, 0.16, -1.35);
      return { ...w, x: -12, dir: 1, speed: 1.0, z: -1.35, minX: -14.2, maxX: -1.8, phase: 0 };
    })(),
    (() => {
      const w = buildWalker(0x06d6a0);
      w.g.position.set(13.5, 0.16, -1.35);
      return { ...w, x: 13.5, dir: -1, speed: 0.85, z: -1.35, minX: 11.8, maxX: 15.2, phase: 0 };
    })(),
  ];

  const crossRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.15, 32),
    new THREE.MeshBasicMaterial({
      color: 0x2a9d8f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    }),
  );
  crossRing.rotation.x = -Math.PI / 2;
  crossRing.position.set(CROSS.cx, 0.21, 8.9);
  map1Group.add(crossRing);

  /* ----- Nhân vật học sinh ----- */
  const { player, playerLimbs } = (() => {
    const g = new THREE.Group();
    const limb = (
      w: number,
      h: number,
      d: number,
      material: THREE.Material,
      jx: number,
      jy: number,
      jz: number,
    ) => {
      const pivot = new THREE.Group();
      pivot.position.set(jx, jy, jz);
      g.add(pivot);
      box(w, h, d, material, 0, -h / 2, 0, pivot, true);
      return pivot;
    };
    const legL = limb(0.17, 0.5, 0.19, mat(0x33415c, 0.8), -0.13, 0.52, 0);
    const legR = limb(0.17, 0.5, 0.19, mat(0x33415c, 0.8), 0.13, 0.52, 0);
    const shoeMat = mat(0xffffff, 0.6);
    box(0.21, 0.1, 0.3, shoeMat, 0, -0.47, 0.04, legL, false);
    box(0.21, 0.1, 0.3, shoeMat, 0, -0.47, 0.04, legR, false);
    const body = cyl(0.26, 0.3, 0.62, mat(0x1f8ac0, 0.7), 0, 0.82, 0, g, 16);
    body.scale.z = 0.78;
    box(0.4, 0.46, 0.2, mat(0xffb703, 0.7), 0, 0.88, -0.27, g);
    box(0.34, 0.1, 0.14, mat(0xe76f51, 0.7), 0, 1.16, -0.27, g, false);
    const armL = limb(0.13, 0.48, 0.15, mat(0x1f8ac0, 0.7), -0.36, 1.06, 0);
    const armR = limb(0.13, 0.48, 0.15, mat(0x1f8ac0, 0.7), 0.36, 1.06, 0);
    const headG = new THREE.Group();
    headG.position.set(0, 1.32, 0);
    g.add(headG);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), mat(0xf2c49b, 0.65));
    head.castShadow = true;
    headG.add(head);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.285, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0xd62828, 0.6),
    );
    cap.position.y = 0.03;
    headG.add(cap);
    box(0.34, 0.05, 0.24, mat(0xd62828, 0.6), 0, 0.1, 0.3, headG, false);
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 18),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = -0.13;
    g.add(blob);
    g.position.set(START_POS.x, 0.16, START_POS.z);
    scene.add(g);
    return { player: g, playerLimbs: { legL, legR, armL, armR, headG } };
  })();

  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(36 * 3);
  for (let dui = 0; dui < 36; dui++) {
    dustPos[dui * 3 + 1] = -5;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xd9c9a8,
      size: 0.14,
      map: softDotTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  function vehicleBlob(g: THREE.Group, r: number, sx: number, sz: number, yOff = -0.05): void {
    const b = new THREE.Mesh(
      new THREE.CircleGeometry(r, 20),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    b.rotation.x = -Math.PI / 2;
    b.position.y = yOff;
    b.scale.set(sx, sz, 1);
    b.renderOrder = 1;
    g.add(b);
  }

  /* ----- Xe tải + điểm mù ----- */
  const { truck, truckData } = (() => {
    const g = new THREE.Group();
    vehicleBlob(g, 1.5, 0.72, 1.65, 0.08);
    box(1.75, 1.25, 1.35, mat(0xf4a259, 0.45, 0.15), 0, 1.18, 1.95, g);
    box(1.6, 0.62, 0.08, glassMat, 0, 1.5, 2.64, g, false);
    box(1.8, 0.35, 0.5, mat(0xbc4b26, 0.5), 0, 0.5, 2.3, g, false);
    box(1.85, 1.7, 3.3, mat(0xe9ecef, 0.55), 0, 1.5, -0.35, g);
    box(1.9, 0.3, 3.35, mat(0xbc4b26, 0.5), 0, 2.42, -0.35, g, false);
    box(1.84, 0.5, 3.0, mat(0x8d99ae, 0.6), 0, 0.42, -0.3, g, false);
    box(1.5, 0.5, 0.06, mat(0xbc4b26, 0.6), 0, 1.35, -2.02, g, false);
    const wheelMat = mat(0x222222, 0.9);
    const hubMat = mat(0xd7dde2, 0.35, 0.6);
    const wheels: THREE.Object3D[] = [];
    (
      [
        [-0.85, 1.95],
        [0.85, 1.95],
        [-0.85, -1.15],
        [0.85, -1.15],
      ] as Array<[number, number]>
    ).forEach((w) => {
      const wm = cyl(0.36, 0.36, 0.22, wheelMat, w[0], 0.36, w[1], g, 16);
      wm.rotation.z = Math.PI / 2;
      wheels.push(wm);
      const hub = cyl(0.15, 0.15, 0.26, hubMat, w[0], 0.36, w[1], g, 12, false);
      hub.rotation.z = Math.PI / 2;
      wheels.push(hub);
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      emissive: 0xffd23f,
      emissiveIntensity: 0.4,
    });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), lampMat);
    lamp.position.set(0, 2.62, 2.0);
    g.add(lamp);
    [-0.6, 0.6].forEach((hx) => {
      const hl = new THREE.Mesh(
        new THREE.CircleGeometry(0.11, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfff6c9,
          emissive: 0xffe98a,
          emissiveIntensity: 0.7,
        }),
      );
      hl.position.set(hx, 0.85, 2.66);
      g.add(hl);
    });
    const mirrorMat = mat(0x2b2f36, 0.35, 0.4);
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xff7b1c,
      emissive: 0xb34a00,
      emissiveIntensity: 0.35,
      roughness: 0.5,
    });
    [-1, 1].forEach((sx) => {
      cyl(0.03, 0.03, 0.55, mirrorMat, sx * 0.99, 1.78, 2.52, g, 8, false);
      box(0.07, 0.36, 0.24, mirrorMat, sx * 1.04, 2.02, 2.52, g, false);
      box(0.5, 0.42, 0.05, mat(0x1c1e22, 0.8), sx * 0.85, 0.24, -1.62, g, false);
      box(0.03, 0.2, 3.1, stripeMat, sx * 0.94, 1.45, -0.35, g, false);
    });
    cyl(0.06, 0.06, 1.7, mat(0x8d99ae, 0.35, 0.7), -0.98, 1.7, 1.2, g, 10);
    box(0.52, 0.15, 0.03, mat(0xf4f6f8, 0.5), 0, 0.52, 2.57, g, false);

    const blindMat = new THREE.MeshBasicMaterial({
      color: 0xff2d2d,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const blindMat2 = new THREE.MeshBasicMaterial({
      color: 0xff2d2d,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const blindZone = (w: number, d: number, x: number, z: number, m: THREE.Material) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
      p.rotation.x = -Math.PI / 2;
      p.position.set(x, 0.06, z);
      p.renderOrder = 5;
      g.add(p);
    };
    blindZone(2.1, 3.1, 0, 4.35, blindMat);
    blindZone(2.6, 4.6, 2.25, 0.1, blindMat2);
    blindZone(1.75, 4.6, -1.72, 0.1, blindMat2);

    const blindEdge = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.12, 4),
      new THREE.MeshBasicMaterial({
        color: 0xff2d2d,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
    );
    blindEdge.rotation.x = -Math.PI / 2;
    blindEdge.rotation.z = Math.PI / 4;
    blindEdge.scale.set(1, 1.5, 1);
    blindEdge.position.set(0, 0.07, 4.35);
    g.add(blindEdge);

    g.position.set(TRUCK_HOME.x, 0.12, TRUCK_HOME.z);
    map1Group.add(g);
    return {
      truck: g,
      truckData: { wheels, lampMat, blindMat, blindMat2, blindEdge },
    };
  })();

  /* ----- Ô tô + Xe máy ----- */
  const carColors = [0xe9ecef, 0xadb5bd, 0x343a40, 0xc1121f, 0x1d4e89, 0xffc300];

  function buildCar(color: number) {
    const g = new THREE.Group();
    vehicleBlob(g, 1.3, 0.75, 1.45);
    box(1.7, 0.55, 3.4, mat(color, 0.35, 0.25), 0, 0.62, 0, g);
    box(1.5, 0.55, 1.8, mat(color, 0.35, 0.25), 0, 1.12, -0.15, g);
    box(1.54, 0.4, 1.6, glassMat, 0, 1.12, -0.15, g, false);
    [-0.62, 0.62].forEach((hx) => {
      const hl = new THREE.Mesh(
        new THREE.CircleGeometry(0.1, 10),
        new THREE.MeshStandardMaterial({
          color: 0xfff6c9,
          emissive: 0xffe98a,
          emissiveIntensity: 0.6,
        }),
      );
      hl.position.set(hx, 0.68, 1.71);
      g.add(hl);
    });
    const brakeMat = new THREE.MeshStandardMaterial({
      color: 0xff2d2d,
      emissive: 0xff2d2d,
      emissiveIntensity: 0.25,
    });
    [-0.62, 0.62].forEach((hx) => {
      const bl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), brakeMat);
      bl.position.set(hx, 0.72, -1.71);
      bl.rotation.y = Math.PI;
      g.add(bl);
    });
    const wm = mat(0x222222, 0.9);
    const carWheels: THREE.Object3D[] = [];
    (
      [
        [-0.8, 1.15],
        [0.8, 1.15],
        [-0.8, -1.15],
        [0.8, -1.15],
      ] as Array<[number, number]>
    ).forEach((w) => {
      const m = cyl(0.3, 0.3, 0.18, wm, w[0], 0.3, w[1], g, 14);
      m.rotation.z = Math.PI / 2;
      carWheels.push(m);
      const hub2 = cyl(0.13, 0.13, 0.21, mat(0xcfd6da, 0.3, 0.6), w[0], 0.3, w[1], g, 10, false);
      hub2.rotation.z = Math.PI / 2;
      carWheels.push(hub2);
    });
    [-1, 1].forEach((sx) => {
      box(0.17, 0.1, 0.07, mat(0x2b2f36, 0.4, 0.3), sx * 0.93, 1.08, 0.52, g, false);
    });
    cyl(0.012, 0.012, 0.5, mat(0x2b2f36, 0.5, 0.4), 0.5, 1.62, -0.85, g, 6, false);
    box(0.44, 0.12, 0.02, mat(0xf4f6f8, 0.5), 0, 0.5, 1.72, g, false);
    box(0.44, 0.12, 0.02, mat(0xf4f6f8, 0.5), 0, 0.5, -1.72, g, false);
    return { g, wheels: carWheels, brakeMat };
  }

  function buildBike(color: number) {
    const g = new THREE.Group();
    vehicleBlob(g, 0.7, 0.6, 1.35);
    const wm = mat(0x222222, 0.9);
    const bikeWheels: THREE.Object3D[] = [];
    [-0.55, 0.55].forEach((wz) => {
      const w = cyl(0.27, 0.27, 0.07, wm, 0, 0.27, wz, g, 14);
      w.rotation.z = Math.PI / 2;
      bikeWheels.push(w);
    });
    const bd = box(0.22, 0.3, 1.15, mat(color, 0.4, 0.2), 0, 0.52, 0, g);
    bd.rotation.x = 0.12;
    box(0.34, 0.07, 0.07, mat(0x444444, 0.6), 0, 0.82, 0.62, g, false);
    [-1, 1].forEach((sx) => {
      const stalk = cyl(0.015, 0.015, 0.3, mat(0x2b2f36, 0.5, 0.4), sx * 0.2, 0.95, 0.6, g, 6, false);
      stalk.rotation.z = sx * -0.5;
      box(0.13, 0.09, 0.03, mat(0x2b2f36, 0.35, 0.4), sx * 0.29, 1.1, 0.6, g, false);
    });
    const bikeHead = new THREE.Mesh(
      new THREE.CircleGeometry(0.075, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfff6c9,
        emissive: 0xffe98a,
        emissiveIntensity: 0.8,
      }),
    );
    bikeHead.position.set(0, 0.68, 0.63);
    g.add(bikeHead);
    box(
      0.12,
      0.07,
      0.03,
      new THREE.MeshStandardMaterial({
        color: 0xff2d2d,
        emissive: 0xff2d2d,
        emissiveIntensity: 0.7,
      }),
      0,
      0.6,
      -0.6,
      g,
      false,
    );
    const bikeExhaust = cyl(
      0.045,
      0.05,
      0.72,
      mat(0xb9c2c9, 0.3, 0.7),
      0.17,
      0.3,
      -0.08,
      g,
      10,
      false,
    );
    bikeExhaust.rotation.x = Math.PI / 2;

    box(0.15, 0.42, 0.17, mat(0x33415c, 0.8), -0.09, 0.72, -0.28, g, false).rotation.x = 0.45;
    box(0.15, 0.42, 0.17, mat(0x33415c, 0.8), 0.09, 0.72, -0.28, g, false).rotation.x = 0.45;
    const torso = box(0.36, 0.5, 0.2, mat(0x457b9d, 0.7), 0, 1.05, -0.05, g);
    torso.rotation.x = 0.3;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), mat(0xf2c49b, 0.65));
    hd.position.set(0, 1.42, 0.02);
    hd.castShadow = true;
    g.add(hd);
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0x118ab2, 0.4),
    );
    helm.position.y = 1.45;
    g.add(helm);
    return { g, wheels: bikeWheels };
  }

  let cars: MovingVehicle[] = [];
  let bikes: MovingVehicle[] = [];

  function spawnMap1Cars(count: number, jam: boolean): void {
    cars.forEach((c) => map1Group.remove(c.g));
    cars = [];
    for (let i = 0; i < count; i++) {
      const laneEast = i % 2 === 0;
      const built = buildCar(carColors[i % carColors.length]);
      const car: MovingVehicle = {
        g: built.g,
        wheels: built.wheels,
        brakeMat: built.brakeMat,
        axis: 'x',
        dir: laneEast ? 1 : -1,
        east: laneEast,
        speed: 0,
        x: 0,
        z: laneEast ? 3.3 : 6.3,
        bike: false,
        r: 1.5,
        creep: 0,
        creepT: 2 + i * 1.3,
      };
      if (jam) {
        const slots = [-24, -19.5, -15, -10.5, 1.5, 6, 10.5, 15, 19.5, 24];
        car.x = slots[(i * 2 + (laneEast ? 0 : 1)) % slots.length] + (laneEast ? 0 : 1.2);
        car.speed = 0;
      } else {
        car.x = -28 + i * 11 + (laneEast ? 0 : 5);
        car.speed = (laneEast ? 1 : -1) * (6.0 + (i % 3) * 1.25);
      }
      built.g.position.set(car.x, 0.12, car.z);
      built.g.rotation.y = laneEast ? Math.PI / 2 : -Math.PI / 2;
      map1Group.add(built.g);
      cars.push(car);
    }
    map1Bundle.cars = cars;
  }

  function spawnMap1Bikes(count: number, jam: boolean, level: number): void {
    bikes.forEach((b) => map1Group.remove(b.g));
    bikes = [];
    for (let i = 0; i < count; i++) {
      const laneEast = i % 2 === 1;
      const built = buildBike(carColors[(i + 3) % carColors.length]);
      const bike: MovingVehicle = {
        g: built.g,
        wheels: built.wheels,
        axis: 'x',
        dir: laneEast ? 1 : -1,
        east: laneEast,
        x: 0,
        z: laneEast ? 2.45 : 7.15,
        bike: true,
        r: 1.0,
        speed: 0,
        creep: 0,
        creepT: 3 + i * 1.9,
        weave: false,
      };
      if (jam) {
        bike.x = -13 + i * 9.5;
        bike.speed = 0;
        if (level === 3 && i < 4) {
          bike.weave = true;
          bike.speed = (laneEast ? 1 : -1) * 5;
          bike.x = [-3.5, -13, 18, 14][i];
        }
        if (level === 3 && i === 4) {
          bike.weave = true;
          bike.east = true;
          bike.dir = 1;
          bike.z = 2.45;
          bike.x = -20;
          bike.speed = 6;
          bike.reckless = true;
        }
        if (level === 3 && i === 5) bike.x = 24;
      } else {
        bike.x = -24 + i * 13;
        bike.speed = (laneEast ? 1 : -1) * (5.0 + (i % 2) * 1.5);
      }
      built.g.position.set(bike.x, 0.12, bike.z);
      built.g.rotation.y = bike.reckless ? Math.PI / 2 : laneEast ? Math.PI / 2 : -Math.PI / 2;
      map1Group.add(built.g);
      bikes.push(bike);
    }
    map1Bundle.bikes = bikes;
  }

  /* ----- Mưa vệt xiên ----- */
  const rainCount = 1100;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 3);
  for (let ri = 0; ri < rainCount; ri++) {
    rainPos[ri * 3] = -30 + Math.random() * 60;
    rainPos[ri * 3 + 1] = Math.random() * 16;
    rainPos[ri * 3 + 2] = -8 + Math.random() * 26;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainCanvas = document.createElement('canvas');
  rainCanvas.width = 32;
  rainCanvas.height = 64;
  const rg = rainCanvas.getContext('2d')!;
  rg.strokeStyle = 'rgba(215,238,255,0.95)';
  rg.lineWidth = 3;
  rg.lineCap = 'round';
  rg.beginPath();
  rg.moveTo(19, 2);
  rg.lineTo(13, 62);
  rg.stroke();
  rg.strokeStyle = 'rgba(215,238,255,0.35)';
  rg.lineWidth = 6;
  rg.beginPath();
  rg.moveTo(19, 2);
  rg.lineTo(13, 62);
  rg.stroke();

  const rain = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({
      size: 0.55,
      map: new THREE.CanvasTexture(rainCanvas),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      color: 0xd6ecff,
      sizeAttenuation: true,
    }),
  );
  rain.visible = false;
  scene.add(rain);

  /* ----- Va chạm ----- */
  const obstacles: ObstacleBox[] = [
    { x1: 1.6, x2: DRIVE.x1, z1: -3.3, z2: -0.62 },
    { x1: DRIVE.x2, x2: 9.0, z1: -3.3, z2: -0.62 },
    { x1: 3.3, x2: 16.9, z1: -9.4, z2: -5.9 },
    { x1: -16.2, x2: 8.55, z1: -3.65, z2: -3.15 },
    { x1: 11.65, x2: 17.9, z1: -3.65, z2: -3.15 },
    { x1: 8.52, x2: 9.18, z1: -3.72, z2: -3.08 },
    { x1: 11.02, x2: 11.68, z1: -3.72, z2: -3.08 },
    { x1: 7.02, x2: 7.58, z1: -3.68, z2: -3.12 },
    { x1: 12.62, x2: 13.18, z1: -3.68, z2: -3.12 },
    { x1: 6.32, x2: 6.58, z1: -0.7, z2: -0.4 },
    { x1: -8.5, x2: -7.8, z1: 8.95, z2: 9.65 },
    { x1: -3.45, x2: -3.05, z1: 8.15, z2: 8.55 },
    { x1: -13.3, x2: -10.3, z1: 11.45, z2: 12.6 },
    { x1: -9.1, x2: -7.2, z1: 12.6, z2: 13.7 },
    { x1: -16.2, x2: 16.5, z1: 13.5, z2: 17.2 },
    { x1: 3.95, x2: 6.05, z1: -3.95, z2: 0.75, truckPark: true },
    { x1: 13.55, x2: 14.25, z1: -2.45, z2: -1.75 },
    { x1: -11.35, x2: -10.65, z1: -1.75, z2: -1.05 },
    { x1: -13.85, x2: -13.15, z1: 10.25, z2: 10.95 },
    { x1: 14.15, x2: 14.85, z1: -1.55, z2: -0.85 },
    { x1: -9.85, x2: -9.15, z1: 10.65, z2: 11.35 },
    { x1: 13.45, x2: 14.15, z1: 9.85, z2: 10.55 },
    { x1: -15.15, x2: -14.45, z1: -2.15, z2: -1.45 },
    { x1: -0.15, x2: 0.55, z1: -2.55, z2: -1.85 },
    { x1: -9.2, x2: -8.8, z1: 8.1, z2: 8.5 },
    { x1: 1.8, x2: 2.2, z1: 8.1, z2: 8.5 },
    { x1: 12.8, x2: 13.2, z1: 8.1, z2: 8.5 },
    { x1: -2.2, x2: -1.8, z1: -0.7, z2: -0.4 },
    { x1: 6.25, x2: 6.65, z1: -0.72, z2: -0.38 },
    { x1: 5.9, x2: 7.9, z1: -3.3, z2: -1.7 },
    { x1: 6.6, x2: 8.35, z1: -3.15, z2: -1.25 },
    { x1: 6.45, x2: 8.35, z1: -1.5, z2: -0.62 },
    { x1: 11.5, x2: 12.9, z1: -3.2, z2: -1.85 },
    { x1: -10.6, x2: -8.6, z1: -2.5, z2: -1.8 },
  ];

  // Note: GATE_ZONE is referenced via import for future callers if needed
  void GATE_ZONE;

  const map1StaticCircles: CircleObstacle[] = [{ x: -2.9, z: 8.6, r: 0.38 }];

  const map1Bundle: WorldMapBundle = {
    root: map1Group,
    obstacles,
    staticCircles: map1StaticCircles,
    teacher,
    walkers,
    cyclists,
    flag,
    flagBase,
    excavator,
    workers,
    truck,
    truckData,
    beaconMat,
    beaconLight,
    warnSign,
    warnSignMainMat,
    warnSignAltMat,
    pedLight,
    waitMat,
    crossRing,
    goalRing,
    goalStar,
    sparks,
    guideGroup,
    guideDots,
    guideArrow,
    treeTops,
    puddles,
    puddleRings,
    ripples,
    cars,
    bikes,
    spawnCars: spawnMap1Cars,
    spawnBikes: spawnMap1Bikes,
  };

  const sharedHelpers: SharedSceneHelpers = {
    maxAniso,
    mat,
    glassMat,
    tileMats,
    stoneTex,
    softDotTex,
    asphaltMat,
    concreteMat,
    dirtMat,
    vnFlagTex,
    textTexture,
    buildCar,
    buildBike,
  };

  const map2Bundle = createMap2Bundle(sharedHelpers);
  scene.add(map2Bundle.root);

  let activeBundle: WorldMapBundle = map1Bundle;

  const spawnCars = (count: number, jam: boolean): void => {
    activeBundle.spawnCars(count, jam);
    world.cars = activeBundle.cars;
  };

  const spawnBikes = (count: number, jam: boolean, level: number): void => {
    activeBundle.spawnBikes(count, jam, level);
    world.bikes = activeBundle.bikes;
  };

  const setActiveMap = (mapId: MapId): void => {
    if (world.activeMapId === mapId) return;
    const prev = activeBundle;
    prev.cars.forEach((c) => prev.root.remove(c.g));
    prev.cars = [];
    prev.bikes.forEach((b) => prev.root.remove(b.g));
    prev.bikes = [];

    activeBundle = mapId === 1 ? map1Bundle : map2Bundle;
    map1Bundle.root.visible = mapId === 1;
    map2Bundle.root.visible = mapId === 2;
    world.activeMapId = mapId;
    hemi.groundColor.setHex(mapId === 2 ? 0xdbe3ec : 0x7fae62);
    const shHalf = mapId === 2 ? 29 : 26;
    sun.shadow.camera.left = -shHalf;
    sun.shadow.camera.right = shHalf;
    sun.shadow.camera.top = shHalf;
    sun.shadow.camera.bottom = -shHalf;
    sun.shadow.camera.far = mapId === 2 ? 80 : 70;
    sun.shadow.camera.updateProjectionMatrix();
    clouds.forEach((c) => {
      c.g.visible = mapId === 1;
    });
    birds.forEach((b) => {
      b.g.visible = mapId === 1;
    });
    motes.visible = mapId === 1;
    sunGlow.visible = mapId === 1;

    world.obstacles = activeBundle.obstacles;
    world.staticCircles = activeBundle.staticCircles;
    world.teacher = activeBundle.teacher;
    world.walkers = activeBundle.walkers;
    world.cyclists = activeBundle.cyclists;
    world.flag = activeBundle.flag;
    world.flagBase = activeBundle.flagBase;
    world.excavator = activeBundle.excavator;
    world.workers = activeBundle.workers;
    world.truck = activeBundle.truck;
    world.truckData = activeBundle.truckData;
    world.beaconMat = activeBundle.beaconMat;
    world.beaconLight = activeBundle.beaconLight;
    world.warnSign = activeBundle.warnSign;
    world.warnSignMainMat = activeBundle.warnSignMainMat;
    world.warnSignAltMat = activeBundle.warnSignAltMat;
    world.pedLight = activeBundle.pedLight;
    world.waitMat = activeBundle.waitMat;
    world.crossRing = activeBundle.crossRing;
    world.goalRing = activeBundle.goalRing;
    world.goalStar = activeBundle.goalStar;
    world.sparks = activeBundle.sparks;
    world.guideGroup = activeBundle.guideGroup;
    world.guideDots = activeBundle.guideDots;
    world.guideArrow = activeBundle.guideArrow;
    world.treeTops = activeBundle.treeTops;
    world.puddles = activeBundle.puddles;
    world.puddleRings = activeBundle.puddleRings;
    world.ripples = activeBundle.ripples;
    world.cars = activeBundle.cars;
    world.bikes = activeBundle.bikes;
  };

  let customMap2Loaded = false;
  let customGlbFloorY = -0.38;

  const disposeGroupResources = (grp: THREE.Object3D): void => {
    grp.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (!m) return;
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) std.map.dispose();
          if (std.normalMap) std.normalMap.dispose();
          if (std.roughnessMap) std.roughnessMap.dispose();
          if (std.metalnessMap) std.metalnessMap.dispose();
          m.dispose();
        });
      }
    });
  };

  const setMap2VisualMode = (useCustomGlb: boolean): void => {
    const showCustom = Boolean(useCustomGlb && customMap2Loaded);
    if (map2Bundle.customGlbGroup) {
      map2Bundle.customGlbGroup.visible = showCustom;
    }
    if (map2Bundle.proceduralGroup) {
      map2Bundle.proceduralGroup.visible = !showCustom;
    }
    if (map2Bundle.studioFloor) {
      map2Bundle.studioFloor.position.y = showCustom ? customGlbFloorY : -0.38;
    }
    if (map2Bundle.gameplayPadsGroup) {
      map2Bundle.gameplayPadsGroup.position.y = showCustom ? 0.13 : 0;
    }
    map2Bundle.guideGroup.position.y = showCustom ? 0.12 : 0;
    map2Bundle.crossRing.position.y = showCustom ? 0.34 : 0.21;
    map2Bundle.goalRing.position.y = showCustom ? 0.34 : 0.21;
  };

  const clearMap2Glb = (): void => {
    if (map2Bundle.customGlbGroup) {
      while (map2Bundle.customGlbGroup.children.length > 0) {
        const child = map2Bundle.customGlbGroup.children[0];
        disposeGroupResources(child);
        map2Bundle.customGlbGroup.remove(child);
      }
      map2Bundle.customGlbGroup.visible = false;
    }
    customMap2Loaded = false;
    customGlbFloorY = -0.38;
    setMap2VisualMode(false);
  };

  const estimateGlbRoadPlateauY = (model: THREE.Object3D, bbox: THREE.Box3): number => {
    const minY = bbox.min.y;
    const h = Math.max(0.001, bbox.max.y - minY);
    const binCount = 120;
    const bins = new Int32Array(binCount);
    const v = new THREE.Vector3();

    model.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const pos = mesh.geometry?.attributes?.position;
      if (!pos || pos.count === 0) return;
      const stride = Math.max(1, Math.floor(pos.count / 12000));
      for (let i = 0; i < pos.count; i += stride) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        const norm = (v.y - minY) / h;
        const bin = Math.min(binCount - 1, Math.max(0, Math.floor(norm * binCount)));
        bins[bin]++;
      }
    });

    const startBin = Math.floor(binCount * 0.06);
    const endBin = Math.ceil(binCount * 0.48);
    let bestBin = -1;
    let bestHits = 0;
    for (let b = startBin; b <= endBin && b < binCount; b++) {
      if (bins[b] > bestHits) {
        bestHits = bins[b];
        bestBin = b;
      }
    }
    if (bestBin >= 0) {
      return minY + ((bestBin + 0.5) / binCount) * h;
    }
    return minY + h * 0.18;
  };

  const loadMap2GlbBuffer = async (buffer: ArrayBuffer): Promise<void> => {
    const loader = new GLTFLoader();
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      loader.parse(buffer.slice(0), '', resolve, reject);
    });
    clearMap2Glb();
    const model = gltf.scene;
    model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = true;
        const hasVertexColor = Boolean(mesh.geometry?.attributes?.color);
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial | undefined;
          if (!std) return;
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.anisotropy = maxAniso;
          }
          if (std.normalMap) std.normalMap.anisotropy = maxAniso;
          if (std.roughnessMap) std.roughnessMap.anisotropy = maxAniso;
          if (std.metalnessMap) std.metalnessMap.anisotropy = maxAniso;
          if (hasVertexColor) {
            std.vertexColors = true;
            std.color.setHex(0xffffff);
            std.roughness = Math.max(std.roughness ?? 0.82, 0.8);
            std.metalness = Math.min(std.metalness ?? 0, 0.04);
            std.envMapIntensity = 0.42;
            std.needsUpdate = true;
          } else if (!std.map) {
            std.color.setHex(0xdce3ec);
            std.roughness = Math.max(std.roughness ?? 0.85, 0.85);
            std.envMapIntensity = 0.45;
            std.needsUpdate = true;
          }
        });
      }
    });
    model.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    bbox.getSize(size);
    bbox.getCenter(center);

    const plateauY = estimateGlbRoadPlateauY(model, bbox);

    // Fit cleanly onto the 36m x 32m Map 2 footprint and align dominant road surface to y = 0.08
    const sx = size.x > 0.001 ? 36 / size.x : 1;
    const sz = size.z > 0.001 ? 32 / size.z : 1;
    const uniformScale = Math.min(sx, sz);
    const posY = 0.08 - plateauY * uniformScale;
    model.scale.setScalar(uniformScale);
    model.position.set(-center.x * uniformScale, posY, -center.z * uniformScale);

    const alignedMinY = bbox.min.y * uniformScale + posY;
    customGlbFloorY = Math.min(-0.38, alignedMinY - 0.02);

    if (map2Bundle.customGlbGroup) {
      map2Bundle.customGlbGroup.add(model);
    }
    customMap2Loaded = true;
    setMap2VisualMode(true);
  };

  const loadMap2Glb = async (file: File): Promise<void> => {
    const buffer = await file.arrayBuffer();
    await loadMap2GlbBuffer(buffer);
  };

  const world: WorldScene = {
    scene,
    camera,
    renderer,
    isSoftwareGl,
    activeMapId: 1,
    hemi,
    sun,
    skyTexDay,
    skyTexRain,
    skyTexMap2,
    sunGlow,
    motes,
    moteGeo,
    moteBase,
    moteCount,
    clouds,
    birds,
    treeTops,
    flag,
    flagBase,
    excavator,
    workers,
    teacher,
    walkers,
    cyclists,
    player,
    playerLimbs,
    dustGeo,
    dustPos,
    truck,
    truckData,
    beaconMat,
    beaconLight,
    warnSign,
    warnSignMainMat,
    warnSignAltMat,
    pedLight,
    waitMat,
    crossRing,
    goalRing,
    goalStar,
    sparks,
    guideGroup,
    guideDots,
    guideArrow,
    puddles,
    puddleRings,
    ripples,
    rain,
    rainGeo,
    rainCount,
    obstacles,
    staticCircles: map1StaticCircles,
    cars,
    bikes,
    spawnCars,
    spawnBikes,
    setActiveMap,
    loadMap2Glb,
    loadMap2GlbBuffer,
    setMap2VisualMode,
    clearMap2Glb,
    hasCustomMap2Glb: () => customMap2Loaded,
    dispose: () => {
      clearMap2Glb();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            const std = m as THREE.MeshStandardMaterial;
            if (std.map) std.map.dispose();
            m.dispose();
          });
        }
      });
      skyTexDay.dispose();
      skyTexRain.dispose();
      skyTexMap2.dispose();
      softDotTex.dispose();
      stoneTex.dispose();
      vnFlagTex.dispose();
      if (envRT) envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };

  return world;
}
