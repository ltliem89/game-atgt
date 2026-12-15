export type KidsStageId = 1 | 2 | 3 | 4;

export type KidsVisualKind =
  | 'light_red'
  | 'light_yellow'
  | 'light_green'
  | 'ped_red'
  | 'ped_green'
  | 'light_blink'
  | 'police_signal'
  | 'cross_zebra'
  | 'cross_look'
  | 'cross_construction'
  | 'cross_blindspot'
  | 'cross_rain'
  | 'cross_no_run'
  | 'cross_sidewalk'
  | 'sign_no_entry'
  | 'sign_ped_crossing'
  | 'sign_construction'
  | 'sign_stop'
  | 'sign_ped_only'
  | 'sign_children'
  | 'sign_no_ped'
  | 'sign_railway'
  | 'mix_helmet'
  | 'mix_horn'
  | 'mix_car_door'
  | 'mix_bus'
  | 'mix_pit'
  | 'mix_phone'
  | 'mix_seatbelt';

export interface KidsQuestion {
  id: string;
  stage: KidsStageId;
  visual: KidsVisualKind;
  q: string;
  opts: string[];
  a: number;
  why: string;
}

export interface KidsStageMeta {
  id: KidsStageId;
  title: string;
  subtitle: string;
  color: string;
  accent: string;
}

export const KIDS_STAGES: KidsStageMeta[] = [
  {
    id: 1,
    title: 'Màn 1 · Đèn tín hiệu',
    subtitle: '7 câu · Nhận biết màu đèn & hiệu lệnh',
    color: '#ffe8d6',
    accent: '#e76f51',
  },
  {
    id: 2,
    title: 'Màn 2 · Qua đường an toàn',
    subtitle: '7 câu · Vạch trắng, điểm mù & cổng công trình',
    color: '#d8f3dc',
    accent: '#2a9d8f',
  },
  {
    id: 3,
    title: 'Màn 3 · Nhận biết biển báo',
    subtitle: '8 câu · Hình dạng và màu chuẩn Việt Nam',
    color: '#dceeff',
    accent: '#1463a8',
  },
  {
    id: 4,
    title: 'Màn 4 · Thử thách tổng hợp',
    subtitle: '7 câu · Tổng hợp tình huống thực tế',
    color: '#fff3bf',
    accent: '#d97706',
  },
];

// Tổng cộng đúng 29 câu hỏi (7 + 7 + 8 + 7 = 29)
export const KIDS_QUESTIONS: KidsQuestion[] = [
  // Màn 1: Đèn tín hiệu (7 câu)
  {
    id: 's1_1',
    stage: 1,
    visual: 'light_red',
    q: 'Khi thấy đèn giao thông cho xe bật màu ĐỎ, các xe phải làm gì?',
    opts: ['Dừng lại trước vạch dừng', 'Đi thật nhanh qua ngã tư', 'Bấm còi xin đi trước'],
    a: 0,
    why: 'Đèn đỏ có nghĩa là DỪNG LẠI trước vạch dừng để nhường đường an toàn.',
  },
  {
    id: 's1_2',
    stage: 1,
    visual: 'light_yellow',
    q: 'Đèn tín hiệu chuyển sang màu VÀNG (chưa đi qua vạch dừng), xe cần làm gì?',
    opts: ['Tăng ga vượt nhanh', 'Giảm tốc và dừng lại trước vạch dừng', 'Rẽ ngay sang làn khác'],
    a: 1,
    why: 'Đèn vàng báo hiệu sắp chuyển sang đỏ — phải dừng lại trước vạch dừng.',
  },
  {
    id: 's1_3',
    stage: 1,
    visual: 'light_green',
    q: 'Khi đèn cho xe bật màu XANH nhưng phía trước đang kẹt cứng, em/người lái nên làm gì?',
    opts: ['Cố chen vào giữa ngã tư', 'Chờ ngã tư thông thoáng mới đi tiếp', 'Leo lên vỉa hè đi vòng'],
    a: 1,
    why: 'Đèn xanh được đi, nhưng vẫn phải quan sát và không đi vào giao lộ đang ùn tắc.',
  },
  {
    id: 's1_4',
    stage: 1,
    visual: 'ped_red',
    q: 'Hình người đi bộ trên cột đèn đang sáng màu ĐỎ, bé phải làm gì?',
    opts: ['Đứng chờ yên trên vỉa hè', 'Chạy ù qua thật nhanh', 'Đi sát mép vạch kẻ trắng'],
    a: 0,
    why: 'Đèn đi bộ đỏ nghĩa là đang có luồng xe chạy — hãy đứng chờ trên vỉa hè.',
  },
  {
    id: 's1_5',
    stage: 1,
    visual: 'ped_green',
    q: 'Đèn người đi bộ chuyển XANH, trước khi bước xuống lòng đường bé vẫn cần làm gì?',
    opts: ['Nhìn Trái – Phải – Trái xem xe đã dừng hẳn chưa', 'Nhắm mắt bước thẳng', 'Vừa chạy vừa nhảy'],
    a: 0,
    why: 'Dù đèn xanh, vẫn phải nhìn Trái – Phải – Trái phòng trường hợp xe chưa kịp dừng.',
  },
  {
    id: 's1_6',
    stage: 1,
    visual: 'light_blink',
    q: 'Đèn người đi bộ màu XANH bắt đầu nhấp nháy sắp hết giờ khi bé chưa bước xuống đường, bé làm gì?',
    opts: ['Chạy vội qua cho kịp', 'Đứng lại trên vỉa hè chờ lượt đèn xanh sau', 'Đi ra giữa đường rồi đứng lại'],
    a: 1,
    why: 'Đèn xanh nhấp nháy báo sắp chuyển đỏ — chờ lượt sau sẽ an toàn hơn nhiều.',
  },
  {
    id: 's1_7',
    stage: 1,
    visual: 'police_signal',
    q: 'Tại ngã tư vừa có đèn tín hiệu vừa có Cảnh sát giao thông điều khiển, ta nghe theo ai?',
    opts: ['Hiệu lệnh của Cảnh sát giao thông', 'Theo xe đi phía trước', 'Tự chọn đường vắng'],
    a: 0,
    why: 'Theo Luật Trật tự ATGT đường bộ 2024, hiệu lệnh người điều khiển giao thông có hiệu lực cao nhất.',
  },

  // Màn 2: Qua đường an toàn (7 câu)
  {
    id: 's2_1',
    stage: 2,
    visual: 'cross_zebra',
    q: 'Bé muốn sang đường ở nơi có vạch kẻ trắng (ngựa vằn), bé đi ở đâu?',
    opts: ['Đi đúng trên vạch kẻ trắng', 'Đi chéo qua giữa đường cho gần', 'Chui qua dải phân cách'],
    a: 0,
    why: 'Qua đường đúng vạch kẻ trắng giúp tài xế dễ nhìn thấy và nhường đường cho bé.',
  },
  {
    id: 's2_2',
    stage: 2,
    visual: 'cross_look',
    q: 'Thứ tự quan sát chuẩn trước khi qua đường hai chiều ở Việt Nam là gì?',
    opts: ['Nhìn Trái – Phải – Trái', 'Chỉ nhìn lên trời', 'Chỉ nhìn xuống chân'],
    a: 0,
    why: 'Xe ở Việt Nam đi bên phải, nên làn gần bé nhất đến từ bên TRÁI — nhìn Trái – Phải – Trái nhé!',
  },
  {
    id: 's2_3',
    stage: 2,
    visual: 'cross_construction',
    q: 'Đi qua cổng công trình trước cổng trường, nghe còi kêu và thấy đèn chớp đỏ, bé làm gì?',
    opts: ['Dừng lại chờ ở ô vàng an toàn cho xe tải ra hẳn', 'Chạy ngang qua đầu xe tải', 'Đứng sát rào tôn nhìn vào trong'],
    a: 0,
    why: 'Còi kêu + đèn chớp báo xe tải sắp ra từ sau rào che khuất — dừng ở ô vàng là an toàn nhất!',
  },
  {
    id: 's2_4',
    stage: 2,
    visual: 'cross_blindspot',
    q: 'Đứng sát ngay trước đầu xe tải lớn hoặc sát hông thùng xe nguy hiểm vì sao?',
    opts: ['Tài xế ngồi cao không nhìn thấy bé (điểm mù)', 'Xe tải đi rất êm', 'Vì đường quá rộng'],
    a: 0,
    why: 'Đó là điểm mù xe tải — tài xế không thể thấy người đứng quá gần trước đầu hoặc hai bên thùng xe.',
  },
  {
    id: 's2_5',
    stage: 2,
    visual: 'cross_rain',
    q: 'Trời mưa đường trơn và khó nhìn, khi đi bộ qua đường bé cần chú ý điều gì?',
    opts: ['Đi chậm, quan sát kỹ hơn và không dùng ô che khuất tầm nhìn', 'Chạy thật nhanh qua vũng nước', 'Đi xuống lòng đường cho đỡ bắn'],
    a: 0,
    why: 'Trời mưa xe phanh khó ăn hơn và tầm nhìn giảm — đi chậm, không che khuất mắt nhé.',
  },
  {
    id: 's2_6',
    stage: 2,
    visual: 'cross_no_run',
    q: 'Thấy bố mẹ đứng đợi bên kia cổng trường, bé có nên chạy vọt qua đường ngay không?',
    opts: ['Không! Vẫn phải dừng lại quan sát, đèn xanh mới qua', 'Có, chạy càng nhanh càng tốt', 'Chỉ cần giơ tay là chạy qua luôn'],
    a: 0,
    why: 'Chạy bất ngờ từ vỉa hè xuống đường khiến tài xế không kịp xử lý — luôn bình tĩnh quan sát trước!',
  },
  {
    id: 's2_7',
    stage: 2,
    visual: 'cross_sidewalk',
    q: 'Ở đoạn đường không có vỉa hè riêng cho người đi bộ, bé đi như thế nào?',
    opts: ['Đi sát mép đường bên phải', 'Đi giữa lòng đường', 'Đi thành hàng ngang 3–4 bạn'],
    a: 0,
    why: 'Khi đường không có vỉa hè, người đi bộ phải đi sát mép đường bên phải theo đúng quy tắc.',
  },

  // Màn 3: Nhận biết biển báo (8 câu)
  {
    id: 's3_1',
    stage: 3,
    visual: 'sign_no_entry',
    q: 'Biển tròn nền đỏ, ở giữa có vạch ngang màu trắng này báo hiệu điều gì?',
    opts: ['Cấm đi ngược chiều', 'Đường ưu tiên đi thẳng', 'Điểm đỗ xe buýt'],
    a: 0,
    why: 'Biển P.102 “Cấm đi ngược chiều” — không được đi vào đoạn đường có đặt biển này.',
  },
  {
    id: 's3_2',
    stage: 3,
    visual: 'sign_ped_crossing',
    q: 'Biển tam giác viền đỏ nền vàng vẽ người đi qua vạch kẻ đường báo hiệu gì?',
    opts: ['Cảnh báo đường người đi bộ cắt ngang phía trước', 'Cấm người đi bộ', 'Sân chơi công viên'],
    a: 0,
    why: 'Đây là biển nguy hiểm W.224 báo sắp tới vạch cho người đi bộ cắt ngang — xe phải giảm tốc.',
  },
  {
    id: 's3_3',
    stage: 3,
    visual: 'sign_construction',
    q: 'Biển tam giác viền đỏ nền vàng vẽ người đang xúc đất là biển gì?',
    opts: ['Công trường đang thi công phía trước', 'Khu vực trồng cây', 'Bến xe tải'],
    a: 0,
    why: 'Biển W.227 báo phía trước có công trường thi công — đường hẹp, có xe/máy công trình, cần đi chậm.',
  },
  {
    id: 's3_4',
    stage: 3,
    visual: 'sign_stop',
    q: 'Biển hình bát giác màu đỏ có chữ “STOP” yêu cầu điều gì?',
    opts: ['Bắt buộc dừng lại hẳn để quan sát trước khi đi tiếp', 'Đi chậm lại một chút rồi phóng qua', 'Chỉ dành cho xe đạp'],
    a: 0,
    why: 'Biển R.122 “Dừng lại” bắt buộc mọi xe (kể cả xe ưu tiên khi không làm nhiệm vụ) dừng lại quan sát.',
  },
  {
    id: 's3_5',
    stage: 3,
    visual: 'sign_ped_only',
    q: 'Biển hình tròn nền xanh dương có hình người đi bộ màu trắng nghĩa là gì?',
    opts: ['Đường dành riêng cho người đi bộ', 'Cấm người đi bộ', 'Trạm dừng xe máy'],
    a: 0,
    why: 'Biển hiệu lệnh R.305 chỉ dẫn đường dành riêng cho người đi bộ, các xe khác không được đi vào.',
  },
  {
    id: 's3_6',
    stage: 3,
    visual: 'sign_children',
    q: 'Biển tam giác viền đỏ nền vàng có hình hai bạn nhỏ dắt tay nhau báo hiệu gì?',
    opts: ['Khu vực có trẻ em / gần trường học cần chú ý', 'Khu vực cấm trẻ em', 'Đường cao tốc'],
    a: 0,
    why: 'Biển W.225 “Trẻ em” thường đặt gần cổng trường học để nhắc người lái xe giảm tốc độ.',
  },
  {
    id: 's3_7',
    stage: 3,
    visual: 'sign_no_ped',
    q: 'Biển hình tròn viền đỏ nền trắng, có hình người đi bộ bị gạch chéo đỏ nghĩa là gì?',
    opts: ['Cấm người đi bộ đi vào', 'Lối đi bộ ưu tiên', 'Khu vực sang đường miễn phí'],
    a: 0,
    why: 'Biển P.112 “Cấm người đi bộ” — bé tuyệt đối không đi vào khu vực đặt biển này nhé.',
  },
  {
    id: 's3_8',
    stage: 3,
    visual: 'sign_railway',
    q: 'Biển tam giác viền đỏ nền vàng có hình hàng rào chắn ngang báo hiệu gì?',
    opts: ['Giao nhau với đường sắt có rào chắn', 'Cổng trường học', 'Cầu vượt đi bộ'],
    a: 0,
    why: 'Biển W.210 báo sắp giao nhau với đường sắt có rào chắn — phải dừng ngay khi chuông kêu/rào hạ.',
  },

  // Màn 4: Thử thách tổng hợp (7 câu)
  {
    id: 's4_1',
    stage: 4,
    visual: 'mix_helmet',
    q: 'Khi ngồi sau xe máy hoặc xe đạp điện cùng bố mẹ, bé cần làm gì?',
    opts: ['Đội mũ bảo hiểm cài quai chắc chắn và ngồi ôm eo người lớn', 'Không cần đội vì đi gần trường', 'Đứng lên yên xe nhìn cho cao'],
    a: 0,
    why: 'Luật quy định người đi xe máy, xe gắn máy, xe đạp điện đều phải đội mũ bảo hiểm cài quai đúng quy cách.',
  },
  {
    id: 's4_2',
    stage: 4,
    visual: 'mix_horn',
    q: 'Tại sao mô phỏng cổng trường dạy bé dừng ở ô vàng khi nghe còi cổng công trình?',
    opts: ['Vì xe tải trong công trình bị rào tôn che khuất, không thấy người đi bộ bên ngoài', 'Vì ô vàng là chỗ chụp ảnh', 'Vì còi kêu báo giờ tan học'],
    a: 0,
    why: 'Còi + đèn chớp bù cho điểm mù hai chiều giữa rào tôn công trình và học sinh đi bộ bên ngoài.',
  },
  {
    id: 's4_3',
    stage: 4,
    visual: 'mix_car_door',
    q: 'Khi xuống xe ô tô bố mẹ chở đi học, bé mở cửa ở phía nào để an toàn nhất?',
    opts: ['Phía sát vỉa hè, và quan sát phía sau trước khi mở cửa', 'Phía lòng đường cho nhanh', 'Mở bung cửa thật mạnh bất kỳ bên nào'],
    a: 0,
    why: 'Mở cửa phía vỉa hè và quan sát kỹ giúp tránh va chạm với xe máy đang đi tới.',
  },
  {
    id: 's4_4',
    stage: 4,
    visual: 'mix_bus',
    q: 'Sau khi bước xuống xe buýt, muốn qua đường sang cổng trường bé phải làm gì?',
    opts: ['Chờ xe buýt rời bến rồi tìm vạch kẻ trắng mới qua đường', 'Chạy vòng ngay trước mũi xe buýt', 'Băng ngang ngay sau đuôi xe buýt'],
    a: 0,
    why: 'Thân xe buýt rất to che khuất tầm nhìn cả bé và các xe chạy phía sau — đợi xe buýt đi rồi qua ở vạch trắng!',
  },
  {
    id: 's4_5',
    stage: 4,
    visual: 'mix_pit',
    q: 'Thấy một hố ga hoặc hố đào công trình bị mở nắp không có rào chắn trên đường đi học, bé làm gì?',
    opts: ['Tránh xa mép hố và báo ngay cho thầy cô, bảo vệ hoặc người lớn', 'Lại gần ngó xuống xem có gì bên dưới', 'Nhảy qua miệng hố thử sức'],
    a: 0,
    why: 'Hố mở nắp rất dễ sụp lở hoặc trượt ngã — luôn giữ khoảng cách và báo người lớn đặt rào cảnh báo.',
  },
  {
    id: 's4_6',
    stage: 4,
    visual: 'mix_phone',
    q: 'Vừa đi bộ qua đường vừa đeo tai nghe nhạc to hoặc nhìn điện thoại có an toàn không?',
    opts: ['Không an toàn — không nghe được tiếng còi và không thấy xe tới', 'An toàn nếu đi chậm', 'Chỉ nguy hiểm vào buổi tối'],
    a: 0,
    why: 'Đeo tai nghe hoặc nhìn màn hình khiến bé bỏ lỡ tiếng còi xe tải và tín hiệu nguy hiểm.',
  },
  {
    id: 's4_7',
    stage: 4,
    visual: 'mix_seatbelt',
    q: 'Theo quy định từ năm 2025 (Luật Trật tự ATGT đường bộ 2024), trẻ em dưới 10 tuổi và cao dưới 1,35 m ngồi trên ô tô cần lưu ý gì?',
    opts: ['Ngồi hàng ghế sau, có thiết bị an toàn phù hợp và thắt dây an toàn', 'Ngồi ghế trước cạnh tài xế không cần thắt dây', 'Đứng giữa hai hàng ghế'],
    a: 0,
    why: 'Luật Trật tự ATGT đường bộ 2024 quy định trẻ dưới 10 tuổi & dưới 1,35m không ngồi cùng hàng ghế lái và phải có thiết bị an toàn phù hợp.',
  },
];

export interface KidProfile {
  id: string;
  name: string;
  stageStars: Partial<Record<KidsStageId, number>>;
  stageBestScore: Partial<Record<KidsStageId, number>>;
  totalAnswered: number;
}

const PROFILES_KEY = 'beVuiHocProfiles';
const ACTIVE_PROFILE_KEY = 'beVuiHocActiveId';

export function loadKidProfiles(): KidProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveKidProfiles(list: KidProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadActiveKidId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROFILE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveKidId(id: string | null): void {
  try {
    if (id) localStorage.setItem(ACTIVE_PROFILE_KEY, id);
    else localStorage.removeItem(ACTIVE_PROFILE_KEY);
  } catch {
    // ignore
  }
}
