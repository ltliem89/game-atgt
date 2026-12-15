import React, { useMemo, useRef, useState } from 'react';
import { GameAudio } from '../game/audio';
import {
  KIDS_QUESTIONS,
  KIDS_STAGES,
  KidProfile,
  KidsQuestion,
  KidsStageId,
  KidsVisualKind,
  loadActiveKidId,
  loadKidProfiles,
  saveActiveKidId,
  saveKidProfiles,
} from '../game/kidsQuizData';

interface KidsTrafficQuizProps {
  onBackTo3D: () => void;
}

const QuestionVisualSVG: React.FC<{ kind: KidsVisualKind }> = ({ kind }) => {
  // Traffic light SVGs
  if (kind === 'light_red' || kind === 'light_yellow' || kind === 'light_green') {
    return (
      <svg viewBox="0 0 120 140" className="mx-auto h-28 w-28" aria-hidden="true">
        <rect x="34" y="8" width="52" height="114" rx="14" fill="#23272e" stroke="#14324a" strokeWidth="4" />
        <rect x="55" y="122" width="10" height="16" fill="#495057" />
        <circle cx="60" cy="31" r="13" fill={kind === 'light_red' ? '#ff3b30' : '#4a1c1c'} />
        <circle cx="60" cy="65" r="13" fill={kind === 'light_yellow' ? '#ffb703' : '#4d3a08'} />
        <circle cx="60" cy="99" r="13" fill={kind === 'light_green' ? '#2ee66b' : '#124022'} />
      </svg>
    );
  }

  if (kind === 'ped_red' || kind === 'ped_green' || kind === 'light_blink') {
    const isGreen = kind === 'ped_green' || kind === 'light_blink';
    return (
      <svg viewBox="0 0 120 140" className="mx-auto h-28 w-28" aria-hidden="true">
        <rect x="32" y="10" width="56" height="106" rx="14" fill="#23272e" stroke="#14324a" strokeWidth="4" />
        <rect x="55" y="116" width="10" height="20" fill="#495057" />
        <circle cx="60" cy="39" r="16" fill={!isGreen ? '#ff3b30' : '#3e1a1a'} />
        <circle cx="60" cy="84" r="16" fill={isGreen ? '#2ee66b' : '#153a22'} stroke={kind === 'light_blink' ? '#fff3bf' : 'none'} strokeWidth="3" strokeDasharray={kind === 'light_blink' ? '4 3' : undefined} />
        <circle cx="60" cy={!isGreen ? 33 : 78} r="4" fill="#ffffff" />
        <path
          d={isGreen ? 'M60 83 L53 93 M60 83 L67 93 M54 87 L66 85' : 'M60 38 L57 49 M60 38 L63 49 M55 43 L65 43'}
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Standard Vietnamese Road Signs
  if (kind === 'sign_no_entry') {
    return (
      <svg viewBox="0 0 120 120" className="mx-auto h-28 w-28" aria-hidden="true">
        <circle cx="60" cy="60" r="48" fill="#d62828" stroke="#14324a" strokeWidth="4" />
        <rect x="26" y="51" width="68" height="18" rx="3" fill="#ffffff" />
      </svg>
    );
  }

  if (kind === 'sign_stop') {
    return (
      <svg viewBox="0 0 120 120" className="mx-auto h-28 w-28" aria-hidden="true">
        <polygon
          points="40,12 80,12 108,40 108,80 80,108 40,108 12,80 12,40"
          fill="#d62828"
          stroke="#ffffff"
          strokeWidth="4"
        />
        <text x="60" y="68" textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="900">
          STOP
        </text>
      </svg>
    );
  }

  if (kind === 'sign_ped_only') {
    return (
      <svg viewBox="0 0 120 120" className="mx-auto h-28 w-28" aria-hidden="true">
        <circle cx="60" cy="60" r="48" fill="#1463a8" stroke="#ffffff" strokeWidth="4" />
        <circle cx="60" cy="36" r="7" fill="#ffffff" />
        <path d="M60 44 L60 66 M60 66 L50 86 M60 66 L70 86 M48 56 L72 52" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'sign_no_ped') {
    return (
      <svg viewBox="0 0 120 120" className="mx-auto h-28 w-28" aria-hidden="true">
        <circle cx="60" cy="60" r="48" fill="#ffffff" stroke="#d62828" strokeWidth="11" />
        <circle cx="60" cy="38" r="6" fill="#23272e" />
        <path d="M60 45 L60 66 M60 66 L51 84 M60 66 L69 84 M49 55 L71 55" stroke="#23272e" strokeWidth="5" strokeLinecap="round" />
        <line x1="27" y1="27" x2="93" y2="93" stroke="#d62828" strokeWidth="9" strokeLinecap="round" />
      </svg>
    );
  }

  if (
    kind === 'sign_ped_crossing' ||
    kind === 'sign_construction' ||
    kind === 'sign_children' ||
    kind === 'sign_railway'
  ) {
    return (
      <svg viewBox="0 0 120 116" className="mx-auto h-28 w-28" aria-hidden="true">
        <polygon points="60,10 110,102 10,102" fill="#ffd23f" stroke="#d62828" strokeWidth="10" strokeLinejoin="round" />
        {kind === 'sign_ped_crossing' && (
          <>
            <circle cx="60" cy="48" r="5" fill="#14324a" />
            <path d="M60 54 L60 72 M60 72 L52 84 M60 72 L68 84 M51 62 L69 60" stroke="#14324a" strokeWidth="4" strokeLinecap="round" />
            <path d="M36 90 L84 90" stroke="#14324a" strokeWidth="4" strokeDasharray="6 5" />
          </>
        )}
        {kind === 'sign_construction' && (
          <>
            <circle cx="53" cy="49" r="5" fill="#14324a" />
            <path d="M53 55 L50 75 M53 60 L72 72 L80 86 M40 87 L62 87" stroke="#14324a" strokeWidth="4.5" strokeLinecap="round" />
            <polygon points="67,88 86,88 76,75" fill="#14324a" />
          </>
        )}
        {kind === 'sign_children' && (
          <>
            <circle cx="50" cy="49" r="5" fill="#14324a" />
            <circle cx="71" cy="54" r="4" fill="#14324a" />
            <path d="M50 55 L50 75 L44 88 M50 75 L56 88 M50 62 L62 64 L71 60 L71 77 L66 88 M71 77 L76 88" stroke="#14324a" strokeWidth="4" strokeLinecap="round" />
          </>
        )}
        {kind === 'sign_railway' && (
          <path d="M34 62 H86 M34 78 H86 M44 54 V86 M60 54 V86 M76 54 V86" stroke="#14324a" strokeWidth="4.5" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  // Situational cards (SVG badge scenes)
  const badgeMap: Record<string, { emoji: string; label: string; bg: string }> = {
    police_signal: { emoji: '👮‍♂️', label: 'CSGT điều tiết', bg: '#dceeff' },
    cross_zebra: { emoji: '🦓', label: 'Vạch kẻ trắng', bg: '#eef7ff' },
    cross_look: { emoji: '👀', label: 'Trái – Phải – Trái', bg: '#fff3bf' },
    cross_construction: { emoji: '🚧', label: 'Còi công trình · Ô vàng', bg: '#ffe8d6' },
    cross_blindspot: { emoji: '🚚', label: 'Điểm mù xe tải', bg: '#ffe1e1' },
    cross_rain: { emoji: '🌧', label: 'Trời mưa đường trơn', bg: '#dceeff' },
    cross_no_run: { emoji: '🏃‍♂️', label: 'Không chạy đột ngột', bg: '#ffe1e1' },
    cross_sidewalk: { emoji: '🚶', label: 'Đi sát mép phải', bg: '#d8f3dc' },
    mix_helmet: { emoji: '🪖', label: 'Đội mũ bảo hiểm', bg: '#fff3bf' },
    mix_horn: { emoji: '📢', label: 'Nghe còi dừng chờ', bg: '#ffe8d6' },
    mix_car_door: { emoji: '🚗', label: 'Mở cửa phía vỉa hè', bg: '#d8f3dc' },
    mix_bus: { emoji: '🚌', label: 'Đợi xe buýt rời bến', bg: '#dceeff' },
    mix_pit: { emoji: '🕳', label: 'Tránh hố & báo người lớn', bg: '#ffe1e1' },
    mix_phone: { emoji: '🎧', label: 'Không nghe nhạc khi qua đường', bg: '#ffe1e1' },
    mix_seatbelt: { emoji: '💺', label: 'Ghế sau & dây an toàn', bg: '#d8f3dc' },
  };
  const info = badgeMap[kind] || { emoji: '🚦', label: 'An toàn giao thông', bg: '#eef7ff' };
  return (
    <div
      className="mx-auto flex h-24 w-fit min-w-[200px] flex-col items-center justify-center rounded-2xl border-[3px] border-[#14324a] px-5 py-2"
      style={{ backgroundColor: info.bg }}
    >
      <span className="text-4xl leading-none">{info.emoji}</span>
      <span className="mt-1 text-sm font-extrabold text-[#14324a]">{info.label}</span>
    </div>
  );
};

export const KidsTrafficQuiz: React.FC<KidsTrafficQuizProps> = ({ onBackTo3D }) => {
  const audioRef = useRef<GameAudio | null>(null);
  const getAudio = () => {
    if (!audioRef.current) audioRef.current = new GameAudio();
    return audioRef.current;
  };

  const [profiles, setProfiles] = useState<KidProfile[]>(() => loadKidProfiles());
  const [activeId, setActiveId] = useState<string | null>(() => loadActiveKidId());
  const [newName, setNewName] = useState('');
  const [showParents, setShowParents] = useState(false);

  const [activeStage, setActiveStage] = useState<KidsStageId | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [stageCorrect, setStageCorrect] = useState(0);
  const [stageDone, setStageDone] = useState(false);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeId) || null,
    [profiles, activeId],
  );

  const stageQuestions: KidsQuestion[] = useMemo(() => {
    if (!activeStage) return [];
    return KIDS_QUESTIONS.filter((q) => q.stage === activeStage);
  }, [activeStage]);

  const totalStars = useMemo(() => {
    if (!activeProfile) return 0;
    return ([1, 2, 3, 4] as KidsStageId[]).reduce(
      (sum, id) => sum + (activeProfile.stageStars[id] || 0),
      0,
    );
  }, [activeProfile]);

  const badges = useMemo(() => {
    if (!activeProfile) return [];
    return [
      { ok: (activeProfile.stageStars[1] || 0) >= 2, label: '🚦 Thạo đèn tín hiệu' },
      { ok: (activeProfile.stageStars[2] || 0) >= 2, label: '🦓 Qua đường đúng vạch' },
      { ok: (activeProfile.stageStars[3] || 0) >= 2, label: '🛑 Giỏi biển báo' },
      { ok: (activeProfile.stageStars[4] || 0) >= 2, label: '🏆 Siêu sao tổng hợp' },
      { ok: totalStars >= 10, label: '🌟 Đại sứ ATGT nhí' },
    ];
  }, [activeProfile, totalStars]);

  const createProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const created: KidProfile = {
      id: `${Date.now()}`,
      name: trimmed.slice(0, 24),
      stageStars: {},
      stageBestScore: {},
      totalAnswered: 0,
    };
    const next = [...profiles, created];
    setProfiles(next);
    saveKidProfiles(next);
    setActiveId(created.id);
    saveActiveKidId(created.id);
    setNewName('');
  };

  const deleteProfile = (id: string) => {
    const next = profiles.filter((p) => p.id !== id);
    setProfiles(next);
    saveKidProfiles(next);
    if (activeId === id) {
      const fallback = next[0]?.id || null;
      setActiveId(fallback);
      saveActiveKidId(fallback);
    }
  };

  const startStage = (stageId: KidsStageId) => {
    getAudio().unlock();
    setActiveStage(stageId);
    setQIdx(0);
    setChosen(null);
    setStageCorrect(0);
    setStageDone(false);
  };

  const handleAnswer = (optIdx: number) => {
    if (chosen !== null) return;
    const item = stageQuestions[qIdx];
    const correct = optIdx === item.a;
    setChosen(optIdx);
    const au = getAudio();
    if (correct) {
      au.sndGood();
      setStageCorrect((c) => c + 1);
    } else {
      au.sndQuizWrong();
    }
  };

  const handleNext = () => {
    if (qIdx + 1 < stageQuestions.length) {
      setQIdx((i) => i + 1);
      setChosen(null);
      return;
    }

    // Complete stage & save stars (up to 3 stars per stage => max 12 stars)
    const totalQ = stageQuestions.length;
    const ratio = stageCorrect / totalQ;
    const earnedStars = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : 1;
    const pts = stageCorrect * 50;

    if (activeProfile && activeStage) {
      const updated = profiles.map((p) => {
        if (p.id !== activeProfile.id) return p;
        return {
          ...p,
          totalAnswered: p.totalAnswered + totalQ,
          stageStars: {
            ...p.stageStars,
            [activeStage]: Math.max(p.stageStars[activeStage] || 0, earnedStars),
          },
          stageBestScore: {
            ...p.stageBestScore,
            [activeStage]: Math.max(p.stageBestScore[activeStage] || 0, pts),
          },
        };
      });
      setProfiles(updated);
      saveKidProfiles(updated);
    }
    getAudio().sndFanfare();
    setStageDone(true);
  };

  const currentQ = stageQuestions[qIdx];

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[#e9f5ff] text-[#14324a]">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#14324a] bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackTo3D}
            className="min-h-[48px] cursor-pointer rounded-xl border-[3px] border-[#14324a] bg-[#ffb703] px-3.5 py-2 text-[15px] font-extrabold text-[#14324a] shadow-[0_3px_0_#14324a] active:translate-y-[2px]"
          >
            ← Mô phỏng 3D
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-[#1463a8] sm:text-2xl">
              Bé Vui Học An Toàn Giao Thông
            </h1>
            <p className="text-xs font-extrabold text-[#475569] sm:text-sm">
              4 màn chơi · 29 câu hỏi tương tác · Lưu sao theo hồ sơ bé
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowParents((v) => !v)}
          className="min-h-[48px] cursor-pointer rounded-xl border-[3px] border-[#14324a] bg-[#eef7ff] px-3.5 py-2 text-[15px] font-extrabold text-[#1463a8] shadow-[0_3px_0_#14324a]"
        >
          {showParents ? '🎮 Về màn chơi' : '👨‍👩‍👧 Góc phụ huynh'}
        </button>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 p-4 sm:p-6">
        {showParents ? (
          <section className="rounded-[22px] border-4 border-[#14324a] bg-white p-5 shadow-[0_8px_0_rgba(20,50,74,0.18)] sm:p-7">
            <h2 className="font-display mb-2 text-2xl font-bold text-[#1463a8]">
              👨‍👩‍👧 Góc phụ huynh &amp; Căn cứ pháp luật
            </h2>
            <p className="mb-4 text-[15.5px] leading-relaxed font-bold">
              Trò chơi giúp trẻ ghi nhớ sớm 5 quy tắc đi bộ và nhận biết biển báo dựa trên{' '}
              <b>Luật Trật tự, an toàn giao thông đường bộ 2024</b> và{' '}
              <b>Nghị định 151/2024/NĐ-CP</b>.
            </p>
            <div className="space-y-3 text-[15px] leading-relaxed font-bold">
              <div className="rounded-xl border-2 border-[#14324a] bg-[#eef7ff] p-3.5">
                <b>1. Quy tắc người đi bộ &amp; trẻ em qua đường:</b> Phải đi trên vỉa hè/lề đường; chỉ qua đường tại nơi có vạch kẻ đường hoặc cầu vượt/hầm đi bộ và tuân thủ tín hiệu đèn, hiệu lệnh Cảnh sát giao thông.
              </div>
              <div className="rounded-xl border-2 border-[#14324a] bg-[#fff8d6] p-3.5">
                <b>2. Khu vực cổng trường &amp; công trình thi công:</b> Cổng công trình thường bị rào tôn che khuất tầm nhìn (điểm mù hai chiều). Dạy trẻ nghe còi, thấy đèn chớp là dừng lại ở ô an toàn bên ngoài lối xe tải ra vào.
              </div>
              <div className="rounded-xl border-2 border-[#14324a] bg-[#d8f3dc] p-3.5">
                <b>3. Mũ bảo hiểm &amp; vị trí trên ô tô:</b> Trẻ em đi xe máy, xe đạp điện bắt buộc đội mũ bảo hiểm cài quai đúng cách. Trẻ dưới 10 tuổi và cao dưới 1,35 m ngồi trên ô tô không ngồi cùng hàng ghế với người lái và cần thiết bị an toàn phù hợp.
              </div>
            </div>
          </section>
        ) : !activeProfile ? (
          <section className="mx-auto max-w-xl rounded-[24px] border-4 border-[#14324a] bg-white p-6 text-center shadow-[0_8px_0_rgba(20,50,74,0.18)]">
            <h2 className="font-display text-2xl font-bold text-[#1463a8]">🐣 Tạo hồ sơ của bé</h2>
            <p className="mt-1 text-[15.5px] font-bold">
              Lưu riêng số sao (tối đa 12 ★) và huy hiệu trên thiết bị này.
            </p>

            <form onSubmit={createProfile} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nhập tên bé (vd: Minh Anh)…"
                maxLength={24}
                className="min-h-[52px] flex-1 rounded-xl border-[3px] border-[#14324a] px-4 text-base font-extrabold outline-none focus:border-[#1463a8]"
              />
              <button
                type="submit"
                className="font-display min-h-[52px] cursor-pointer rounded-xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-6 text-lg font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                Bắt đầu học ➜
              </button>
            </form>

            {profiles.length > 0 && (
              <div className="mt-6 text-left">
                <h3 className="mb-2 text-sm font-black uppercase text-[#475569]">Chọn hồ sơ đã có:</h3>
                <div className="space-y-2">
                  {profiles.map((p) => {
                    const stars = ([1, 2, 3, 4] as KidsStageId[]).reduce(
                      (s, id) => s + (p.stageStars[id] || 0),
                      0,
                    );
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-xl border-[3px] border-[#14324a] bg-[#f8fafc] px-4 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveId(p.id);
                            saveActiveKidId(p.id);
                          }}
                          className="flex-1 cursor-pointer text-left text-base font-extrabold text-[#14324a]"
                        >
                          👤 {p.name} · <span className="text-[#d97706]">★ {stars}/12</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProfile(p.id)}
                          aria-label={`Xóa hồ sơ ${p.name}`}
                          className="min-h-[48px] min-w-[48px] cursor-pointer rounded-lg border-2 border-[#d62828] bg-[#ffe1e1] px-2.5 text-sm font-black text-[#a11212]"
                        >
                          Xóa
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        ) : activeStage && currentQ && !stageDone ? (
          <section className="mx-auto max-w-2xl rounded-[24px] border-4 border-[#14324a] bg-white p-5 shadow-[0_8px_0_rgba(20,50,74,0.18)] sm:p-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveStage(null)}
                className="min-h-[48px] cursor-pointer rounded-xl border-2 border-[#14324a] bg-[#f1f5f9] px-3.5 text-[15px] font-extrabold"
              >
                ← Chọn màn khác
              </button>
              <span className="font-display text-base font-bold text-[#1463a8]">
                Màn {activeStage} · Câu {qIdx + 1}/{stageQuestions.length} · Đúng: {stageCorrect}
              </span>
            </div>

            <div className="mb-4 flex justify-center">
              <QuestionVisualSVG kind={currentQ.visual} />
            </div>

            <h2 className="mb-4 text-center text-[19px] leading-snug font-black sm:text-[21px]">
              {currentQ.q}
            </h2>

            <div className="space-y-2.5">
              {currentQ.opts.map((opt, idx) => {
                const locked = chosen !== null;
                const isRight = idx === currentQ.a;
                const isWrongPick = locked && chosen === idx && !isRight;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={locked}
                    onClick={() => handleAnswer(idx)}
                    className={`block min-h-[56px] w-full cursor-pointer rounded-2xl border-[3px] px-4 py-3 text-left text-[16px] font-extrabold ${
                      locked && isRight
                        ? 'border-[#1d7a6d] bg-[#c9f2c0]'
                        : isWrongPick
                          ? 'border-[#d62828] bg-[#ffd9d9]'
                          : 'border-[#14324a] bg-[#eef7ff] hover:bg-[#dfeffe]'
                    }`}
                  >
                    {['A. ', 'B. ', 'C. '][idx]}
                    {opt}
                  </button>
                );
              })}
            </div>

            {chosen !== null && (
              <div className="mt-4 rounded-2xl border-2 border-[#14324a] bg-[#fffdf2] p-4 text-center">
                <p className="text-[16px] leading-relaxed font-extrabold">
                  {chosen === currentQ.a ? `✅ Tuyệt vời! ${currentQ.why}` : `💡 Bé nhớ nhé: ${currentQ.why}`}
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="font-display mt-3 min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-7 py-2.5 text-lg font-bold text-white shadow-[0_4px_0_#14324a]"
                >
                  {qIdx + 1 < stageQuestions.length ? 'Câu tiếp theo ➜' : 'Hoàn thành màn 🎉'}
                </button>
              </div>
            )}
          </section>
        ) : activeStage && stageDone ? (
          <section className="mx-auto max-w-lg rounded-[24px] border-4 border-[#14324a] bg-white p-6 text-center shadow-[0_8px_0_rgba(20,50,74,0.18)]">
            <h2 className="font-display text-2xl font-bold text-[#1463a8]">
              🎉 Hoàn thành Màn {activeStage}!
            </h2>
            <p className="mt-2 text-lg font-extrabold">
              Bé trả lời đúng {stageCorrect}/{stageQuestions.length} câu (+{stageCorrect * 50} điểm)
            </p>
            <div className="my-3 text-5xl text-[#f5a300]" style={{ textShadow: '0 2px 0 #14324a' }}>
              {[1, 2, 3].map((s) => {
                const earned =
                  stageCorrect / stageQuestions.length >= 0.85
                    ? 3
                    : stageCorrect / stageQuestions.length >= 0.6
                      ? 2
                      : 1;
                return (
                  <span key={s} className={s <= earned ? '' : 'text-[#d5d5d5] [text-shadow:none]'}>
                    ★
                  </span>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => startStage(activeStage)}
                className="font-display min-h-[52px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-5 text-lg font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                ↺ Chơi lại màn này
              </button>
              <button
                type="button"
                onClick={() => setActiveStage(null)}
                className="font-display min-h-[52px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#1463a8] px-5 text-lg font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                Chọn màn khác ➜
              </button>
            </div>
          </section>
        ) : (
          <div className="space-y-5">
            {/* Active Profile Bar */}
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-[3px] border-[#14324a] bg-white p-4 shadow-[0_4px_0_rgba(20,50,74,0.18)]">
              <div>
                <div className="font-display text-xl font-bold text-[#1463a8]">
                  👋 Xin chào, {activeProfile.name}!
                </div>
                <div className="text-[15px] font-extrabold text-[#475569]">
                  Tổng số sao: <span className="text-[#d97706]">★ {totalStars}/12</span> · Đã luyện{' '}
                  {activeProfile.totalAnswered} câu
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveId(null);
                  saveActiveKidId(null);
                }}
                className="min-h-[48px] cursor-pointer rounded-xl border-2 border-[#14324a] bg-[#f8fafc] px-4 text-[15px] font-extrabold"
              >
                Đổi hồ sơ
              </button>
            </section>

            {/* 4 Stages Grid */}
            <section className="grid gap-3.5 sm:grid-cols-2">
              {KIDS_STAGES.map((st) => {
                const stars = activeProfile.stageStars[st.id] || 0;
                const best = activeProfile.stageBestScore[st.id] || 0;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => startStage(st.id)}
                    style={{ backgroundColor: st.color }}
                    className="flex min-h-[116px] cursor-pointer flex-col justify-between rounded-[20px] border-[3px] border-[#14324a] p-4 text-left shadow-[0_5px_0_#14324a] transition-transform active:translate-y-[3px]"
                  >
                    <div>
                      <div className="font-display text-xl font-bold" style={{ color: st.accent }}>
                        {st.title}
                      </div>
                      <div className="mt-1 text-[15px] font-extrabold text-[#14324a]">{st.subtitle}</div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[15px] font-black">
                      <span className="text-xl text-[#f5a300]" style={{ textShadow: '0 1px 0 #14324a' }}>
                        {[1, 2, 3].map((i) => (
                          <span key={i} className={i <= stars ? '' : 'text-[#cbd5e1] [text-shadow:none]'}>
                            ★
                          </span>
                        ))}
                      </span>
                      <span>{best > 0 ? `Cao nhất: ${best} điểm` : 'Bắt đầu ➜'}</span>
                    </div>
                  </button>
                );
              })}
            </section>

            {/* 5 Badges */}
            <section className="rounded-[20px] border-[3px] border-[#14324a] bg-white p-4 shadow-[0_4px_0_rgba(20,50,74,0.18)]">
              <h3 className="font-display mb-2.5 text-lg font-bold text-[#1463a8]">🏅 Bộ sưu tập huy hiệu (5 huy hiệu)</h3>
              <div className="flex flex-wrap gap-2">
                {badges.map((b) => (
                  <span
                    key={b.label}
                    className={`rounded-lg border-2 px-3 py-1.5 text-[14px] font-extrabold ${
                      b.ok
                        ? 'border-[#14324a] bg-[#fff3bf] text-[#14324a]'
                        : 'border-[#cbd5e1] bg-[#f1f5f9] text-[#64748b]'
                    }`}
                  >
                    {b.label}
                  </span>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
