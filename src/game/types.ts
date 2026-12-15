export type LevelId = 1 | 2 | 3 | 4 | 5;
export type MapId = 1 | 2;

export const ALL_LEVEL_IDS: LevelId[] = [1, 2, 3, 4, 5];

export interface LevelConfig {
  id: LevelId;
  mapId: MapId;
  stageTitle: string;
  name: string;
  carCount: number;
  bikeCount: number;
  truckWait: number;
  truckWarn: number;
  rain: boolean;
  jam: boolean;
  sky: number;
  fog: number;
}

export interface RectBounds {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
}

export interface QuizQuestion {
  q: string;
  opts: string[];
  a: number;
  why: string;
  lvl?: LevelId;
}

export interface GameRunSummary {
  level: LevelId;
  time: number;
  mistakes: number;
  quizScore: number;
  points: number;
  prevBest: number;
  stars: number;
  lookPoints: number;
  crossPoints: number;
  waitPoints: number;
  timeBonus: number;
  looked: boolean;
  waited: boolean;
  offRoadFault: boolean;
  blindFault: boolean;
}

export interface HudSnapshot {
  level: LevelId;
  levelName: string;
  step: number;
  objectiveText: string;
  points: number;
  timeSec: number;
  mistakes: number;
  stars: number;
  looked: boolean;
  stage: number;
  passedSite: boolean;
  finished: boolean;
  blockHint: string;
  lookPromptActive: boolean;
  lookStepLabel: string;
  camMode: number;
  isFirstPerson: boolean;
  crosshairAimActive: boolean;
}

export const ROAD = { z1: 1.8, z2: 7.8 } as const;
export const CROSS = { x1: -7, x2: -4, cx: -5.5 } as const;
export const DRIVE = { x1: 3.9, x2: 6.1, cx: 5.0 } as const;
export const WAIT_ZONE: RectBounds = { x1: 0.5, x2: 1.9, z1: -0.05, z2: 1.55 };
export const GATE_ZONE: RectBounds = { x1: 9.1, x2: 11.1, z1: -3.6, z2: -1.4 };
export const START_POS = { x: 12, z: 11 } as const;
export const BOUNDS: RectBounds = { x1: -16, x2: 16, z1: -3.7, z2: 12.3 };
export const TRUCK_HOME = { x: DRIVE.cx, z: -1.9 } as const;

// Map 2 (Khu đô thị & Công trình 48m x 42m — bố cục ngã ba chữ T mở rộng, tỉ lệ đại lộ rộng & nhiều công trình)
export const MAP2_HALF_W = 24.0;
export const MAP2_HALF_D = 21.0;
export const MAP2_NS_ROAD = { x1: -8.2, x2: -1.2 } as const;
export const MAP2_SOUTH_STUB = { x1: -0.2, x2: 4.0 } as const;
export const MAP2_EW_ROAD = { z1: -2.4, z2: 9.6 } as const;
export const MAP2_MEDIAN = { z1: 2.3, z2: 4.9 } as const;
export const MAP2_CROSS1: RectBounds = { x1: -0.2, x2: 4.0, z1: 14.6, z2: 18.4 };
export const MAP2_CROSS2: RectBounds = { x1: 16.8, x2: 19.6, z1: -2.4, z2: 9.6 };
export const MAP2_CROSS_CENTER: RectBounds = { x1: -4.2, x2: -0.6, z1: -2.4, z2: 9.6 };
export const MAP2_DRIVE = { x1: 12.1, x2: 15.9, cx: 14.0 } as const;
export const MAP2_WAIT_ZONE: RectBounds = { x1: 5.2, x2: 11.4, z1: 15.3, z2: 18.3 };
export const MAP2_GATE_ZONE: RectBounds = { x1: 7.0, x2: 10.6, z1: -10.4, z2: -8.0 };
export const MAP2_START_POS = { x: -19.2, z: 16.8 } as const;
export const MAP2_BOUNDS: RectBounds = { x1: -23.2, x2: 23.2, z1: -20.2, z2: 20.2 };
export const MAP2_TRUCK_HOME = { x: 14.0, z: 12.2 } as const;

export const LEVELS: Record<LevelId, LevelConfig> = {
  1: {
    id: 1,
    mapId: 1,
    stageTitle: 'Màn 1 · Cấp 1',
    name: 'Đường vắng',
    carCount: 0,
    bikeCount: 1,
    truckWait: 7,
    truckWarn: 3.2,
    rain: false,
    jam: false,
    sky: 0x87ceeb,
    fog: 0xafe3ff,
  },
  2: {
    id: 2,
    mapId: 1,
    stageTitle: 'Màn 1 · Cấp 2',
    name: 'Giờ cao điểm',
    carCount: 5,
    bikeCount: 3,
    truckWait: 4,
    truckWarn: 3.2,
    rain: false,
    jam: false,
    sky: 0x87ceeb,
    fog: 0xafe3ff,
  },
  3: {
    id: 3,
    mapId: 1,
    stageTitle: 'Màn 1 · Cấp 3',
    name: 'Mưa + kẹt xe',
    carCount: 8,
    bikeCount: 6,
    truckWait: 2.2,
    truckWarn: 2.2,
    rain: true,
    jam: true,
    sky: 0x5f7f9e,
    fog: 0x7d99b5,
  },
  4: {
    id: 4,
    mapId: 2,
    stageTitle: 'Màn 2',
    name: 'Đại lộ & Khu phố 3D',
    carCount: 6,
    bikeCount: 4,
    truckWait: 3.5,
    truckWarn: 3.0,
    rain: false,
    jam: false,
    sky: 0x8ec9ee,
    fog: 0xb8dcf5,
  },
  5: {
    id: 5,
    mapId: 2,
    stageTitle: 'Màn phụ',
    name: 'Đại lộ giờ cao điểm',
    carCount: 8,
    bikeCount: 6,
    truckWait: 2.6,
    truckWarn: 2.6,
    rain: false,
    jam: false,
    sky: 0x8ec9ee,
    fog: 0xb8dcf5,
  },
};

export const TIPS = [
  '💡 Không chạy qua đường.',
  '💡 Đội mũ bảo hiểm đúng cách.',
  '💡 Đừng đứng sát xe tải.',
  '💡 Mưa trơn: đi chậm, nhìn kỹ.',
  '💡 Đèn xanh mới qua đường.',
  '💡 Nghe còi: dừng chờ ngay.',
];

export const QUIZ_POOL: QuizQuestion[] = [
  {
    q: 'Khi qua đường, em phải qua ở đâu?',
    opts: ['Ở bất cứ chỗ nào vắng', 'Ở vạch kẻ trắng dành cho người đi bộ', 'Chạy nhanh qua giữa đường'],
    a: 1,
    why: 'Đúng rồi! Chỉ qua đường ở vạch kẻ trắng — tài xế sẽ chú ý và nhường đường ở đó.',
  },
  {
    q: 'Trước khi bước xuống đường, em cần làm gì?',
    opts: ['Nhìn Trái – Phải – Trái', 'Nhắm mắt chạy thật nhanh', 'Vừa đi vừa xem điện thoại'],
    a: 0,
    why: 'Chính xác! Nhìn Trái – Phải – Trái để chắc chắn không có xe đang tới.',
  },
  {
    q: 'Vùng màu đỏ quanh xe tải trong trò chơi là gì?',
    opts: ['Vùng đậu xe', 'Vùng trang trí', 'Điểm mù — tài xế không nhìn thấy người ở đó'],
    a: 2,
    why: 'Đúng! Đó là điểm mù. Đứng vào điểm mù là cực kỳ nguy hiểm.',
  },
  {
    q: 'Nghe còi kêu và thấy đèn chớp ở cổng công trình, em phải làm gì?',
    opts: ['Dừng lại chờ ở ô vàng cho xe ra hẳn', 'Đi nhanh qua trước xe tải', 'Đứng sát cổng xem xe ra'],
    a: 0,
    why: 'Giỏi lắm! Còi + đèn chớp nghĩa là xe sắp ra — hãy dừng chờ ở ô vàng.',
  },
  {
    q: 'Trời mưa, đường trơn, khi qua đường em nên…',
    opts: ['Chạy thật nhanh cho khỏi ướt', 'Đi chậm, quan sát kỹ hơn bình thường', 'Đi giữa lòng đường cho rộng'],
    a: 1,
    lvl: 3,
    why: 'Đúng rồi! Mưa làm đường trơn và khó nhìn — đi chậm, quan sát kỹ nhé.',
  },
  {
    q: 'Đèn tín hiệu cho người đi bộ đang ĐỎ, em phải làm gì?',
    opts: ['Vẫn qua vì không có xe', 'Đứng chờ trên vỉa hè đến khi đèn XANH', 'Qua đường ở chỗ khác không có đèn'],
    a: 1,
    why: 'Chính xác! Đèn đỏ là phải dừng chờ trên vỉa hè, đèn xanh mới được qua.',
  },
  {
    q: 'Khi qua ngã ba đại lộ có dải phân cách trồng cây ở giữa, em cần chú ý gì?',
    opts: ['Trèo qua bồn hoa cho nhanh', 'Đi đúng vạch kẻ trắng qua từng chiều đường và quan sát xe cả hai hướng', 'Đứng dưới lòng đường sát dải phân cách'],
    a: 1,
    lvl: 4,
    why: 'Tuyệt vời! Ở đại lộ có dải phân cách, luôn đi đúng vạch kẻ trắng và quan sát xe theo từng chiều.',
  },
];

export type BestScores = Record<LevelId, number>;

export function loadBestScores(): BestScores {
  const best: BestScores = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  try {
    const raw = localStorage.getItem('congTruongBest');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Record<string, number>>;
      ALL_LEVEL_IDS.forEach((lv) => {
        const val = parsed[String(lv)];
        if (typeof val === 'number' && val > 0) best[lv] = val;
      });
    }
  } catch {
    // ignore storage errors
  }
  return best;
}

export function saveBestScores(best: BestScores): void {
  try {
    localStorage.setItem('congTruongBest', JSON.stringify(best));
  } catch {
    // ignore storage errors
  }
}

export function loadStoredVolume(): number {
  try {
    const v = parseFloat(localStorage.getItem('congTruongVol') || '');
    if (!Number.isNaN(v)) return Math.max(0, Math.min(1, v));
  } catch {
    // ignore
  }
  return 0.8;
}

export function saveStoredVolume(v: number): void {
  try {
    localStorage.setItem('congTruongVol', String(v));
  } catch {
    // ignore
  }
}

export function loadStoredSound(): boolean {
  try {
    const s = localStorage.getItem('congTruongSound');
    if (s === '0') return false;
    if (s === '1') return true;
  } catch {
    // ignore
  }
  return true;
}

export function saveStoredSound(on: boolean): void {
  try {
    localStorage.setItem('congTruongSound', on ? '1' : '0');
  } catch {
    // ignore
  }
}
