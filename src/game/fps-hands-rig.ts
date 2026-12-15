import * as THREE from 'three';
import { clamp, damp } from './movement-controller';

export interface FpsHandsUpdateParams {
  dt: number;
  aspect: number;
  walkPhase: number;
  moveBlend: number;
  sprintBlend: number;
  idleTime: number;
  lookingPose: boolean;
  waitingPose: boolean;
  reducedMotion: boolean;
}

export class FpsHandsRig {
  public readonly root: THREE.Group;
  public readonly inspectSlot: THREE.Group;

  private readonly leftArmPivot: THREE.Group;
  private readonly rightArmPivot: THREE.Group;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private equipProgress = 0;
  private lookDeltaYaw = 0;
  private lookDeltaPitch = 0;
  private yawLag = 0;
  private pitchLag = 0;
  private waitBlend = 0;
  private lookBlend = 0;

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'fpsHandsRig';
    this.root.visible = false;

    this.inspectSlot = new THREE.Group();
    this.inspectSlot.position.set(0, -0.05, -0.27);
    this.root.add(this.inspectSlot);

    const sleeveMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1f8ac0,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );
    const cuffMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.65,
        metalness: 0.02,
      }),
    );
    const skinMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf2c49b,
        roughness: 0.62,
        metalness: 0.02,
      }),
    );
    const bandMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffb703,
        roughness: 0.35,
        metalness: 0.15,
      }),
    );

    this.leftArmPivot = this.buildArm(-1, sleeveMat, cuffMat, skinMat, bandMat);
    this.rightArmPivot = this.buildArm(1, sleeveMat, cuffMat, skinMat, bandMat);
    this.root.add(this.leftArmPivot);
    this.root.add(this.rightArmPivot);

    // Enforce anti-occlusion, anti-cull, and renderOrder rules on every mesh
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.raycast = () => {};
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.renderOrder = 20;
      }
    });
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  private buildArm(
    side: -1 | 1,
    sleeveMat: THREE.Material,
    cuffMat: THREE.Material,
    skinMat: THREE.Material,
    bandMat: THREE.Material,
  ): THREE.Group {
    const pivot = new THREE.Group();
    const armBody = new THREE.Group();
    // Tilt forward & slightly inward from shoulder toward view frustum
    armBody.rotation.set(0.32, side * -0.18, side * 0.14);
    pivot.add(armBody);

    // Forearm sleeve
    const sleeveGeo = this.trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 0.24, 12));
    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, 0, 0.09);
    armBody.add(sleeve);

    // Shirt cuff
    const cuffGeo = this.trackGeo(new THREE.CylinderGeometry(0.037, 0.038, 0.022, 12));
    const cuff = new THREE.Mesh(cuffGeo, cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0, -0.028);
    armBody.add(cuff);

    // Wrist
    const wristGeo = this.trackGeo(new THREE.CylinderGeometry(0.026, 0.03, 0.045, 10));
    const wrist = new THREE.Mesh(wristGeo, skinMat);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.set(0, 0, -0.056);
    armBody.add(wrist);

    // Student yellow safety wristband on left arm
    if (side === -1) {
      const bandGeo = this.trackGeo(new THREE.CylinderGeometry(0.031, 0.031, 0.018, 12));
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.001, -0.048);
      armBody.add(band);
    }

    // Palm
    const palmGeo = this.trackGeo(new THREE.BoxGeometry(0.056, 0.024, 0.064));
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.position.set(0, -0.002, -0.102);
    armBody.add(palm);

    // 4 fingers staggered from index (inner, -side) to pinky (outer, +side)
    const fingerGeo = this.trackGeo(new THREE.CylinderGeometry(0.0058, 0.007, 0.044, 8));
    const fingerScales = [0.96, 1.06, 0.96, 0.76];
    fingerScales.forEach((lenScale, idx) => {
      const fx = -side * (0.0195 - idx * 0.013);
      const finger = new THREE.Mesh(fingerGeo, skinMat);
      finger.rotation.x = -Math.PI / 2 - 0.16;
      finger.scale.set(1, lenScale, 1);
      finger.position.set(fx, -0.006, -0.132 - 0.02 * lenScale);
      armBody.add(finger);
    });

    // Thumb anchored at inner palm edge (-side), pointing forward (-Z) and inward
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-side * 0.027, -0.004, -0.092);
    thumbPivot.rotation.set(-0.14, side * 0.52, 0);
    armBody.add(thumbPivot);

    const thumbGeo = this.trackGeo(new THREE.CylinderGeometry(0.0068, 0.0085, 0.04, 8));
    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.rotation.x = -Math.PI / 2;
    thumb.position.set(0, 0, -0.02);
    thumbPivot.add(thumb);

    return pivot;
  }

  public setVisible(visible: boolean): void {
    const wasVisible = this.root.visible;
    this.root.visible = visible;
    if (visible && !wasVisible) {
      this.equipProgress = 0;
      this.yawLag = 0;
      this.pitchLag = 0;
      this.lookDeltaYaw = 0;
      this.lookDeltaPitch = 0;
    }
  }

  public addLookSway(dYaw: number, dPitch: number): void {
    this.lookDeltaYaw = clamp(this.lookDeltaYaw + dYaw, -0.24, 0.24);
    this.lookDeltaPitch = clamp(this.lookDeltaPitch + dPitch, -0.24, 0.24);
  }

  public update(params: FpsHandsUpdateParams): void {
    if (!this.root.visible) return;
    const safeDt = Math.min(Math.max(params.dt, 0.0001), 0.05);

    this.equipProgress = Math.min(1, this.equipProgress + safeDt * 4.5);
    const equipEase = 1 - Math.pow(1 - this.equipProgress, 3);

    // Responsive horizontal spread and Z depth for desktop vs portrait mobile
    const isNarrow = params.aspect < 0.75;
    const spreadX = isNarrow ? clamp(0.132 * Math.max(params.aspect, 0.48), 0.08, 0.14) : 0.168;
    const baseZ = isNarrow ? -0.37 : -0.31;
    const baseY = -0.145 - (1 - equipEase) * 0.16;

    // Look sway (weapon/hand lag)
    this.yawLag = damp(this.yawLag, this.lookDeltaYaw * 0.32, 12, safeDt);
    this.pitchLag = damp(this.pitchLag, this.lookDeltaPitch * 0.28, 12, safeDt);
    this.lookDeltaYaw = 0;
    this.lookDeltaPitch = 0;

    // Idle breathing + walking swing
    const idleAmp = params.reducedMotion ? 0 : 0.0065 * (1 - params.moveBlend * 0.6);
    const breathY = Math.sin(params.idleTime * 2.1) * idleAmp;
    const breathZ = Math.cos(params.idleTime * 2.1) * idleAmp * 0.5;

    const swingScale = params.reducedMotion ? 0 : params.moveBlend * (1 + params.sprintBlend * 0.55);
    const swingL = Math.sin(params.walkPhase) * 0.042 * swingScale;
    const swingR = Math.sin(params.walkPhase + Math.PI) * 0.042 * swingScale;

    this.waitBlend = damp(this.waitBlend, params.waitingPose ? 1 : 0, 8, safeDt);
    this.lookBlend = damp(this.lookBlend, params.lookingPose ? 1 : 0, 8, safeDt);

    // Root sway
    this.root.position.set(this.yawLag * 0.08, breathY - this.pitchLag * 0.08, breathZ);
    this.root.rotation.set(this.pitchLag * 0.4, -this.yawLag * 0.5, 0);

    // Left arm (normal walk/idle + slight attentive raise during Look L-R-L)
    this.leftArmPivot.position.set(
      -spreadX,
      baseY + Math.abs(swingL) * 0.45 + this.lookBlend * 0.02,
      baseZ + swingL * 1.15 - this.lookBlend * 0.025,
    );
    this.leftArmPivot.rotation.set(
      swingL * 2.1 + this.lookBlend * 0.15,
      this.lookBlend * 0.1,
      0,
    );

    // Right arm (normal walk/idle + "Dừng chờ" raised hand in WAIT_ZONE)
    this.rightArmPivot.position.set(
      spreadX - this.waitBlend * 0.045,
      baseY + Math.abs(swingR) * 0.45 + this.waitBlend * 0.065 + this.lookBlend * 0.02,
      baseZ + swingR * 1.15 - this.waitBlend * 0.045 - this.lookBlend * 0.025,
    );
    this.rightArmPivot.rotation.set(
      swingR * 2.1 + this.waitBlend * 0.65 + this.lookBlend * 0.15,
      -this.waitBlend * 0.18 - this.lookBlend * 0.1,
      -this.waitBlend * 0.25,
    );
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
