export const PLAYER_WALK_EYE_HEIGHT_M = 1.62;
export const PLAYER_RADIUS_M = 0.34;
export const WALK_SPEED_MPS = 2.4;
export const WALK_RAIN_SPEED_MPS = 2.0;
export const WALK_SPRINT_MULT = 4.4 / 2.4;
export const FLY_VERTICAL_SPEED_MPS = 1.95;
export const WALK_PITCH_LIMIT_RAD = 1.42;

export interface AabbObstacle {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  truckPark?: boolean;
  lowHeight?: boolean;
}

export interface CircleObstacle {
  x: number;
  z: number;
  r: number;
}

export interface WalkBounds {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
}

export interface CameraLike {
  rotation: {
    order: string;
    set: (x: number, y: number, z: number) => void;
  };
}

export interface WalkCameraShakeState {
  walkPhase: number;
  stepPulse: number;
  bobY: number;
  shakeRoll: number;
  shakePitch: number;
  lateral: number;
  lastLateralX: number;
  lastLateralZ: number;
  lastStepIndex: number;
  stepped: boolean;
}

export interface LookGlideState {
  vx: number;
  vy: number;
  lastFeedMs: number;
  lastStepMs: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function applyYawPitchToCamera(
  camera: CameraLike,
  yaw: number,
  pitch: number,
  shakePitch = 0,
  shakeRoll = 0,
): { yaw: number; pitch: number } {
  const clampedPitch = clamp(pitch, -WALK_PITCH_LIMIT_RAD, WALK_PITCH_LIMIT_RAD);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(clampedPitch + shakePitch, yaw, shakeRoll);
  return { yaw, pitch: clampedPitch };
}

export function deriveYawPitchFromDirection(dir: { x: number; y: number; z: number }): {
  yaw: number;
  pitch: number;
} {
  const len = Math.hypot(dir.x, dir.y, dir.z) || 1;
  const nx = dir.x / len;
  const ny = clamp(dir.y / len, -0.988, 0.988);
  const nz = dir.z / len;
  const yaw = Math.atan2(-nx, -nz);
  const pitch = clamp(Math.asin(ny), -WALK_PITCH_LIMIT_RAD, WALK_PITCH_LIMIT_RAD);
  return { yaw, pitch };
}

export function computeForwardRightXZ(yaw: number): {
  fwdX: number;
  fwdZ: number;
  rightX: number;
  rightZ: number;
} {
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  return {
    fwdX: -sinY,
    fwdZ: -cosY,
    rightX: cosY,
    rightZ: -sinY,
  };
}

function resolveAabbAxisX(
  px: number,
  pz: number,
  r: number,
  aabbs: AabbObstacle[],
): number {
  let x = px;
  for (let i = 0; i < aabbs.length; i++) {
    const o = aabbs[i];
    if (pz > o.z1 - r && pz < o.z2 + r && x > o.x1 - r && x < o.x2 + r) {
      const dLeft = Math.abs(x - (o.x1 - r));
      const dRight = Math.abs(o.x2 + r - x);
      x = dLeft <= dRight ? o.x1 - r : o.x2 + r;
    }
  }
  return x;
}

function resolveAabbAxisZ(
  px: number,
  pz: number,
  r: number,
  aabbs: AabbObstacle[],
): number {
  let z = pz;
  for (let i = 0; i < aabbs.length; i++) {
    const o = aabbs[i];
    if (px > o.x1 - r && px < o.x2 + r && z > o.z1 - r && z < o.z2 + r) {
      const dBack = Math.abs(z - (o.z1 - r));
      const dFront = Math.abs(o.z2 + r - z);
      z = dBack <= dFront ? o.z1 - r : o.z2 + r;
    }
  }
  return z;
}

function resolveCircles(
  px: number,
  pz: number,
  r: number,
  circles: CircleObstacle[],
): { x: number; z: number } {
  let x = px;
  let z = pz;
  for (let i = 0; i < circles.length; i++) {
    const c = circles[i];
    const minDist = r + c.r;
    const dx = x - c.x;
    const dz = z - c.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = minDist - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        z += minDist;
      }
    }
  }
  return { x, z };
}

export function pushOutOfObstacles(
  px: number,
  pz: number,
  r: number,
  aabbs: AabbObstacle[],
  circles: CircleObstacle[],
  bounds: WalkBounds,
  maxPasses = 3,
): { x: number; z: number } {
  let x = clamp(px, bounds.x1, bounds.x2);
  let z = clamp(pz, bounds.z1, bounds.z2);

  for (let pass = 0; pass < maxPasses; pass++) {
    let changed = false;
    for (let i = 0; i < aabbs.length; i++) {
      const o = aabbs[i];
      if (x > o.x1 - r && x < o.x2 + r && z > o.z1 - r && z < o.z2 + r) {
        const dxl = x - (o.x1 - r);
        const dxr = o.x2 + r - x;
        const dzl = z - (o.z1 - r);
        const dzr = o.z2 + r - z;
        const m = Math.min(dxl, dxr, dzl, dzr);
        if (m === dxl) x = o.x1 - r;
        else if (m === dxr) x = o.x2 + r;
        else if (m === dzl) z = o.z1 - r;
        else z = o.z2 + r;
        changed = true;
      }
    }
    const circ = resolveCircles(x, z, r, circles);
    if (circ.x !== x || circ.z !== z) {
      x = circ.x;
      z = circ.z;
      changed = true;
    }
    x = clamp(x, bounds.x1, bounds.x2);
    z = clamp(z, bounds.z1, bounds.z2);
    if (!changed) break;
  }
  return { x, z };
}

export function resolveAxisSeparatedMovement(
  curX: number,
  curZ: number,
  dx: number,
  dz: number,
  r: number,
  aabbs: AabbObstacle[],
  circles: CircleObstacle[],
  bounds: WalkBounds,
): { x: number; z: number } {
  // 1. Resolve X with Z fixed (smooth wall sliding)
  let nextX = clamp(curX + dx, bounds.x1, bounds.x2);
  nextX = resolveAabbAxisX(nextX, curZ, r, aabbs);
  nextX = clamp(nextX, bounds.x1, bounds.x2);

  // 2. Resolve Z with solved X
  let nextZ = clamp(curZ + dz, bounds.z1, bounds.z2);
  nextZ = resolveAabbAxisZ(nextX, nextZ, r, aabbs);
  nextZ = clamp(nextZ, bounds.z1, bounds.z2);

  // 3. Push cleanly around circular obstacles, then verify against AABBs
  if (circles.length > 0) {
    const circ = resolveCircles(nextX, nextZ, r, circles);
    if (circ.x !== nextX || circ.z !== nextZ) {
      const pushed = pushOutOfObstacles(circ.x, circ.z, r, aabbs, [], bounds, 2);
      nextX = pushed.x;
      nextZ = pushed.z;
    }
  }

  return { x: nextX, z: nextZ };
}

export function createWalkCameraShakeState(): WalkCameraShakeState {
  return {
    walkPhase: 0,
    stepPulse: 0,
    bobY: 0,
    shakeRoll: 0,
    shakePitch: 0,
    lateral: 0,
    lastLateralX: 0,
    lastLateralZ: 0,
    lastStepIndex: 0,
    stepped: false,
  };
}

export function updateWalkHeadBob(
  shake: WalkCameraShakeState,
  movedDist: number,
  isMoving: boolean,
  isSprinting: boolean,
  yaw: number,
  dt: number,
  reducedMotion = false,
): { latX: number; latZ: number } {
  const safeDt = Math.min(Math.max(dt, 0.0001), 0.05);
  shake.stepped = false;

  if (isMoving && movedDist > 0.0005) {
    shake.walkPhase += safeDt * (isSprinting ? 12.2 : 8.8);
    const stepIndex = Math.floor(shake.walkPhase / Math.PI);
    if (stepIndex !== shake.lastStepIndex && movedDist > 0.002) {
      shake.lastStepIndex = stepIndex;
      shake.stepped = true;
      shake.stepPulse = reducedMotion ? 0 : isSprinting ? 0.015 : 0.009;
    }
  } else {
    shake.stepPulse = damp(shake.stepPulse, 0, 14, safeDt);
  }

  shake.stepPulse = damp(shake.stepPulse, 0, 12, safeDt);

  if (reducedMotion || !isMoving || movedDist <= 0.0005) {
    shake.bobY = damp(shake.bobY, 0, 11, safeDt);
    shake.lateral = damp(shake.lateral, 0, 11, safeDt);
    shake.shakeRoll = damp(shake.shakeRoll, 0, 11, safeDt);
    shake.shakePitch = damp(shake.shakePitch, 0, 11, safeDt);
  } else {
    const vertAmp = isSprinting ? 0.078 : 0.046;
    const latAmp = isSprinting ? 0.036 : 0.022;
    const rollAmp = isSprinting ? 0.018 : 0.011;
    const pitchAmp = isSprinting ? 0.013 : 0.007;

    const ph = shake.walkPhase;
    const targetBob = -Math.abs(Math.sin(ph)) * vertAmp + Math.cos(2 * ph) * vertAmp * 0.28;
    const targetLat = Math.sin(ph) * latAmp;
    const stepPolarity = shake.lastStepIndex % 2 === 0 ? 1 : -1;
    const targetRoll = Math.sin(ph) * rollAmp + stepPolarity * shake.stepPulse * 0.35;
    const cos4 = Math.pow(Math.abs(Math.cos(ph)), 4);
    const targetPitch = -cos4 * pitchAmp - shake.stepPulse;

    shake.bobY = damp(shake.bobY, targetBob, 14, safeDt);
    shake.lateral = damp(shake.lateral, targetLat, 12, safeDt);
    shake.shakeRoll = damp(shake.shakeRoll, targetRoll, 13, safeDt);
    shake.shakePitch = damp(shake.shakePitch, targetPitch, 14, safeDt);
  }

  const { rightX, rightZ } = computeForwardRightXZ(yaw);
  return {
    latX: rightX * shake.lateral,
    latZ: rightZ * shake.lateral,
  };
}

export function createLookGlideState(nowMs = 0): LookGlideState {
  return {
    vx: 0,
    vy: 0,
    lastFeedMs: nowMs,
    lastStepMs: nowMs,
  };
}

export function feedLookGlide(
  glide: LookGlideState,
  dx: number,
  dy: number,
  nowMs: number,
): void {
  const dtSec = Math.max(0.004, Math.min(0.06, (nowMs - glide.lastFeedMs) / 1000 || 0.016));
  const instVx = clamp(dx / dtSec, -1800, 1800);
  const instVy = clamp(dy / dtSec, -1800, 1800);
  glide.vx = glide.vx * 0.45 + instVx * 0.55;
  glide.vy = glide.vy * 0.45 + instVy * 0.55;
  glide.lastFeedMs = nowMs;
  glide.lastStepMs = nowMs;
}

export function stepLookGlide(
  glide: LookGlideState,
  nowMs: number,
): { dx: number; dy: number } {
  const dt = Math.max(0, Math.min(0.05, (nowMs - glide.lastStepMs) / 1000));
  glide.lastStepMs = nowMs;
  if (dt <= 0) return { dx: 0, dy: 0 };

  const decay = Math.exp(-8.5 * dt);
  const dx = glide.vx * dt;
  const dy = glide.vy * dt;
  glide.vx *= decay;
  glide.vy *= decay;
  if (Math.hypot(glide.vx, glide.vy) < 4) {
    glide.vx = 0;
    glide.vy = 0;
  }
  return { dx, dy };
}
