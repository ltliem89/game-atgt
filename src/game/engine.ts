import * as THREE from 'three';
import { GameAudio } from './audio';
import { FpsHandsRig } from './fps-hands-rig';
import {
  AabbObstacle,
  applyYawPitchToCamera,
  CircleObstacle,
  clamp,
  computeForwardRightXZ,
  createLookGlideState,
  createWalkCameraShakeState,
  damp,
  deriveYawPitchFromDirection,
  feedLookGlide,
  PLAYER_RADIUS_M,
  PLAYER_WALK_EYE_HEIGHT_M,
  pushOutOfObstacles,
  resolveAxisSeparatedMovement,
  stepLookGlide,
  updateWalkHeadBob,
  WALK_PITCH_LIMIT_RAD,
} from './movement-controller';
import { createWorldScene, MovingVehicle, WorldScene } from './sceneBuilder';
import {
  BestScores,
  BOUNDS,
  CROSS,
  DRIVE,
  GATE_ZONE,
  GameRunSummary,
  HudSnapshot,
  LevelId,
  LEVELS,
  loadBestScores,
  loadStoredSound,
  loadStoredVolume,
  MAP2_BOUNDS,
  MAP2_CROSS1,
  MAP2_CROSS2,
  MAP2_CROSS_CENTER,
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
  MapId,
  RectBounds,
  ROAD,
  saveBestScores,
  saveStoredSound,
  saveStoredVolume,
  START_POS,
  TIPS,
  TRUCK_HOME,
  WAIT_ZONE,
} from './types';

export type ToastKind = '' | 'warn' | 'good';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onToast: (msg: string, kind: ToastKind, ms?: number) => void;
  onFloatScore: (text: string) => void;
  onExplain: (text: string, vehicleHit?: boolean) => void;
  onStartQuiz: (level: LevelId) => void;
  onWin: (summary: GameRunSummary) => void;
  onPauseChange: (paused: boolean) => void;
  onBestUpdate: (best: BestScores) => void;
  onContextLost: (lost: boolean) => void;
}

export class TrafficGameEngine {
  private world: WorldScene;
  public audio: GameAudio;
  private cb: EngineCallbacks;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private mmCtx: CanvasRenderingContext2D | null = null;
  private mmTimer = 0;
  private vignetteEl: HTMLElement | null = null;

  private clock = new THREE.Clock();
  private rafId = 0;
  private destroyed = false;
  private reducedMotion = false;
  private fenceRafId = 0;

  // Pre-allocated math objects for render loop (zero per-frame allocations)
  private tmpDirV = new THREE.Vector3();
  private camFromPos = new THREE.Vector3();
  private camFromLook = new THREE.Vector3();
  private camFromQuat = new THREE.Quaternion();
  private camTargetQuat = new THREE.Quaternion();
  private camBlendEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private camTarget = new THREE.Vector3(START_POS.x, 0, START_POS.z);
  private desPos = new THREE.Vector3();
  private desLook = new THREE.Vector3();

  // First-person system
  private fpsHands: FpsHandsRig;
  private prevThirdPersonMode = 0;
  private fpsYaw = Math.PI / 2;
  private fpsPitch = -0.05;
  private fpsLookYawOffset = 0;
  private fpsShake = createWalkCameraShakeState();
  private fpsGlide = createLookGlideState(0);
  private fpsLatX = 0;
  private fpsLatZ = 0;
  private fpsMoveBlend = 0;
  private fpsSprintBlend = 0;
  private fpsIdleTime = 0;
  private activeAabbs: AabbObstacle[] = [];
  private activeCircles: CircleObstacle[] = [{ x: -2.9, z: 8.6, r: 0.38 }];
  private dragLook = {
    pointerId: null as number | null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  };
  private crosshairAim = {
    active: false,
    pointerLocked: false,
    fallbackMode: false,
    lastClientX: null as number | null,
    lastClientY: null as number | null,
    justUnlockedAt: 0,
  };

  // Control state
  public keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    shift: false,
    turnLeft: false,
    turnRight: false,
  };
  public joyVec = { x: 0, z: 0, active: false };

  // Gameplay state
  public bestScores: BestScores = loadBestScores();
  public state = {
    playing: false,
    paused: false,
    level: 1 as LevelId,
    stage: 0,
    mistakes: 0,
    looked: false,
    waited: false,
    roadFault: false,
    time: 0,
    invuln: 0,
    lookAnim: 0,
    camMode: 0,
    points: 0,
    shake: 0,
    warnGrace: 0,
    truckTriggered: false,
    truckCycleDone: false,
    lookPending: false,
    lookFromSouth: true,
    gateViewT: 0,
    quizDone: false,
    quizScore: 0,
    passedSite: false,
    lookPoints: 0,
    crossPoints: 0,
    waitPoints: 0,
    introT: 0,
    jamHornT: 6,
    waitDwell: 0,
    idleT: 0,
    offRoadFault: false,
    blindFault: false,
    camBlend: 0,
    thunderTO: 0,
    finished: false,
    lookStepLabel: 'Trái–Phải–Trái',
    lookPromptActive: false,
    objectiveStep: 1,
    objectiveText: 'Đi tới vạch qua đường',
    blockHint: '',
  };

  private _graceToasted = false;
  private _waitLeaveWarned = false;
  private _wasInWait = false;
  private _reWaitToasted = false;
  private _lookHintAt = 0;
  private _redHintAt = 0;
  private _gateBlockAt = 0;
  private _whooshAt = 0;
  private _afterResetToast: string | null = null;
  private _hornDone = false;
  private _lastHudSec = -1;
  private _lastHudHash = '';

  private playerPos: { x: number; z: number } = { x: START_POS.x, z: START_POS.z };
  private playerAngle = -Math.PI / 2;
  private velX = 0;
  private velZ = 0;
  private walkPhase = 0;
  private stepSndPhase = 0;
  private dustIdx = 0;

  private truckState: {
    mode: 'wait' | 'warn' | 'exit' | 'turn' | 'away' | 'gone';
    t: number;
    x: number;
    z: number;
    angle: number;
    hornT: number;
    turnDur: number;
    turnR: number;
    turnCX: number;
    turnCZ: number;
    turnA0: number;
  } = {
    mode: 'wait',
    t: 3.5,
    x: TRUCK_HOME.x,
    z: TRUCK_HOME.z,
    angle: 0,
    hornT: 0,
    turnDur: 2.3,
    turnR: 1.8,
    turnCX: 0,
    turnCZ: 0,
    turnA0: Math.PI,
  };

  private container: HTMLElement;
  private tipTimeoutId = 0;
  private quizTimeoutId = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.cb = callbacks;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    this.audio = new GameAudio();
    this.audio.volume = loadStoredVolume();
    this.audio.soundOn = loadStoredSound();
    this.audio.bindStateChecks(
      () => this.state.paused,
      () => LEVELS[this.state.level].rain,
    );

    this.world = createWorldScene(container);
    this.fpsHands = new FpsHandsRig();
    this.world.scene.add(this.world.camera);
    this.world.camera.add(this.fpsHands.root);
    this.fpsHands.setVisible(false);

    this.setupWebGLContextHandlers();
    this.setupFpsPointerHandlers();
    this.resize();
    this.world.spawnCars(LEVELS[1].carCount, LEVELS[1].jam);
    this.world.spawnBikes(LEVELS[1].bikeCount, LEVELS[1].jam, 1);

    window.addEventListener('resize', this.resize);
    window.addEventListener('blur', this.releaseAllControls);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.emitHud(true);
    this.scheduleNextFrame();
  }

  public attachMinimap(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
    this.mmCtx = canvas ? canvas.getContext('2d') : null;
  }

  public attachVignette(el: HTMLElement | null): void {
    this.vignetteEl = el;
  }

  private setupWebGLContextHandlers(): void {
    const dom = this.world.renderer.domElement;
    dom.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.cb.onContextLost(true);
    });
    dom.addEventListener('webglcontextrestored', () => {
      this.cb.onContextLost(false);
    });
  }

  private setupFpsPointerHandlers(): void {
    const dom = this.world.renderer.domElement;
    dom.addEventListener('pointerdown', this.onCanvasPointerDown);
    dom.addEventListener('contextmenu', this.onCanvasContextMenu);
    window.addEventListener('pointermove', this.onWindowPointerMove);
    window.addEventListener('pointerup', this.onWindowPointerUp);
    window.addEventListener('pointercancel', this.onWindowPointerUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
  }

  private onCanvasContextMenu = (e: MouseEvent): void => {
    if (this.state.playing && !this.state.paused) {
      e.preventDefault();
    }
  };

  private applyLookDelta(dYaw: number, dPitch: number): void {
    this.fpsYaw += dYaw;
    this.fpsPitch = clamp(this.fpsPitch + dPitch, -WALK_PITCH_LIMIT_RAD, WALK_PITCH_LIMIT_RAD);
    this.fpsHands.addLookSway(dYaw, dPitch);
    if (this.state.camMode === 3) {
      this.playerAngle = this.fpsYaw + Math.PI;
    }
  }

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (!this.state.playing || this.state.paused) return;

    // Right-click locks standard crosshair aim (enters FPS if needed)
    if (e.button === 2) {
      e.preventDefault();
      this.audio.unlock();
      this.lockCrosshairAim();
      return;
    }

    if (this.state.camMode !== 3) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.audio.unlock();
    this.dragLook.pointerId = e.pointerId;
    this.dragLook.startX = e.clientX;
    this.dragLook.startY = e.clientY;
    this.dragLook.lastX = e.clientX;
    this.dragLook.lastY = e.clientY;
    this.dragLook.moved = false;
    this.fpsGlide = createLookGlideState(performance.now());
  };

  private onWindowPointerMove = (e: PointerEvent): void => {
    if (this.state.camMode !== 3 || !this.state.playing || this.state.paused) return;

    if (this.crosshairAim.pointerLocked) {
      const rawDx = e.movementX || 0;
      const rawDy = e.movementY || 0;
      if (rawDx !== 0 || rawDy !== 0) {
        this.applyLookDelta(-rawDx * 0.0022, -rawDy * 0.002);
      }
      return;
    }

    if (this.crosshairAim.fallbackMode && this.crosshairAim.active) {
      if (this.crosshairAim.lastClientX !== null && this.crosshairAim.lastClientY !== null) {
        const dx = e.clientX - this.crosshairAim.lastClientX;
        const dy = e.clientY - this.crosshairAim.lastClientY;
        if (Math.abs(dx) < 180 && Math.abs(dy) < 180) {
          this.applyLookDelta(-dx * 0.0032, -dy * 0.0028);
        }
      }
      this.crosshairAim.lastClientX = e.clientX;
      this.crosshairAim.lastClientY = e.clientY;
      return;
    }

    if (this.dragLook.pointerId === e.pointerId) {
      const totalDist = Math.hypot(e.clientX - this.dragLook.startX, e.clientY - this.dragLook.startY);
      if (!this.dragLook.moved && totalDist < 4) return;
      this.dragLook.moved = true;
      const dx = e.clientX - this.dragLook.lastX;
      const dy = e.clientY - this.dragLook.lastY;
      this.dragLook.lastX = e.clientX;
      this.dragLook.lastY = e.clientY;
      this.applyLookDelta(-dx * 0.0036, -dy * 0.0032);
      feedLookGlide(this.fpsGlide, dx, dy, performance.now());
    }
  };

  private onWindowPointerUp = (e: PointerEvent): void => {
    if (this.dragLook.pointerId === e.pointerId) {
      this.dragLook.pointerId = null;
    }
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.world.renderer.domElement;
    const wasLocked = this.crosshairAim.pointerLocked;
    this.crosshairAim.pointerLocked = locked;
    if (!locked && !this.crosshairAim.fallbackMode) {
      if (wasLocked || this.crosshairAim.active) {
        this.crosshairAim.justUnlockedAt = performance.now();
        this.cb.onToast('Đã thoát tâm chuẩn & trả chuột 🖱️', '', 1800);
      }
      this.crosshairAim.active = false;
      this.emitHud(true);
    } else if (locked) {
      this.crosshairAim.active = true;
      this.crosshairAim.fallbackMode = false;
      this.emitHud(true);
      this.cb.onToast('🎯 Đã khóa tâm chuẩn — nhấn ESC để thoát & trả chuột', '', 2200);
    }
  };

  private onPointerLockError = (): void => {
    if (this.state.camMode === 3 && !this.crosshairAim.fallbackMode) {
      this.crosshairAim.pointerLocked = false;
      this.crosshairAim.fallbackMode = true;
      this.crosshairAim.active = true;
      this.crosshairAim.lastClientX = null;
      this.crosshairAim.lastClientY = null;
      this.emitHud(true);
      this.cb.onToast('🎯 Đã khóa tâm chuẩn — nhấn ESC để thoát & trả chuột', '', 2400);
    }
  };

  public lockCrosshairAim(): void {
    if (this.state.camMode !== 3) {
      this.setCameraMode(3);
    }
    if (this.crosshairAim.active) return;

    const dom = this.world.renderer.domElement;
    if (typeof dom.requestPointerLock === 'function') {
      try {
        const res = dom.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => this.onPointerLockError());
        }
        this.crosshairAim.active = true;
        this.emitHud(true);
        return;
      } catch {
        this.onPointerLockError();
        return;
      }
    }
    this.onPointerLockError();
  }

  public toggleCrosshairAim(): boolean {
    if (this.crosshairAim.active) {
      this.releaseCrosshairAim(true);
      return false;
    }
    this.lockCrosshairAim();
    return true;
  }

  public handleEscapeKey(): boolean {
    if (this.crosshairAim.active) {
      this.releaseCrosshairAim(true);
      return true;
    }
    if (performance.now() - this.crosshairAim.justUnlockedAt < 260) {
      return true;
    }
    return false;
  }

  public releaseCrosshairAim(notify = false): void {
    const wasActive = this.crosshairAim.active;
    this.crosshairAim.active = false;
    this.crosshairAim.fallbackMode = false;
    this.crosshairAim.lastClientX = null;
    this.crosshairAim.lastClientY = null;
    if (document.pointerLockElement === this.world.renderer.domElement) {
      this.crosshairAim.justUnlockedAt = performance.now();
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
    this.crosshairAim.pointerLocked = false;
    if (wasActive && notify) {
      this.crosshairAim.justUnlockedAt = performance.now();
      this.cb.onToast('Đã thoát tâm chuẩn & trả chuột 🖱️', '', 1800);
    }
    this.emitHud(true);
  }

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.releaseAllControls();
      this.releaseCrosshairAim();
    }
  };

  public releaseAllControls = (): void => {
    this.keys.up = false;
    this.keys.down = false;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.shift = false;
    this.keys.turnLeft = false;
    this.keys.turnRight = false;
    this.joyVec.x = 0;
    this.joyVec.z = 0;
    this.joyVec.active = false;
    this.dragLook.pointerId = null;
  };

  public resize = (): void => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.world.renderer.setSize(w, h);
    this.world.camera.aspect = w / h;
    this.world.camera.updateProjectionMatrix();
  };

  private snapCamera(): void {
    this.camTarget.x = this.playerPos.x;
    this.camTarget.z = this.playerPos.z;
    this.fpsShake = createWalkCameraShakeState();
    this.fpsLatX = 0;
    this.fpsLatZ = 0;
  }

  private get mapId(): MapId {
    return LEVELS[this.state.level].mapId;
  }

  private activeBounds(): RectBounds {
    return this.mapId === 2 ? MAP2_BOUNDS : BOUNDS;
  }

  private activeWaitZone(): RectBounds {
    return this.mapId === 2 ? MAP2_WAIT_ZONE : WAIT_ZONE;
  }

  private activeGateZone(): RectBounds {
    return this.mapId === 2 ? MAP2_GATE_ZONE : GATE_ZONE;
  }

  private activeTruckHome(): { x: number; z: number } {
    return this.mapId === 2 ? MAP2_TRUCK_HOME : TRUCK_HOME;
  }

  private activeDrive(): { x1: number; x2: number; cx: number } {
    return this.mapId === 2 ? MAP2_DRIVE : DRIVE;
  }

  public startLevel(level: LevelId): void {
    const L = LEVELS[level];
    window.clearTimeout(this.tipTimeoutId);
    window.clearTimeout(this.quizTimeoutId);
    if (this.state.thunderTO) {
      window.clearTimeout(this.state.thunderTO);
      this.state.thunderTO = 0;
    }

    this.state.level = level;
    this.world.setActiveMap(L.mapId);
    if (L.mapId === 2) {
      this.world.setMap2VisualMode(false);
    }
    this.state.playing = true;
    this.state.paused = false;
    this.state.stage = 0;
    this.state.mistakes = 0;
    this.state.looked = false;
    this.state.waited = false;
    this.state.roadFault = false;
    this.state.time = 0;
    this.state.invuln = 0;
    this.state.lookAnim = 0;
    this.state.points = 0;
    this.state.shake = 0;
    this.state.quizDone = false;
    this.state.quizScore = 0;
    this.state.passedSite = false;
    this.state.lookPoints = 0;
    this.state.crossPoints = 0;
    this.state.waitPoints = 0;
    this.state.warnGrace = 0;
    this.state.truckTriggered = false;
    this.state.truckCycleDone = false;
    this.state.lookPending = false;
    this.state.gateViewT = 0;
    this.state.waitDwell = 0;
    this.state.idleT = 0;
    this.state.offRoadFault = false;
    this.state.blindFault = false;
    this.state.finished = false;
    this.state.lookStepLabel = 'Trái–Phải–Trái';
    this.state.lookPromptActive = false;
    this.state.objectiveStep = 1;
    this.state.objectiveText = 'Đi tới vạch qua đường';
    this.state.blockHint = '';

    this._reWaitToasted = false;
    this._afterResetToast = null;
    this._graceToasted = false;
    this._waitLeaveWarned = false;
    this._wasInWait = false;

    this.world.pedLight.phase = 'green';
    this.world.pedLight.t = 0;

    this.world.guideDots.forEach((d) => {
      d.userData.collected = false;
      d.visible = true;
    });

    const startPos = L.mapId === 2 ? MAP2_START_POS : START_POS;
    this.playerPos.x = startPos.x;
    this.playerPos.z = startPos.z;
    this.playerAngle = L.mapId === 2 ? Math.PI / 2 : -Math.PI / 2;
    this.fpsYaw = this.playerAngle + Math.PI;
    this.fpsPitch = -0.05;
    this.fpsLookYawOffset = 0;
    this.velX = 0;
    this.velZ = 0;
    this.state.introT = this.state.camMode === 3 ? 1.3 : 2.4;
    this.snapCamera();
    if (this.state.camMode === 3) {
      this.world.player.visible = this.state.introT > 0;
      this.fpsHands.setVisible(this.state.introT <= 0);
    } else {
      this.world.player.visible = true;
      this.fpsHands.setVisible(false);
    }

    const th = this.activeTruckHome();
    this.truckState.mode = 'wait';
    this.truckState.t = level === 1 ? 6 : 3.5;
    this.truckState.x = th.x;
    this.truckState.z = th.z;
    this.truckState.angle = 0;
    this.world.truck.visible = true;

    this.world.spawnCars(L.carCount, L.jam);
    this.world.spawnBikes(L.bikeCount, L.jam, level);

    this.world.scene.background =
      L.mapId === 2 ? this.world.skyTexMap2 : L.rain ? this.world.skyTexRain : this.world.skyTexDay;
    this.world.scene.fog =
      L.mapId === 2 ? new THREE.Fog(0xeff4fa, 48, 120) : new THREE.Fog(L.fog, 34, 85);
    this.world.hemi.intensity = L.rain ? 0.55 : L.mapId === 2 ? 0.78 : 0.85;
    this.world.sun.intensity = L.rain ? 0.6 : 1.35;
    (this.world.sunGlow.material as THREE.SpriteMaterial).opacity = L.rain ? 0.15 : 0.85;
    (this.world.motes.material as THREE.PointsMaterial).opacity = L.rain ? 0.12 : 0.5;
    this.world.rain.visible = L.rain;
    this.world.ripples.forEach((r) => (r.visible = L.rain));
    this.world.puddles.forEach((p) => (p.visible = L.rain));
    this.world.puddleRings.forEach((p) => (p.visible = L.rain));

    this.audio.unlock();
    this.audio.setRainNoise(L.rain);
    this.cb.onPauseChange(false);
    this.emitHud(true);

    this.cb.onToast(
      `${L.stageTitle}: ${L.name} — Đi nào! Theo đường chấm vàng tới vạch qua đường 🚶`,
      'good',
      3600,
    );
    const tipForLevel = TIPS[(level - 1) % TIPS.length];
    this.tipTimeoutId = window.setTimeout(() => {
      if (this.state.playing && !this.state.paused) {
        this.cb.onToast(tipForLevel, '', 3200);
      }
    }, 4000);
  }

  public stopToMenu(): void {
    this.state.playing = false;
    this.state.paused = false;
    this.releaseCrosshairAim();
    this.audio.stopVehicleHitSfx();
    this.audio.setRainNoise(false);
    if (this.state.thunderTO) {
      window.clearTimeout(this.state.thunderTO);
      this.state.thunderTO = 0;
    }
    this.cb.onPauseChange(false);
    this.emitHud(true);
  }

  public setPaused(paused: boolean): void {
    if (!this.state.playing) return;
    this.state.paused = paused;
    if (paused) {
      this.audio.setRainNoise(false);
      if (this.state.thunderTO) {
        window.clearTimeout(this.state.thunderTO);
        this.state.thunderTO = 0;
      }
      this.releaseAllControls();
      this.releaseCrosshairAim();
    }
    this.cb.onPauseChange(paused);
  }

  public resumeFromExplain(): void {
    this.audio.stopVehicleHitSfx();
    this.audio.unlock();
    this.state.paused = false;
    this.state.invuln = 2;
    this.snapCamera();
    if (this._afterResetToast) {
      this.cb.onToast(this._afterResetToast, '', 2500);
      this._afterResetToast = null;
    }
    this.emitHud(true);
  }

  public setCameraMode(mode: number): number {
    const nextMode = ((mode % 4) + 4) % 4;
    if (nextMode === this.state.camMode) return nextMode;

    this.camFromPos.copy(this.world.camera.position);
    this.camFromQuat.copy(this.world.camera.quaternion);
    this.world.camera.getWorldDirection(this.tmpDirV);
    this.camFromLook.copy(this.world.camera.position).addScaledVector(this.tmpDirV, 10);

    const enteringFps = nextMode === 3;
    if (enteringFps) {
      this.prevThirdPersonMode = this.state.camMode;
      this.rebuildActiveColliders();
      const pushed = pushOutOfObstacles(
        this.playerPos.x,
        this.playerPos.z,
        PLAYER_RADIUS_M,
        this.activeAabbs,
        this.activeCircles,
        this.activeBounds(),
        3,
      );
      this.playerPos.x = pushed.x;
      this.playerPos.z = pushed.z;
      this.fpsShake = createWalkCameraShakeState();
      this.fpsLatX = 0;
      this.fpsLatZ = 0;

      // Derive direction from player facing (or current view if close) so FPS opens looking down the path
      const derived = deriveYawPitchFromDirection(this.tmpDirV);
      this.fpsYaw = this.state.playing ? this.playerAngle + Math.PI : derived.yaw;
      this.fpsPitch = -0.05;
      this.fpsLookYawOffset = 0;

      this.world.camera.rotation.order = 'YXZ';
      this.world.player.visible = false;
      this.fpsHands.setVisible(true);
      this.state.camBlend = 0.35;
    } else {
      this.releaseCrosshairAim();
      this.world.camera.rotation.order = 'XYZ';
      this.fpsHands.setVisible(false);
      this.world.player.visible = true;
      this.fpsShake = createWalkCameraShakeState();
      this.fpsLatX = 0;
      this.fpsLatZ = 0;
      this.state.camBlend = 0.4;
    }

    this.state.camMode = nextMode;
    this.emitHud(true);
    return this.state.camMode;
  }

  public toggleFirstPerson(): number {
    if (this.state.camMode === 3) {
      return this.setCameraMode(this.prevThirdPersonMode || 0);
    }
    return this.setCameraMode(3);
  }

  public cycleCamera(): number {
    return this.setCameraMode((this.state.camMode + 1) % 4);
  }

  public previewGate(): void {
    this.audio.unlock();
    this.state.gateViewT = 2;
  }

  public toggleSound(): boolean {
    this.audio.soundOn = !this.audio.soundOn;
    saveStoredSound(this.audio.soundOn);
    if (!this.audio.soundOn) {
      this.audio.stopVehicleHitSfx();
      this.audio.setRainNoise(false);
      if (this.audio.musicOn) this.audio.setMusic(false);
    } else {
      if (LEVELS[this.state.level].rain && this.state.playing && !this.state.paused) {
        this.audio.setRainNoise(true);
      }
      this.audio.unlock();
    }
    return this.audio.soundOn;
  }

  public setVolume(v: number): void {
    const clamped = Math.max(0, Math.min(1, v));
    this.audio.syncVolume(clamped);
    saveStoredVolume(clamped);
  }

  public async loadMap2Glb(file: File): Promise<void> {
    await this.world.loadMap2Glb(file);
    if (this.state.playing && this.state.level === 5) {
      this.world.setMap2VisualMode(false);
    }
  }

  public async loadMap2GlbBuffer(buffer: ArrayBuffer): Promise<void> {
    await this.world.loadMap2GlbBuffer(buffer);
    if (this.state.playing && this.state.level === 5) {
      this.world.setMap2VisualMode(false);
    }
  }

  public setMap2VisualMode(useCustomGlb: boolean): void {
    this.world.setMap2VisualMode(useCustomGlb);
  }

  public clearMap2Glb(): void {
    this.world.clearMap2Glb();
  }

  public hasCustomMap2Glb(): boolean {
    return this.world.hasCustomMap2Glb();
  }

  public doLook(): void {
    if (!this.state.playing || this.state.paused || this.state.lookAnim > 0) return;
    this.audio.unlock();
    if (this.mapId === 2) {
      const atCross1 =
        this.playerPos.x >= MAP2_SOUTH_STUB.x1 - 2.4 &&
        this.playerPos.x <= MAP2_SOUTH_STUB.x2 + 0.3 &&
        this.playerPos.z >= MAP2_CROSS1.z1 - 0.35 &&
        this.playerPos.z <= MAP2_CROSS1.z2 + 0.45;
      const atCross2 =
        (this.playerPos.x >= MAP2_CROSS2.x1 - 0.4 &&
          this.playerPos.x <= MAP2_CROSS2.x2 + 0.4 &&
          this.playerPos.z >= MAP2_EW_ROAD.z1 - 1.4 &&
          this.playerPos.z <= MAP2_EW_ROAD.z2 + 1.5) ||
        (this.playerPos.x >= MAP2_CROSS_CENTER.x1 - 0.35 &&
          this.playerPos.x <= MAP2_CROSS_CENTER.x2 + 0.35 &&
          this.playerPos.z >= MAP2_EW_ROAD.z1 - 1.4 &&
          this.playerPos.z <= MAP2_EW_ROAD.z2 + 1.5);
      if (atCross1 || atCross2) {
        this.state.lookAnim = 1.6;
        this.velX = 0;
        this.velZ = 0;
        this.state.lookFromSouth = atCross2;
        this.state.lookPending = atCross1 && this.state.stage <= 1 && !this.state.looked;
        this.state.lookStepLabel = '👈 TRÁI…';
        if (!this.state.lookPending) this.cb.onToast('Em đang quan sát hai bên 👀', 'good', 2400);
        this.emitHud(true);
      } else {
        this.cb.onToast('Hãy đến gần vạch qua đường (vòng tròn xanh) rồi bấm NHÌN nhé!', '', 2400);
      }
      return;
    }

    const inZoneX = this.playerPos.x >= CROSS.x1 - 0.15 && this.playerPos.x <= CROSS.x2 + 0.15;
    const nearZoneX = this.playerPos.x > CROSS.x1 - 1.6 && this.playerPos.x < CROSS.x2 + 1.6;
    const southZ = this.playerPos.z > 7.4 && this.playerPos.z < 10.6;
    const northZ = this.playerPos.z < 2.6 && this.playerPos.z > 0;
    if ((southZ || northZ) && inZoneX) {
      this.state.lookAnim = 1.6;
      this.velX = 0;
      this.velZ = 0;
      this.state.lookFromSouth = southZ;
      this.state.lookPending = southZ && this.state.stage <= 1 && !this.state.looked;
      this.state.lookStepLabel = '👈 TRÁI…';
      if (!this.state.lookPending) this.cb.onToast('Em đang quan sát hai bên 👀', 'good', 2400);
      this.emitHud(true);
    } else if ((southZ || northZ) && nearZoneX) {
      this.cb.onToast('Đứng đúng vào giữa vạch kẻ trắng rồi bấm NHÌN nhé!', '', 2400);
    } else {
      this.cb.onToast('Hãy đến gần vạch qua đường (vòng tròn xanh) rồi bấm NHÌN nhé!', '', 2400);
    }
  }

  public finishQuiz(quizScore: number): void {
    this.state.quizScore = quizScore;
    this.state.quizDone = true;
    this.state.paused = false;
    this.showWin();
  }

  public addQuizPoint(): void {
    this.addPoints(50, 'điểm 🎓', 'quiz');
  }

  public starCount(): number {
    let s = 3;
    if (this.state.mistakes >= 1) s--;
    if (this.state.mistakes >= 3) s--;
    if (!this.state.looked) s--;
    if (this.state.truckTriggered && !this.state.waited) s--;
    return Math.max(1, Math.min(3, s));
  }

  private addPoints(n: number, label: string | null, kind?: string): void {
    this.state.points = Math.max(0, this.state.points + n);
    if (label) {
      this.cb.onFloatScore(`${n >= 0 ? '+' : ''}${n} ${label}`);
    }
    if (n > 0 && kind === 'quiz') this.audio.sndCoin();
    this.emitHud(true);
  }

  private showWin(): void {
    this.state.playing = false;
    this.state.finished = true;
    this.audio.setRainNoise(false);
    this.state.points += 300;
    const timeBonus = Math.max(0, 60 - Math.floor(this.state.time)) * 2;
    if (timeBonus > 0) this.state.points += timeBonus;

    const stars = this.starCount();
    const prevBest = this.bestScores[this.state.level] || 0;
    if (this.state.points > prevBest) {
      this.bestScores = { ...this.bestScores, [this.state.level]: this.state.points };
      saveBestScores(this.bestScores);
      this.cb.onBestUpdate(this.bestScores);
    }

    this.emitHud(true);
    this.audio.sndFanfare();
    this.cb.onWin({
      level: this.state.level,
      time: this.state.time,
      mistakes: this.state.mistakes,
      quizScore: this.state.quizScore,
      points: this.state.points,
      prevBest,
      stars,
      lookPoints: this.state.lookPoints,
      crossPoints: this.state.crossPoints,
      waitPoints: this.state.waitPoints,
      timeBonus,
      looked: this.state.looked,
      waited: this.state.waited,
      offRoadFault: this.state.offRoadFault,
      blindFault: this.state.blindFault,
    });
  }

  private inRect(x: number, z: number, r: RectBounds): boolean {
    return x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2;
  }

  private onRoad(x: number, z: number): boolean {
    if (this.mapId === 2) {
      const onNorthBranch = x > MAP2_NS_ROAD.x1 && x < MAP2_NS_ROAD.x2 && z <= MAP2_EW_ROAD.z1;
      const onSouthStub = x > MAP2_SOUTH_STUB.x1 && x < MAP2_SOUTH_STUB.x2 && z >= MAP2_EW_ROAD.z2;
      const onBoulevard = z > MAP2_EW_ROAD.z1 && z < MAP2_EW_ROAD.z2;
      return onNorthBranch || onSouthStub || onBoulevard;
    }
    return z > ROAD.z1 && z < ROAD.z2;
  }

  private inCross(x: number, z = this.playerPos.z): boolean {
    if (this.mapId === 2) {
      const c1 =
        x >= MAP2_CROSS1.x1 - 0.25 &&
        x <= MAP2_CROSS1.x2 + 0.25 &&
        z >= MAP2_CROSS1.z1 - 0.25 &&
        z <= MAP2_CROSS1.z2 + 0.25;
      const c2 =
        x >= MAP2_CROSS2.x1 - 0.25 &&
        x <= MAP2_CROSS2.x2 + 0.25 &&
        z >= MAP2_CROSS2.z1 - 0.25 &&
        z <= MAP2_CROSS2.z2 + 0.25;
      const cCenter =
        x >= MAP2_CROSS_CENTER.x1 - 0.25 &&
        x <= MAP2_CROSS_CENTER.x2 + 0.25 &&
        z >= MAP2_CROSS_CENTER.z1 - 0.25 &&
        z <= MAP2_CROSS_CENTER.z2 + 0.25;
      const cNorth =
        x >= MAP2_NS_ROAD.x1 - 0.2 &&
        x <= MAP2_NS_ROAD.x2 + 0.2 &&
        z >= -4.5 &&
        z <= MAP2_EW_ROAD.z1;
      return c1 || c2 || cCenter || cNorth;
    }
    return x >= CROSS.x1 - 0.15 && x <= CROSS.x2 + 0.15;
  }

  private pedIsGreen(): boolean {
    return this.world.pedLight.phase === 'green';
  }

  private truckDanger(): boolean {
    return (
      this.truckState.mode === 'warn' ||
      this.truckState.mode === 'exit' ||
      this.truckState.mode === 'turn'
    );
  }

  private inLookZone(): boolean {
    if (this.mapId === 2) {
      const atCross1 =
        this.playerPos.x >= MAP2_SOUTH_STUB.x1 - 2.4 &&
        this.playerPos.x <= MAP2_SOUTH_STUB.x2 + 0.3 &&
        this.playerPos.z >= MAP2_CROSS1.z1 - 0.35 &&
        this.playerPos.z <= MAP2_CROSS1.z2 + 0.45;
      const atCross2 =
        (this.playerPos.x >= MAP2_CROSS2.x1 - 0.4 &&
          this.playerPos.x <= MAP2_CROSS2.x2 + 0.4 &&
          this.playerPos.z >= MAP2_EW_ROAD.z1 - 1.4 &&
          this.playerPos.z <= MAP2_EW_ROAD.z2 + 1.5) ||
        (this.playerPos.x >= MAP2_CROSS_CENTER.x1 - 0.35 &&
          this.playerPos.x <= MAP2_CROSS_CENTER.x2 + 0.35 &&
          this.playerPos.z >= MAP2_EW_ROAD.z1 - 1.4 &&
          this.playerPos.z <= MAP2_EW_ROAD.z2 + 1.5);
      return atCross1 || atCross2;
    }
    const zok = this.state.lookFromSouth
      ? this.playerPos.z > 7.4 && this.playerPos.z < 10.6
      : this.playerPos.z < 2.6 && this.playerPos.z > 0;
    return zok && this.playerPos.x >= CROSS.x1 - 0.15 && this.playerPos.x <= CROSS.x2 + 0.15;
  }

  private inBlindSpot(x: number, z: number): boolean {
    const dx = x - this.truckState.x;
    const dz = z - this.truckState.z;
    const c = Math.cos(this.truckState.angle);
    const s = Math.sin(this.truckState.angle);
    // R_y(-θ) matching visual blind-spot meshes
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (lz > 2.6 && lz < 6.0 && Math.abs(lx) < 1.15) return true;
    if (lx > 0.95 && lx < 3.6 && lz > -2.2 && lz < 2.4) return true;
    if (lx < -0.85 && lx > -2.6 && lz > -2.2 && lz < 2.4) return true;
    return false;
  }

  private nearPuddle(): boolean {
    for (let i = 0; i < this.world.puddles.length; i++) {
      const p = this.world.puddles[i];
      if (!p.visible) continue;
      const pdx = this.playerPos.x - p.position.x;
      const pdz = this.playerPos.z - p.position.z;
      if (pdx * pdx + pdz * pdz < 0.81) return true;
    }
    return false;
  }

  private guideTarget(): { x: number; z: number } {
    if (this.mapId === 2) {
      if (this.state.stage === 0) return { x: -0.9, z: 16.8 };
      if (this.state.stage === 1) return this.state.looked ? { x: 4.9, z: 16.8 } : { x: -0.9, z: 16.8 };
      if (this.truckDanger() && this.playerPos.x < MAP2_DRIVE.x1) {
        return {
          x: (MAP2_WAIT_ZONE.x1 + MAP2_WAIT_ZONE.x2) / 2,
          z: (MAP2_WAIT_ZONE.z1 + MAP2_WAIT_ZONE.z2) / 2,
        };
      }
      if (!this.state.passedSite) {
        if (this.playerPos.x < 16.6) return { x: 18.2, z: 16.8 };
        return { x: 18.2, z: 10.4 };
      }
      if (this.playerPos.z > MAP2_EW_ROAD.z1 - 0.1) return { x: 18.2, z: -3.2 };
      return {
        x: (MAP2_GATE_ZONE.x1 + MAP2_GATE_ZONE.x2) / 2,
        z: (MAP2_GATE_ZONE.z1 + MAP2_GATE_ZONE.z2) / 2,
      };
    }

    if (this.state.stage === 0) return { x: CROSS.cx, z: 8.9 };
    if (this.state.stage === 1) return this.state.looked ? { x: CROSS.cx, z: 0.9 } : { x: CROSS.cx, z: 8.9 };
    if (this.truckDanger() && this.playerPos.x < DRIVE.x1) {
      return {
        x: (WAIT_ZONE.x1 + WAIT_ZONE.x2) / 2,
        z: (WAIT_ZONE.z1 + WAIT_ZONE.z2) / 2,
      };
    }
    return { x: 10.1, z: -2.2 };
  }

  private rebuildActiveColliders(): void {
    const truckParkActive = this.truckState.mode === 'wait' || this.truckState.mode === 'warn';
    const raw = this.world.obstacles;
    this.activeAabbs.length = 0;
    for (let i = 0; i < raw.length; i++) {
      const o = raw[i];
      if (o.truckPark && !truckParkActive) continue;
      this.activeAabbs.push(o);
    }

    // Teacher + props + active moving truck as circular obstacles
    this.activeCircles.length = 0;
    for (let i = 0; i < this.world.staticCircles.length; i++) {
      this.activeCircles.push(this.world.staticCircles[i]);
    }
    if (
      this.truckState.mode === 'exit' ||
      this.truckState.mode === 'turn' ||
      this.truckState.mode === 'away'
    ) {
      this.activeCircles.push({ x: this.truckState.x, z: this.truckState.z, r: 1.6 });
    }
  }

  private moveWithAxisCollision(
    curX: number,
    curZ: number,
    dx: number,
    dz: number,
  ): { x: number; z: number } {
    this.rebuildActiveColliders();
    return resolveAxisSeparatedMovement(
      curX,
      curZ,
      dx,
      dz,
      PLAYER_RADIUS_M,
      this.activeAabbs,
      this.activeCircles,
      this.activeBounds(),
    );
  }

  private resetToSouthSidewalk(): void {
    if (this.mapId === 2) {
      this.playerPos.x = -0.9;
      this.playerPos.z = 16.8;
      this.state.waitDwell = 0;
      this.snapCamera();
      this._afterResetToast = 'Em đã về vạch qua đường ngã ba 🦓 Nhìn quanh rồi đi tiếp nhé!';
      return;
    }
    this.playerPos.x = CROSS.cx;
    this.playerPos.z = 8.9;
    this.state.waitDwell = 0;
    this.snapCamera();
    this._afterResetToast = 'Em đã về vạch qua đường phía Nam 🦓 Nhìn quanh rồi đi tiếp nhé!';
  }

  private resetToWaitZone(): void {
    const wz = this.activeWaitZone();
    this.playerPos.x = (wz.x1 + wz.x2) / 2;
    this.playerPos.z = (wz.z1 + wz.z2) / 2;
    this.state.waitDwell = 0;
    this.snapCamera();
    this._afterResetToast = 'Em đã về ô vàng chờ xe ✋ Đứng yên ở đây là an toàn!';
  }

  private resetToNorthSidewalk(): void {
    if (this.mapId === 2) {
      if (this.state.passedSite || this.playerPos.z <= MAP2_EW_ROAD.z2 + 0.5) {
        this.playerPos.x = 18.2;
        this.playerPos.z = 10.3;
        this.state.waitDwell = 0;
        this.snapCamera();
        this._afterResetToast = 'Em đã về mép vạch qua đường đại lộ 🦓 Chờ đèn xanh rồi qua nhé!';
      } else {
        this.playerPos.x = 4.9;
        this.playerPos.z = 16.8;
        this.state.waitDwell = 0;
        this.snapCamera();
        this._afterResetToast = 'Em đã về vỉa hè phía Đông Nam 🦓 Đi tiếp vòng qua công trình nhé!';
      }
      return;
    }
    this.playerPos.x = CROSS.cx;
    this.playerPos.z = 0.9;
    this.state.waitDwell = 0;
    this.snapCamera();
    this._afterResetToast = 'Em đã về vỉa hè phía Bắc 🦓 Đi dọc lối xanh dương tới cổng trường nhé!';
  }

  private addMistake(text: string, resetFn?: () => void, vehicleHit = false): void {
    this.state.mistakes++;
    this.addPoints(-50, 'điểm 😢');
    if (resetFn) resetFn();
    this.state.paused = true;
    this.state.shake = this.reducedMotion ? 0 : 0.55;
    if (!vehicleHit && this.vignetteEl) {
      this.vignetteEl.style.opacity = '1';
      window.setTimeout(() => {
        if (this.vignetteEl) this.vignetteEl.style.opacity = '0';
      }, 450);
    }
    if (vehicleHit) {
      this.audio.playVehicleHitSfx();
    } else {
      this.audio.sndDanger();
    }
    this.releaseAllControls();
    this.releaseCrosshairAim();
    this.emitHud(true);
    this.cb.onExplain(text, vehicleHit);
  }

  private checkStage(): void {
    if (this.mapId === 2) {
      if (this.state.stage === 0) {
        if (
          this.playerPos.x >= MAP2_SOUTH_STUB.x1 - 2.4 &&
          this.playerPos.x <= MAP2_SOUTH_STUB.x1 + 0.15 &&
          this.playerPos.z >= MAP2_CROSS1.z1 - 0.25 &&
          this.playerPos.z <= MAP2_CROSS1.z2 + 0.35
        ) {
          this.state.stage = 1;
          this.state.objectiveStep = 2;
          this.state.objectiveText = 'Bấm NHÌN, chờ đèn xanh';
          this.state.lookPromptActive = true;
          this.cb.onToast(
            'Đã đến vạch qua đường ngã ba! Cô giáo đang trực ở đây. Hãy NHÌN trái – phải – trái trước khi qua 👀',
            '',
            4200,
          );
          this.emitHud(true);
        }
      } else if (this.state.stage === 1) {
        if (
          this.playerPos.x > MAP2_SOUTH_STUB.x2 + 0.15 &&
          this.playerPos.z >= MAP2_CROSS1.z1 - 0.35 &&
          this.playerPos.z <= MAP2_CROSS1.z2 + 0.45
        ) {
          this.state.stage = 2;
          if (!this.state.truckTriggered) {
            this.state.truckTriggered = true;
            this.state.truckCycleDone = false;
            this.truckState.x = MAP2_TRUCK_HOME.x;
            this.truckState.z = MAP2_TRUCK_HOME.z;
            this.truckState.angle = 0;
            this.world.truck.visible = true;
            this.truckState.mode = 'wait';
            this.truckState.t = 2.0;
          }
          this.state.crossPoints = 150;
          this.addPoints(150, 'điểm 🦓', 'cross');
          this.state.objectiveStep = 3;
          this.state.objectiveText = 'Đi tới cổng trường';
          this.state.lookPromptActive = false;
          this.cb.onToast(
            'Qua nhánh đường thành công! 🎉 Đi ngang qua công trình, chú ý ô vàng chờ xe tải nhé',
            'good',
            4000,
          );
          this.audio.sndGood();
          this.emitHud(true);
        }
      }

      if (
        this.state.stage === 2 &&
        !this.state.passedSite &&
        this.playerPos.x > 16.4 &&
        this.playerPos.z < 13.8
      ) {
        if (!this.state.truckTriggered) {
          this.state.truckTriggered = true;
          this.state.truckCycleDone = false;
          this.truckState.x = MAP2_TRUCK_HOME.x;
          this.truckState.z = MAP2_TRUCK_HOME.z;
          this.truckState.angle = 0;
          this.world.truck.visible = true;
          this.truckState.mode = 'wait';
          this.truckState.t = 0.8;
        }
        this.state.passedSite = true;
        this.cb.onToast(
          'Đã vòng qua khu công trình an toàn! Giờ qua vạch trắng đại lộ tới Cổng trường 🏫',
          'good',
          3400,
        );
        this.emitHud(true);
      }
      return;
    }

    if (this.state.stage === 0) {
      if (this.playerPos.z > 7.6 && this.playerPos.z < 10.8 && this.inCross(this.playerPos.x)) {
        this.state.stage = 1;
        this.state.objectiveStep = 2;
        this.state.objectiveText = 'Bấm NHÌN, chờ đèn xanh';
        this.state.lookPromptActive = true;
        this.cb.onToast(
          'Đã đến vạch qua đường! Cô giáo đang trực ở đây. Hãy NHÌN trái – phải – trái trước khi qua 👀',
          '',
          4200,
        );
        this.emitHud(true);
      }
    } else if (this.state.stage === 1) {
      if (this.playerPos.z < ROAD.z1 - 0.15 && this.inCross(this.playerPos.x)) {
        this.state.stage = 2;
        if (!this.state.truckTriggered) {
          this.state.truckTriggered = true;
          this.state.truckCycleDone = false;
          this.truckState.x = TRUCK_HOME.x;
          this.truckState.z = TRUCK_HOME.z;
          this.truckState.angle = 0;
          this.world.truck.visible = true;
          this.truckState.mode = 'wait';
          this.truckState.t = 2;
        }
        this.state.crossPoints = 150;
        this.addPoints(150, 'điểm 🦓', 'cross');
        this.state.objectiveStep = 3;
        this.state.objectiveText = 'Đi tới cổng trường';
        this.state.lookPromptActive = false;
        this.cb.onToast(
          'Qua đường thành công! 🎉 Giờ đi dọc lối xanh dương tới cổng trường',
          'good',
          3800,
        );
        this.audio.sndGood();
        this.emitHud(true);
      }
    }

    if (this.state.stage === 2 && !this.state.passedSite && this.playerPos.x > 7.2 && this.playerPos.z < ROAD.z1) {
      if (!this.state.truckTriggered) {
        this.state.truckTriggered = true;
        this.state.truckCycleDone = false;
        this.truckState.x = TRUCK_HOME.x;
        this.truckState.z = TRUCK_HOME.z;
        this.truckState.angle = 0;
        this.world.truck.visible = true;
        this.truckState.mode = 'wait';
        this.truckState.t = 0.6;
      }
      this.state.passedSite = true;
      this.cb.onToast('Đã qua khu công trình an toàn! Sắp tới cổng trường rồi 🏫', 'good', 3200);
      this.emitHud(true);
    }
  }

  private isHittingMovingTruck(x: number, z: number): boolean {
    const m = this.truckState.mode;
    if (m !== 'exit' && m !== 'turn' && m !== 'away') return false;
    const dx = x - this.truckState.x;
    const dz = z - this.truckState.z;
    const c = Math.cos(this.truckState.angle);
    const s = Math.sin(this.truckState.angle);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    return Math.abs(lx) < 1.35 && Math.abs(lz) < 2.6;
  }

  private checkInteractions(): void {
    if (this.state.invuln > 0) return;
    const x = this.playerPos.x;
    const z = this.playerPos.z;
    const drv = this.activeDrive();
    const inGrace =
      this.state.warnGrace > 0 &&
      (this.truckState.mode === 'warn' || this.truckState.mode === 'exit');

    const inDriveway =
      this.mapId === 2
        ? x > drv.x1 - 0.25 && x < drv.x2 + 0.25 && z > 12.2 && z < 18.6
        : x > drv.x1 - 0.25 && x < drv.x2 + 0.25 && z > -0.6 && z < ROAD.z2;

    if (inGrace && (this.inBlindSpot(x, z) || inDriveway)) {
      if (!this._graceToasted) {
        this._graceToasted = true;
        this.cb.onToast('Nhanh chân ra khỏi lối xe tải!', 'warn', 1800);
      }
    }

    // Check actual vehicle impacts FIRST so getting hit always triggers the crash screen + audio
    if (this.isHittingMovingTruck(x, z)) {
      this.addMistake(
        'Nguy hiểm! Em đã va chạm với xe tải đang chạy. Hãy luôn giữ khoảng cách xa với xe to và chờ xe đi qua hẳn.',
        () => {
          if (this.state.stage >= 2) this.resetToWaitZone();
          else this.resetToSouthSidewalk();
        },
        true,
      );
      return;
    }

    if (this.onRoad(x, z)) {
      const vehicles = [...this.world.cars, ...this.world.bikes];
      for (let i = 0; i < vehicles.length; i++) {
        const c = vehicles[i];
        const hitX = c.axis === 'z' ? (c.bike ? 1.0 : 1.25) : c.bike ? 1.15 : 1.55;
        const hitZ = c.axis === 'z' ? (c.bike ? 1.25 : 1.75) : c.bike ? 1.25 : 1.65;
        if (Math.abs(c.g.position.x - x) < hitX && Math.abs(c.g.position.z - z) < hitZ) {
          this.addMistake(
            'Có xe đang chạy tới! Khi qua đường, em phải nhìn hai bên và chỉ qua khi đường THẬT VẮNG, không có xe nào đang đến gần.',
            () => {
              if (this.mapId === 2) {
                if (this.state.stage < 2) this.resetToSouthSidewalk();
                else this.resetToNorthSidewalk();
              } else {
                if (z > 4.8) this.resetToSouthSidewalk();
                else this.resetToNorthSidewalk();
              }
              if (this.state.lookPoints > 0) {
                this.addPoints(-this.state.lookPoints, 'điểm 👀');
              }
              this.state.looked = false;
              this.state.lookPoints = 0;
            },
            true,
          );
          return;
        }
      }
    }

    if (
      !inGrace &&
      (this.truckState.mode === 'exit' ||
        this.truckState.mode === 'turn' ||
        this.truckState.mode === 'away' ||
        this.truckState.mode === 'warn') &&
      this.inBlindSpot(x, z)
    ) {
      this.state.blindFault = true;
      this.addMistake(
        'Đó là ĐIỂM MÙ xe tải — tài xế không thấy em. Đứng xa xe tải nhé!',
        () => {
          if (this.state.stage >= 2) this.resetToWaitZone();
          else this.resetToSouthSidewalk();
        },
      );
      return;
    }

    if (!inGrace && this.truckDanger() && inDriveway) {
      this.addMistake(
        'Còi đã kêu và đèn đã chớp nghĩa là xe tải SẮP RA! Em phải dừng lại ở ô chờ màu vàng, đợi xe đi qua hẳn rồi mới đi tiếp.',
        () => this.resetToWaitZone(),
      );
      if (this.state.stage < 2) {
        this.state.stage = 2;
        this.state.objectiveStep = 3;
        this.state.objectiveText = 'Đi tới cổng trường';
      }
      return;
    }

    if (this.onRoad(x, z) && !this.inCross(x, z)) {
      if (!this.state.roadFault) {
        this.state.roadFault = true;
        this.state.offRoadFault = true;
        this.addMistake(
          'Em đang đi xuống LÒNG ĐƯỜNG ở nơi không có vạch qua đường — xe cộ rất nguy hiểm! Chỉ qua đường ở VẠCH KẺ TRẮNG và nhớ nhìn trái – phải – trái.',
          () => {
            if (this.mapId === 2) {
              const midSouth = (MAP2_SOUTH_STUB.x1 + MAP2_SOUTH_STUB.x2) / 2;
              const midNorth = (MAP2_NS_ROAD.x1 + MAP2_NS_ROAD.x2) / 2;
              const midEw = (MAP2_EW_ROAD.z1 + MAP2_EW_ROAD.z2) / 2;
              if (z >= MAP2_EW_ROAD.z2 - 0.1 && x > MAP2_SOUTH_STUB.x1 && x < MAP2_SOUTH_STUB.x2) {
                this.playerPos.x = x < midSouth ? MAP2_SOUTH_STUB.x1 - 0.55 : MAP2_SOUTH_STUB.x2 + 0.55;
              } else if (z <= MAP2_EW_ROAD.z1 + 0.1 && x > MAP2_NS_ROAD.x1 && x < MAP2_NS_ROAD.x2) {
                this.playerPos.x = x < midNorth ? MAP2_NS_ROAD.x1 - 0.55 : MAP2_NS_ROAD.x2 + 0.55;
              } else {
                this.playerPos.z = z > midEw ? MAP2_EW_ROAD.z2 + 0.55 : MAP2_EW_ROAD.z1 - 0.55;
                if (this.playerPos.z > MAP2_EW_ROAD.z2 && this.playerPos.x > MAP2_SOUTH_STUB.x1 && this.playerPos.x < MAP2_SOUTH_STUB.x2) {
                  this.playerPos.x = this.playerPos.x < midSouth ? MAP2_SOUTH_STUB.x1 - 0.55 : MAP2_SOUTH_STUB.x2 + 0.55;
                }
                if (this.playerPos.z < MAP2_EW_ROAD.z1 && this.playerPos.x > MAP2_NS_ROAD.x1 && this.playerPos.x < MAP2_NS_ROAD.x2) {
                  this.playerPos.x = this.playerPos.x < midNorth ? MAP2_NS_ROAD.x1 - 0.55 : MAP2_NS_ROAD.x2 + 0.55;
                }
              }
            } else {
              const fromSouth = z > 4.8;
              this.playerPos.z = fromSouth ? ROAD.z2 + 0.45 : ROAD.z1 - 0.45;
            }
          },
        );
      }
      return;
    }
    if (!this.onRoad(x, z)) this.state.roadFault = false;
  }

  private winGame(): void {
    if (!this.state.playing) return;
    if (this.state.truckTriggered && !this.state.waited && !this.state.truckCycleDone) {
      const nowS = performance.now() / 1000;
      if (!this._gateBlockAt || nowS - this._gateBlockAt > 3.5) {
        this._gateBlockAt = nowS;
        this.cb.onToast('Xe tải đang ra — chờ xe đi qua hẳn đã! 🚚', 'warn', 3000);
      }
      return;
    }
    this.state.playing = false;
    if (this.state.quizDone) {
      this.showWin();
      return;
    }
    this.audio.sndGood();
    window.setTimeout(() => this.audio.sndGood(), 300);
    this.cb.onToast(
      'Em đã tới cổng trường! Trả lời 3 câu đố vui để nhận thêm điểm nhé 🎓',
      'good',
      2600,
    );
    this.quizTimeoutId = window.setTimeout(() => {
      if (!this.destroyed) {
        this.state.paused = true;
        this.cb.onStartQuiz(this.state.level);
      }
    }, 700);
  }

  private updateTruck(dt: number): void {
    const L = LEVELS[this.state.level];
    const th = this.activeTruckHome();
    const isMap2 = this.mapId === 2;
    const exitTargetZ = isMap2 ? 16.4 : 4.5;
    const awayTargetZ = isMap2 ? 16.8 : 6.3;
    const exitSpeed = this.state.level === 3 ? 2.3 : this.state.level >= 2 ? 1.85 : 1.55;

    this.truckState.t -= dt;
    let lampOn = false;

    if (this.truckState.mode === 'wait') {
      if (this.truckState.t <= 0) {
        this.truckState.mode = 'warn';
        this.truckState.t = L.truckWarn;
        this._hornDone = false;
        this.state.warnGrace = L.truckWarn + 0.15 + 1.0;
        this._graceToasted = false;
        this._waitLeaveWarned = false;
        this.truckState.hornT = 0;
      }
    } else if (this.truckState.mode === 'warn') {
      lampOn = true;
      if (!this._hornDone) {
        this._hornDone = true;
        this.cb.onToast(
          '🚨 ĐÈN CHỚP CẢNH BÁO: Xe tải sắp ra khỏi công trình! Hãy dừng ở ô vàng ✋',
          'warn',
          3600,
        );
      }
      if (this.truckState.t <= 0) {
        this.truckState.mode = 'exit';
      }
    } else if (this.truckState.mode === 'exit') {
      lampOn = true;
      this.truckState.z += dt * exitSpeed;
      if (this.truckState.z >= exitTargetZ) {
        this.state.truckCycleDone = true;
        this.truckState.mode = 'turn';
        this.truckState.t = 2.0;
        this.truckState.turnDur = 2.0;
        this.truckState.turnR = isMap2 ? 1.4 : 1.8;
        this.truckState.turnCX = this.truckState.x + this.truckState.turnR;
        this.truckState.turnCZ = this.truckState.z;
        this.truckState.turnA0 = Math.PI;
      }
    } else if (this.truckState.mode === 'turn') {
      lampOn = true;
      const tp = 1 - Math.max(0, this.truckState.t) / (this.truckState.turnDur || 2.0);
      const ta = (this.truckState.turnA0 || Math.PI) - tp * (Math.PI / 2);
      this.truckState.x = this.truckState.turnCX + this.truckState.turnR * Math.cos(ta);
      this.truckState.z = this.truckState.turnCZ + this.truckState.turnR * Math.sin(ta);
      this.truckState.angle = tp * (Math.PI / 2);
      if (this.truckState.t <= 0) {
        this.truckState.mode = 'away';
        this.truckState.angle = Math.PI / 2;
        this.truckState.z = awayTargetZ;
      }
    } else if (this.truckState.mode === 'away') {
      this.truckState.x += dt * (this.state.level === 3 ? 8 : 6.5);
      this.truckState.z = awayTargetZ - (awayTargetZ - this.truckState.z) * Math.max(0, 1 - dt * 2);
      if (this.truckState.x > (isMap2 ? 23.8 : 30)) {
        this.truckState.mode = 'gone';
        this.truckState.t = 1.2;
        this.world.truck.visible = false;
      }
    } else if (this.truckState.mode === 'gone') {
      if (this.truckState.t <= 0) {
        this.truckState.x = th.x;
        this.truckState.z = th.z;
        this.truckState.angle = 0;
        this.world.truck.visible = true;
        this.truckState.mode = 'wait';
        this.truckState.t = L.truckWait + Math.random() * 2.5;
        if (
          this.state.playing &&
          this.state.truckCycleDone &&
          !this.state.waited &&
          this.state.stage === 2 &&
          !this._reWaitToasted
        ) {
          this._reWaitToasted = true;
          this.cb.onToast(
            'Xe tải sẽ ra lại — đứng chờ ở ô vàng để được +200 điểm nhé!',
            '',
            4200,
          );
        }
      }
    }

    this.world.truck.position.x = this.truckState.x;
    this.world.truck.position.z = this.truckState.z;
    this.world.truck.rotation.y = this.truckState.angle;

    const spin =
      this.truckState.mode === 'exit'
        ? exitSpeed
        : this.truckState.mode === 'turn'
          ? 1.2
          : this.truckState.mode === 'away'
            ? 6.5
            : 0;
    this.world.truckData.wheels.forEach((w) => {
      w.rotation.x += (spin / 0.36) * dt;
    });

    const flash =
      lampOn && (this.reducedMotion ? true : Math.floor(performance.now() / 280) % 2 === 0);
    this.world.beaconMat.emissiveIntensity = flash ? 2.6 : 0.12;
    this.world.beaconLight.intensity = flash ? 1.6 : 0;
    this.world.truckData.lampMat.emissiveIntensity = lampOn ? (flash ? 2.2 : 0.3) : 0.35;
    this.world.warnSign.material =
      lampOn && !flash ? this.world.warnSignAltMat : this.world.warnSignMainMat;

    this.world.truckData.blindEdge.material.opacity = !lampOn
      ? 0.35
      : this.reducedMotion
        ? 0.7
        : 0.45 + Math.abs(Math.sin(performance.now() / 300)) * 0.5;

    const bOp =
      this.truckState.mode === 'warn'
        ? [0.34, 0.26]
        : this.truckState.mode === 'exit' ||
            this.truckState.mode === 'turn' ||
            this.truckState.mode === 'away'
          ? [0.45, 0.35]
          : [0.15, 0.12];
    this.world.truckData.blindMat.opacity = bOp[0];
    this.world.truckData.blindMat2.opacity = bOp[1];
  }

  private drawMinimap(nowMs: number): void {
    if (!this.mmCtx || !this.minimapCanvas) return;
    if (nowMs - this.mmTimer < 90) return;
    this.mmTimer = nowMs;
    const ctx = this.mmCtx;
    const W = this.minimapCanvas.width;
    const H = this.minimapCanvas.height;
    const isMap2 = this.mapId === 2;
    const mx = (x: number) =>
      isMap2 ? ((x + MAP2_HALF_W) / (MAP2_HALF_W * 2)) * W : ((x + 17) / 34) * W;
    const mz = (z: number) =>
      isMap2 ? ((z + MAP2_HALF_D) / (MAP2_HALF_D * 2)) * H : ((z + 4.5) / 17.5) * H;

    ctx.fillStyle = isMap2 ? '#e5e7eb' : '#a8d89a';
    ctx.fillRect(0, 0, W, H);

    if (isMap2) {
      // 4 khu vỉa hè mở rộng 48m x 42m
      ctx.fillStyle = '#c4c9d0';
      ctx.fillRect(mx(-24), mz(9.6), mx(-0.2) - mx(-24), mz(21) - mz(9.6)); // SW
      ctx.fillRect(mx(4.0), mz(9.6), mx(24) - mx(4.0), mz(21) - mz(9.6)); // SE
      ctx.fillRect(mx(-24), mz(-21), mx(-8.2) - mx(-24), mz(-2.4) - mz(-21)); // NW
      ctx.fillRect(mx(-1.2), mz(-21), mx(24) - mx(-1.2), mz(-2.4) - mz(-21)); // NE

      // Đường đại lộ Đông-Tây, nhánh Bắc và nhánh Nam lệch phải
      ctx.fillStyle = '#3d4450';
      ctx.fillRect(0, mz(MAP2_EW_ROAD.z1), W, mz(MAP2_EW_ROAD.z2) - mz(MAP2_EW_ROAD.z1));
      ctx.fillRect(mx(MAP2_NS_ROAD.x1), 0, mx(MAP2_NS_ROAD.x2) - mx(MAP2_NS_ROAD.x1), mz(MAP2_EW_ROAD.z1));
      ctx.fillRect(mx(MAP2_SOUTH_STUB.x1), mz(MAP2_EW_ROAD.z2), mx(MAP2_SOUTH_STUB.x2) - mx(MAP2_SOUTH_STUB.x1), H - mz(MAP2_EW_ROAD.z2));

      // Dải phân cách trồng cây xanh + đảo chờ trung tâm
      ctx.fillStyle = '#52a447';
      [
        [-23.4, -4.7],
        [-0.1, 16.4],
        [20.0, 23.4],
      ].forEach(([x1, x2]) => {
        ctx.fillRect(mx(x1), mz(MAP2_MEDIAN.z1), mx(x2) - mx(x1), mz(MAP2_MEDIAN.z2) - mz(MAP2_MEDIAN.z1));
      });
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(mx(-4.3), mz(MAP2_MEDIAN.z1), mx(-0.5) - mx(-4.3), mz(MAP2_MEDIAN.z2) - mz(MAP2_MEDIAN.z1));

      // Vạch qua đường
      ctx.fillStyle = '#ffffff';
      for (let cz = MAP2_CROSS1.z1 + 0.3; cz <= MAP2_CROSS1.z2 - 0.3; cz += 1.0) {
        ctx.fillRect(mx(MAP2_SOUTH_STUB.x1 + 0.25), mz(cz), mx(MAP2_SOUTH_STUB.x2 - 0.25) - mx(MAP2_SOUTH_STUB.x1 + 0.25), 2.0);
      }
      for (let cz = MAP2_EW_ROAD.z1 + 0.5; cz < MAP2_EW_ROAD.z2; cz += 1.05) {
        if (cz > MAP2_MEDIAN.z1 - 0.2 && cz < MAP2_MEDIAN.z2 + 0.2) continue;
        ctx.fillRect(mx(MAP2_CROSS2.x1), mz(cz), mx(MAP2_CROSS2.x2) - mx(MAP2_CROSS2.x1), 2.0);
      }

      // Ô chờ vàng & Vùng điểm mù đỏ
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(
        mx(MAP2_WAIT_ZONE.x1),
        mz(MAP2_WAIT_ZONE.z1),
        mx(MAP2_WAIT_ZONE.x2) - mx(MAP2_WAIT_ZONE.x1),
        mz(MAP2_WAIT_ZONE.z2) - mz(MAP2_WAIT_ZONE.z1),
      );
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(
        mx(MAP2_DRIVE.x1),
        mz(14.8),
        mx(MAP2_DRIVE.x2) - mx(MAP2_DRIVE.x1),
        mz(18.4) - mz(14.8),
      );

      // Công trình SW (Siêu thị, Tiệm bánh, Kiosk, Nhà sách) & NW (Công viên, Thư viện, Chung cư, Trạm Y tế)
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(mx(-21.2), mz(11.7), mx(-17.2) - mx(-21.2), mz(14.4) - mz(11.7));
      ctx.fillStyle = '#be123c';
      ctx.fillRect(mx(-16.6), mz(11.7), mx(-13.0) - mx(-16.6), mz(14.4) - mz(11.7));
      ctx.fillStyle = '#e63946';
      ctx.fillRect(mx(-12.3), mz(12.1), mx(-9.7) - mx(-12.3), mz(14.3) - mz(12.1));
      ctx.fillStyle = '#198754';
      ctx.fillRect(mx(-6.6), mz(11.3), mx(-1.8) - mx(-6.6), mz(14.2) - mz(11.3));

      ctx.fillStyle = '#69a84f';
      ctx.fillRect(mx(-16.8), mz(-8.5), mx(-9.2) - mx(-16.8), mz(-3.3) - mz(-8.5));
      ctx.fillStyle = '#d97706';
      ctx.fillRect(mx(-22.7), mz(-8.6), mx(-17.7) - mx(-22.7), mz(-5.0) - mz(-8.6));
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(mx(-22.7), mz(-18.3), mx(-16.9) - mx(-22.7), mz(-13.7) - mz(-18.3));
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(mx(-14.9), mz(-17.0), mx(-9.9) - mx(-14.9), mz(-13.4) - mz(-17.0));

      // Công trường SE & Kho vật tư
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(mx(4.5), mz(10.0), mx(16.0) - mx(4.5), mz(14.6) - mz(10.0));
      ctx.strokeStyle = '#1d68b0';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(mx(4.5), mz(10.0), mx(16.0) - mx(4.5), mz(14.6) - mz(10.0));
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(mx(20.0), mz(10.2), mx(23.4) - mx(20.0), mz(14.2) - mz(10.2));

      // Trường học 3 tầng, Nhà đa năng, Sân bóng & Cổng trường
      ctx.fillStyle = '#f6eed9';
      ctx.fillRect(mx(1.4), mz(-19.0), mx(18.0) - mx(1.4), mz(-14.8) - mz(-19.0));
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(mx(0.2), mz(-14.4), mx(3.5) - mx(0.2), mz(-10.8) - mz(-14.4));
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(mx(12.2), mz(-13.7), mx(15.8) - mx(12.2), mz(-11.1) - mz(-13.7));
      ctx.fillStyle = '#1463a8';
      ctx.fillRect(mx(6.6), mz(-9.3), mx(11.0) - mx(6.6), 5);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CỔNG', mx(8.8), mz(-9.3) - 2);
    } else {
      ctx.fillStyle = '#b9c0c7';
      ctx.fillRect(0, mz(-3.2), W, mz(1.8) - mz(-3.2));
      ctx.fillStyle = '#3d4450';
      ctx.fillRect(0, mz(1.8), W, mz(7.8) - mz(1.8));
      ctx.fillStyle = '#b9c0c7';
      ctx.fillRect(0, mz(7.8), W, H - mz(7.8));

      ctx.fillStyle = '#ffffff';
      for (let cz2 = 2.4; cz2 < 7.6; cz2 += 0.9) {
        ctx.fillRect(mx(CROSS.x1), mz(cz2), mx(CROSS.x2) - mx(CROSS.x1), 3);
      }
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(
        mx(WAIT_ZONE.x1),
        mz(WAIT_ZONE.z1),
        mx(WAIT_ZONE.x2) - mx(WAIT_ZONE.x1),
        mz(WAIT_ZONE.z2) - mz(WAIT_ZONE.z1),
      );
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(mx(1.6), mz(-3.3), mx(9) - mx(1.6), mz(-0.65) - mz(-3.3));
      ctx.strokeStyle = '#e76f51';
      ctx.lineWidth = 2;
      ctx.strokeRect(mx(1.6), mz(-3.3), mx(9) - mx(1.6), mz(-0.65) - mz(-3.3));

      ctx.fillStyle = '#1463a8';
      ctx.fillRect(mx(9), mz(-3.6), mx(11.2) - mx(9), 5);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CỔNG', mx(10.1), mz(-3.6) + 8);
    }

    ctx.fillStyle = 'rgba(255,180,0,.85)';
    this.world.guideDots.forEach((d, i) => {
      if (i % 2 || !d.visible) return;
      ctx.beginPath();
      ctx.arc(mx(d.position.x), mz(d.position.z), 1.4, 0, Math.PI * 2);
      ctx.fill();
    });

    this.world.cars.forEach((c) => {
      ctx.fillStyle = '#ef476f';
      ctx.fillRect(mx(c.g.position.x) - 3, mz(c.g.position.z) - 2, 6, 4);
    });
    this.world.bikes.forEach((b) => {
      ctx.fillStyle = '#9b5de5';
      ctx.beginPath();
      ctx.arc(mx(b.g.position.x), mz(b.g.position.z), 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    if (this.world.truck.visible) {
      ctx.fillStyle = '#f4a259';
      ctx.fillRect(mx(this.truckState.x) - 3.5, mz(this.truckState.z) - 4, 7, 8);
      if (this.inBlindSpot(this.playerPos.x, this.playerPos.z)) {
        ctx.fillStyle = 'rgba(255,0,0,.4)';
        ctx.fillRect(mx(this.truckState.x) - 8, mz(this.truckState.z) - 8, 16, 16);
      }
    }

    const tgt = this.guideTarget();
    ctx.fillStyle = '#ffb703';
    ctx.strokeStyle = '#14324a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx(tgt.x), mz(tgt.z), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1463a8';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx(this.playerPos.x), mz(this.playerPos.z), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#14324a';
    ctx.beginPath();
    ctx.moveTo(
      mx(this.playerPos.x) + Math.sin(this.playerAngle) * 6,
      mz(this.playerPos.z) + Math.cos(this.playerAngle) * 6,
    );
    ctx.lineTo(mx(this.playerPos.x) - 2.5, mz(this.playerPos.z) - 2);
    ctx.lineTo(mx(this.playerPos.x) + 2.5, mz(this.playerPos.z) - 2);
    ctx.fill();
  }

  private emitHud(force = false): void {
    const timeSec = Math.floor(this.state.time);
    const stars = this.starCount();
    const isFps = this.state.camMode === 3;
    const hash = `${this.state.level}|${this.state.objectiveStep}|${this.state.objectiveText}|${this.state.points}|${this.state.mistakes}|${stars}|${this.state.looked}|${this.state.stage}|${this.state.passedSite}|${this.state.finished}|${this.state.blockHint}|${this.state.lookPromptActive}|${this.state.lookStepLabel}|${this.state.camMode}|${this.crosshairAim.active}`;
    if (!force && timeSec === this._lastHudSec && hash === this._lastHudHash) return;
    this._lastHudSec = timeSec;
    this._lastHudHash = hash;
    this.cb.onHudUpdate({
      level: this.state.level,
      levelName: LEVELS[this.state.level].name,
      step: this.state.objectiveStep,
      objectiveText: this.state.objectiveText,
      points: this.state.points,
      timeSec,
      mistakes: this.state.mistakes,
      stars,
      looked: this.state.looked,
      stage: this.state.stage,
      passedSite: this.state.passedSite,
      finished: this.state.finished,
      blockHint: this.state.blockHint,
      lookPromptActive: this.state.lookPromptActive,
      lookStepLabel: this.state.lookStepLabel,
      camMode: this.state.camMode,
      isFirstPerson: isFps,
      crosshairAimActive: this.crosshairAim.active,
    });
  }

  private scheduleNextFrame(): void {
    if (this.destroyed) return;
    if (this.world.isSoftwareGl) {
      const gl = this.world.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          const poll = () => {
            if (this.destroyed) return;
            const res = gl.clientWaitSync(sync, 0, 0);
            if (res === gl.ALREADY_SIGNALED || res === gl.CONDITION_SATISFIED) {
              gl.deleteSync(sync);
              this.fenceRafId = window.requestAnimationFrame(this.frame);
            } else if (res === gl.WAIT_FAILED) {
              gl.deleteSync(sync);
              this.fenceRafId = window.requestAnimationFrame(this.frame);
            } else {
              window.setTimeout(poll, 4);
            }
          };
          window.setTimeout(poll, 0);
          return;
        }
      }
    }
    this.rafId = window.requestAnimationFrame(this.frame);
  }

  private frame = (): void => {
    if (this.destroyed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const now = performance.now() / 1000;

    // Traffic light cycle
    const pedGreenDur = this.state.level === 3 ? 5 : 7;
    const pedRedDur = this.state.level === 3 ? 6 : 5;
    if (this.state.playing && !this.state.paused) {
      this.world.pedLight.t += dt;
      if (this.world.pedLight.phase === 'green' && this.world.pedLight.t > pedGreenDur) {
        this.world.pedLight.phase = 'red';
        this.world.pedLight.t = 0;
      } else if (this.world.pedLight.phase === 'red' && this.world.pedLight.t > pedRedDur) {
        this.world.pedLight.phase = 'green';
        this.world.pedLight.t = 0;
      }
    }

    const blink =
      this.world.pedLight.phase === 'green' && this.world.pedLight.t > pedGreenDur - 1.2
        ? Math.floor(now * 3) % 2 === 0
        : true;
    this.world.pedLight.greenMat.emissiveIntensity =
      this.world.pedLight.phase === 'green' ? (blink ? 1.7 : 0.15) : 0.08;
    this.world.pedLight.redMat.emissiveIntensity =
      this.world.pedLight.phase === 'red' ? 1.7 : 0.08;

    if (this.state.playing && !this.state.paused) {
      this.state.time += dt;
      if (this.state.invuln > 0) this.state.invuln -= dt;
      if (this.state.warnGrace > 0) this.state.warnGrace -= dt;
      if (this.state.shake > 0) this.state.shake = Math.max(0, this.state.shake - dt);

      const nowMs = performance.now();
      const isFps = this.state.camMode === 3;

      // Apply swipe glide inertia in FPS using unified performance.now() clock
      if (isFps && this.dragLook.pointerId === null && (this.fpsGlide.vx !== 0 || this.fpsGlide.vy !== 0)) {
        const gStep = stepLookGlide(this.fpsGlide, nowMs);
        if (gStep.dx !== 0 || gStep.dy !== 0) {
          this.applyLookDelta(-gStep.dx * 0.0032, -gStep.dy * 0.0028);
        }
      }

      // Keyboard Q/E camera yaw turn in FPS mode
      if (isFps && this.state.introT <= 0) {
        const yawTurn = (this.keys.turnLeft ? 1 : 0) - (this.keys.turnRight ? 1 : 0);
        if (yawTurn !== 0) {
          this.applyLookDelta(yawTurn * dt * 2.05, 0);
        }
      }

      let mx = 0;
      let mz = 0;
      if (isFps) {
        const inFwd =
          (this.keys.up ? 1 : 0) -
          (this.keys.down ? 1 : 0) -
          (this.joyVec.active ? this.joyVec.z : 0);
        const inRight =
          (this.keys.right ? 1 : 0) -
          (this.keys.left ? 1 : 0) +
          (this.joyVec.active ? this.joyVec.x : 0);
        if (Math.abs(inFwd) > 0.05 || Math.abs(inRight) > 0.05) {
          const basis = computeForwardRightXZ(this.fpsYaw);
          mx = basis.fwdX * inFwd + basis.rightX * inRight;
          mz = basis.fwdZ * inFwd + basis.rightZ * inRight;
        }
      } else {
        mx = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
        mz = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
        if (this.joyVec.active) {
          mx += this.joyVec.x;
          mz += this.joyVec.z;
        }
      }

      let inputMoving = Math.abs(mx) > 0.05 || Math.abs(mz) > 0.05;
      if (this.state.introT > 0) {
        mx = 0;
        mz = 0;
        inputMoving = false;
      }

      const running = this.keys.shift;
      const speed = running ? 4.4 : LEVELS[this.state.level].rain ? 2.0 : 2.4;
      let tvx = 0;
      let tvz = 0;
      if (inputMoving) {
        const len = Math.hypot(mx, mz);
        if (len > 1) {
          mx /= len;
          mz /= len;
        }
        tvx = mx * speed;
        tvz = mz * speed;
      }

      const vk = Math.min(
        1,
        dt * (LEVELS[this.state.level].rain && !inputMoving ? 6.5 : 10),
      );
      this.velX += (tvx - this.velX) * vk;
      this.velZ += (tvz - this.velZ) * vk;
      const spd = Math.hypot(this.velX, this.velZ);
      const moving = spd > 0.25;
      const ox = this.playerPos.x;
      const oz = this.playerPos.z;

      if (spd > 0.05) {
        let dx = this.velX * dt;
        let dz = this.velZ * dt;

        if (this.mapId === 2) {
          // Curb protection at Crosswalk 1 (crossing East across South stub)
          if (
            this.state.stage === 1 &&
            this.playerPos.x <= MAP2_SOUTH_STUB.x1 - 0.08 &&
            this.playerPos.x + dx > MAP2_SOUTH_STUB.x1 - 0.08 &&
            this.playerPos.z >= MAP2_CROSS1.z1 - 0.25 &&
            this.playerPos.z <= MAP2_CROSS1.z2 + 0.35
          ) {
            if (!this.state.looked) {
              dx = MAP2_SOUTH_STUB.x1 - 0.08 - this.playerPos.x;
              if (!this._lookHintAt || now - this._lookHintAt > 3) {
                this._lookHintAt = now;
                this.cb.onToast(
                  'Khoan đã! Hãy bấm nút NHÌN Trái – Phải – Trái trước khi qua đường 👀',
                  'warn',
                  2800,
                );
              }
            } else if (!this.pedIsGreen()) {
              dx = MAP2_SOUTH_STUB.x1 - 0.08 - this.playerPos.x;
              if (!this._redHintAt || now - this._redHintAt > 3) {
                this._redHintAt = now;
                this.cb.onToast('🚦 Đèn đang ĐỎ — chờ đèn XANH rồi hãy qua!', 'warn', 2800);
              }
            }
          }

          // Red-light curb protection at Crosswalk 2 (or central refuge crosswalk across E-W boulevard)
          if (
            this.state.stage === 2 &&
            !this.pedIsGreen() &&
            this.playerPos.z >= MAP2_EW_ROAD.z2 + 0.08 &&
            this.playerPos.z + dz < MAP2_EW_ROAD.z2 + 0.08 &&
            ((this.playerPos.x >= MAP2_CROSS2.x1 - 0.25 && this.playerPos.x <= MAP2_CROSS2.x2 + 0.25) ||
              (this.playerPos.x >= MAP2_CROSS_CENTER.x1 - 0.25 &&
                this.playerPos.x <= MAP2_CROSS_CENTER.x2 + 0.25))
          ) {
            dz = MAP2_EW_ROAD.z2 + 0.08 - this.playerPos.z;
            if (!this._redHintAt || now - this._redHintAt > 3) {
              this._redHintAt = now;
              this.cb.onToast('🚦 Đèn đi bộ đang ĐỎ — chờ đèn XANH rồi qua đại lộ nhé!', 'warn', 2800);
            }
          }
        } else {
          if (
            this.state.stage === 1 &&
            !this.state.looked &&
            this.playerPos.z + dz < ROAD.z2 + 0.1 &&
            this.playerPos.z >= ROAD.z2 + 0.1 &&
            this.inCross(this.playerPos.x)
          ) {
            dz = ROAD.z2 + 0.1 - this.playerPos.z;
            if (!this._lookHintAt || now - this._lookHintAt > 3) {
              this._lookHintAt = now;
              this.cb.onToast(
                'Khoan đã! Hãy bấm nút NHÌN Trái – Phải – Trái trước khi qua đường 👀',
                'warn',
                2800,
              );
            }
          }

          if (
            this.state.stage === 1 &&
            this.state.looked &&
            !this.pedIsGreen() &&
            this.playerPos.z + dz < ROAD.z2 + 0.1 &&
            this.playerPos.z >= ROAD.z2 + 0.1 &&
            this.inCross(this.playerPos.x)
          ) {
            dz = ROAD.z2 + 0.1 - this.playerPos.z;
            if (!this._redHintAt || now - this._redHintAt > 3) {
              this._redHintAt = now;
              this.cb.onToast('🚦 Đèn đang ĐỎ — chờ đèn XANH rồi hãy qua!', 'warn', 2800);
            }
          }
        }

        const solved = this.moveWithAxisCollision(this.playerPos.x, this.playerPos.z, dx, dz);
        if (Math.abs(solved.x - (this.playerPos.x + dx)) > 0.001) this.velX = 0;
        if (Math.abs(solved.z - (this.playerPos.z + dz)) > 0.001) this.velZ = 0;
        this.playerPos.x = solved.x;
        this.playerPos.z = solved.z;

        if (!isFps && spd > 0.3) {
          const targetAngle = Math.atan2(this.velX, this.velZ);
          let diff = targetAngle - this.playerAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerAngle += diff * Math.min(1, dt * 12);
        }
      }

      if (isFps) {
        this.playerAngle = this.fpsYaw + Math.PI;
      }

      const movedDist = Math.hypot(this.playerPos.x - ox, this.playerPos.z - oz);
      if (isFps) {
        const proposedLat = updateWalkHeadBob(
          this.fpsShake,
          movedDist,
          moving,
          running,
          this.fpsYaw,
          dt,
          this.reducedMotion,
        );
        const safeLat = pushOutOfObstacles(
          this.playerPos.x + proposedLat.latX,
          this.playerPos.z + proposedLat.latZ,
          PLAYER_RADIUS_M,
          this.activeAabbs,
          this.activeCircles,
          this.activeBounds(),
          1,
        );
        this.fpsLatX = safeLat.x - this.playerPos.x;
        this.fpsLatZ = safeLat.z - this.playerPos.z;
        this.fpsShake.lastLateralX = this.fpsLatX;
        this.fpsShake.lastLateralZ = this.fpsLatZ;

        if (this.fpsShake.stepped) {
          if (LEVELS[this.state.level].rain && this.nearPuddle()) this.audio.sndSplash();
          else this.audio.sndStep();
        }
      }

      if (movedDist > 0.001) {
        this.walkPhase += movedDist / 0.29;
        if (!isFps) {
          this.stepSndPhase += movedDist / 0.29;
          if (this.stepSndPhase > Math.PI) {
            this.stepSndPhase = 0;
            if (LEVELS[this.state.level].rain && this.nearPuddle()) this.audio.sndSplash();
            else this.audio.sndStep();
          }
        }
        this.dustIdx = (this.dustIdx + 1) % 36;
        this.world.dustPos[this.dustIdx * 3] = this.playerPos.x + (Math.random() - 0.5) * 0.3;
        this.world.dustPos[this.dustIdx * 3 + 1] = 0.12;
        this.world.dustPos[this.dustIdx * 3 + 2] = this.playerPos.z + (Math.random() - 0.5) * 0.3;
        this.world.dustGeo.attributes.position.needsUpdate = true;
      }

      this.world.player.position.set(
        this.playerPos.x,
        0.16 + (moving ? Math.abs(Math.sin(this.walkPhase)) * 0.045 : 0),
        this.playerPos.z,
      );
      this.world.player.rotation.y = this.playerAngle;
      const swing = moving ? Math.sin(this.walkPhase) * (spd > 3.4 ? 0.66 : 0.55) : 0;
      this.world.playerLimbs.legL.rotation.x = swing;
      this.world.playerLimbs.legR.rotation.x = -swing;
      this.world.playerLimbs.armL.rotation.x = -swing * 0.7;
      this.world.playerLimbs.armR.rotation.x = swing * 0.7;

      // Look animation (1.6s stationary inside crosswalk — rotates head in 3P & smoothly pans camera in FPS)
      if (this.state.lookAnim > 0) {
        if (moving || !this.inLookZone()) {
          this.state.lookAnim = 0;
          this.world.playerLimbs.headG.rotation.y = 0;
          this.fpsLookYawOffset = 0;
          this.state.lookStepLabel = 'Trái–Phải–Trái';
          if (this.state.lookPending) {
            this.state.lookPending = false;
            this.cb.onToast('Nhìn chưa xong — đứng yên ở vạch, nhìn lại nào!', 'warn', 2600);
          }
        } else {
          this.state.lookAnim -= dt;
          const p = 1.6 - this.state.lookAnim;
          let headYaw = 0;
          let fpsPanTarget = 0;
          let stepText = '';
          if (p < 0.5) {
            headYaw = -0.85;
            fpsPanTarget = 0.82;
            stepText = '👈 TRÁI…';
          } else if (p < 1.05) {
            headYaw = 0.85;
            fpsPanTarget = -0.82;
            stepText = '👉 PHẢI…';
          } else {
            headYaw = -0.85;
            fpsPanTarget = 0.82;
            stepText = '👈 TRÁI lần nữa…';
          }
          this.world.playerLimbs.headG.rotation.y = headYaw;
          this.fpsLookYawOffset = damp(this.fpsLookYawOffset, fpsPanTarget, 10, dt);
          this.state.lookStepLabel = stepText;
          if (this.state.lookAnim <= 0) {
            this.world.playerLimbs.headG.rotation.y = 0;
            this.fpsLookYawOffset = 0;
            this.state.lookStepLabel = 'Trái–Phải–Trái';
            if (this.state.lookPending) {
              this.state.lookPending = false;
              this.state.looked = true;
              this.state.lookPoints = 100;
              this.addPoints(100, 'điểm 👀', 'look');
              this.cb.onToast('Giỏi lắm! Nhìn Trái – Phải – Trái rồi mới qua đường nhé 👀', 'good', 3400);
              this.audio.sndGood();
            }
          }
        }
      } else if (this.fpsLookYawOffset !== 0) {
        this.fpsLookYawOffset = damp(this.fpsLookYawOffset, 0, 12, dt);
        if (Math.abs(this.fpsLookYawOffset) < 0.002) this.fpsLookYawOffset = 0;
      }

      const waitZoneNow = this.activeWaitZone();
      if (isFps) {
        this.fpsIdleTime += dt;
        this.fpsMoveBlend = damp(this.fpsMoveBlend, moving ? 1 : 0, 10, dt);
        this.fpsSprintBlend = damp(this.fpsSprintBlend, moving && running ? 1 : 0, 10, dt);
        this.fpsHands.update({
          dt,
          aspect: this.world.camera.aspect,
          walkPhase: this.fpsShake.walkPhase,
          moveBlend: this.fpsMoveBlend,
          sprintBlend: this.fpsSprintBlend,
          idleTime: this.fpsIdleTime,
          lookingPose: this.state.lookAnim > 0,
          waitingPose:
            (this.truckState.mode === 'warn' || this.truckState.mode === 'exit') &&
            this.inRect(this.playerPos.x, this.playerPos.z, waitZoneNow),
          reducedMotion: this.reducedMotion,
        });
      }

      this.checkStage();
      this.checkInteractions();

      // Yellow waiting zone dwell (1.5s stationary during warn/exit)
      if ((this.truckState.mode === 'warn' || this.truckState.mode === 'exit') && !this.state.waited) {
        if (this.inRect(this.playerPos.x, this.playerPos.z, waitZoneNow) && spd < 0.25) {
          this.state.waitDwell += dt;
          if (this.state.waitDwell >= 1.5) {
            this.state.waited = true;
            this.state.waitPoints = 200;
            this.addPoints(200, 'điểm ✋', 'wait');
            this.audio.sndGood();
            this.cb.onToast('Rất ngoan! Em đã đứng chờ đúng ở ô vàng ✋ +200 điểm', 'good', 2600);
          }
        } else {
          this.state.waitDwell = 0;
        }
      } else if (this.truckState.mode !== 'warn' && this.truckState.mode !== 'exit') {
        this.state.waitDwell = 0;
      }

      const inWaitNow = this.inRect(this.playerPos.x, this.playerPos.z, waitZoneNow);
      if (
        this.truckState.mode === 'exit' &&
        this._wasInWait &&
        !inWaitNow &&
        this.playerPos.x > waitZoneNow.x2 &&
        !this._waitLeaveWarned
      ) {
        this._waitLeaveWarned = true;
        this.cb.onToast('Xe tải vẫn đang ra — ở lại ô vàng đã! 🚚', 'warn', 2600);
      }
      this._wasInWait = inWaitNow;

      if (moving || inputMoving) this.state.idleT = 0;
      else this.state.idleT += dt;
      if (this.state.idleT >= 8) {
        this.state.idleT = -7;
        const idleHint =
          this.state.stage === 0
            ? 'Đi theo đường chấm vàng tới vạch qua đường nhé! 🚶'
            : this.state.stage === 1 && !this.state.looked
              ? 'Bấm nút NHÌN màu vàng to ở góc phải nhé! 👀'
              : this.state.stage === 1
                ? 'Chờ đèn đi bộ XANH rồi qua đường ở vạch trắng nhé! 🚦'
                : this.truckDanger()
                  ? 'Đứng chờ ở ô vàng khi còi kêu nhé! ✋'
                  : 'Đi dọc lối xanh dương tới cổng trường nhé! 🏫';
        this.cb.onToast(idleHint, '', 3600);
      }

      this.state.blockHint =
        this.state.stage === 1 && !this.state.looked
          ? '👀 Bấm NHÌN trước khi qua đường'
          : (this.state.stage === 1 && this.state.looked && !this.pedIsGreen()) ||
              (this.mapId === 2 && this.state.stage === 2 && !this.pedIsGreen() && this.playerPos.z > MAP2_EW_ROAD.z2)
            ? '🚦 Đèn đỏ — chờ đèn xanh'
            : '';

      // Danger red vignette
      let dangerNear = false;
      if (this.onRoad(this.playerPos.x, this.playerPos.z)) {
        const allV = [...this.world.cars, ...this.world.bikes];
        for (let vi = 0; vi < allV.length; vi++) {
          const v = allV[vi];
          const nearX = v.axis === 'z' ? 1.8 : 4.2;
          const nearZ = v.axis === 'z' ? 4.2 : 1.8;
          if (
            Math.abs(v.g.position.x - this.playerPos.x) < nearX &&
            Math.abs(v.g.position.z - this.playerPos.z) < nearZ
          ) {
            dangerNear = true;
          }
        }
        if (this.inBlindSpot(this.playerPos.x, this.playerPos.z)) dangerNear = true;
      }
      if (this.vignetteEl) {
        this.vignetteEl.style.opacity = dangerNear
          ? String(this.reducedMotion ? 0.55 : 0.45 + Math.sin(now * 10) * 0.3)
          : String(this.state.shake > 0 ? this.state.shake : 0);
      }

      // Cars & Motorbikes update (supports straight axis lanes AND turning waypoints for Map 2 T-junction)
      const advanceVehicle = (v: MovingVehicle, wheelRadius: number) => {
        if (v.waypoints && v.waypoints.length >= 2) {
          const idx = v.wpIdx ?? 1;
          const tgt = v.waypoints[idx];
          const dx = tgt.x - v.x;
          const dz = tgt.z - v.z;
          const dist = Math.hypot(dx, dz);
          const step = Math.abs(v.speed) * dt;
          if (dist <= step + 0.05) {
            v.x = tgt.x;
            v.z = tgt.z;
            if (idx + 1 < v.waypoints.length) {
              v.wpIdx = idx + 1;
            } else {
              v.x = v.waypoints[0].x;
              v.z = v.waypoints[0].z;
              v.wpIdx = 1;
            }
          } else if (dist > 0.001) {
            v.x += (dx / dist) * step;
            v.z += (dz / dist) * step;
            v.g.rotation.y = Math.atan2(dx, dz);
            v.axis = Math.abs(dx) >= Math.abs(dz) ? 'x' : 'z';
          }
          v.g.position.set(v.x, v.bike ? 0.12 + Math.abs(Math.sin(now * 14 + v.x + v.z)) * 0.012 : 0.12, v.z);
          v.wheels.forEach((w) => {
            w.rotation.x += (Math.abs(v.speed) / wheelRadius) * dt;
          });
          if (v.brakeMat) v.brakeMat.emissiveIntensity = 0.25;
          return true;
        }
        return false;
      };

      const isJam = LEVELS[this.state.level].jam;
      const xLim = this.mapId === 2 ? MAP2_HALF_W - 0.6 : 32;
      const zLim = this.mapId === 2 ? MAP2_HALF_D - 0.6 : 24;
      this.world.cars.forEach((c) => {
        if (advanceVehicle(c, 0.3)) return;
        if (!isJam) {
          if (c.axis === 'z') {
            c.z += c.speed * dt;
            if (c.speed > 0 && c.z > zLim) c.z = -zLim;
            if (c.speed < 0 && c.z < -zLim) c.z = zLim;
            c.g.position.z = c.z;
          } else {
            c.x += c.speed * dt;
            if (c.speed > 0 && c.x > xLim) c.x = -xLim;
            if (c.speed < 0 && c.x < -xLim) c.x = xLim;
            c.g.position.x = c.x;
          }
          c.wheels.forEach((w) => {
            w.rotation.x += (Math.abs(c.speed) / 0.3) * dt * Math.sign(c.speed);
          });
          if (c.brakeMat) c.brakeMat.emissiveIntensity = 0.25;
        } else {
          if (c.creep > 0) {
            c.creep -= dt;
            c.x += (c.east ? 1.5 : -1.5) * dt;
            if (c.east && c.x > xLim) c.x = -xLim;
            if (!c.east && c.x < -xLim) c.x = xLim;
            c.g.position.x = c.x;
            c.wheels.forEach((w) => {
              w.rotation.x += 5 * dt * (c.east ? 1 : -1);
            });
            if (c.brakeMat) c.brakeMat.emissiveIntensity = 0.2;
          } else {
            c.creepT -= dt;
            if (c.creepT <= 0) {
              c.creep = 1.2 + Math.random() * 0.8;
              c.creepT = 2 + Math.random() * 2;
            }
            if (c.brakeMat) c.brakeMat.emissiveIntensity = 2.4;
          }
          c.g.position.y = 0.12 + Math.sin(now * 9 + c.x) * 0.006;
        }
      });

      this.world.bikes.forEach((b) => {
        if (advanceVehicle(b, 0.27)) return;
        const spinBike = (sp: number) => {
          b.wheels.forEach((w) => {
            w.rotation.x += (Math.abs(sp) / 0.27) * dt * Math.sign(sp);
          });
        };
        if (!isJam || b.weave) {
          if (b.axis === 'z') {
            b.z += b.speed * dt;
            if (b.speed > 0 && b.z > zLim) b.z = -zLim;
            if (b.speed < 0 && b.z < -zLim) b.z = zLim;
            b.g.position.z = b.z;
            b.g.position.y = 0.12 + Math.abs(Math.sin(now * 14 + b.z)) * 0.012;
          } else {
            b.x += b.speed * dt;
            if (b.speed > 0 && b.x > xLim) b.x = -xLim;
            if (b.speed < 0 && b.x < -xLim) b.x = xLim;
            b.g.position.x = b.x;
            b.g.position.y = 0.12 + Math.abs(Math.sin(now * 14 + b.x)) * 0.012;
          }
          spinBike(b.speed);
        } else {
          if (b.creep > 0) {
            b.creep -= dt;
            b.x += (b.east ? 0.8 : -0.8) * dt;
            if (b.east && b.x > xLim) b.x = -xLim;
            if (!b.east && b.x < -xLim) b.x = xLim;
            b.g.position.x = b.x;
            spinBike(b.east ? 0.8 : -0.8);
          } else {
            b.creepT -= dt;
            if (b.creepT <= 0) {
              b.creep = 0.7 + Math.random() * 0.5;
              b.creepT = 5 + Math.random() * 6;
            }
          }
          b.g.position.y = 0.12 + Math.sin(now * 10 + b.x) * 0.005;
        }
      });

      if (!this._whooshAt || now - this._whooshAt > 1.5) {
        const allW = [...this.world.cars, ...this.world.bikes];
        for (let wi = 0; wi < allW.length; wi++) {
          const wv = allW[wi];
          const wx = wv.axis === 'z' ? 2.6 : 6;
          const wz = wv.axis === 'z' ? 6 : 2.6;
          if (
            Math.abs(wv.g.position.x - this.playerPos.x) < wx &&
            Math.abs(wv.g.position.z - this.playerPos.z) < wz
          ) {
            this.audio.sndWhoosh();
            this._whooshAt = now;
            break;
          }
        }
      }

      if (this.state.stage === 2 && this.inRect(this.playerPos.x, this.playerPos.z, this.activeGateZone())) {
        this.winGame();
      }
    }

    if (!this.state.paused) this.updateTruck(dt);

    // Environment animations
    this.world.clouds.forEach((cl) => {
      cl.g.position.x += cl.speed * dt;
      if (cl.g.position.x > 34) cl.g.position.x = -34;
    });

    const mPos = this.world.moteGeo.attributes.position.array as Float32Array;
    for (let mi2 = 0; mi2 < this.world.moteCount; mi2++) {
      mPos[mi2 * 3] =
        this.world.moteBase[mi2 * 3] +
        Math.sin(now * 0.24 + mi2 * 1.7) * 0.9 +
        ((now * 0.35 + mi2 * 0.61) % 6);
      if (mPos[mi2 * 3] > 22) mPos[mi2 * 3] -= 44;
      mPos[mi2 * 3 + 1] = this.world.moteBase[mi2 * 3 + 1] + Math.sin(now * 0.5 + mi2 * 2.3) * 0.35;
      mPos[mi2 * 3 + 2] = this.world.moteBase[mi2 * 3 + 2] + Math.cos(now * 0.19 + mi2) * 0.7;
    }
    this.world.moteGeo.attributes.position.needsUpdate = true;

    this.world.birds.forEach((b) => {
      b.g.position.x += dt * 2.2;
      b.g.position.y += Math.sin(now * 2 + b.ph) * dt * 0.4;
      if (b.g.position.x > 30) b.g.position.x = -30;
      const flap = Math.sin(now * 9 + b.ph) * 0.55;
      b.w1.rotation.z = flap;
      b.w2.rotation.z = -flap;
    });

    this.world.treeTops.forEach((t, i) => {
      t.rotation.z = Math.sin(now * 1.3 + i * 1.7) * 0.03;
    });

    {
      const fp = this.world.flag.geometry.attributes.position.array as Float32Array;
      for (let fvi = 0; fvi < fp.length; fvi += 3) {
        const fx0 = this.world.flagBase[fvi];
        fp[fvi + 2] = Math.sin(now * 6 + fx0 * 3) * 0.09 * (fx0 + 0.62);
      }
      this.world.flag.geometry.attributes.position.needsUpdate = true;
    }

    if (this.world.excavator.cab && this.world.excavator.arm1 && this.world.excavator.arm2) {
      this.world.excavator.cab.rotation.y = Math.sin(now * 0.45) * 0.5;
      this.world.excavator.arm1.rotation.z = Math.sin(now * 0.9) * 0.16;
      this.world.excavator.arm2.rotation.z = Math.sin(now * 0.9 + 1.2) * 0.22;
    }

    this.world.workers.forEach((w, wi) => {
      if (w.wave) w.arm.rotation.z = -2.2 + Math.sin(now * 5) * 0.45;
      else w.arm.rotation.z = Math.sin(now * 1.5 + wi) * 0.08;
    });

    this.world.teacher.paddle.rotation.z = Math.sin(now * 2.2) * 0.14;
    const teacherBaseYaw = this.mapId === 2 ? Math.PI * 0.2 : 0.5;
    this.world.teacher.g.rotation.y = teacherBaseYaw + Math.sin(now * 0.8) * 0.15;

    this.world.walkers.forEach((w) => {
      const wdx = w.dir * w.speed * dt;
      w.x += wdx;
      if (w.x > w.maxX) {
        w.x = w.maxX;
        w.dir = -1;
      }
      if (w.x < w.minX) {
        w.x = w.minX;
        w.dir = 1;
      }
      w.g.position.x = w.x;
      w.g.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      w.phase += Math.abs(wdx) / 0.55;
      const ws = Math.sin(w.phase) * 0.4;
      w.l1.rotation.x = ws;
      w.l2.rotation.x = -ws;
    });

    this.world.cyclists.forEach((cyc) => {
      cyc.x += cyc.dir * cyc.speed * dt;
      if (cyc.x > cyc.maxX) {
        cyc.x = cyc.maxX;
        cyc.dir = -1;
        cyc.g.rotation.y = -Math.PI / 2;
      }
      if (cyc.x < cyc.minX) {
        cyc.x = cyc.minX;
        cyc.dir = 1;
        cyc.g.rotation.y = Math.PI / 2;
      }
      cyc.g.position.x = cyc.x;
      cyc.g.position.y = 0.1 + Math.abs(Math.sin(now * 6 + cyc.z)) * 0.015;
      cyc.wheels.forEach((w) => {
        w.rotation.x += cyc.dir * cyc.speed * dt * 3;
      });
    });

    this.world.goalStar.rotation.y += dt * (this.reducedMotion ? 0.4 : 1.4);
    this.world.goalStar.position.y = 2.2 + Math.sin(now * 2) * 0.12;
    (this.world.sparks.material as THREE.PointsMaterial).opacity = 0.55 + Math.sin(now * 4) * 0.35;
    this.world.sparks.rotation.y += dt * 0.4;

    const pulse = 1 + Math.sin(now * 3.2) * 0.07;
    this.world.goalRing.scale.set(pulse, pulse, 1);
    this.world.crossRing.scale.set(pulse, pulse, 1);
    this.world.crossRing.visible = this.state.stage < 2;
    this.world.waitMat.opacity = 0.65 + Math.sin(now * 3.2) * 0.25;

    const tgt2 = this.guideTarget();
    this.world.guideArrow.position.x +=
      (tgt2.x - this.world.guideArrow.position.x) * Math.min(1, dt * 4);
    this.world.guideArrow.position.z +=
      (tgt2.z - this.world.guideArrow.position.z) * Math.min(1, dt * 4);
    this.world.guideArrow.position.y = 2.6 + Math.sin(now * 3) * 0.28;
    this.world.guideArrow.rotation.y += dt * 1.2;
    const distToTarget = Math.hypot(this.playerPos.x - tgt2.x, this.playerPos.z - tgt2.z);
    this.world.guideArrow.visible = this.state.playing && distToTarget >= 1.45;
    this.world.guideGroup.visible = this.state.playing;

    this.world.guideDots.forEach((d) => {
      if (this.state.playing && !this.state.paused && !d.userData.collected) {
        const ddx = this.playerPos.x - d.position.x;
        const ddz = this.playerPos.z - d.position.z;
        if (ddx * ddx + ddz * ddz < 1.1 * 1.1) {
          d.userData.collected = true;
          d.visible = false;
        }
      }
      if (!d.visible) return;
      const ph = (now * 2.2 - (d.userData.i as number) * 0.35) % 6.28;
      const s = 0.75 + Math.max(0, Math.sin(ph)) * 0.55;
      d.scale.set(s, s, 1);
      const dm = d.material as THREE.MeshBasicMaterial;
      const onDrive =
        this.mapId === 2
          ? d.position.x > MAP2_DRIVE.x1 - 0.2 && d.position.x < MAP2_DRIVE.x2 + 0.2 && d.position.z > 14.5
          : d.position.x > 3.65 && d.position.x < 6.35;
      if (this.truckDanger() && onDrive) dm.opacity = 0.15;
      else dm.opacity = 0.55 + Math.max(0, Math.sin(ph)) * 0.45;
    });

    const wantRain =
      LEVELS[this.state.level].rain &&
      this.state.playing &&
      !this.state.paused &&
      this.audio.soundOn;
    if (wantRain && !this.audio.isRainActive()) this.audio.setRainNoise(true);
    else if (!wantRain && this.audio.isRainActive()) this.audio.setRainNoise(false);

    if (this.world.rain.visible) {
      const pos = this.world.rainGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < this.world.rainCount; i++) {
        pos[i * 3 + 1] -= dt * 14;
        pos[i * 3] -= dt * 1.5;
        pos[i * 3 + 2] += dt * 0.7;
        if (pos[i * 3 + 1] < 0) {
          pos[i * 3 + 1] = 15;
          pos[i * 3] = this.playerPos.x - 28 + Math.random() * 56;
          pos[i * 3 + 2] = -8 + Math.random() * 26;
        }
      }
      this.world.rainGeo.attributes.position.needsUpdate = true;

      this.world.ripples.forEach((rp, rpi) => {
        const rs = 0.6 + ((now * 0.9 + rpi * 0.37) % 1) * 1.6;
        rp.scale.set(rs, rs, 1);
        (rp.material as THREE.MeshBasicMaterial).opacity =
          0.6 * (1 - ((now * 0.9 + rpi * 0.37) % 1));
      });

      if (!this.state.paused && Math.random() < dt * 0.06) {
        this.world.hemi.intensity = 1.7;
        window.setTimeout(() => (this.world.hemi.intensity = 0.55), 90);
        window.setTimeout(() => (this.world.hemi.intensity = 1.1), 160);
        window.setTimeout(() => (this.world.hemi.intensity = 0.55), 240);
        if (this.state.thunderTO) window.clearTimeout(this.state.thunderTO);
        this.state.thunderTO = window.setTimeout(() => this.audio.sndThunder(), 500);
      }
    }

    this.drawMinimap(performance.now());

    // Camera choreography (pre-allocated vectors)
    this.camTarget.x += (this.playerPos.x - this.camTarget.x) * Math.min(1, dt * 3.5);
    this.camTarget.z += (this.playerPos.z - this.camTarget.z) * Math.min(1, dt * 3.5);
    const maxCamX = this.mapId === 2 ? 19.5 : 14;
    const camX = Math.max(-maxCamX, Math.min(maxCamX, this.camTarget.x * (this.mapId === 2 ? 0.85 : 0.82)));
    const minCamZ = this.mapId === 2 ? -13.5 : 3.5;
    const maxCamZ = this.mapId === 2 ? 19.5 : 12;
    const camZ = Math.max(minCamZ, Math.min(maxCamZ, this.camTarget.z));

    let shX = 0;
    let shY = 0;
    if (this.state.shake > 0 && !this.reducedMotion) {
      const shT = 0.55 - this.state.shake;
      const shEnv = 0.25 * Math.exp(-6 * shT);
      shX = shEnv * Math.sin(40 * shT);
      shY = shEnv * Math.cos(40 * shT) * 0.7;
    }

    const dangerCam = this.truckDanger() || this.truckState.mode === 'away';
    const dzMul = dangerCam ? 1.2 : 1;
    const dLift = dangerCam ? 3 : 0;
    const lookEast = dangerCam ? 3.5 : 0;

    if (this.state.introT > 0 && this.state.playing) {
      const prevIntro = this.state.introT;
      this.state.introT = Math.max(0, this.state.introT - dt);
      const dur = this.state.camMode === 3 ? 1.3 : 2.4;
      const ip = 1 - this.state.introT / dur;
      const ie = 1 - Math.pow(1 - ip, 3);
      if (this.state.camMode === 3) {
        const startPosX = camX + 4;
        const startPosY = 10;
        const startPosZ = camZ + 8;
        this.desPos.set(
          startPosX + (this.playerPos.x - startPosX) * ie + shX,
          startPosY + (PLAYER_WALK_EYE_HEIGHT_M - startPosY) * ie + shY,
          startPosZ + (this.playerPos.z - startPosZ) * ie,
        );
        const basis = computeForwardRightXZ(this.fpsYaw);
        this.desLook.set(
          this.playerPos.x + basis.fwdX * 6,
          PLAYER_WALK_EYE_HEIGHT_M - 0.3,
          this.playerPos.z + basis.fwdZ * 6,
        );
        this.world.camera.rotation.order = 'XYZ';
        this.world.camera.position.copy(this.desPos);
        this.world.camera.lookAt(this.desLook);
        if (prevIntro > 0 && this.state.introT <= 0) {
          this.world.player.visible = false;
          this.fpsHands.setVisible(true);
          this.world.camera.rotation.order = 'YXZ';
        }
      } else {
        const startIX = this.mapId === 2 ? 0.0 : 10.1;
        const startIY = this.mapId === 2 ? 33 : 26;
        const startIZ = this.mapId === 2 ? 34 : camZ + 20;
        const ix = startIX + (camX - startIX) * ie;
        const iy = startIY + (12 - startIY) * ie;
        const iz = startIZ + (camZ + 10 - startIZ) * ie;
        this.desPos.set(ix + shX, iy + shY, iz);
        const lookStartX = this.mapId === 2 ? 0 : this.camTarget.x * 0.95;
        const lookStartZ = this.mapId === 2 ? -1 : this.camTarget.z - 2.5;
        this.desLook.set(
          lookStartX + (this.camTarget.x * 0.95 - lookStartX) * ie,
          0,
          lookStartZ + (this.camTarget.z - 2.5 - lookStartZ) * ie,
        );
        this.world.camera.rotation.order = 'XYZ';
        this.world.camera.position.copy(this.desPos);
        this.world.camera.lookAt(this.desLook);
      }
    } else if (this.state.gateViewT > 0) {
      this.state.gateViewT = Math.max(0, this.state.gateViewT - dt);
      this.fpsHands.setVisible(false);
      this.world.player.visible = true;
      if (this.mapId === 2) {
        this.desPos.set(6.4 + shX, 5.2 + shY, 0.5);
        this.desLook.set(8.8, 2.4, -9.0);
      } else {
        this.desPos.set(3.2 + shX, 4.2 + shY, 5.2);
        this.desLook.set(10.1, 2.4, -3.4);
      }
      this.world.camera.rotation.order = 'XYZ';
      this.world.camera.position.copy(this.desPos);
      this.world.camera.lookAt(this.desLook);
      if (this.state.gateViewT <= 0 && this.state.camMode === 3) {
        this.world.player.visible = false;
        this.fpsHands.setVisible(true);
        this.world.camera.rotation.order = 'YXZ';
      }
    } else if (this.state.camMode === 3) {
      // First-Person View (YXZ orientation + head-bob without coordinate drift)
      this.desPos.set(
        this.playerPos.x + this.fpsLatX + shX,
        PLAYER_WALK_EYE_HEIGHT_M + this.fpsShake.bobY + shY,
        this.playerPos.z + this.fpsLatZ,
      );
      const effectiveYaw = this.fpsYaw + this.fpsLookYawOffset;
      const clampedPitch = clamp(this.fpsPitch, -WALK_PITCH_LIMIT_RAD, WALK_PITCH_LIMIT_RAD);

      if (this.state.camBlend > 0) {
        this.state.camBlend = Math.max(0, this.state.camBlend - dt);
        let bk = 1 - this.state.camBlend / 0.35;
        bk = bk * bk * (3 - 2 * bk);
        this.world.camera.position.lerpVectors(this.camFromPos, this.desPos, bk);
        this.camBlendEuler.set(
          clampedPitch + this.fpsShake.shakePitch,
          effectiveYaw,
          this.fpsShake.shakeRoll,
        );
        this.camTargetQuat.setFromEuler(this.camBlendEuler);
        this.world.camera.quaternion.slerpQuaternions(this.camFromQuat, this.camTargetQuat, bk);
      } else {
        this.world.camera.position.copy(this.desPos);
        applyYawPitchToCamera(
          this.world.camera,
          effectiveYaw,
          clampedPitch,
          this.fpsShake.shakePitch,
          this.fpsShake.shakeRoll,
        );
      }
    } else {
      if (this.state.camMode === 1) {
        this.desPos.set(camX + shX, 9.5 + dLift + shY, camZ + 8.5 * dzMul);
        this.desLook.set(this.camTarget.x * 0.97 + lookEast, 0, this.camTarget.z - 0.8);
      } else if (this.state.camMode === 2) {
        this.desPos.set(this.camTarget.x + shX, 25 + dLift, this.camTarget.z + 2.5);
        this.desLook.set(this.camTarget.x + lookEast * 0.5, 0, this.camTarget.z - 0.5);
      } else {
        this.desPos.set(camX + shX, 12 + dLift + shY, camZ + 10 * dzMul);
        this.desLook.set(this.camTarget.x * 0.95 + lookEast, 0, this.camTarget.z - 2.5);
      }

      if (this.state.camBlend > 0) {
        this.state.camBlend = Math.max(0, this.state.camBlend - dt);
        let bk = 1 - this.state.camBlend / 0.4;
        bk = bk * bk * (3 - 2 * bk);
        this.desPos.lerpVectors(this.camFromPos, this.desPos, bk);
        this.desLook.lerpVectors(this.camFromLook, this.desLook, bk);
      }

      this.world.camera.rotation.order = 'XYZ';
      this.world.camera.position.copy(this.desPos);
      this.world.camera.lookAt(this.desLook);
    }

    this.world.renderer.render(this.world.scene, this.world.camera);
    this.emitHud();
    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.destroyed = true;
    this.releaseCrosshairAim();
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    if (this.fenceRafId) window.cancelAnimationFrame(this.fenceRafId);
    window.clearTimeout(this.tipTimeoutId);
    window.clearTimeout(this.quizTimeoutId);
    if (this.state.thunderTO) window.clearTimeout(this.state.thunderTO);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('blur', this.releaseAllControls);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    const dom = this.world.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onCanvasPointerDown);
    dom.removeEventListener('contextmenu', this.onCanvasContextMenu);
    window.removeEventListener('pointermove', this.onWindowPointerMove);
    window.removeEventListener('pointerup', this.onWindowPointerUp);
    window.removeEventListener('pointercancel', this.onWindowPointerUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    this.fpsHands.dispose();
    this.audio.dispose();
    this.world.dispose();
  }
}
