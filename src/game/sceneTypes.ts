import * as THREE from 'three';

export interface ObstacleBox {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  truckPark?: boolean;
}

export interface CircleObstacle {
  x: number;
  z: number;
  r: number;
}

export interface MovingVehicle {
  g: THREE.Group;
  axis: 'x' | 'z';
  dir: 1 | -1;
  east: boolean;
  speed: number;
  x: number;
  z: number;
  bike: boolean;
  r: number;
  creep: number;
  creepT: number;
  weave?: boolean;
  reckless?: boolean;
  wheels: THREE.Object3D[];
  brakeMat?: THREE.MeshStandardMaterial;
  waypoints?: Array<{ x: number; z: number }>;
  wpIdx?: number;
}

export interface WalkerEntity {
  g: THREE.Group;
  x: number;
  dir: number;
  speed: number;
  z: number;
  minX: number;
  maxX: number;
  phase: number;
  l1: THREE.Group;
  l2: THREE.Group;
}

export interface CyclistEntity {
  g: THREE.Group;
  dir: number;
  speed: number;
  z: number;
  x: number;
  minX: number;
  maxX: number;
  wheels: THREE.Object3D[];
}

export interface WorldMapBundle {
  root: THREE.Group;
  obstacles: ObstacleBox[];
  staticCircles: CircleObstacle[];
  teacher: { g: THREE.Group; paddle: THREE.Group };
  walkers: WalkerEntity[];
  cyclists: CyclistEntity[];
  flag: THREE.Mesh;
  flagBase: Float32Array;
  excavator: {
    cab: THREE.Group | null;
    arm1: THREE.Group | null;
    arm2: THREE.Group | null;
  };
  workers: Array<{ g: THREE.Group; arm: THREE.Mesh; wave: boolean }>;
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
  treeTops: THREE.Object3D[];
  puddles: THREE.Mesh[];
  puddleRings: THREE.Mesh[];
  ripples: THREE.Mesh[];
  cars: MovingVehicle[];
  bikes: MovingVehicle[];
  proceduralGroup?: THREE.Group;
  customGlbGroup?: THREE.Group;
  studioFloor?: THREE.Mesh;
  gameplayPadsGroup?: THREE.Group;
  spawnCars: (count: number, jam: boolean) => void;
  spawnBikes: (count: number, jam: boolean, level: number) => void;
}

export interface SharedSceneHelpers {
  maxAniso: number;
  mat: (color: number, rough?: number, metal?: number) => THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  tileMats: THREE.MeshStandardMaterial[];
  stoneTex: THREE.CanvasTexture;
  softDotTex: THREE.CanvasTexture;
  asphaltMat: THREE.MeshStandardMaterial;
  concreteMat: THREE.MeshStandardMaterial;
  dirtMat: THREE.MeshStandardMaterial;
  vnFlagTex: THREE.CanvasTexture;
  textTexture: (
    lines: Array<{ text: string; size?: number }>,
    opts?: { bg?: string; border?: string; fg?: string },
  ) => THREE.CanvasTexture;
  buildCar: (color: number) => {
    g: THREE.Group;
    wheels: THREE.Object3D[];
    brakeMat: THREE.MeshStandardMaterial;
  };
  buildBike: (color: number) => {
    g: THREE.Group;
    wheels: THREE.Object3D[];
  };
}
