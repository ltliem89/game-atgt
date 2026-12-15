import * as THREE from 'three';
import {
  MAP2_CROSS1,
  MAP2_CROSS2,
  MAP2_DRIVE,
  MAP2_EW_ROAD,
  MAP2_GATE_ZONE,
  MAP2_HALF_D,
  MAP2_HALF_W,
  MAP2_MEDIAN,
  MAP2_NS_ROAD,
  MAP2_SOUTH_STUB,
  MAP2_START_POS,
  MAP2_TRUCK_HOME,
  MAP2_WAIT_ZONE,
} from './types';
import {
  CircleObstacle,
  CyclistEntity,
  MovingVehicle,
  ObstacleBox,
  SharedSceneHelpers,
  WalkerEntity,
  WorldMapBundle,
} from './sceneTypes';

export function createMap2Bundle(h: SharedSceneHelpers): WorldMapBundle {
  const root = new THREE.Group();
  root.visible = false;

  const proceduralGroup = new THREE.Group();
  root.add(proceduralGroup);

  const customGlbGroup = new THREE.Group();
  customGlbGroup.visible = false;
  root.add(customGlbGroup);

  const {
    mat,
    glassMat,
    tileMats,
    stoneTex,
    softDotTex,
    asphaltMat,
    dirtMat,
    vnFlagTex,
    textTexture,
    buildCar,
    buildBike,
  } = h;

  const box = (
    w: number,
    ht: number,
    d: number,
    material: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    parent: THREE.Object3D = proceduralGroup,
    castShadow = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, ht, d), material);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const cyl = (
    rt: number,
    rb: number,
    ht: number,
    material: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    parent: THREE.Object3D = proceduralGroup,
    seg = 20,
    castShadow = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, ht, seg), material);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const flat = (
    w: number,
    d: number,
    material: THREE.Material,
    x: number,
    z: number,
    y = 0.02,
    parent: THREE.Object3D = proceduralGroup,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  /* ----- High-DPI Canvas Sign Builder ----- */
  const crispSignTex = (
    lines: Array<{ text: string; size?: number }>,
    opts: { bg?: string; border?: string; fg?: string; w?: number; h?: number } = {},
  ): THREE.CanvasTexture => {
    const cw = opts.w ?? 1024;
    const ch = opts.h ?? 384;
    const cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = opts.bg || '#1463a8';
    ctx.fillRect(0, 0, cw, ch);

    if (opts.border !== 'none') {
      ctx.strokeStyle = opts.border || '#ffffff';
      ctx.lineWidth = Math.max(12, Math.round(ch * 0.045));
      const pad = ctx.lineWidth / 2 + 4;
      ctx.strokeRect(pad, pad, cw - pad * 2, ch - pad * 2);
    }

    ctx.fillStyle = opts.fg || '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((ln, i) => {
      const fSize = ln.size ?? Math.round(ch * 0.42);
      ctx.font = `900 ${fSize}px Fredoka, Nunito, system-ui, sans-serif`;
      ctx.fillText(ln.text, cw / 2, (ch * (i + 1)) / (n + 1) + 2, cw - 64);
    });

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = h.maxAniso;
    return tex;
  };

  const sign = (
    lines: Array<{ text: string; size?: number }>,
    w: number,
    ht: number,
    x: number,
    y: number,
    z: number,
    opts: { bg?: string; border?: string; fg?: string; cw?: number; ch?: number } = {},
    parent: THREE.Object3D = proceduralGroup,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, ht),
      new THREE.MeshStandardMaterial({
        map: crispSignTex(lines, {
          bg: opts.bg,
          border: opts.border,
          fg: opts.fg,
          w: opts.cw ?? 1024,
          h: opts.ch ?? Math.round((1024 * ht) / Math.max(0.2, w)),
        }),
        roughness: 0.52,
      }),
    );
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  /* ----- Procedural Paver, Umbrella & Markings Textures ----- */
  const makeSidewalkMat = (repeatX: number, repeatY: number, tint = '#e5e0d5'): THREE.MeshStandardMaterial => {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const shade = ((r + c) % 2 === 0 ? 5 : -5) + ((r * 3 + c) % 3) * 2;
        ctx.fillStyle = `rgba(${shade > 0 ? 255 : 0}, ${shade > 0 ? 255 : 0}, ${shade > 0 ? 255 : 0}, ${Math.abs(shade) / 140})`;
        ctx.fillRect(c * tile + 3, r * tile + 3, tile - 6, tile - 6);
      }
    }
    ctx.strokeStyle = 'rgba(115, 110, 102, 0.5)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 512; i += tile) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = h.maxAniso;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88 });
  };

  const makeUmbrellaTex = (c1 = '#1d70b8', c2 = '#f8fafc'): THREE.CanvasTexture => {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 128;
    const ctx = cv.getContext('2d')!;
    const segs = 8;
    const sw = 512 / segs;
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i % 2 === 0 ? c1 : c2;
      ctx.fillRect(i * sw, 0, sw, 128);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = h.maxAniso;
    return tex;
  };

  const makeRoadArrowTex = (dir: 'right' | 'left' | 'up' | 'down'): THREE.CanvasTexture => {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.save();
    ctx.translate(64, 64);
    if (dir === 'right') ctx.rotate(Math.PI / 2);
    else if (dir === 'left') ctx.rotate(-Math.PI / 2);
    else if (dir === 'down') ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(26, -12);
    ctx.lineTo(10, -12);
    ctx.lineTo(10, 48);
    ctx.lineTo(-10, 48);
    ctx.lineTo(-10, -12);
    ctx.lineTo(-26, -12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = h.maxAniso;
    return t;
  };

  const makeWaitPadTex = (): THREE.CanvasTexture => {
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.save();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 28;
    ctx.strokeRect(14, 14, 996, 484);
    ctx.beginPath();
    ctx.rect(0, 0, 1024, 34);
    ctx.rect(0, 478, 1024, 34);
    ctx.clip();
    ctx.fillStyle = '#1f2937';
    for (let sx = -80; sx < 1120; sx += 76) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 38, 0);
      ctx.lineTo(sx + 6, 512);
      ctx.lineTo(sx - 32, 512);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#14324a';
    ctx.font = '900 80px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KHU VỰC CHỜ AN TOÀN', 512, 214);
    ctx.font = '800 54px Nunito, sans-serif';
    ctx.fillText('✋ DỪNG CHỜ XE TẢI', 512, 346);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = h.maxAniso;
    return t;
  };

  const makeBlindPadTex = (): THREE.CanvasTexture => {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 512, 512);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let s = -400; s < 950; s += 68) {
      ctx.beginPath();
      ctx.moveTo(s, 0);
      ctx.lineTo(s + 32, 0);
      ctx.lineTo(s - 240, 512);
      ctx.lineTo(s - 272, 512);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 492);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(166, 300, 180, 82);
    ctx.fillRect(190, 382, 132, 38);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(204, 390, 104, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 50px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VÙNG NGUY HIỂM', 256, 126);
    ctx.fillText('ĐIỂM MÙ', 256, 198);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = h.maxAniso;
    return t;
  };

  const makeStopStencilTex = (): THREE.CanvasTexture => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.font = '900 84px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STOP', 128, 64);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = h.maxAniso;
    return t;
  };

  /* ----- 1. Studio Backdrop & Chamfered Urban Diorama Slab (48m x 42m) ----- */
  const studioFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 220),
    mat(0xeef2f7, 0.96),
  );
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.position.set(0, -0.38, 0);
  studioFloor.receiveShadow = true;
  root.add(studioFloor);

  const gameplayPadsGroup = new THREE.Group();
  root.add(gameplayPadsGroup);

  {
    const W = MAP2_HALF_W;
    const D = MAP2_HALF_D;
    const ch = 2.4;
    const baseShape = new THREE.Shape();
    baseShape.moveTo(-W + ch, D);
    baseShape.lineTo(W - ch, D);
    baseShape.lineTo(W, D - ch);
    baseShape.lineTo(W, -D + ch);
    baseShape.lineTo(W - ch, -D);
    baseShape.lineTo(-W + ch, -D);
    baseShape.lineTo(-W, -D + ch);
    baseShape.lineTo(-W, D - ch);
    baseShape.closePath();

    const darkCore = new THREE.Mesh(
      new THREE.ExtrudeGeometry(baseShape, { depth: 0.34, bevelEnabled: false }),
      mat(0x3f4754, 0.92),
    );
    darkCore.rotation.x = -Math.PI / 2;
    darkCore.position.y = -0.38;
    darkCore.castShadow = true;
    darkCore.receiveShadow = true;
    proceduralGroup.add(darkCore);

    const stoneRim = new THREE.Mesh(
      new THREE.ExtrudeGeometry(baseShape, { depth: 0.08, bevelEnabled: false }),
      mat(0x9aa3af, 0.84),
    );
    stoneRim.rotation.x = -Math.PI / 2;
    stoneRim.position.y = -0.04;
    stoneRim.receiveShadow = true;
    proceduralGroup.add(stoneRim);
  }

  /* ----- 2. Expanded Road Network (12m Boulevard, 7m North Ave, 4.2m Offset South Stub) ----- */
  const ewW = MAP2_HALF_W * 2;
  const ewD = MAP2_EW_ROAD.z2 - MAP2_EW_ROAD.z1;
  const ewCz = (MAP2_EW_ROAD.z1 + MAP2_EW_ROAD.z2) / 2;
  box(ewW, 0.12, ewD, asphaltMat, 0, 0.0, ewCz, proceduralGroup, false);

  const nsW = MAP2_NS_ROAD.x2 - MAP2_NS_ROAD.x1;
  const nsCx = (MAP2_NS_ROAD.x1 + MAP2_NS_ROAD.x2) / 2;
  const nsD = MAP2_EW_ROAD.z1 - -MAP2_HALF_D;
  box(nsW, 0.125, nsD, asphaltMat, nsCx, 0.002, (-MAP2_HALF_D + MAP2_EW_ROAD.z1) / 2, proceduralGroup, false);

  const ssW = MAP2_SOUTH_STUB.x2 - MAP2_SOUTH_STUB.x1;
  const ssCx = (MAP2_SOUTH_STUB.x1 + MAP2_SOUTH_STUB.x2) / 2;
  const ssD = MAP2_HALF_D - MAP2_EW_ROAD.z2;
  box(ssW, 0.125, ssD, asphaltMat, ssCx, 0.002, (MAP2_EW_ROAD.z2 + MAP2_HALF_D) / 2, proceduralGroup, false);

  const roadLineMat = mat(0xf8fafc, 0.68);
  const centerYellowMat = mat(0xf4b400, 0.65);
  const zebraMat = mat(0xffffff, 0.68);

  const arrowRightMat = new THREE.MeshBasicMaterial({ map: makeRoadArrowTex('right'), transparent: true });
  const arrowLeftMat = new THREE.MeshBasicMaterial({ map: makeRoadArrowTex('left'), transparent: true });
  const arrowUpMat = new THREE.MeshBasicMaterial({ map: makeRoadArrowTex('up'), transparent: true });
  const arrowDownMat = new THREE.MeshBasicMaterial({ map: makeRoadArrowTex('down'), transparent: true });

  // Double yellow centerline + lane arrows + STOP bar on North Branch (X: -8.2 .. -1.2)
  for (let lz = -19.8; lz <= -5.4; lz += 2.8) {
    flat(0.12, 2.2, centerYellowMat, nsCx - 0.11, lz, 0.08);
    flat(0.12, 2.2, centerYellowMat, nsCx + 0.11, lz, 0.08);
  }
  flat(0.95, 1.4, arrowDownMat, -6.45, -14.5, 0.085);
  flat(0.95, 1.4, arrowDownMat, -6.45, -8.5, 0.085);
  flat(0.95, 1.4, arrowUpMat, -2.95, -14.5, 0.085);
  flat(0.95, 1.4, arrowUpMat, -2.95, -7.8, 0.085);
  flat(2.1, 0.95, new THREE.MeshBasicMaterial({ map: makeStopStencilTex(), transparent: true }), -2.95, -5.8, 0.086);
  flat(3.1, 0.24, roadLineMat, -2.95, -4.95, 0.086);

  // Octagonal STOP sign on NE corner of North Branch
  {
    const stopPost = new THREE.Group();
    stopPost.position.set(-0.55, 0.16, -5.2);
    proceduralGroup.add(stopPost);
    cyl(0.045, 0.055, 2.1, mat(0x4b5563, 0.5, 0.4), 0, 1.05, 0, stopPost, 8);
    const oct = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.06, 8),
      new THREE.MeshStandardMaterial({
        map: crispSignTex([{ text: 'STOP', size: 170 }], { bg: '#d62828', border: '#ffffff', w: 512, h: 512 }),
        roughness: 0.45,
      }),
    );
    oct.rotation.x = Math.PI / 2;
    oct.position.set(0, 2.2, 0);
    stopPost.add(oct);
  }

  // Dashed lane lines & directional arrows on E-W Boulevard
  for (let lx = -22.5; lx <= 22.5; lx += 3.3) {
    if (lx > -8.2 && lx < -0.2) continue;
    if (lx > 16.3 && lx < 20.1) continue;
    flat(1.5, 0.12, roadLineMat, lx, -0.05, 0.08);
    flat(1.5, 0.12, roadLineMat, lx, 7.25, 0.08);
  }
  [-19.5, -12.5, 5.5, 12.5].forEach((ax) => {
    flat(1.3, 0.85, arrowLeftMat, ax, -1.25, 0.085);
    flat(1.3, 0.85, arrowRightMat, ax, 6.15, 0.085);
  });

  // North Branch Zebra (Z: -4.4 .. -2.7)
  for (let cx = -7.75; cx <= -1.65; cx += 0.92) {
    flat(0.5, 1.65, zebraMat, cx, -3.55, 0.085);
  }

  // South Stub Centerline + Crosswalk 1 (X: -0.2 .. 4.0, Z: 14.6 .. 18.4)
  for (let lz = 10.6; lz <= 13.8; lz += 1.6) {
    flat(0.11, 1.0, centerYellowMat, ssCx, lz, 0.08);
  }
  for (let cz = MAP2_CROSS1.z1 + 0.35; cz <= MAP2_CROSS1.z2 - 0.35; cz += 0.88) {
    flat(3.45, 0.48, zebraMat, ssCx, cz, 0.085);
  }
  flat(0.24, 3.8, roadLineMat, MAP2_SOUTH_STUB.x1 - 0.35, 16.5, 0.08);

  // Central Refuge Crosswalk across Boulevard (X: -4.2 .. -0.6)
  for (let cx = -3.9; cx <= -0.9; cx += 0.78) {
    flat(0.45, 3.9, zebraMat, cx, -0.05, 0.085);
    flat(0.45, 3.9, zebraMat, cx, 7.25, 0.085);
  }

  // Crosswalk 2 East Boulevard (X: 16.8 .. 19.6, Z: -2.4 .. 9.6)
  for (let cz = MAP2_EW_ROAD.z1 + 0.45; cz <= MAP2_EW_ROAD.z2 - 0.45; cz += 0.88) {
    if (cz > MAP2_MEDIAN.z1 - 0.25 && cz < MAP2_MEDIAN.z2 + 0.25) continue;
    flat(2.4, 0.48, zebraMat, (MAP2_CROSS2.x1 + MAP2_CROSS2.x2) / 2, cz, 0.085);
  }
  flat(2.6, 0.24, roadLineMat, (MAP2_CROSS2.x1 + MAP2_CROSS2.x2) / 2, MAP2_EW_ROAD.z2 + 0.35, 0.08);

  /* ----- 3. Lush Planted Median (2.6m wide) + Pedestrian Refuge Island ----- */
  const flowerColors = [0xff4d6d, 0xffd166, 0xff8fab, 0xf77f00, 0xffffff];
  const medianSegments: Array<[number, number, number[]]> = [
    [-23.4, -4.7, [-21.2, -15.4, -9.8, -6.2]],
    [-0.1, 16.4, [2.2, 6.8, 11.2, 14.8]],
    [20.0, 23.4, [21.7]],
  ];
  const medZ = (MAP2_MEDIAN.z1 + MAP2_MEDIAN.z2) / 2;
  const medD = MAP2_MEDIAN.z2 - MAP2_MEDIAN.z1;

  const treeTops: THREE.Object3D[] = [];
  const leafMats = [
    mat(0x2e7d43, 0.92),
    mat(0x43a854, 0.92),
    mat(0x58b957, 0.88),
    mat(0x66bb6a, 0.88),
  ];

  const makeTree = (x: number, z: number, s = 1, withPlanter = false) => {
    const g = new THREE.Group();
    if (withPlanter) {
      box(0.9 * s, 0.09, 0.9 * s, mat(0xb8b2a6, 0.9), 0, 0.045, 0, g, false);
      box(0.66 * s, 0.1, 0.66 * s, mat(0x4d7c3f, 0.95), 0, 0.05, 0, g, false);
    }
    cyl(0.11 * s, 0.17 * s, 1.25 * s, mat(0x734b2a, 0.95), 0, 0.62 * s, 0, g, 8);
    const canopyClusters: Array<[number, number, number, number, number]> = [
      [0, 1.65, 0, 0.76, 0],
      [0.38, 1.56, 0.22, 0.54, 1],
      [-0.38, 1.52, -0.2, 0.52, 2],
      [0.15, 2.02, -0.15, 0.55, 3],
      [-0.2, 1.92, 0.26, 0.48, 1],
    ];
    canopyClusters.forEach(([lx, ly, lz, lr, mi], idx) => {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(lr * s, 11, 9), leafMats[mi]);
      ball.position.set(lx * s, ly * s, lz * s);
      ball.castShadow = idx < 2;
      g.add(ball);
      treeTops.push(ball);
    });
    g.position.set(x, 0.16, z);
    proceduralGroup.add(g);
  };

  medianSegments.forEach(([x1, x2, treeXs]) => {
    const mw = x2 - x1;
    const mx = (x1 + x2) / 2;
    box(mw, 0.24, medD, mat(0xf4b400, 0.72), mx, 0.12, medZ, proceduralGroup);
    box(mw - 0.18, 0.26, medD - 0.2, mat(0xd1d5db, 0.85), mx, 0.13, medZ, proceduralGroup, false);
    box(mw - 0.34, 0.08, medD - 0.4, mat(0x52a447, 0.95), mx, 0.27, medZ, proceduralGroup, false);
    for (let bx = x1 + 0.5; bx <= x2 - 0.5; bx += 0.95) {
      const bush = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 9, 7),
        mat(Math.round(bx * 2) % 2 === 0 ? 0x2e7d43 : 0x43a854, 0.9),
      );
      bush.position.set(bx, 0.44, medZ + Math.sin(bx * 2.4) * 0.32);
      bush.scale.y = 0.78;
      proceduralGroup.add(bush);
      for (let f = 0; f < 2; f++) {
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 6, 5),
          mat(flowerColors[Math.abs(Math.round(bx * 3 + f)) % flowerColors.length], 0.6),
        );
        fl.position.set(bx + (f === 0 ? -0.15 : 0.15), 0.54, medZ - 0.28 + f * 0.56);
        proceduralGroup.add(fl);
      }
    }
    treeXs.forEach((tx) => makeTree(tx, medZ + 0.04, 0.92, false));
  });

  // Central Pedestrian Refuge Island
  {
    const ix = -2.4;
    const iw = 3.8;
    box(iw, 0.24, 2.2, mat(0xd1d5db, 0.85), ix, 0.12, medZ, proceduralGroup);
    box(iw - 0.22, 0.04, 2.0, mat(0xe4dfd5, 0.85), ix, 0.25, medZ, proceduralGroup, false);
    const railMat = mat(0x1e8449, 0.5, 0.3);
    [-4.15, -0.65].forEach((rx) => {
      box(0.08, 0.07, 1.85, railMat, rx, 0.88, medZ, proceduralGroup);
      box(0.08, 0.05, 1.85, railMat, rx, 0.54, medZ, proceduralGroup, false);
      [-0.8, 0, 0.8].forEach((rz) => {
        cyl(0.035, 0.035, 0.72, railMat, rx, 0.52, medZ + rz, proceduralGroup, 6, false);
      });
    });
    cyl(0.04, 0.04, 1.4, mat(0x4b5563, 0.5), -0.5, 0.82, medZ, proceduralGroup, 8, false);
    const keepSign = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16),
      new THREE.MeshStandardMaterial({
        map: crispSignTex([{ text: '↘', size: 190 }], { bg: '#1463a8', border: '#ffffff', w: 256, h: 256 }),
        roughness: 0.45,
      }),
    );
    keepSign.rotation.x = Math.PI / 2;
    keepSign.position.set(-0.5, 1.54, medZ);
    proceduralGroup.add(keepSign);
  }

  /* ----- 4. 4 Deep Urban Quadrant Sidewalks (48m x 42m footprint) ----- */
  // SW block: X [-24 .. -0.2], Z [9.6 .. 21.0] (23.8m x 11.4m)
  box(23.8, 0.22, 11.4, makeSidewalkMat(12, 6), -12.1, 0.05, 15.3, proceduralGroup, false);
  // SE block: X [4.0 .. 24.0], Z [9.6 .. 21.0] (20.0m x 11.4m)
  box(20.0, 0.22, 11.4, makeSidewalkMat(10, 6), 14.0, 0.05, 15.3, proceduralGroup, false);
  // NW block: X [-24 .. -8.2], Z [-21.0 .. -2.4] (15.8m x 18.6m)
  box(15.8, 0.22, 18.6, makeSidewalkMat(8, 9), -16.1, 0.05, -11.7, proceduralGroup, false);
  // NE block: X [-1.2 .. 24.0], Z [-21.0 .. -2.4] (25.2m x 18.6m)
  box(25.2, 0.22, 18.6, makeSidewalkMat(12.5, 9), 11.4, 0.05, -11.7, proceduralGroup, false);

  // Crisp yellow curb edging along boulevard & side street corners
  box(23.8, 0.04, 0.16, centerYellowMat, -12.1, 0.165, 9.68, proceduralGroup, false);
  box(20.0, 0.04, 0.16, centerYellowMat, 14.0, 0.165, 9.68, proceduralGroup, false);
  box(15.8, 0.04, 0.16, centerYellowMat, -16.1, 0.165, -2.48, proceduralGroup, false);
  box(25.2, 0.04, 0.16, centerYellowMat, 11.4, 0.165, -2.48, proceduralGroup, false);

  // Blind-spot pad & Yellow Safe Wait Zone (mounted on gameplayPadsGroup)
  const blindPad = flat(
    MAP2_DRIVE.x2 - MAP2_DRIVE.x1,
    3.6,
    new THREE.MeshStandardMaterial({
      map: makeBlindPadTex(),
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    MAP2_DRIVE.cx,
    16.6,
    0.2,
    gameplayPadsGroup,
  );
  blindPad.renderOrder = 2;
  flat(MAP2_DRIVE.x2 - MAP2_DRIVE.x1, 4.9, mat(0x9a938a, 0.95), MAP2_DRIVE.cx, 12.35, 0.17, proceduralGroup);

  const waitMat = new THREE.MeshStandardMaterial({
    map: makeWaitPadTex(),
    roughness: 0.7,
    transparent: true,
    opacity: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const waitPad = flat(
    MAP2_WAIT_ZONE.x2 - MAP2_WAIT_ZONE.x1,
    MAP2_WAIT_ZONE.z2 - MAP2_WAIT_ZONE.z1,
    waitMat,
    (MAP2_WAIT_ZONE.x1 + MAP2_WAIT_ZONE.x2) / 2,
    (MAP2_WAIT_ZONE.z1 + MAP2_WAIT_ZONE.z2) / 2,
    0.21,
    gameplayPadsGroup,
  );
  waitPad.renderOrder = 2;

  /* ============================================================================
   * 5. SW QUADRANT — Commercial Streetfront (7 Distinct Multi-Part Structures)
   * ============================================================================ */

  // 5.1) Smart Bus Shelter (facing boulevard at X = -19.2, Z = 10.6)
  {
    const busStop = new THREE.Group();
    busStop.position.set(-19.2, 0.16, 10.7);
    proceduralGroup.add(busStop);
    cyl(0.055, 0.055, 2.25, mat(0x374151, 0.5, 0.5), -1.45, 1.12, -0.38, busStop, 8);
    cyl(0.055, 0.055, 2.25, mat(0x374151, 0.5, 0.5), 1.45, 1.12, -0.38, busStop, 8);
    box(3.3, 0.14, 1.4, mat(0x1d70b8, 0.42), 0, 2.3, 0.08, busStop);
    box(2.8, 1.5, 0.07, glassMat, 0, 1.32, -0.38, busStop, false);
    box(2.35, 0.11, 0.46, mat(0xd99b52, 0.75), 0, 0.48, -0.05, busStop);
    cyl(0.035, 0.035, 0.45, mat(0x374151, 0.5), -0.95, 0.24, -0.05, busStop, 6, false);
    cyl(0.035, 0.035, 0.45, mat(0x374151, 0.5), 0.95, 0.24, -0.05, busStop, 6, false);
    sign(
      [{ text: 'TRẠM XE BUÝT THÔNG MINH', size: 112 }],
      3.1,
      0.44,
      0,
      2.52,
      0.76,
      { bg: '#1463a8', border: '#ffffff', cw: 1024, ch: 180 },
      busStop,
    );
    // Seated students
    [-0.58, 0.52].forEach((sx, si) => {
      box(0.32, 0.38, 0.2, mat(si === 0 ? 0xf77f00 : 0x3a86ff, 0.7), sx, 0.72, -0.05, busStop, false);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(0xf2c49b, 0.65));
      hd.position.set(sx, 1.04, -0.05);
      busStop.add(hd);
      box(0.13, 0.28, 0.14, mat(0x33415c, 0.8), sx - 0.08, 0.36, 0.16, busStop, false).rotation.x = -0.5;
      box(0.13, 0.28, 0.14, mat(0x33415c, 0.8), sx + 0.08, 0.36, 0.16, busStop, false).rotation.x = -0.5;
    });
    // Bus Totem Pole
    cyl(0.05, 0.05, 2.5, mat(0x374151, 0.5), -2.25, 1.25, 0.2, busStop, 8);
    sign(
      [{ text: '🚌', size: 165 }, { text: 'XE BUÝT', size: 108 }],
      0.9,
      1.2,
      -2.25,
      2.12,
      0.26,
      { bg: '#1463a8', border: '#ffffff', cw: 512, ch: 640 },
      busStop,
    );
  }

  // Long Urban Bus parked in Westbound outer lane (Z = 1.15)
  {
    const bus = new THREE.Group();
    bus.position.set(-15.5, 0.12, 1.15);
    bus.rotation.y = -Math.PI / 2;
    proceduralGroup.add(bus);
    box(1.9, 1.56, 5.4, mat(0x1d70b8, 0.38, 0.2), 0, 1.05, 0, bus);
    box(1.94, 0.24, 5.44, mat(0xf8fafc, 0.45), 0, 1.82, 0, bus, false);
    box(1.96, 0.11, 5.38, mat(0xffd23f, 0.5), 0, 0.55, 0, bus, false);
    box(1.94, 0.62, 4.45, glassMat, 0, 1.28, 0.05, bus, false);
    box(1.7, 0.72, 0.08, glassMat, 0, 1.27, 2.71, bus, false);
    sign(
      [{ text: 'XE BUÝT HỌC ĐƯỜNG', size: 108 }],
      3.4,
      0.44,
      0.97,
      0.78,
      0,
      { bg: '#1463a8', border: 'none', cw: 1024, ch: 160 },
      bus,
    ).rotation.y = Math.PI / 2;
    [-0.86, 0.86].forEach((wx) => {
      [-1.75, 1.7].forEach((wz) => {
        const bw = cyl(0.35, 0.35, 0.22, mat(0x222222, 0.9), wx, 0.35, wz, bus, 12);
        bw.rotation.z = Math.PI / 2;
      });
    });
  }

  // 5.2) Pharmacy & Corner Flower Shop (West flank facing East, X = -22.2, Z = 16.5)
  {
    const pharm = new THREE.Group();
    pharm.position.set(-22.2, 0.16, 16.6);
    pharm.rotation.y = Math.PI / 2;
    proceduralGroup.add(pharm);
    box(3.4, 2.5, 2.1, mat(0xf0fdfa, 0.84), 0, 1.25, 0, pharm);
    box(3.6, 0.18, 2.35, mat(0x0f766e, 0.55), 0, 2.58, 0.04, pharm);
    box(2.7, 1.25, 0.1, glassMat, 0, 0.82, 1.05, pharm, false);
    box(3.3, 0.56, 0.14, mat(0x0d9488, 0.5), 0, 2.15, 1.04, pharm);
    sign(
      [{ text: '➕ NHÀ THUỐC', size: 165 }],
      3.15,
      0.5,
      0,
      2.15,
      1.12,
      { bg: '#0f766e', border: '#ffffff', cw: 1024, ch: 220 },
      pharm,
    );
    // Flower buckets out front
    [-1.1, -0.6, 0.7].forEach((fx, fi) => {
      cyl(0.2, 0.15, 0.32, mat(0xd97706, 0.75), fx, 0.16, 1.32, pharm, 10, false);
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 6),
        mat(flowerColors[fi % flowerColors.length], 0.7),
      );
      fl.position.set(fx, 0.42, 1.32);
      pharm.add(fl);
    });
  }

  // 5.3) Mini-Mart 24H (2-story convenience store + upper apartment, X = -19.2, Z = 13.0)
  {
    const mart = new THREE.Group();
    mart.position.set(-19.2, 0.16, 13.0);
    proceduralGroup.add(mart);
    box(3.8, 4.1, 2.5, mat(0xf8fafc, 0.85), 0, 2.05, 0, mart);
    box(4.0, 0.2, 2.75, mat(0x1d4ed8, 0.52), 0, 4.18, 0.04, mart);
    // Ground floor convenience glass + striped header
    box(3.3, 1.45, 0.1, glassMat, 0, 0.82, 1.25, mart, false);
    box(3.9, 0.24, 0.75, mat(0x1d4ed8, 0.5), 0, 1.72, 1.42, mart);
    box(3.9, 0.12, 0.16, mat(0xffd23f, 0.48), 0, 1.62, 1.78, mart, false);
    // 2nd floor windows & AC unit
    [-1.0, 0.0, 1.0].forEach((wx) => {
      box(0.7, 0.82, 0.08, glassMat, wx, 3.3, 1.26, mart, false);
      box(0.8, 0.08, 0.18, mat(0xcbd5e1, 0.7), wx, 2.86, 1.3, mart, false);
    });
    box(0.5, 0.34, 0.24, mat(0xe2e8f0, 0.6), 1.45, 3.05, 1.32, mart, false);
    // Sign above awning
    box(3.55, 0.62, 0.14, mat(0x1d4ed8, 0.5), 0, 2.28, 1.24, mart);
    sign(
      [{ text: '🛒 SIÊU THỊ 24H', size: 175 }],
      3.45,
      0.56,
      0,
      2.28,
      1.32,
      { bg: '#1d4ed8', border: '#ffd23f', cw: 1024, ch: 220 },
      mart,
    );
  }

  // 5.4) 2-Story Bakery & Milk Tea Cafe (X = -14.8, Z = 13.0)
  {
    const bakery = new THREE.Group();
    bakery.position.set(-14.8, 0.16, 13.0);
    proceduralGroup.add(bakery);
    box(3.4, 3.85, 2.4, mat(0xfff1e6, 0.85), 0, 1.92, 0, bakery);
    // Terracotta pitched roof
    const rF = box(3.65, 0.16, 1.55, tileMats[1], 0, 4.18, 0.55, bakery);
    rF.rotation.x = -0.35;
    const rB = box(3.65, 0.16, 1.55, tileMats[1], 0, 4.18, -0.55, bakery);
    rB.rotation.x = 0.35;
    // Display window & pastel treats
    box(2.7, 1.25, 0.1, glassMat, 0, 0.76, 1.2, bakery, false);
    [0xf472b6, 0xfbbf24, 0xfb7185, 0x34d399].forEach((cc, ci) => {
      cyl(0.15, 0.15, 0.18, mat(cc, 0.6), -0.8 + ci * 0.52, 0.52, 1.26, bakery, 10, false);
    });
    // Striped pink-cream awning
    for (let si = 0; si < 7; si++) {
      box(
        0.48,
        0.12,
        0.85,
        mat(si % 2 === 0 ? 0xe11d48 : 0xfff1f2, 0.55),
        -1.44 + si * 0.48,
        1.58,
        1.5,
        bakery,
        false,
      ).rotation.x = 0.24;
    }
    // 2nd floor balcony with railing + flower box
    box(2.8, 0.1, 0.55, mat(0xe2d5c4, 0.8), 0, 2.75, 1.42, bakery);
    box(2.8, 0.42, 0.06, mat(0x7a5230, 0.7), 0, 3.0, 1.66, bakery, false);
    box(0.85, 0.88, 0.08, glassMat, -0.7, 3.3, 1.21, bakery, false);
    box(0.85, 0.88, 0.08, glassMat, 0.7, 3.3, 1.21, bakery, false);
    // Sign
    box(3.15, 0.58, 0.14, mat(0xbe123c, 0.5), 0, 2.22, 1.2, bakery);
    sign(
      [{ text: '🥐 TIỆM BÁNH & TRÀ SỮA', size: 128 }],
      3.05,
      0.52,
      0,
      2.22,
      1.28,
      { bg: '#be123c', border: '#fde68a', cw: 1024, ch: 220 },
      bakery,
    );
  }

  // 5.5) KIOSK Tạp Hóa (X = -11.0, Z = 13.2)
  {
    const kiosk = new THREE.Group();
    kiosk.position.set(-11.0, 0.16, 13.2);
    proceduralGroup.add(kiosk);
    box(2.35, 1.65, 1.5, mat(0xf6ecd8, 0.85), 0, 0.82, 0, kiosk);
    box(1.9, 0.7, 0.12, glassMat, 0, 0.98, 0.74, kiosk, false);
    box(2.05, 0.12, 0.36, mat(0xd99b52, 0.75), 0, 0.64, 0.84, kiosk, false);
    const kSnack = [0xef476f, 0xffd166, 0x06d6a0, 0x118ab2, 0xf77f00];
    for (let ki = 0; ki < 5; ki++) {
      box(0.26, 0.24, 0.14, mat(kSnack[ki], 0.55), -0.72 + ki * 0.36, 0.81, 0.84, kiosk, false);
    }
    for (let si = 0; si < 7; si++) {
      box(
        0.34,
        0.14,
        0.95,
        mat(si % 2 === 0 ? 0xd62828 : 0xffffff, 0.55),
        -1.02 + si * 0.34,
        1.64,
        0.68,
        kiosk,
        false,
      ).rotation.x = 0.28;
    }
    box(2.5, 0.18, 1.58, mat(0xd62828, 0.6), 0, 1.8, 0, kiosk);
    box(1.92, 0.6, 0.14, mat(0xd62828, 0.55), 0, 2.18, 0.45, kiosk);
    sign(
      [{ text: 'KIOSK', size: 220 }],
      1.84,
      0.54,
      0,
      2.18,
      0.53,
      { bg: '#e63946', border: '#ffffff', cw: 768, ch: 256 },
      kiosk,
    );
  }

  // 5.6) Umbrella Cafe Cart & Seating (X = -8.3, Z = 13.4)
  {
    const cartGroup = new THREE.Group();
    cartGroup.position.set(-8.3, 0.16, 13.4);
    proceduralGroup.add(cartGroup);
    box(1.25, 0.82, 0.7, mat(0xd99b52, 0.78), 0, 0.41, 0.12, cartGroup);
    box(1.1, 0.08, 0.58, mat(0xf8fafc, 0.55), 0, 0.86, 0.12, cartGroup, false);
    cyl(0.045, 0.045, 2.05, mat(0x4b5563, 0.6), 0, 1.04, 0, cartGroup, 8);
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.05, 0.48, 8),
      new THREE.MeshStandardMaterial({ map: makeUmbrellaTex(), roughness: 0.6 }),
    );
    umb.position.set(0, 2.14, 0);
    umb.castShadow = true;
    cartGroup.add(umb);
    // Green trash bin
    box(0.44, 0.68, 0.44, mat(0x1e8449, 0.6), 1.0, 0.34, 0.22, cartGroup);
    box(0.48, 0.1, 0.48, mat(0x145a32, 0.6), 1.0, 0.72, 0.22, cartGroup, false);
  }

  // 5.7) Grand 2-Story Bookstore "NHÀ SÁCH" (X = -4.2, Z = 12.7)
  {
    const bs = new THREE.Group();
    bs.position.set(-4.2, 0.16, 12.7);
    proceduralGroup.add(bs);
    box(4.4, 3.7, 2.5, mat(0xf7f2e7, 0.86), 0, 1.85, 0, bs);
    // Hipped green roof
    const bRoofF = box(4.65, 0.18, 1.65, mat(0x1e8449, 0.55), 0, 4.02, 0.58, bs);
    bRoofF.rotation.x = -0.32;
    const bRoofB = box(4.65, 0.18, 1.65, mat(0x1e8449, 0.55), 0, 4.02, -0.58, bs);
    bRoofB.rotation.x = 0.32;
    // Ground floor book showcase
    box(3.8, 1.5, 0.1, glassMat, 0, 0.85, 1.25, bs, false);
    const bookColors = [0xffb703, 0xef476f, 0x118ab2, 0x06d6a0, 0xf77f00, 0x8338ec];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        box(
          0.36,
          0.22,
          0.08,
          mat(bookColors[(r * 2 + c) % bookColors.length], 0.55),
          -1.45 + c * 0.42,
          0.42 + r * 0.35,
          1.3,
          bs,
          false,
        );
      }
    }
    // 2nd floor reading-room windows
    [-1.25, 0, 1.25].forEach((wx) => {
      box(0.86, 0.84, 0.08, glassMat, wx, 3.18, 1.26, bs, false);
    });
    // Awning & bold sign
    const bsRoof = box(4.45, 0.1, 0.9, mat(0x198754, 0.55), 0, 1.72, 1.56, bs);
    bsRoof.rotation.x = 0.22;
    box(4.45, 0.1, 0.14, mat(0xf8fafc, 0.6), 0, 1.62, 2.0, bs, false);
    box(4.0, 0.72, 0.14, mat(0x198754, 0.5), 0, 2.38, 1.26, bs);
    sign(
      [{ text: '📖 NHÀ SÁCH', size: 215 }],
      3.88,
      0.66,
      0,
      2.38,
      1.34,
      { bg: '#198754', border: '#ffffff', cw: 1024, ch: 220 },
      bs,
    );
    // A-frame sign board
    const aBoard = new THREE.Group();
    aBoard.position.set(1.75, 0.38, 1.85);
    aBoard.rotation.y = 0.25;
    bs.add(aBoard);
    box(0.5, 0.7, 0.06, mat(0x7a5230, 0.8), 0, 0, 0, aBoard).rotation.x = -0.15;
    sign(
      [{ text: 'SÁCH MỚI', size: 110 }],
      0.44,
      0.54,
      0,
      0.04,
      0.05,
      { bg: '#2b2d42', border: '#d99b52', cw: 384, ch: 448 },
      aBoard,
    ).rotation.x = -0.15;
  }

  // 5.8) Mini Post Box + EV Charging Kiosk along boulevard edge (X = -10.8 & -5.2, Z = 10.6)
  {
    box(0.55, 1.15, 0.45, mat(0xd97706, 0.55), -11.4, 0.74, 10.5, proceduralGroup);
    box(0.62, 0.14, 0.52, mat(0x92400e, 0.6), -11.4, 1.35, 10.5, proceduralGroup, false);
    // Low south-edge benches & flower planters (Z = 19.6, never occludes camera!)
    [-16.5, -10.5, -4.5, 6.5, 19.5].forEach((bx) => {
      box(1.9, 0.12, 0.55, mat(0xc48b55, 0.8), bx, 0.48, 19.6, proceduralGroup);
      box(1.9, 0.38, 0.1, mat(0xc48b55, 0.8), bx, 0.72, 19.84, proceduralGroup, false);
      box(0.14, 0.34, 0.46, mat(0x374151, 0.6), bx - 0.75, 0.31, 19.6, proceduralGroup, false);
      box(0.14, 0.34, 0.46, mat(0x374151, 0.6), bx + 0.75, 0.31, 19.6, proceduralGroup, false);
    });
  }

  /* ============================================================================
   * 6. SE QUADRANT — Expanded Construction Site + Tower Crane + Supply Depot
   * ============================================================================ */
  const siteGroup = new THREE.Group();
  proceduralGroup.add(siteGroup);
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x1d68b0, roughness: 0.48, metalness: 0.35 });
  const fenceStripe = mat(0xffb703, 0.55);
  const fenceRun = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const g = new THREE.Group();
    box(len, 1.55, 0.08, fenceMat, 0, 0.78, 0, g, true);
    box(len, 0.2, 0.1, fenceStripe, 0, 1.32, 0, g, false);
    box(len, 0.2, 0.1, fenceStripe, 0, 0.26, 0, g, false);
    g.position.set((x1 + x2) / 2, 0.16, (z1 + z2) / 2);
    g.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    siteGroup.add(g);
  };
  // Construction fence encloses X: 4.5 .. 12.1 (plus Truck Yard X: 12.1 .. 15.9), Z: 10.0 .. 14.6
  fenceRun(4.5, 14.6, 12.1, 14.6);
  fenceRun(4.5, 10.0, 4.5, 14.6);
  fenceRun(4.5, 10.0, 15.9, 10.0);
  fenceRun(12.1, 10.0, 12.1, 14.6);
  fenceRun(15.9, 10.0, 15.9, 14.6);

  const postLampMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff4500,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  [
    [4.5, 14.6],
    [8.3, 14.6],
    [12.1, 14.6],
    [15.9, 14.6],
    [4.5, 10.0],
    [15.9, 10.0],
  ].forEach(([px, pz]) => {
    cyl(0.055, 0.055, 1.85, mat(0x374151, 0.5), px, 1.08, pz, siteGroup, 8, false);
    const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), postLampMat);
    lmp.position.set(px, 2.02, pz);
    siteGroup.add(lmp);
  });

  flat(11.2, 4.4, dirtMat, 10.2, 12.3, 0.18, siteGroup);

  // 6.1) 2-Story Under-Construction Concrete Frame Building + Orange Safety Mesh (X = 9.4, Z = 11.4)
  {
    const frame = new THREE.Group();
    frame.position.set(9.4, 0.18, 11.4);
    siteGroup.add(frame);
    const concreteColMat = mat(0x94a3b8, 0.85);
    const scaffoldMat = mat(0x475569, 0.5, 0.55);
    const netMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.8,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    // Concrete slabs (floor 1, floor 2, incomplete top)
    box(3.3, 0.18, 2.1, concreteColMat, 0, 0.09, 0, frame);
    box(3.3, 0.18, 2.1, concreteColMat, 0, 1.65, 0, frame);
    box(2.2, 0.16, 2.1, concreteColMat, -0.55, 3.15, 0, frame);
    // 6 Concrete columns
    [-1.45, 0, 1.45].forEach((cx) => {
      [-0.85, 0.85].forEach((cz) => {
        box(0.22, 3.2, 0.22, concreteColMat, cx, 1.6, cz, frame);
      });
    });
    // Partial brick infill wall on ground floor
    box(1.3, 1.35, 0.16, mat(0xc2410c, 0.88), -0.72, 0.82, -0.82, frame);
    // Scaffolding poles & orange safety mesh on South face
    [-1.6, -0.5, 0.5, 1.6].forEach((sx) => {
      cyl(0.03, 0.03, 3.4, scaffoldMat, sx, 1.7, 1.15, frame, 6, false);
    });
    box(3.25, 0.04, 0.04, scaffoldMat, 0, 1.65, 1.15, frame, false);
    box(3.25, 0.04, 0.04, scaffoldMat, 0, 3.15, 1.15, frame, false);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 1.4), netMat);
    net.position.set(0, 2.4, 1.16);
    frame.add(net);
  }

  // 6.2) 2-Story Stacked Site Office Containers + Metal Stair (X = 5.65, Z = 13.0)
  {
    const office = new THREE.Group();
    office.position.set(5.65, 0.18, 13.0);
    siteGroup.add(office);
    box(1.75, 1.35, 2.1, mat(0xe2e8f0, 0.65), 0, 0.68, 0, office);
    box(1.75, 1.32, 2.1, mat(0x1d70b8, 0.5), 0, 2.02, 0, office);
    box(1.85, 0.1, 2.2, mat(0x334155, 0.55), 0, 2.72, 0, office, false);
    box(1.2, 0.55, 0.08, glassMat, 0, 2.08, 1.06, office, false);
    box(1.2, 0.55, 0.08, glassMat, 0, 0.78, 1.06, office, false);
    // Exterior metal stair on East side
    for (let st = 0; st < 5; st++) {
      box(0.32, 0.08, 0.45, mat(0x475569, 0.5, 0.5), 1.02, 0.25 + st * 0.26, -0.5 + st * 0.24, office, false);
    }
  }

  // 6.3) Towering Yellow Tower Crane (X = 6.3, Z = 10.9)
  {
    const crane = new THREE.Group();
    crane.position.set(6.3, 0.18, 10.9);
    siteGroup.add(crane);
    const craneYellow = mat(0xf59e0b, 0.45, 0.25);
    const craneDark = mat(0x334155, 0.5, 0.5);
    box(1.05, 0.35, 1.05, mat(0x64748b, 0.85), 0, 0.175, 0, crane);
    // Vertical mast segments
    [-0.22, 0.22].forEach((mx) => {
      [-0.22, 0.22].forEach((mz) => {
        cyl(0.045, 0.045, 7.6, craneYellow, mx, 4.0, mz, crane, 6);
      });
    });
    for (let cy = 0.8; cy <= 7.4; cy += 0.95) {
      box(0.5, 0.06, 0.5, craneYellow, 0, cy, 0, crane, false);
    }
    // Cab + Jib rotated gently over construction yard
    const jib = new THREE.Group();
    jib.position.y = 7.7;
    jib.rotation.y = -0.35;
    crane.add(jib);
    box(0.68, 0.85, 0.72, craneYellow, 0, -0.2, 0.35, jib);
    box(0.54, 0.5, 0.08, glassMat, 0, -0.12, 0.72, jib, false);
    box(6.4, 0.26, 0.28, craneYellow, 1.4, 0.35, 0, jib);
    // Counterweight
    box(0.95, 0.75, 0.65, craneDark, -1.55, 0.2, 0, jib);
    // Mast tip + stay cables
    cyl(0.08, 0.12, 1.25, craneYellow, 0, 1.0, 0, jib, 6);
    const cableMat = mat(0x1f2937, 0.4, 0.6);
    const cFront = box(2.8, 0.03, 0.03, cableMat, 1.4, 1.0, 0, jib, false);
    cFront.rotation.z = -0.36;
    const cBack = box(1.9, 0.03, 0.03, cableMat, -0.9, 1.0, 0, jib, false);
    cBack.rotation.z = 0.46;
    // Trolley & hanging hook
    box(0.45, 0.2, 0.35, craneDark, 3.2, 0.16, 0, jib);
    cyl(0.02, 0.02, 2.4, cableMat, 3.2, -1.05, 0, jib, 6, false);
    box(0.32, 0.28, 0.24, mat(0xd62828, 0.5), 3.2, -2.3, 0, jib);
  }

  // 6.4) Cement Silo + Sand Pile + Concrete Pipes + Yellow Excavator
  cyl(0.52, 0.52, 2.6, mat(0xdbeafe, 0.5, 0.25), 11.4, 1.8, 10.8, siteGroup, 14);
  cyl(0.52, 0.14, 0.65, mat(0x93c5fd, 0.55), 11.4, 0.5, 10.8, siteGroup, 14);
  const sand = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.82, 16), mat(0xd9b878, 1));
  sand.position.set(11.3, 0.55, 13.5);
  sand.castShadow = true;
  siteGroup.add(sand);
  const pipeA = cyl(0.3, 0.3, 1.45, mat(0xcbd5e1, 0.7), 9.9, 0.48, 13.6, siteGroup);
  pipeA.rotation.z = Math.PI / 2;
  const pipeB = cyl(0.3, 0.3, 1.45, mat(0x94a3b8, 0.7), 9.9, 0.48, 14.1, siteGroup);
  pipeB.rotation.z = Math.PI / 2;

  // Yellow Excavator (animated)
  const excavator: {
    cab: THREE.Group | null;
    arm1: THREE.Group | null;
    arm2: THREE.Group | null;
  } = { cab: null, arm1: null, arm2: null };
  {
    const g = new THREE.Group();
    g.position.set(7.7, 0.18, 13.2);
    g.rotation.y = 0.25;
    siteGroup.add(g);
    const trackMat = mat(0x333333, 0.9);
    const bodyMat = mat(0xf2b705, 0.48, 0.15);
    box(1.4, 0.38, 0.85, trackMat, 0, 0.19, 0, g);
    const cabPivot = new THREE.Group();
    cabPivot.position.y = 0.38;
    g.add(cabPivot);
    box(1.25, 0.58, 0.95, bodyMat, 0, 0.29, 0, cabPivot);
    box(0.5, 0.5, 0.55, glassMat, 0.3, 0.8, 0.24, cabPivot);
    const arm1 = new THREE.Group();
    arm1.position.set(0.68, 0.5, 0);
    cabPivot.add(arm1);
    box(1.2, 0.18, 0.15, bodyMat, 0.55, 0.24, 0, arm1).rotation.z = 0.5;
    const arm2 = new THREE.Group();
    arm2.position.set(1.15, 0.55, 0);
    arm1.add(arm2);
    box(0.95, 0.13, 0.11, bodyMat, 0.38, -0.18, 0, arm2).rotation.z = -0.85;
    box(0.38, 0.28, 0.36, mat(0x666666, 0.6, 0.3), 0.84, -0.45, 0, arm2);
    excavator.cab = cabPivot;
    excavator.arm1 = arm1;
    excavator.arm2 = arm2;
  }

  // Workers
  const workers: Array<{ g: THREE.Group; arm: THREE.Mesh; wave: boolean }> = [];
  [
    [4.9, 13.8, true],
    [10.8, 12.6, false],
    [7.2, 10.6, false],
  ].forEach(([wx, wz, wave]) => {
    const g = new THREE.Group();
    box(0.15, 0.48, 0.17, mat(0x5a4632, 0.85), -0.11, 0.24, 0, g);
    box(0.15, 0.48, 0.17, mat(0x5a4632, 0.85), 0.11, 0.24, 0, g);
    box(0.42, 0.55, 0.22, mat(0xff6d1f, 0.7), 0, 0.78, 0, g);
    const arm = box(0.11, 0.44, 0.13, mat(0xff6d1f, 0.7), 0.32, 0.82, 0, g);
    box(0.11, 0.44, 0.13, mat(0xff6d1f, 0.7), -0.32, 0.78, 0, g);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat(0xf2c49b, 0.65));
    hd.position.y = 1.24;
    g.add(hd);
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0xffd23f, 0.45),
    );
    helm.position.y = 1.28;
    g.add(helm);
    g.position.set(wx as number, 0.16, wz as number);
    siteGroup.add(g);
    workers.push({ g, arm, wave: Boolean(wave) });
  });

  // Construction Banner
  sign(
    [
      { text: '⚠ CÔNG TRƯỜNG', size: 120 },
      { text: 'ĐANG THI CÔNG', size: 102 },
    ],
    3.5,
    1.22,
    8.3,
    1.0,
    14.7,
    { bg: '#1463a8', border: '#ffb703', cw: 1024, ch: 384 },
    siteGroup,
  );

  // 6.5) SE Material Supply & Hardware Workshop (X: 20.0 .. 23.4, Z: 10.2 .. 14.2)
  // Completely clear of East crosswalk corridor (X: 16.8..19.6) and truck exit lane (Z: 15.2..18.4)!
  {
    const depot = new THREE.Group();
    depot.position.set(21.7, 0.16, 12.1);
    proceduralGroup.add(depot);
    box(3.2, 2.35, 3.6, mat(0xe2e8f0, 0.8), 0, 1.18, 0, depot);
    const dRoofL = box(3.5, 0.16, 2.05, mat(0x2563eb, 0.5), 0, 2.6, 0.85, depot);
    dRoofL.rotation.x = -0.25;
    const dRoofR = box(3.5, 0.16, 2.05, mat(0x2563eb, 0.5), 0, 2.6, -0.85, depot);
    dRoofR.rotation.x = 0.25;
    // Rolling shutter facing South
    box(2.0, 1.55, 0.1, mat(0x64748b, 0.45, 0.45), 0, 0.82, 1.8, depot, false);
    box(2.8, 0.56, 0.12, mat(0x1e40af, 0.5), 0, 2.02, 1.82, depot);
    sign(
      [{ text: 'KHO VẬT TƯ', size: 170 }],
      2.65,
      0.48,
      0,
      2.02,
      1.9,
      { bg: '#1e40af', border: '#ffd23f', cw: 896, ch: 200 },
      depot,
    );
  }

  // Driveway Safety Cones
  const coneMat = mat(0xff6d1f, 0.6);
  const coneWhite = mat(0xffffff, 0.6);
  [
    [11.85, 15.0],
    [11.85, 18.6],
    [16.15, 15.0],
    [16.15, 18.6],
  ].forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.16, cz);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 12), coneMat);
    c.position.y = 0.32;
    c.castShadow = true;
    cg.add(c);
    cyl(0.14, 0.17, 0.12, coneWhite, 0, 0.34, 0, cg, 12, false);
    box(0.48, 0.05, 0.48, coneMat, 0, 0.025, 0, cg, false);
    proceduralGroup.add(cg);
  });

  // Flashing Beacon & Blind-Spot Warning Sign
  cyl(0.06, 0.06, 2.4, mat(0x374151, 0.5, 0.5), 16.45, 1.25, 15.2, root, 10);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff3b30,
    emissiveIntensity: 0.15,
    roughness: 0.3,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), beaconMat);
  beacon.position.set(16.45, 2.58, 15.2);
  root.add(beacon);
  const beaconLight = new THREE.PointLight(0xff5040, 0, 9);
  beaconLight.position.set(16.45, 2.62, 15.2);
  root.add(beaconLight);

  const warnSign = sign(
    [
      { text: '⚠ CHÚ Ý', size: 120 },
      { text: 'ĐIỂM MÙ XE TẢI', size: 96 },
    ],
    1.9,
    1.25,
    16.45,
    1.68,
    15.28,
    { bg: '#ffd23f', fg: '#991b1b', border: '#d62828', cw: 768, ch: 512 },
    root,
  );
  const warnSignMainMat = warnSign.material as THREE.MeshStandardMaterial;
  const warnSignAltMat = new THREE.MeshStandardMaterial({
    map: crispSignTex(
      [
        { text: '🚨 DỪNG LẠI', size: 118 },
        { text: 'XE ĐANG RA', size: 106 },
      ],
      { bg: '#d62828', fg: '#ffffff', border: '#ffd23f', w: 768, h: 512 },
    ),
    roughness: 0.6,
  });

  /* ============================================================================
   * 7. NW QUADRANT — Community Park, Gazebo, Library, 3-Story Apartments & Clinic
   * ============================================================================ */
  // 7.1) Neighborhood Park Lawn & Hexagonal Gazebo (X: -16.8 .. -9.2, Z: -8.6 .. -3.2)
  flat(7.8, 5.2, mat(0x69a84f, 0.95), -13.0, -5.8, 0.175, proceduralGroup);
  {
    const gazebo = new THREE.Group();
    gazebo.position.set(-12.2, 0.18, -5.8);
    proceduralGroup.add(gazebo);
    cyl(1.45, 1.55, 0.16, mat(0xd6cfc2, 0.86), 0, 0.08, 0, gazebo, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      cyl(0.07, 0.08, 2.1, mat(0x7c4d2b, 0.8), Math.cos(a) * 1.2, 1.15, Math.sin(a) * 1.2, gazebo, 8);
    }
    const gRoof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.15, 6), tileMats[0]);
    gRoof.position.y = 2.75;
    gRoof.castShadow = true;
    gazebo.add(gRoof);
    // Decorative round flower bed beside gazebo
    cyl(1.0, 1.1, 0.25, mat(0xb8b2a6, 0.85), -3.2, 0.125, 0.4, gazebo, 14, false);
    cyl(0.84, 0.84, 0.28, mat(0x3b82f6, 0.4), -3.2, 0.14, 0.4, gazebo, 14, false);
  }
  box(1.8, 0.12, 0.5, mat(0xc48b55, 0.8), -15.4, 0.45, -3.6, proceduralGroup);
  box(1.8, 0.4, 0.1, mat(0xc48b55, 0.8), -15.4, 0.7, -3.82, proceduralGroup, false);

  // 7.2) 2-Story Children's Library (X = -20.2, Z = -6.8)
  {
    const lib = new THREE.Group();
    lib.position.set(-20.2, 0.16, -6.8);
    proceduralGroup.add(lib);
    box(4.6, 3.8, 3.0, mat(0xfef3c7, 0.85), 0, 1.9, 0, lib);
    const lRoofF = box(4.9, 0.2, 1.95, tileMats[2], 0, 4.12, 0.68, lib);
    lRoofF.rotation.x = -0.35;
    const lRoofB = box(4.9, 0.2, 1.95, tileMats[2], 0, 4.12, -0.68, lib);
    lRoofB.rotation.x = 0.35;
    // Portico pillars
    [-1.4, -0.45, 0.45, 1.4].forEach((px) => {
      cyl(0.11, 0.13, 2.2, mat(0xf8fafc, 0.7), px, 1.1, 1.65, lib, 10);
    });
    box(3.4, 0.2, 0.7, mat(0xfef3c7, 0.8), 0, 2.25, 1.65, lib);
    [-1.4, 0, 1.4].forEach((wx) => {
      box(0.85, 0.9, 0.08, glassMat, wx, 3.1, 1.51, lib, false);
    });
    sign(
      [{ text: '📚 THƯ VIỆN', size: 175 }],
      3.1,
      0.56,
      0,
      2.56,
      1.72,
      { bg: '#b45309', border: '#fef3c7', cw: 896, ch: 200 },
      lib,
    );
  }

  // 7.3) 3-Story Residential Apartment Building (X = -19.8, Z = -16.0)
  {
    const apt = new THREE.Group();
    apt.position.set(-19.8, 0.16, -16.0);
    proceduralGroup.add(apt);
    box(5.4, 6.2, 4.0, mat(0xf1e8d6, 0.85), 0, 3.1, 0, apt);
    box(5.7, 0.24, 4.3, mat(0x475569, 0.72), 0, 6.32, 0, apt);
    // Rooftop water tank & solar panels
    cyl(0.45, 0.45, 1.15, mat(0xdbeafe, 0.4, 0.5), -1.6, 7.0, -0.8, apt, 12);
    box(1.7, 0.08, 0.95, mat(0x1e3a8a, 0.35, 0.5), 1.2, 6.62, 0.4, apt, false).rotation.x = 0.25;
    // 3 floors of windows + balconies
    for (let fl = 0; fl < 3; fl++) {
      const fy = 1.3 + fl * 1.85;
      [-1.7, 0, 1.7].forEach((wx) => {
        box(0.95, 0.95, 0.08, glassMat, wx, fy, 2.02, apt, false);
        if (fl > 0) {
          box(1.15, 0.08, 0.42, mat(0xd6d3d1, 0.8), wx, fy - 0.52, 2.18, apt, false);
          box(1.15, 0.36, 0.05, mat(0x0f766e, 0.55), wx, fy - 0.32, 2.38, apt, false);
        }
      });
    }
    box(1.3, 1.65, 0.1, mat(0x7c4d2b, 0.75), 0, 0.85, 2.02, apt, false);
  }

  // 7.4) Ward Medical Clinic "TRẠM Y TẾ" (X = -12.4, Z = -15.2)
  {
    const clinic = new THREE.Group();
    clinic.position.set(-12.4, 0.16, -15.2);
    proceduralGroup.add(clinic);
    box(4.6, 4.1, 3.2, mat(0xffffff, 0.82), 0, 2.05, 0, clinic);
    box(4.85, 0.22, 3.45, mat(0x0284c7, 0.5), 0, 4.2, 0, clinic);
    box(4.65, 0.48, 3.25, mat(0x0d9488, 0.55), 0, 2.25, 0, clinic, false);
    box(1.6, 1.45, 0.1, glassMat, 0, 0.82, 1.61, clinic, false);
    box(2.2, 0.14, 0.9, mat(0xe0f2fe, 0.65), 0, 1.65, 2.02, clinic);
    // Red Cross sign on top
    box(0.85, 0.24, 0.1, mat(0xdc2626, 0.5), 0, 3.45, 1.64, clinic, false);
    box(0.24, 0.85, 0.1, mat(0xdc2626, 0.5), 0, 3.45, 1.64, clinic, false);
    sign(
      [{ text: '🏥 TRẠM Y TẾ', size: 170 }],
      3.1,
      0.54,
      0,
      2.3,
      1.66,
      { bg: '#0f766e', border: '#ffffff', cw: 896, ch: 200 },
      clinic,
    );
  }

  /* ============================================================================
   * 8. NE QUADRANT — Expanded 3-Story School Campus + Sports + Gate + Corner Shop
   * ============================================================================ */
  const school = new THREE.Group();
  proceduralGroup.add(school);
  const creamMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.62 });
  const creamDark = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xd8c49a, roughness: 0.7 });
  const blueIronMat = mat(0x1d70b8, 0.45, 0.45);

  // Courtyard paved plaza
  flat(19.0, 6.2, makeSidewalkMat(9, 3), 9.0, -12.0, 0.17, school);

  // 8.1) Grand 3-Story U-Shaped School Building (X: 2.0 .. 17.5, Z: -19.2 .. -14.8)
  box(4.8, 4.4, 3.2, mat(0xf6eed9, 0.85), 4.0, 2.36, -16.8, school); // West wing
  box(6.2, 5.8, 3.6, mat(0xfbf5e4, 0.82), 9.6, 3.06, -16.8, school); // Center 3-story hall
  box(4.8, 4.4, 3.2, mat(0xf6eed9, 0.85), 15.2, 2.36, -16.8, school); // East wing

  // Hipped terracotta roofs
  [
    [4.0, 5.1, 4.92, -16.8, 2.1],
    [9.6, 6.6, 6.38, -16.8, 2.35],
    [15.2, 5.1, 4.92, -16.8, 2.1],
  ].forEach(([rx, rw, ry, rz, rd]) => {
    const r1 = box(rw, 0.2, rd, tileMats[1], rx, ry, rz - 0.85, school);
    r1.rotation.x = 0.36;
    const r2 = box(rw, 0.2, rd, tileMats[1], rx, ry, rz + 0.85, school);
    r2.rotation.x = -0.36;
  });

  // Clock gable on central 3-story hall
  {
    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16),
      new THREE.MeshStandardMaterial({
        map: crispSignTex([{ text: '8:00', size: 145 }], { bg: '#ffffff', fg: '#14324a', border: '#1463a8', w: 256, h: 256 }),
        roughness: 0.4,
      }),
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(9.6, 5.25, -14.95);
    school.add(clockFace);
  }

  // Classroom windows across 3 stories
  for (let wx = 0; wx < 5; wx++) {
    const px = 3.6 + wx * 3.0;
    box(1.5, 1.0, 0.08, glassMat, px, 3.35, -14.98, school, false);
    if (wx !== 2) {
      box(1.5, 0.95, 0.08, glassMat, px, 1.55, -15.16, school, false);
    }
  }
  [-1.3, 1.3].forEach((ox) => {
    box(1.4, 0.9, 0.08, glassMat, 9.6 + ox, 4.65, -14.98, school, false);
  });
  box(1.9, 2.0, 0.1, mat(0x7a5230, 0.75), 9.6, 1.2, -14.96, school, false);

  // 8.2) School Cafeteria & Multi-Purpose Hall (West Campus Wing, X = 1.8, Z = -12.6)
  {
    const gym = new THREE.Group();
    gym.position.set(1.8, 0.16, -12.6);
    school.add(gym);
    box(3.4, 2.8, 3.6, mat(0xfffbeb, 0.85), 0, 1.4, 0, gym);
    const arch = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 3.65, 14, 1, false, 0, Math.PI),
      mat(0x2563eb, 0.55),
    );
    arch.rotation.z = Math.PI / 2;
    arch.rotation.y = Math.PI / 2;
    arch.position.set(0, 2.8, 0);
    arch.castShadow = true;
    gym.add(arch);
    box(2.2, 1.3, 0.1, glassMat, 0, 1.2, 1.82, gym, false);
    sign(
      [{ text: 'NHÀ ĐA NĂNG', size: 155 }],
      2.6,
      0.48,
      0,
      2.35,
      1.84,
      { bg: '#1d4ed8', border: '#ffd23f', cw: 896, ch: 200 },
      gym,
    );
  }

  // 8.3) Mini Basketball Court & Student Bike Shed (East Campus Wing, X = 14.0 & 17.4, Z = -12.4)
  {
    flat(3.6, 2.5, mat(0xea580c, 0.88), 14.0, -12.4, 0.185, school);
    flat(3.2, 2.1, mat(0xfed7aa, 0.88), 14.0, -12.4, 0.188, school);
    cyl(0.05, 0.06, 2.1, mat(0x334155, 0.5), 14.0, 1.2, -13.7, school, 8);
    box(0.85, 0.55, 0.06, mat(0xffffff, 0.6), 14.0, 2.25, -13.6, school, false);
    // Bike Shed
    const shed = new THREE.Group();
    shed.position.set(17.4, 0.16, -12.4);
    school.add(shed);
    [-1.0, 1.0].forEach((sx) => {
      [-0.8, 0.8].forEach((sz) => {
        cyl(0.04, 0.04, 1.65, mat(0x334155, 0.5), sx, 0.82, sz, shed, 6, false);
      });
    });
    box(2.4, 0.1, 2.0, mat(0x0ea5e9, 0.5), 0, 1.68, 0, shed).rotation.x = 0.12;
  }

  // Flagpole + VN Flag
  cyl(0.05, 0.06, 4.8, mat(0xd7dde2, 0.35, 0.6), 4.6, 2.56, -11.4, school, 10);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 0.8, 6, 1),
    new THREE.MeshStandardMaterial({ map: vnFlagTex, side: THREE.DoubleSide, roughness: 0.7 }),
  );
  flag.position.set(5.25, 4.5, -11.4);
  school.add(flag);
  const flagBase = new Float32Array(flag.geometry.attributes.position.array as Float32Array);

  // 8.4) School Guard Booth + Grand "CỔNG TRƯỜNG" Archway (Gate center X = 8.8, Z = -9.0)
  {
    const booth = new THREE.Group();
    booth.position.set(5.5, 0.16, -9.6);
    school.add(booth);
    box(1.2, 1.65, 1.15, mat(0xfef9c3, 0.82), 0, 0.82, 0, booth);
    box(1.38, 0.14, 1.32, mat(0x1463a8, 0.5), 0, 1.7, 0, booth);
    box(0.85, 0.65, 0.08, glassMat, 0, 1.05, 0.58, booth, false);
  }

  const gateZ = -9.0;
  const gateCx = (MAP2_GATE_ZONE.x1 + MAP2_GATE_ZONE.x2) / 2; // 8.8
  const gatePillar = (px: number, hP: number) => {
    box(0.6, hP, 0.6, creamMat, px, hP / 2 + 0.16, gateZ, school);
    box(0.74, 0.24, 0.74, creamDark, px, hP + 0.1, gateZ, school);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.36, 4), mat(0xc0563a, 0.9));
    cap.rotation.y = Math.PI / 4;
    cap.position.set(px, hP + 0.38, gateZ);
    school.add(cap);
  };
  gatePillar(6.8, 3.25);
  gatePillar(10.8, 3.25);
  box(4.6, 0.96, 0.48, mat(0x1463a8, 0.55), gateCx, 3.05, gateZ, school);
  sign(
    [{ text: 'CỔNG TRƯỜNG', size: 165 }],
    4.35,
    0.86,
    gateCx,
    3.05,
    gateZ + 0.26,
    { bg: '#1463a8', fg: '#ffffff', border: '#ffffff', cw: 1024, ch: 224 },
    school,
  );
  box(1.45, 1.95, 0.06, blueIronMat, 7.3, 1.12, gateZ - 0.75, school).rotation.y = 0.85;
  box(1.45, 1.95, 0.06, blueIronMat, 10.3, 1.12, gateZ - 0.75, school).rotation.y = -0.85;

  // Perimeter School Walls
  box(6.8, 1.65, 0.2, creamMat, 3.1, 0.98, gateZ, school); // West wall (-0.3 .. 6.5)
  box(8.6, 1.65, 0.2, creamMat, 15.4, 0.98, gateZ, school); // East wall (11.1 .. 19.7)

  sign(
    [
      { text: 'HỌC TẬP SÁNG TẠO', size: 100 },
      { text: 'VÌ TƯƠNG LAI', size: 100 },
    ],
    2.8,
    1.5,
    2.8,
    1.25,
    gateZ + 0.16,
    { bg: '#1463a8', border: '#ffb703', cw: 768, ch: 448 },
    school,
  );
  sign(
    [
      { text: 'AN TOÀN GIAO THÔNG', size: 88 },
      { text: 'LÀ HẠNH PHÚC MỌI NHÀ', size: 78 },
    ],
    2.9,
    1.5,
    14.8,
    1.25,
    gateZ + 0.16,
    { bg: '#c1121f', border: '#ffb703', cw: 768, ch: 448 },
    school,
  );

  const pennantColors = [0xd62828, 0xffd23f, 0x2a9d8f, 0x1d70b8, 0xf77f00];
  for (let fi = 0; fi < 16; fi++) {
    const fx = 0.2 + fi * 1.22;
    cyl(0.02, 0.02, 0.78, mat(0xd7dde2, 0.4), fx, 2.1, gateZ, school, 6, false);
    box(0.42, 0.28, 0.03, mat(pennantColors[fi % pennantColors.length], 0.65), fx + 0.22, 2.3, gateZ, school, false);
  }

  // 8.5) NE Corner Shop outside School Wall (X: 20.5 .. 23.4, Z: -8.2 .. -3.8)
  {
    const cornerShop = new THREE.Group();
    cornerShop.position.set(21.9, 0.16, -6.0);
    proceduralGroup.add(cornerShop);
    box(2.7, 2.6, 3.8, mat(0xfef2f2, 0.84), 0, 1.3, 0, cornerShop);
    box(2.9, 0.18, 4.0, mat(0xe11d48, 0.55), 0, 2.68, 0, cornerShop);
    box(2.1, 1.3, 0.1, glassMat, 0, 0.8, 1.92, cornerShop, false);
    box(2.5, 0.54, 0.12, mat(0xbe123c, 0.5), 0, 2.12, 1.92, cornerShop);
    sign(
      [{ text: '🥛 SỮA & ĐỒNG PHỤC', size: 132 }],
      2.38,
      0.48,
      0,
      2.12,
      2.0,
      { bg: '#be123c', border: '#ffffff', cw: 896, ch: 200 },
      cornerShop,
    );
  }

  /* ----- Goal Ring & Spinning Gold Star at CỔNG TRƯỜNG ----- */
  const goalRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.44, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffb703,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    }),
  );
  goalRing.rotation.x = -Math.PI / 2;
  goalRing.position.set(gateCx, 0.21, gateZ + 0.15);
  root.add(goalRing);

  const starShape = new THREE.Shape();
  for (let si = 0; si < 10; si++) {
    const ang = (si * Math.PI) / 5 - Math.PI / 2;
    const r = si % 2 === 0 ? 0.58 : 0.25;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (si === 0) starShape.moveTo(px, py);
    else starShape.lineTo(px, py);
  }
  starShape.closePath();
  const goalStar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(starShape, { depth: 0.16, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({
      color: 0xffb703,
      emissive: 0xa86e00,
      roughness: 0.35,
      metalness: 0.4,
    }),
  );
  goalStar.position.set(gateCx, 2.25, gateZ + 0.15);
  goalStar.castShadow = true;
  root.add(goalStar);

  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(50 * 3);
  for (let spi = 0; spi < 50; spi++) {
    sparkPos[spi * 3] = gateCx + (Math.random() - 0.5) * 2.8;
    sparkPos[spi * 3 + 1] = 0.4 + Math.random() * 2.8;
    sparkPos[spi * 3 + 2] = gateZ + (Math.random() - 0.5) * 2.8;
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
  root.add(sparks);

  /* ----- 9. Trees & Streetlamps across All 4 Quadrants ----- */
  [
    // NW Park & Avenue
    [-9.3, -18.2, 1.05, true],
    [-9.3, -12.6, 1.0, true],
    [-9.3, -7.2, 1.05, true],
    [-16.4, -3.5, 1.0, false],
    [-10.2, -3.5, 0.95, false],
    // SW Boulevard & Corner
    [-22.5, 11.4, 0.95, true],
    [-15.4, 10.6, 1.0, true],
    [-9.4, 10.6, 0.95, true],
    [-1.4, 10.6, 1.0, true],
    // SE Perimeter
    [22.6, 18.8, 1.0, true],
    [17.6, 10.8, 0.95, true],
    // NE School Plaza
    [1.8, -4.4, 1.05, true],
    [12.8, -4.6, 1.0, true],
    [19.2, -4.4, 1.0, true],
    [2.0, -10.4, 0.95, false],
    [18.8, -10.4, 0.95, false],
  ].forEach(([tx, tz, ts, planter]) => makeTree(tx as number, tz as number, ts as number, Boolean(planter)));

  const makeLamp = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.16, z);
    proceduralGroup.add(g);
    cyl(0.05, 0.06, 3.5, mat(0x3c4650, 0.5, 0.5), 0, 1.75, 0, g, 8);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffedb0, emissiveIntensity: 0.5 }),
    );
    bulb.position.y = 3.55;
    g.add(bulb);
  };
  makeLamp(-9.0, -4.2);
  makeLamp(0.2, -4.2);
  makeLamp(-1.2, 10.4);
  makeLamp(20.1, -3.2);
  makeLamp(-21.8, 10.2);
  makeLamp(19.6, 10.4);

  /* ----- 10. Pedestrian Signal Lights ----- */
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
  const makePedLight = (x: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.16, z);
    g.rotation.y = rotY;
    root.add(g);
    cyl(0.05, 0.05, 2.45, mat(0x333a42, 0.5, 0.5), 0, 1.22, 0, g, 10);
    box(0.5, 1.0, 0.28, mat(0x23272e, 0.5), 0, 2.3, 0, g);
    const r = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), pedLight.redMat);
    r.position.set(0, 2.52, 0.15);
    g.add(r);
    const gr = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), pedLight.greenMat);
    gr.position.set(0, 2.06, 0.15);
    g.add(gr);
    sign([{ text: 'ĐÈN ĐI BỘ', size: 120 }], 1.08, 0.44, 0, 3.1, 0, { bg: '#23272e', cw: 512, ch: 224 }, g);
  };
  makePedLight(-0.85, 14.2, Math.PI * 0.25);
  makePedLight(20.1, 10.2, 0);

  /* ----- 11. Crosswalk Ring, Teacher, Walkers, Campus Cyclists ----- */
  const crossRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.88, 30),
    new THREE.MeshBasicMaterial({
      color: 0x2a9d8f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    }),
  );
  crossRing.rotation.x = -Math.PI / 2;
  crossRing.position.set(-0.9, 0.21, 16.8);
  root.add(crossRing);

  const teacher = (() => {
    const g = new THREE.Group();
    box(0.17, 0.62, 0.19, mat(0x6a4c93, 0.8), -0.13, 0.31, 0, g);
    box(0.17, 0.62, 0.19, mat(0x6a4c93, 0.8), 0.13, 0.31, 0, g);
    box(0.46, 0.62, 0.24, mat(0xef476f, 0.7), 0, 0.93, 0, g);
    box(0.12, 0.5, 0.14, mat(0xef476f, 0.7), 0.36, 1.05, 0, g).rotation.z = -0.9;
    box(0.12, 0.5, 0.14, mat(0xef476f, 0.7), -0.34, 0.9, 0, g);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(0xf2c49b, 0.65));
    hd.position.y = 1.48;
    g.add(hd);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0x3a2a1a, 0.9),
    );
    hair.position.y = 1.52;
    g.add(hair);
    const paddle = new THREE.Group();
    paddle.position.set(0.62, 1.45, 0);
    g.add(paddle);
    cyl(0.025, 0.025, 0.5, mat(0x8a6844, 0.8), 0, -0.2, 0, paddle, 8, false);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.05, 18),
      new THREE.MeshStandardMaterial({
        map: textTexture([{ text: 'STOP', size: 92 }], { bg: '#d62828' }),
        roughness: 0.5,
      }),
    );
    disc.rotation.x = Math.PI / 2;
    disc.rotation.z = Math.PI / 2;
    paddle.add(disc);
    g.position.set(-1.3, 0.16, 14.9);
    g.rotation.y = Math.PI * 0.2;
    root.add(g);
    return { g, paddle };
  })();

  const buildWalker = (shirt: number, parent: THREE.Object3D = root) => {
    const g = new THREE.Group();
    const wLeg = (lx: number) => {
      const p = new THREE.Group();
      p.position.set(lx, 0.48, 0);
      g.add(p);
      box(0.15, 0.46, 0.17, mat(0x33415c, 0.8), 0, -0.23, 0, p);
      return p;
    };
    const l1 = wLeg(-0.11);
    const l2 = wLeg(0.11);
    box(0.4, 0.55, 0.22, mat(shirt, 0.7), 0, 0.75, 0, g);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 9), mat(0xf2c49b, 0.65));
    hd.position.y = 1.22;
    g.add(hd);
    parent.add(g);
    return { g, l1, l2 };
  };

  // Kids waiting on central refuge island
  const rKid1 = buildWalker(0x3a86ff, proceduralGroup);
  rKid1.g.position.set(-2.9, 0.24, medZ);
  const rKid2 = buildWalker(0xef476f, proceduralGroup);
  rKid2.g.position.set(-1.85, 0.24, medZ);

  const walkers: WalkerEntity[] = [
    (() => {
      const w = buildWalker(0xffd166);
      w.g.position.set(-16.0, 0.16, 17.8);
      return { ...w, x: -16.0, dir: 1, speed: 0.9, z: 17.8, minX: -19.2, maxX: -2.4, phase: 0 };
    })(),
    (() => {
      const w = buildWalker(0x06d6a0);
      w.g.position.set(6.0, 0.16, -6.5);
      return { ...w, x: 6.0, dir: 1, speed: 0.85, z: -6.5, minX: 2.5, maxX: 15.0, phase: 1.5 };
    })(),
  ];

  const cyclists: CyclistEntity[] = [];
  (
    [
      [0xef476f, -10.8, 1, 1.05],
      [0x118ab2, -13.2, -1, 0.95],
    ] as Array<[number, number, number, number]>
  ).forEach(([shirtColor, cz, dir, spd]) => {
    const g = new THREE.Group();
    const wheels: THREE.Object3D[] = [];
    [-0.4, 0.4].forEach((wz) => {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 16), mat(0x333333, 0.8));
      w.rotation.y = Math.PI / 2;
      w.position.set(0, 0.3, wz);
      g.add(w);
      wheels.push(w);
    });
    box(0.32, 0.48, 0.18, mat(shirtColor, 0.7), 0, 1.18, 0.02, g).rotation.x = 0.28;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 9), mat(0xf2c49b, 0.65));
    hd.position.set(0, 1.55, 0.1);
    g.add(hd);
    const sx = dir > 0 ? 6.5 : 15.0;
    g.position.set(sx, 0.16, cz);
    g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(g);
    cyclists.push({ g, wheels, dir, speed: spd, z: cz, x: sx, minX: 6.2, maxX: 15.6 });
  });

  /* ----- 12. Guide Dots & Floating Yellow Arrow ----- */
  const guideGroup = new THREE.Group();
  root.add(guideGroup);
  const guideDots: THREE.Mesh[] = [];
  {
    const path: Array<[number, number]> = [];
    for (let x = MAP2_START_POS.x + 1.2; x <= -0.9; x += 1.4) path.push([x, 16.8]);
    for (let x = 0.4; x <= 4.4; x += 1.1) path.push([x, 16.8]);
    for (let x = 5.6; x <= 18.0; x += 1.35) path.push([x, 16.8]);
    for (let z = 15.6; z >= 10.4; z -= 1.25) path.push([18.2, z]);
    for (let z = 9.0; z >= -3.2; z -= 1.35) path.push([18.2, z]);
    for (let x = 16.8; x >= 9.6; x -= 1.3) path.push([x, -4.6]);
    for (let z = -5.8; z >= gateZ; z -= 1.05) path.push([gateCx, z]);

    const dm = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.92 });
    path.forEach((p, i) => {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), dm.clone());
      d.rotation.x = -Math.PI / 2;
      d.position.set(p[0], 0.21, p[1]);
      d.userData.i = i;
      guideGroup.add(d);
      guideDots.push(d);
    });
  }
  const guideArrow = new THREE.Group();
  {
    const am = new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0xa86e00, roughness: 0.35 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.82, 4), am);
    cone.rotation.x = Math.PI;
    guideArrow.add(cone);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.66, 24),
      new THREE.MeshBasicMaterial({ color: 0xffb703, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.75;
    guideArrow.add(ring);
    guideArrow.position.set(-0.9, 2.6, 16.8);
    root.add(guideArrow);
  }

  /* ----- 13. Construction Dump Truck + Blind-Spot Red Overlay ----- */
  const { truck, truckData } = (() => {
    const g = new THREE.Group();
    box(1.75, 1.25, 1.35, mat(0x1d70b8, 0.4, 0.2), 0, 1.18, 1.95, g);
    box(1.78, 0.35, 1.37, mat(0xf8fafc, 0.5), 0, 1.55, 1.95, g, false);
    box(1.6, 0.58, 0.08, glassMat, 0, 1.5, 2.64, g, false);
    box(1.8, 0.35, 0.45, mat(0x334155, 0.5), 0, 0.5, 2.3, g, false);
    box(1.85, 1.65, 3.2, mat(0xe2e8f0, 0.55), 0, 1.45, -0.35, g);
    box(1.9, 0.26, 3.25, mat(0x1d70b8, 0.5), 0, 2.35, -0.35, g, false);
    box(1.84, 0.5, 2.9, mat(0x64748b, 0.6), 0, 0.42, -0.3, g, false);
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
      const wm = cyl(0.36, 0.36, 0.22, wheelMat, w[0], 0.36, w[1], g, 14);
      wm.rotation.z = Math.PI / 2;
      wheels.push(wm);
      const hub = cyl(0.15, 0.15, 0.26, hubMat, w[0], 0.36, w[1], g, 10, false);
      hub.rotation.z = Math.PI / 2;
      wheels.push(hub);
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      emissive: 0xffd23f,
      emissiveIntensity: 0.4,
    });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), lampMat);
    lamp.position.set(0, 2.55, 2.0);
    g.add(lamp);

    const blindMat = new THREE.MeshBasicMaterial({
      color: 0xff2d2d,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const blindMat2 = new THREE.MeshBasicMaterial({
      color: 0xff2d2d,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const blindZone = (w: number, d: number, x: number, z: number, m: THREE.Material) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
      p.rotation.x = -Math.PI / 2;
      p.position.set(x, 0.08, z);
      p.renderOrder = 5;
      g.add(p);
    };
    blindZone(2.1, 3.1, 0, 4.35, blindMat);
    blindZone(2.4, 4.5, 2.15, 0.1, blindMat2);
    blindZone(1.75, 4.5, -1.72, 0.1, blindMat2);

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
    blindEdge.position.set(0, 0.09, 4.35);
    g.add(blindEdge);

    g.position.set(MAP2_TRUCK_HOME.x, 0.14, MAP2_TRUCK_HOME.z);
    root.add(g);
    return { truck: g, truckData: { wheels, lampMat, blindMat, blindMat2, blindEdge } };
  })();

  /* ----- 14. Synchronized Moving Traffic Across Expanded Boulevard & T-Junction ----- */
  const carColors = [0xe9ecef, 0xadb5bd, 0x343a40, 0xc1121f, 0x1d4e89, 0xffc300];
  let cars: MovingVehicle[] = [];
  let bikes: MovingVehicle[] = [];

  function spawnCars(count: number, _jam: boolean): void {
    cars.forEach((c) => root.remove(c.g));
    cars = [];
    const eastSlots = [-20.5, -9.5, 2.5, 13.5];
    const westSlots = [-5.0, 9.0, 20.5];
    let eastIdx = 0;
    let westIdx = 0;

    for (let i = 0; i < count; i++) {
      const built = buildCar(carColors[i % carColors.length]);
      if (i === 1) {
        // North Branch southbound -> right turn West onto inner WB lane Z = -1.25
        const car: MovingVehicle = {
          g: built.g,
          axis: 'z',
          dir: 1,
          east: false,
          speed: 5.2,
          x: -6.45,
          z: -19.5,
          bike: false,
          r: 1.5,
          creep: 0,
          creepT: 2,
          wheels: built.wheels,
          brakeMat: built.brakeMat,
          waypoints: [
            { x: -6.45, z: -20.4 },
            { x: -6.45, z: -1.25 },
            { x: -23.4, z: -1.25 },
          ],
          wpIdx: 1,
        };
        built.g.position.set(car.x, 0.12, car.z);
        built.g.rotation.y = 0;
        root.add(built.g);
        cars.push(car);
        continue;
      }
      if (i === 3) {
        // E-W Boulevard eastbound outer lane (Z = 8.25) -> right turn into South Stub (X = 1.0)
        const car: MovingVehicle = {
          g: built.g,
          axis: 'x',
          dir: 1,
          east: true,
          speed: 4.7,
          x: -22.5,
          z: 8.25,
          bike: false,
          r: 1.5,
          creep: 0,
          creepT: 2,
          wheels: built.wheels,
          brakeMat: built.brakeMat,
          waypoints: [
            { x: -23.4, z: 8.25 },
            { x: 1.0, z: 8.25 },
            { x: 1.0, z: 20.4 },
          ],
          wpIdx: 1,
        };
        built.g.position.set(car.x, 0.12, car.z);
        built.g.rotation.y = Math.PI / 2;
        root.add(built.g);
        cars.push(car);
        continue;
      }
      const east = i % 2 === 0;
      const dir: 1 | -1 = east ? 1 : -1;
      const startX = east
        ? eastSlots[eastIdx++ % eastSlots.length]
        : westSlots[westIdx++ % westSlots.length];
      const car: MovingVehicle = {
        g: built.g,
        axis: 'x',
        dir,
        east,
        speed: east ? 5.6 : -5.4,
        x: startX,
        z: east ? 6.15 : -1.25,
        bike: false,
        r: 1.5,
        creep: 0,
        creepT: 2,
        wheels: built.wheels,
        brakeMat: built.brakeMat,
      };
      built.g.position.set(car.x, 0.12, car.z);
      built.g.rotation.y = east ? Math.PI / 2 : -Math.PI / 2;
      root.add(built.g);
      cars.push(car);
    }
    bundle.cars = cars;
  }

  function spawnBikes(count: number, _jam: boolean, _level: number): void {
    bikes.forEach((b) => root.remove(b.g));
    bikes = [];
    const eastSlots = [-15.5, 2.0, 14.5];
    const westSlots = [-18.0, 3.0, 16.5];
    let eastIdx = 0;
    let westIdx = 0;

    for (let i = 0; i < count; i++) {
      const built = buildBike(carColors[(i + 2) % carColors.length]);
      if (i === 0) {
        // Motorbike northbound up South Stub (X = 2.9) -> turns East onto Z = 8.25
        const bike: MovingVehicle = {
          g: built.g,
          axis: 'z',
          dir: -1,
          east: false,
          speed: 4.8,
          x: 2.9,
          z: 19.8,
          bike: true,
          r: 1.0,
          creep: 0,
          creepT: 3,
          wheels: built.wheels,
          waypoints: [
            { x: 2.9, z: 20.4 },
            { x: 2.9, z: 8.25 },
            { x: 23.4, z: 8.25 },
          ],
          wpIdx: 1,
        };
        built.g.position.set(bike.x, 0.12, bike.z);
        built.g.rotation.y = Math.PI;
        root.add(built.g);
        bikes.push(bike);
        continue;
      }
      const east = i % 2 === 1;
      const dir: 1 | -1 = east ? 1 : -1;
      const startX = east
        ? eastSlots[eastIdx++ % eastSlots.length]
        : westSlots[westIdx++ % westSlots.length];
      const bike: MovingVehicle = {
        g: built.g,
        axis: 'x',
        dir,
        east,
        speed: east ? 4.9 : -5.4,
        x: startX,
        z: east ? 8.25 : -1.25,
        bike: true,
        r: 1.0,
        creep: 0,
        creepT: 3,
        wheels: built.wheels,
      };
      built.g.position.set(bike.x, 0.12, bike.z);
      built.g.rotation.y = east ? Math.PI / 2 : -Math.PI / 2;
      root.add(built.g);
      bikes.push(bike);
    }
    bundle.bikes = bikes;
  }

  /* ----- 15. Complete AABB & Circle Colliders for All New Structures ----- */
  const obstacles: ObstacleBox[] = [
    // SW Buildings & Bus Stop & Parked Bus
    { x1: -18.5, x2: -12.6, z1: 0.0, z2: 2.18 }, // Parked Bus
    { x1: -21.2, x2: -17.2, z1: 9.9, z2: 11.4 }, // Bus Shelter
    { x1: -23.4, x2: -20.8, z1: 14.8, z2: 18.4 }, // Pharmacy & Flower Corner
    { x1: -21.2, x2: -17.2, z1: 11.7, z2: 14.4 }, // Mini-Mart 24H
    { x1: -16.6, x2: -13.0, z1: 11.7, z2: 14.4 }, // Bakery & Milk Tea
    { x1: -12.3, x2: -9.7, z1: 12.1, z2: 14.3 }, // KIOSK
    { x1: -9.3, x2: -7.0, z1: 12.4, z2: 14.3 }, // Umbrella Cart + Bin
    { x1: -6.6, x2: -1.8, z1: 11.3, z2: 14.2 }, // Bookstore 2-Story
    { x1: -11.9, x2: -10.9, z1: 10.1, z2: 10.9 }, // Post box
    // South Rim Benches
    { x1: -17.6, x2: -15.4, z1: 19.2, z2: 20.1 },
    { x1: -11.6, x2: -9.4, z1: 19.2, z2: 20.1 },
    { x1: -5.6, x2: -3.4, z1: 19.2, z2: 20.1 },
    { x1: 5.4, x2: 7.6, z1: 19.2, z2: 20.1 },
    { x1: 18.4, x2: 20.6, z1: 19.2, z2: 20.1 },
    // SE Construction Complex + Truck Gate + Material Depot
    { x1: 4.4, x2: 12.2, z1: 9.9, z2: 14.7 }, // Fenced Construction Yard
    { x1: 12.2, x2: 16.0, z1: 9.9, z2: 14.7, truckPark: true }, // Truck Parking Bay inside Gate
    { x1: 19.9, x2: 23.5, z1: 10.1, z2: 14.3 }, // Supply Depot / Workshop
    // Median Planters & Refuge Island
    { x1: -23.6, x2: -4.6, z1: MAP2_MEDIAN.z1, z2: MAP2_MEDIAN.z2 },
    { x1: -4.3, x2: -0.5, z1: MAP2_MEDIAN.z1, z2: MAP2_MEDIAN.z2 },
    { x1: -0.2, x2: 16.5, z1: MAP2_MEDIAN.z1, z2: MAP2_MEDIAN.z2 },
    { x1: 19.9, x2: 23.6, z1: MAP2_MEDIAN.z1, z2: MAP2_MEDIAN.z2 },
    // NW Neighborhood & Park Structures
    { x1: -22.7, x2: -17.7, z1: -8.6, z2: -5.0 }, // Library
    { x1: -22.7, x2: -16.9, z1: -18.3, z2: -13.7 }, // 3-Story Apartments
    { x1: -14.9, x2: -9.9, z1: -17.0, z2: -13.4 }, // Medical Clinic
    { x1: -13.8, x2: -10.6, z1: -7.4, z2: -4.2 }, // Park Gazebo
    { x1: -16.4, x2: -14.4, z1: -4.1, z2: -3.2 }, // Park Bench
    // NE School Campus + Perimeter Walls + Corner Shop
    { x1: -0.4, x2: 6.7, z1: -9.4, z2: -8.6 }, // West School Wall & Guard Booth
    { x1: 10.9, x2: 19.9, z1: -9.4, z2: -8.6 }, // East School Wall
    { x1: 0.0, x2: 18.8, z1: -19.2, z2: -14.6 }, // Main 3-Story U-Shaped School
    { x1: 0.0, x2: 3.6, z1: -14.5, z2: -10.7 }, // Multi-Purpose Hall
    { x1: 16.1, x2: 18.7, z1: -13.5, z2: -11.3 }, // Bike Shed
    { x1: 20.4, x2: 23.5, z1: -8.1, z2: -3.9 }, // East Corner Uniform & Milk Shop
  ];

  const staticCircles: CircleObstacle[] = [
    { x: -1.3, z: 14.9, r: 0.38 }, // Teacher
    { x: -0.85, z: 14.2, r: 0.25 }, // PedLight 1
    { x: 20.1, z: 10.2, r: 0.25 }, // PedLight 2
    { x: 16.45, z: 15.2, r: 0.35 }, // Warning Beacon Post
    { x: -15.4, z: -5.4, r: 1.15 }, // Park Fountain Planter
  ];

  const bundle: WorldMapBundle = {
    root,
    obstacles,
    staticCircles,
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
    puddles: [],
    puddleRings: [],
    ripples: [],
    cars,
    bikes,
    proceduralGroup,
    customGlbGroup,
    studioFloor,
    gameplayPadsGroup,
    spawnCars,
    spawnBikes,
  };

  return bundle;
}
