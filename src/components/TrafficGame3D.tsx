import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TrafficGameEngine, ToastKind } from '../game/engine';
import {
  ALL_LEVEL_IDS,
  BestScores,
  GameRunSummary,
  HudSnapshot,
  LevelId,
  LEVELS,
  loadBestScores,
  loadStoredSound,
  loadStoredVolume,
  QUIZ_POOL,
  QuizQuestion,
} from '../game/types';

interface TrafficGame3DProps {
  onOpenKidsMode: () => void;
}

const INITIAL_HUD: HudSnapshot = {
  level: 1,
  levelName: LEVELS[1].name,
  step: 1,
  objectiveText: 'Đi tới vạch qua đường',
  points: 0,
  timeSec: 0,
  mistakes: 0,
  stars: 3,
  looked: false,
  stage: 0,
  passedSite: false,
  finished: false,
  blockHint: '',
  lookPromptActive: false,
  lookStepLabel: 'Trái–Phải–Trái',
  camMode: 0,
  isFirstPerson: false,
  crosshairAimActive: false,
};

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const TrafficGame3D: React.FC<TrafficGame3DProps> = ({ onOpenKidsMode }) => {
  const sceneContainerRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TrafficGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [bestScores, setBestScores] = useState<BestScores>(() => loadBestScores());
  const [screen, setScreen] = useState<'start' | 'playing' | 'win'>('start');
  const [paused, setPaused] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [explainModal, setExplainModal] = useState<{ text: string; vehicleHit: boolean } | null>(null);
  const [winSummary, setWinSummary] = useState<GameRunSummary | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Audio & Controls UI state
  const [soundOn, setSoundOn] = useState(() => loadStoredSound());
  const [musicOn, setMusicOn] = useState(false);
  const [volume, setVolume] = useState(() => loadStoredVolume());
  const [joyOn, setJoyOn] = useState(false);
  const [camMode, setCamMode] = useState(0);
  const [dpadActive, setDpadActive] = useState({ up: false, down: false, left: false, right: false });
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyPointerRef = useRef<number | null>(null);
  const joyBoxRef = useRef<HTMLDivElement | null>(null);

  // Toast & floating score
  const [toastState, setToastState] = useState<{
    visible: boolean;
    msg: string;
    kind: ToastKind;
  }>({ visible: false, msg: '', kind: '' });
  const toastTimerRef = useRef<number | null>(null);
  const [floatScore, setFloatScore] = useState<{ key: number; text: string } | null>(null);
  const [scoreBumpKey, setScoreBumpKey] = useState(0);

  // Quiz modal state
  const [quizState, setQuizState] = useState<{
    open: boolean;
    list: QuizQuestion[];
    idx: number;
    score: number;
    chosen: number | null;
  }>({
    open: false,
    list: [],
    idx: 0,
    score: 0,
    chosen: null,
  });

  const showToast = useCallback((msg: string, kind: ToastKind = '', ms = 4800) => {
    setToastState({ visible: true, msg, kind });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastState((prev) => ({ ...prev, visible: false }));
    }, ms);
  }, []);

  const hideToast = useCallback(() => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToastState((prev) => ({ ...prev, visible: false }));
  }, []);

  // Confetti burst when winning
  const launchConfetti = useCallback(() => {
    const cv = confettiRef.current;
    if (!cv) return;
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const colors = ['#ffb703', '#2a9d8f', '#ef476f', '#118ab2', '#ffd166', '#06d6a0'];
    const parts = Array.from({ length: 150 }, (_, i) => ({
      x: Math.random() * cv.width,
      y: -20 - Math.random() * cv.height * 0.4,
      w: 6 + Math.random() * 7,
      h: 8 + Math.random() * 8,
      vy: 1.6 + Math.random() * 2.6,
      vx: -1 + Math.random() * 2,
      rot: Math.random() * 6.28,
      vr: -0.12 + Math.random() * 0.24,
      color: colors[i % colors.length],
    }));

    const tick = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      let alive = false;
      parts.forEach((p) => {
        p.x += p.vx + Math.sin(p.y / 40) * 0.7;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y < cv.height + 30) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (alive) window.requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, cv.width, cv.height);
    };
    window.requestAnimationFrame(tick);
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const container = sceneContainerRef.current;
    if (!container) return;

    const engine = new TrafficGameEngine(container, {
      onHudUpdate: (nextHud) => {
        setHud((prev) => {
          if (nextHud.points !== prev.points) setScoreBumpKey((k) => k + 1);
          return nextHud;
        });
      },
      onToast: showToast,
      onFloatScore: (text) => {
        setFloatScore({ key: Date.now() + Math.random(), text });
      },
      onExplain: (text, vehicleHit = false) => {
        setExplainModal({ text, vehicleHit });
      },
      onStartQuiz: (level) => {
        const pool = QUIZ_POOL.filter(
          (q) =>
            !q.lvl ||
            (q.lvl === 3
              ? LEVELS[level].rain
              : q.lvl === 4
                ? LEVELS[level].mapId === 2
                : level === q.lvl),
        );
        const picked: QuizQuestion[] = [];
        for (let i = 0; i < 3; i++) {
          const j = Math.floor(Math.random() * pool.length);
          picked.push(pool.splice(j, 1)[0]);
        }
        setQuizState({ open: true, list: picked, idx: 0, score: 0, chosen: null });
      },
      onWin: (summary) => {
        setWinSummary(summary);
        setScreen('win');
        launchConfetti();
      },
      onPauseChange: (isPaused) => {
        setPaused(isPaused);
      },
      onBestUpdate: (updated) => {
        setBestScores(updated);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });

    engine.attachMinimap(minimapRef.current);
    engine.attachVignette(vignetteRef.current);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [launchConfetti, showToast]);

  const checklistStates = [
    hud.stage >= 1,
    hud.looked,
    hud.stage >= 2,
    hud.passedSite,
    hud.finished,
  ];
  const firstOpenStep = checklistStates.findIndex((done) => !done);

  // Keyboard bindings
  useEffect(() => {
    const keyMap: Record<string, 'up' | 'down' | 'left' | 'right' | 'turnLeft' | 'turnRight'> = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      KeyQ: 'turnLeft',
      KeyE: 'turnRight',
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      const dir = keyMap[e.code];
      if (dir) {
        eng.keys[dir] = true;
        eng.audio.unlock();
        e.preventDefault();
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') eng.keys.shift = true;
      if (e.code === 'KeyL') {
        if (eng.state.playing && !eng.state.paused) {
          e.preventDefault();
          eng.doLook();
        }
      }
      if (e.code === 'KeyV' && eng.state.playing && !eng.state.paused && !explainModal && !quizState.open) {
        e.preventDefault();
        const mode = eng.toggleFirstPerson();
        setCamMode(mode);
        showToast(
          mode === 3
            ? '👁️ Góc nhìn thứ nhất (FPS) — kéo/vuốt để nhìn quanh, Q/E xoay góc nhìn!'
            : '🎥 Đã quay về góc nhìn thứ ba',
          '',
          2400,
        );
      }
      if (e.code === 'KeyC' && eng.state.playing && !eng.state.paused && !explainModal && !quizState.open) {
        e.preventDefault();
        const mode = eng.cycleCamera();
        setCamMode(mode);
        showToast(
          `Đã đổi góc nhìn ${['(nhìn bao quát)', '(nhìn gần nhân vật)', '(nhìn từ trên cao xuống)', '(góc nhìn thứ nhất FPS)'][mode]}`,
          '',
          2000,
        );
      }
      if (e.code === 'Escape' && eng.state.playing && !explainModal && !quizState.open) {
        if (eng.handleEscapeKey()) {
          return;
        }
        if (helpOpen) {
          setHelpOpen(false);
          eng.setPaused(false);
        } else {
          eng.setPaused(!eng.state.paused);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      const dir = keyMap[e.code];
      if (dir) {
        eng.keys[dir] = false;
        e.preventDefault();
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') eng.keys.shift = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [explainModal, helpOpen, quizState.open, showToast]);

  const startLevel = (lvl: LevelId) => {
    setScreen('playing');
    setWinSummary(null);
    setExplainModal(null);
    setHelpOpen(false);
    setQuizState((q) => ({ ...q, open: false }));
    engineRef.current?.startLevel(lvl);
  };

  const handleDpadPress = (dir: 'up' | 'down' | 'left' | 'right', down: boolean) => {
    const eng = engineRef.current;
    if (!eng) return;
    if (down) eng.audio.unlock();
    eng.keys[dir] = down;
    setDpadActive((prev) => ({ ...prev, [dir]: down }));
  };

  const handleJoyEvent = (clientX: number, clientY: number) => {
    const box = joyBoxRef.current;
    const eng = engineRef.current;
    if (!box || !eng) return;
    const r = box.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const max = r.width / 2 - 8;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    setKnobOffset({ x: dx * 0.62, y: dy * 0.62 });
    const dead = 7;
    eng.joyVec.x = Math.abs(dx) < dead ? 0 : dx / max;
    eng.joyVec.z = Math.abs(dy) < dead ? 0 : dy / max;
    eng.joyVec.active = Math.abs(eng.joyVec.x) > 0.05 || Math.abs(eng.joyVec.z) > 0.05;
  };

  const endJoy = () => {
    joyPointerRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    const eng = engineRef.current;
    if (eng) {
      eng.joyVec.x = 0;
      eng.joyVec.z = 0;
      eng.joyVec.active = false;
    }
  };

  const handleToggleSound = () => {
    const eng = engineRef.current;
    if (!eng) return;
    const next = eng.toggleSound();
    setSoundOn(next);
    if (!next) setMusicOn(false);
  };

  const handleToggleMusic = () => {
    const eng = engineRef.current;
    if (!eng) return;
    const next = eng.audio.setMusic(!musicOn);
    setMusicOn(next);
    if (!soundOn && !next) {
      showToast('Hãy bật Âm thanh trước khi bật nhạc nhé 🔊', '', 2200);
    }
    eng.setPaused(false);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    engineRef.current?.setVolume(val);
  };

  const handleCycleCam = () => {
    const eng = engineRef.current;
    if (!eng) return;
    const mode = eng.cycleCamera();
    setCamMode(mode);
    eng.setPaused(false);
    showToast(
      `Đã đổi góc nhìn camera ${['(nhìn bao quát)', '(nhìn gần nhân vật)', '(nhìn từ trên cao xuống)', '(góc nhìn thứ nhất FPS)'][mode]}`,
      '',
      2000,
    );
  };

  const handleToggleFirstPerson = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.audio.unlock();
    const mode = eng.toggleFirstPerson();
    setCamMode(mode);
    showToast(
      mode === 3
        ? '👁️ Góc nhìn thứ nhất (FPS) — kéo hoặc vuốt màn hình để nhìn quanh!'
        : '🎥 Đã quay về góc nhìn thứ ba',
      '',
      2400,
    );
  };

  const handleToggleCrosshairAim = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.audio.unlock();
    const active = eng.toggleCrosshairAim();
    if (active) {
      showToast('🎯 Đã bật tâm ngắm — xoay chuột để nhìn quanh (ESC để thoát)', '', 2400);
    }
  };

  const handleSelectLevel = (lvl: LevelId) => {
    startLevel(lvl);
  };

  const handleAnswerQuiz = (optIdx: number) => {
    if (quizState.chosen !== null) return;
    const item = quizState.list[quizState.idx];
    const correct = optIdx === item.a;
    if (correct) {
      engineRef.current?.addQuizPoint();
    } else {
      engineRef.current?.audio.sndQuizWrong();
    }
    setQuizState((prev) => ({
      ...prev,
      chosen: optIdx,
      score: correct ? prev.score + 1 : prev.score,
    }));
  };

  const handleNextQuiz = () => {
    if (quizState.idx + 1 < quizState.list.length) {
      setQuizState((prev) => ({ ...prev, idx: prev.idx + 1, chosen: null }));
    } else {
      const finalScore = quizState.score;
      setQuizState((prev) => ({ ...prev, open: false }));
      engineRef.current?.finishQuiz(finalScore);
    }
  };

  const stepMeta = [
    { icon: '🚶', label: 'Đi tới vạch qua đường' },
    { icon: '👀', label: 'Nhìn Trái – Phải – Trái' },
    { icon: '🦓', label: 'Qua đường đúng vạch' },
    { icon: '🚚', label: 'Qua khu công trình' },
    { icon: '🏫', label: 'Đến cổng trường 🏫' },
  ];

  const currentQuizItem = quizState.list[quizState.idx];

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#7ec8f7]">
      {/* 3D WebGL Canvas Mount */}
      <div
        ref={sceneContainerRef}
        onContextMenu={(e) => {
          if (screen === 'playing' && !paused) e.preventDefault();
        }}
        className={`fixed inset-0 touch-none ${
          screen === 'playing' && hud.crosshairAimActive && !paused && !explainModal && !quizState.open
            ? 'cursor-none'
            : ''
        }`}
      />

      {/* Danger Vignette */}
      <div
        ref={vignetteRef}
        className="pointer-events-none fixed inset-0 z-15 opacity-0 transition-opacity duration-150"
        style={{ boxShadow: 'inset 0 0 90px 30px rgba(214,40,40,.55)' }}
      />

      {/* FPS Crosshair Reticle (static, unobstructed center) */}
      {screen === 'playing' && hud.isFirstPerson && !paused && !explainModal && !quizState.open && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-1/2 left-1/2 z-19 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="relative h-6 w-6">
            <span
              className={`absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#14324a] ${
                hud.crosshairAimActive ? 'bg-[#ffb703]' : 'bg-white/90'
              }`}
            />
            <span className="absolute top-0 left-1/2 h-1.5 w-0.5 -translate-x-1/2 bg-white/85 shadow-[0_0_2px_rgba(20,50,74,0.9)]" />
            <span className="absolute bottom-0 left-1/2 h-1.5 w-0.5 -translate-x-1/2 bg-white/85 shadow-[0_0_2px_rgba(20,50,74,0.9)]" />
            <span className="absolute top-1/2 left-0 h-0.5 w-1.5 -translate-y-1/2 bg-white/85 shadow-[0_0_2px_rgba(20,50,74,0.9)]" />
            <span className="absolute top-1/2 right-0 h-0.5 w-1.5 -translate-y-1/2 bg-white/85 shadow-[0_0_2px_rgba(20,50,74,0.9)]" />
          </div>
        </div>
      )}

      {/* Confetti Overlay */}
      <canvas ref={confettiRef} className="pointer-events-none fixed inset-0 z-60" />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-[#14324a]/80 p-4">
          <div className="w-full max-w-md rounded-2xl border-4 border-[#14324a] bg-white p-6 text-center shadow-lg">
            <h2 className="font-display text-2xl font-bold text-[#1463a8]">Đang khôi phục đồ họa 3D…</h2>
            <p className="mt-2 text-base font-bold text-[#14324a]">
              Trình duyệt vừa tạm ngắt bộ dựng hình 3D. Vui lòng đợi giây lát hoặc tải lại trang.
            </p>
          </div>
        </div>
      )}

      {/* Floating Score */}
      {floatScore && (
        <div
          key={floatScore.key}
          className="font-display animate-float-score pointer-events-none fixed top-[150px] left-1/2 z-31 text-2xl font-bold text-[#1d7a6d]"
          style={{ textShadow: '0 2px 0 #fff, 0 0 6px #fff' }}
        >
          {floatScore.text}
        </div>
      )}

      {/* Top HUD */}
      <div className="pointer-events-none fixed top-0 right-0 left-0 z-20 flex items-start gap-2 px-2.5 pt-2">
        <div className="font-display rounded-xl border-[3px] border-[#14324a] bg-white/95 px-3 py-1.5 text-[15px] font-bold whitespace-nowrap shadow-[0_3px_0_rgba(20,50,74,0.35)] sm:text-[17px]">
          {LEVELS[hud.level].stageTitle}
          <small className="block font-sans text-[13px] font-extrabold text-[#b3540a]">
            {hud.levelName}
          </small>
        </div>

        <div className="flex min-h-[44px] flex-1 items-center gap-2 rounded-xl border-[3px] border-[#14324a] bg-white/95 px-3 py-1.5 text-[14px] leading-tight font-extrabold shadow-[0_3px_0_rgba(20,50,74,0.35)] sm:text-[16px]">
          <span className="font-display grid h-[28px] min-w-[28px] shrink-0 place-items-center rounded-full border-2 border-[#14324a] bg-[#ffb703] text-sm font-bold">
            {hud.step}
          </span>
          <span className="line-clamp-2">{hud.objectiveText}</span>
        </div>

        <div className="rounded-xl border-[3px] border-[#14324a] bg-white/95 px-3 py-1.5 text-right text-[14px] font-extrabold whitespace-nowrap shadow-[0_3px_0_rgba(20,50,74,0.35)]">
          <div
            className="text-[17px] tracking-wider text-[#f5a300] sm:text-[19px]"
            style={{ textShadow: '0 1px 0 #14324a' }}
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < hud.stars ? '' : 'text-[#c9c9c9] [text-shadow:none]'}>
                ★
              </span>
            ))}
          </div>
          <div>
            ⭐{' '}
            <span key={scoreBumpKey} className="animate-score-bump inline-block text-[16px] text-[#1463a8]">
              {hud.points}
            </span>{' '}
            · ⏱ {fmtTime(hud.timeSec)} ·{' '}
            <span title="Số tim còn lại — mất 1 tim mỗi lần chưa đúng">
              {[0, 1, 2].map((i) => (i < 3 - Math.min(3, hud.mistakes) ? '💛' : '🖤')).join('')}
            </span>
          </div>
        </div>
      </div>

      {/* 5-step progress bar */}
      <div
        role="list"
        aria-label="Tiến trình 5 bước an toàn"
        className="pointer-events-none fixed top-[68px] left-1/2 z-21 flex -translate-x-1/2 gap-1.5 sm:top-[74px]"
      >
        {stepMeta.map((st, idx) => {
          const done = checklistStates[idx];
          const isNow = idx === firstOpenStep;
          return (
            <div
              key={st.label}
              role="listitem"
              title={st.label}
              aria-label={st.label}
              className={`grid h-[26px] w-[26px] place-items-center rounded-full border-2 border-[#14324a] text-[13px] font-black shadow-[0_2px_0_rgba(20,50,74,0.3)] transition-transform sm:h-[30px] sm:w-[30px] sm:text-[15px] ${
                done
                  ? 'bg-[#2a9d8f] text-white'
                  : isNow
                    ? 'scale-110 bg-[#ffb703] text-[#14324a]'
                    : 'bg-white/95 text-[#14324a]'
              }`}
            >
              {st.icon}
            </div>
          );
        })}
      </div>

      {/* Minimap */}
      <div className="fixed top-[106px] right-2.5 z-18 hidden rounded-xl border-[3px] border-[#14324a] bg-white/95 p-1.5 text-center shadow-[0_3px_0_rgba(20,50,74,0.3)] sm:block">
        <canvas ref={minimapRef} width={168} height={118} className="block rounded-lg bg-[#a8d89a]" />
        <div className="font-display mt-0.5 text-[13px] font-bold text-[#1463a8]">🗺 Bản đồ nhỏ</div>
      </div>

      {/* Toast Banner */}
      <div
        onClick={hideToast}
        role="status"
        className={`fixed top-[112px] left-1/2 z-30 max-w-[min(92vw,560px)] -translate-x-1/2 cursor-pointer rounded-2xl border-[3px] border-[#14324a] px-4 py-2.5 text-center text-[15px] leading-snug font-extrabold shadow-[0_5px_0_rgba(20,50,74,0.35)] transition-all duration-150 sm:text-[18px] ${
          toastState.visible ? 'pointer-events-auto scale-100 opacity-100' : 'pointer-events-none scale-90 opacity-0'
        } ${
          toastState.kind === 'warn'
            ? 'bg-[#ffe1e1]'
            : toastState.kind === 'good'
              ? 'bg-[#dcf7dc]'
              : 'bg-[#fff8d6]'
        }`}
      >
        {toastState.msg}
      </div>

      {/* Bottom Controls */}
      {screen === 'playing' && (
        <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-20 flex items-end justify-between px-3 pt-2 pb-3">
          {!joyOn ? (
            <div className="pointer-events-auto grid grid-cols-3 grid-rows-3 gap-2">
              <span />
              <button
                type="button"
                aria-label="Đi lên"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleDpadPress('up', true);
                }}
                onPointerUp={() => handleDpadPress('up', false)}
                onPointerLeave={() => handleDpadPress('up', false)}
                onPointerCancel={() => handleDpadPress('up', false)}
                className={`grid h-[56px] w-[56px] touch-none place-items-center rounded-2xl border-[3px] border-[#14324a] text-2xl font-black text-[#14324a] shadow-[0_4px_0_rgba(20,50,74,0.5)] sm:h-[62px] sm:w-[62px] ${
                  dpadActive.up ? 'translate-y-[3px] bg-[#ffb703] shadow-[0_1px_0_rgba(20,50,74,0.5)]' : 'bg-white/95'
                }`}
              >
                ▲
              </button>
              <span />
              <button
                type="button"
                aria-label="Đi sang trái"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleDpadPress('left', true);
                }}
                onPointerUp={() => handleDpadPress('left', false)}
                onPointerLeave={() => handleDpadPress('left', false)}
                onPointerCancel={() => handleDpadPress('left', false)}
                className={`grid h-[56px] w-[56px] touch-none place-items-center rounded-2xl border-[3px] border-[#14324a] text-2xl font-black text-[#14324a] shadow-[0_4px_0_rgba(20,50,74,0.5)] sm:h-[62px] sm:w-[62px] ${
                  dpadActive.left ? 'translate-y-[3px] bg-[#ffb703] shadow-[0_1px_0_rgba(20,50,74,0.5)]' : 'bg-white/95'
                }`}
              >
                ◀
              </button>
              <span />
              <button
                type="button"
                aria-label="Đi sang phải"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleDpadPress('right', true);
                }}
                onPointerUp={() => handleDpadPress('right', false)}
                onPointerLeave={() => handleDpadPress('right', false)}
                onPointerCancel={() => handleDpadPress('right', false)}
                className={`grid h-[56px] w-[56px] touch-none place-items-center rounded-2xl border-[3px] border-[#14324a] text-2xl font-black text-[#14324a] shadow-[0_4px_0_rgba(20,50,74,0.5)] sm:h-[62px] sm:w-[62px] ${
                  dpadActive.right ? 'translate-y-[3px] bg-[#ffb703] shadow-[0_1px_0_rgba(20,50,74,0.5)]' : 'bg-white/95'
                }`}
              >
                ▶
              </button>
              <span />
              <button
                type="button"
                aria-label="Đi xuống"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleDpadPress('down', true);
                }}
                onPointerUp={() => handleDpadPress('down', false)}
                onPointerLeave={() => handleDpadPress('down', false)}
                onPointerCancel={() => handleDpadPress('down', false)}
                className={`grid h-[56px] w-[56px] touch-none place-items-center rounded-2xl border-[3px] border-[#14324a] text-2xl font-black text-[#14324a] shadow-[0_4px_0_rgba(20,50,74,0.5)] sm:h-[62px] sm:w-[62px] ${
                  dpadActive.down ? 'translate-y-[3px] bg-[#ffb703] shadow-[0_1px_0_rgba(20,50,74,0.5)]' : 'bg-white/95'
                }`}
              >
                ▼
              </button>
              <span />
            </div>
          ) : (
            <div
              ref={joyBoxRef}
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.audio.unlock();
                joyPointerRef.current = e.pointerId;
                handleJoyEvent(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyPointerRef.current === e.pointerId) handleJoyEvent(e.clientX, e.clientY);
              }}
              onPointerUp={endJoy}
              onPointerCancel={endJoy}
              onPointerLeave={(e) => {
                if (joyPointerRef.current === e.pointerId) endJoy();
              }}
              className="pointer-events-auto relative h-[136px] w-[136px] shrink-0 touch-none rounded-full border-[3px] border-[#14324a]/60 bg-white/35 sm:h-[150px] sm:w-[150px]"
            >
              <div
                style={{
                  transform: `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`,
                }}
                className="pointer-events-none absolute top-1/2 left-1/2 grid h-[58px] w-[58px] place-items-center rounded-full border-[3px] border-[#14324a] bg-[#ffb703] text-2xl shadow-[0_3px_0_rgba(20,50,74,0.5)]"
              >
                🕹
              </div>
            </div>
          )}

          {/* Compact Action Dock (<=255px footprint) */}
          <div className="pointer-events-auto flex max-w-[255px] flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => engineRef.current?.doLook()}
              title="Nhìn Trái – Phải – Trái (phím L)"
              className={`font-display min-h-[64px] w-[172px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#ffb703] px-3 py-2.5 text-[18px] leading-tight font-bold whitespace-nowrap text-[#14324a] shadow-[0_5px_0_rgba(20,50,74,0.5)] active:translate-y-[3px] active:shadow-[0_1px_0_rgba(20,50,74,0.5)] ${
                hud.lookPromptActive ? 'animate-look-cue' : ''
              }`}
            >
              👀 NHÌN (L)
              <br />
              {hud.lookStepLabel}
            </button>

            {hud.blockHint && (
              <div
                role="status"
                className="w-[172px] rounded-xl border-[3px] border-[#d62828] bg-[#ffe1e1] px-2.5 py-1.5 text-center text-[14px] leading-snug font-black text-[#a11212]"
              >
                {hud.blockHint}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-1.5">
              <button
                type="button"
                onClick={handleToggleFirstPerson}
                title="Đổi góc nhìn thứ nhất FPS (phím V)"
                className={`min-h-[48px] min-w-[48px] cursor-pointer rounded-xl border-[3px] border-[#14324a] px-2.5 py-2 text-[14px] font-extrabold whitespace-nowrap shadow-[0_3px_0_rgba(20,50,74,0.4)] active:translate-y-[2px] ${
                  hud.isFirstPerson ? 'bg-[#2a9d8f] text-white' : 'bg-white/95 text-[#14324a]'
                }`}
              >
                {hud.isFirstPerson ? '👁️ FPS' : '👁️ Góc nhìn 1'}
              </button>
              {hud.isFirstPerson && (
                <button
                  type="button"
                  onClick={handleToggleCrosshairAim}
                  title="Chuột phải để khóa tâm chuẩn · ESC để thoát & trả chuột"
                  className={`min-h-[48px] min-w-[48px] cursor-pointer rounded-xl border-[3px] border-[#14324a] px-2.5 py-2 text-[14px] font-extrabold whitespace-nowrap shadow-[0_3px_0_rgba(20,50,74,0.4)] active:translate-y-[2px] ${
                    hud.crosshairAimActive ? 'bg-[#ffb703] text-[#14324a]' : 'bg-white/95 text-[#14324a]'
                  }`}
                >
                  {hud.crosshairAimActive ? '🎯 ESC: Trả chuột' : '🎯 Chuột phải: Khóa tâm'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.audio.unlock();
                  engineRef.current?.setPaused(!paused);
                }}
                className="min-h-[48px] min-w-[48px] cursor-pointer rounded-xl border-[3px] border-[#14324a] bg-white/95 px-2.5 py-2 text-[15px] font-extrabold whitespace-nowrap shadow-[0_3px_0_rgba(20,50,74,0.4)] active:translate-y-[2px]"
              >
                ⏸ Dừng
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.audio.unlock();
                  engineRef.current?.setPaused(true);
                  setHelpOpen(true);
                }}
                className="min-h-[48px] min-w-[48px] cursor-pointer rounded-xl border-[3px] border-[#14324a] bg-white/95 px-2.5 py-2 text-[15px] font-extrabold whitespace-nowrap shadow-[0_3px_0_rgba(20,50,74,0.4)] active:translate-y-[2px]"
              >
                📖 Luật
              </button>
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="min-h-[48px] min-w-[48px] cursor-pointer rounded-xl border-[3px] border-[#14324a] bg-white/95 px-2.5 py-2 text-[15px] font-extrabold whitespace-nowrap shadow-[0_3px_0_rgba(20,50,74,0.4)] active:translate-y-[2px]"
              >
                {soundOn ? '🔊' : '🔇'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explain Mistake Modal (Blackout screen when hit by a vehicle) */}
      {explainModal &&
        (explainModal.vehicleHit ? (
          <div
            role="alertdialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black p-6"
          >
            <div className="max-h-[calc(100dvh-48px)] w-full max-w-[540px] overflow-y-auto rounded-[24px] border-2 border-[#ef4444]/60 bg-[#0b0b0c] p-7 text-center shadow-[0_0_40px_rgba(239,68,68,0.22)]">
              <h2 className="font-display mb-3 text-[28px] font-bold text-[#ff4d4f] sm:text-[32px]">
                💥 Em đã bị xe tông!
              </h2>
              <p className="my-3 text-[18px] leading-relaxed font-bold text-white">
                {explainModal.text}
              </p>
              <p className="mb-5 text-[15px] font-extrabold text-[#fca5a5]">
                −50 điểm · Mất 1 tim lượt này
              </p>
              <button
                type="button"
                onClick={() => {
                  setExplainModal(null);
                  engineRef.current?.resumeFromExplain();
                }}
                className="font-display min-h-[56px] cursor-pointer rounded-2xl border-[3px] border-white/25 bg-[#2a9d8f] px-7 py-3 text-[19px] font-bold text-white shadow-[0_4px_0_#134e4a] active:translate-y-[3px]"
              >
                Đã hiểu, đi tiếp 👍
              </button>
            </div>
          </div>
        ) : (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#14324a]/45 p-4">
            <div className="max-h-[calc(100dvh-32px)] w-full max-w-[500px] overflow-y-auto rounded-[22px] border-4 border-[#d62828] bg-white p-6 text-center shadow-[0_10px_0_rgba(0,0,0,0.25)]">
              <h2 className="font-display mb-1.5 text-[26px] font-bold text-[#d62828]">⚠ Chưa an toàn!</h2>
              <p className="my-2 text-[16.5px] leading-relaxed font-bold text-[#14324a]">
                {explainModal.text}
              </p>
              <p className="mb-3 text-[15px] font-extrabold text-[#d62828]">−50 điểm · Mất 1 tim lượt này</p>
              <button
                type="button"
                onClick={() => {
                  setExplainModal(null);
                  engineRef.current?.resumeFromExplain();
                }}
                className="font-display min-h-[56px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-6 py-3 text-[19px] font-bold text-white shadow-[0_4px_0_#14324a] active:translate-y-[3px]"
              >
                Đã hiểu, đi tiếp 👍
              </button>
            </div>
          </div>
        ))}

      {/* Pause Modal */}
      {paused && !explainModal && !helpOpen && !quizState.open && screen === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#14324a]/45 p-4">
          <div className="max-h-[calc(100dvh-32px)] w-full max-w-[500px] overflow-y-auto rounded-[22px] border-4 border-[#14324a] bg-white p-6 text-center shadow-[0_10px_0_rgba(0,0,0,0.25)]">
            <h2 className="font-display mb-1 text-[25px] font-bold text-[#1463a8]">⏸ Tạm dừng</h2>
            <p className="my-2 text-[16px] font-bold">Nghỉ một chút cũng được — khi nào sẵn sàng thì đi tiếp nhé!</p>
            <div className="my-3 flex items-center justify-center gap-2 text-[15px] font-extrabold">
              <span>🔊 Âm lượng:</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => handleVolumeChange(Number(e.target.value) / 100)}
                aria-label="Âm lượng"
                className="h-8 w-[170px] accent-[#1463a8]"
              />
              <span>{Math.round(volume * 100)}%</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.audio.unlock();
                  engineRef.current?.setPaused(false);
                }}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                ▶ Đi tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  setJoyOn((prev) => !prev);
                  engineRef.current?.setPaused(false);
                }}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                {joyOn ? '🕹 Tay cầm ảo: Bật' : '🕹 Tay cầm ảo'}
              </button>
              <button
                type="button"
                onClick={handleCycleCam}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#1463a8] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                {
                  [
                    '🎥 Góc nhìn: Xa',
                    '🎥 Góc nhìn: Gần',
                    '🎥 Góc nhìn: Trên cao',
                    '👁️ Góc nhìn: Thứ nhất (FPS)',
                  ][camMode]
                }
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.setPaused(false);
                  engineRef.current?.previewGate();
                }}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#1463a8] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                🏫 Xem cổng
              </button>
              <button
                type="button"
                onClick={handleToggleMusic}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                {!soundOn ? '🎵 Nhạc: Tắt tiếng' : musicOn ? '🎵 Nhạc: Bật' : '🎵 Nhạc'}
              </button>
              <button
                type="button"
                onClick={() => startLevel(hud.level)}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#1463a8] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                ↺ Chơi lại cấp này
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.stopToMenu();
                  setScreen('start');
                }}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#6c757d] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                Chọn cấp độ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#14324a]/45 p-4">
          <div className="max-h-[calc(100dvh-32px)] w-full max-w-[500px] overflow-y-auto rounded-[22px] border-4 border-[#14324a] bg-white p-6 text-center shadow-[0_10px_0_rgba(0,0,0,0.25)]">
            <h2 className="font-display mb-2 text-[25px] font-bold text-[#1463a8]">
              📖 Cách chơi &amp; 5 quy tắc vàng
            </h2>
            <div className="space-y-1.5 text-left text-[15px] leading-relaxed font-bold">
              <p>🚶 <b>Đi bộ:</b> phím W A S D / mũi tên, nút ▲▼◀▶, hoặc bật <b>tay cầm ảo</b> 🕹.</p>
              <p>👁️ <b>Góc nhìn thứ nhất (FPS):</b> bấm <b>👁️ Góc nhìn 1</b> hoặc phím <b>V</b>; nhấn <b>Chuột phải</b> để khóa tâm chuẩn (nhấn <b>ESC</b> để thoát tâm chuẩn và trả chuột), hoặc dùng <b>Q/E</b> xoay trái/phải.</p>
              <p>👀 Tới vạch qua đường: bấm <b>NHÌN Trái – Phải – Trái</b> (hoặc phím <b>L</b>).</p>
              <p>🧍 Bấm NHÌN rồi <b>đứng yên</b> xem hết Trái – Phải – Trái mới được qua.</p>
              <p>🚦 Đèn đi bộ <b>xanh</b> mới qua đường; đèn đỏ thì đứng chờ trên vỉa hè.</p>
              <p>🚚 Còi kêu + đèn chớp = xe tải sắp ra khỏi công trình → <b>dừng ở ô vàng</b>.</p>
              <p>🔴 Vùng <b>đỏ</b> quanh xe tải là <b>điểm mù</b> — tài xế không thấy em, tránh xa!</p>
              <p>🏆 <b>Điểm:</b> Nhìn +100 · Qua đường +150 · Chờ xe +200 · Về đích +300 + Đố vui!</p>
            </div>
            <p className="my-3 rounded-xl bg-[#eef7ff] p-2.5 text-[15px] font-extrabold text-[#14324a]">
              <b>5 quy tắc vàng:</b> ① Đi trên vỉa hè ② Qua đường ở vạch kẻ trắng ③ Nhìn trái-phải-trái ④ Tránh điểm mù xe to ⑤ Nghe còi là dừng chờ.
            </p>
            <button
              type="button"
              onClick={() => {
                setHelpOpen(false);
                if (screen === 'playing') engineRef.current?.setPaused(false);
              }}
              className="font-display min-h-[56px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-6 py-3 text-[19px] font-bold text-white shadow-[0_4px_0_#14324a]"
            >
              Đã hiểu 👍
            </button>
          </div>
        </div>
      )}

      {/* Post-Gate 3-Question Quiz */}
      {quizState.open && currentQuizItem && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#14324a]/45 p-4">
          <div className="max-h-[calc(100dvh-32px)] w-full max-w-[500px] overflow-y-auto rounded-[22px] border-4 border-[#14324a] bg-white p-6 text-center shadow-[0_10px_0_rgba(0,0,0,0.25)]">
            <h2 className="font-display text-[25px] font-bold text-[#1463a8]">🎓 Đố vui an toàn giao thông</h2>
            <p className="my-1 text-[15.5px] font-bold">
              Trả lời đúng mỗi câu được <b>+50 điểm</b> nhé!
            </p>
            <div className="font-black text-[#1463a8]">
              Câu {quizState.idx + 1}/3 · Đã đúng: {quizState.score} câu
            </div>
            <div className="my-2 text-[19px] leading-snug font-black">{currentQuizItem.q}</div>
            <div className="space-y-2">
              {currentQuizItem.opts.map((op, oi) => {
                const locked = quizState.chosen !== null;
                const isCorrectOpt = oi === currentQuizItem.a;
                const isChosenWrong = locked && quizState.chosen === oi && !isCorrectOpt;
                return (
                  <button
                    key={op}
                    type="button"
                    disabled={locked}
                    onClick={() => handleAnswerQuiz(oi)}
                    className={`block min-h-[54px] w-full cursor-pointer rounded-2xl border-[3px] px-4 py-3 text-left text-[16.5px] font-extrabold text-[#14324a] ${
                      locked && isCorrectOpt
                        ? 'border-[#1d7a6d] bg-[#c9f2c0]'
                        : isChosenWrong
                          ? 'border-[#d62828] bg-[#ffd9d9]'
                          : 'border-[#14324a] bg-[#eef7ff] hover:bg-[#dfeffe]'
                    }`}
                  >
                    {['A. ', 'B. ', 'C. '][oi]}
                    {op}
                  </button>
                );
              })}
            </div>
            {quizState.chosen !== null && (
              <>
                <div className="my-3 text-[15.5px] leading-snug font-extrabold text-[#14324a]">
                  {quizState.chosen === currentQuizItem.a
                    ? `✅ ${currentQuizItem.why}`
                    : `💡 Chưa đúng rồi. ${currentQuizItem.why}`}
                </div>
                <button
                  type="button"
                  onClick={handleNextQuiz}
                  className="font-display min-h-[56px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-6 py-3 text-[19px] font-bold text-white shadow-[0_4px_0_#14324a]"
                >
                  {quizState.idx < 2 ? 'Câu tiếp theo ➜' : 'Nhận kết quả 🎉'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Start Overlay (Concise <=60 words + mode toggle) */}
      {screen === 'start' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14324a]/42 p-3.5">
          <div className="max-h-[calc(100dvh-28px)] w-full max-w-[600px] overflow-y-auto rounded-[24px] border-4 border-[#14324a] bg-white p-5 text-center shadow-[0_12px_0_rgba(0,0,0,0.25)] sm:p-6">
            <h1 className="font-display mb-1 text-[clamp(26px,5.2vw,36px)] font-bold text-[#1463a8]">
              Cổng Trường An Toàn
            </h1>
            <p className="my-1.5 text-[15.5px] font-bold text-[#14324a]">
              Qua đường đúng vạch, tránh điểm mù, dừng ô vàng khi còi kêu. Bấm NHÌN: Trái – Phải – Trái.
            </p>
            <div className="my-2 flex flex-wrap justify-center gap-2 text-[14px] font-extrabold text-[#14324a]">
              <span className="rounded-lg border-2 border-[#14324a] bg-[#fff3bf] px-2.5 py-1">🚶 WASD / D-pad</span>
              <span className="rounded-lg border-2 border-[#14324a] bg-[#fff3bf] px-2.5 py-1">👁️ Góc nhìn 1 (V)</span>
              <span className="rounded-lg border-2 border-[#14324a] bg-[#fff3bf] px-2.5 py-1">👀 NHÌN (L)</span>
              <span className="rounded-lg border-2 border-[#14324a] bg-[#fff3bf] px-2.5 py-1">✋ Dừng chờ</span>
            </div>
            <p className="mt-2 font-extrabold">Chọn màn &amp; cấp độ:</p>
            <div className="mt-2 flex flex-col gap-2.5">
              {ALL_LEVEL_IDS.map((lv) => {
                const bgCls =
                  lv === 1
                    ? 'bg-[#bfe8b8]'
                    : lv === 2
                      ? 'bg-[#ffe1a3]'
                      : lv === 3
                        ? 'bg-[#bcd8ff]'
                        : lv === 4
                          ? 'bg-[#ffd8b8]'
                          : 'bg-[#e2dcff]';
                const best = bestScores[lv];
                return (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => void handleSelectLevel(lv)}
                    className={`font-display min-h-[56px] w-full cursor-pointer rounded-2xl border-[3px] border-[#14324a] px-4 py-3 text-left text-[18px] font-bold text-[#14324a] shadow-[0_4px_0_#14324a] active:translate-y-[3px] ${bgCls}`}
                  >
                    {best > 0 && (
                      <span className="float-right rounded-lg border-2 border-[#14324a] bg-white/80 px-2.5 py-0.5 text-[14px]">
                        🏆 Kỷ lục: {best} điểm
                      </span>
                    )}
                    <div>
                      {LEVELS[lv].stageTitle} · {LEVELS[lv].name}
                    </div>
                    {lv === 4 && (
                      <div className="mt-0.5 font-sans text-[13px] font-extrabold text-[#7c3e08]">
                        🏙 Khu đô thị 48×42m mở rộng — nhiều công trình &amp; đại lộ 4 làn
                      </div>
                    )}
                    {lv === 5 && (
                      <div className="mt-0.5 font-sans text-[13px] font-extrabold text-[#3b2e7e]">
                        🚦 Đại lộ giờ cao điểm — xe đông và công trình bận rộn hơn
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 border-t-2 border-dashed border-[#cfd8e3] pt-3">
              <button
                type="button"
                onClick={onOpenKidsMode}
                className="font-display min-h-[50px] w-full cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#fff3bf] px-4 py-2.5 text-[17px] font-bold text-[#14324a] shadow-[0_3px_0_#14324a] hover:bg-[#ffe899]"
              >
                🐣 Bé Vui Học An Toàn Giao Thông (4 màn · 29 câu)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Win Screen */}
      {screen === 'win' && winSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14324a]/42 p-3.5">
          <div className="max-h-[calc(100dvh-28px)] w-full max-w-[640px] overflow-y-auto rounded-[24px] border-4 border-[#14324a] bg-white p-5 text-center shadow-[0_12px_0_rgba(0,0,0,0.25)] sm:p-6">
            <div className="mb-3 rounded-2xl border-[3px] border-dashed border-[#e0a800] bg-[#fffdf2] p-3">
              <h2 className="font-display text-[clamp(22px,5vw,30px)] font-bold text-[#1463a8]">
                🎉 Em đã đến trường an toàn!
              </h2>
              <div
                className="my-1 text-[50px] tracking-widest text-[#f5a300]"
                style={{ textShadow: '0 2px 0 #14324a' }}
              >
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{ animationDelay: `${i * 0.18}s` }}
                    className={`animate-star-pop ${i < winSummary.stars ? '' : 'text-[#d5d5d5] [text-shadow:none]'}`}
                  >
                    ★
                  </span>
                ))}
              </div>
              <p className="text-[15.5px] font-bold">
                {LEVELS[winSummary.level].stageTitle} · Thời gian: {Math.floor(winSummary.time / 60)} phút{' '}
                {Math.floor(winSummary.time % 60) < 10 ? '0' : ''}
                {Math.floor(winSummary.time % 60)} giây · Lỗi: {winSummary.mistakes} · Đố vui:{' '}
                {winSummary.quizScore}/3
              </p>
              <div className="mt-2 rounded-xl border-2 border-dashed border-[#1463a8] bg-[#eef7ff] px-4 py-2.5 text-left text-[14.5px] leading-relaxed font-extrabold">
                <div>👀 Nhìn trái-phải-trái: <b>{winSummary.lookPoints} điểm</b></div>
                <div>🦓 Qua đường đúng vạch: <b>{winSummary.crossPoints} điểm</b></div>
                <div>✋ Chờ xe tải ở ô vàng: <b>{winSummary.waitPoints} điểm</b></div>
                <div>
                  🎓 Đố vui: <b>{winSummary.quizScore * 50} điểm</b> · 🏁 Về đích: <b>300 điểm</b> · ⏱
                  Thưởng nhanh: <b>{winSummary.timeBonus} điểm</b>
                </div>
                <div>
                  ⭐ <b>TỔNG: {winSummary.points} điểm</b>
                  {winSummary.mistakes > 0 ? ` · Trừ lỗi: −${winSummary.mistakes * 50} điểm (đã tính)` : ''}
                </div>
                <div>
                  {winSummary.prevBest > 0
                    ? winSummary.points > winSummary.prevBest
                      ? `🏆 Kỷ lục cũ: ${winSummary.prevBest} điểm — Em vừa phá kỷ lục! 🎉`
                      : `🏆 Kỷ lục cấp này: ${winSummary.prevBest} điểm — Còn thiếu ${winSummary.prevBest - winSummary.points + 1} điểm nữa là phá kỷ lục!`
                    : '🏆 Đây là kỷ lục đầu tiên của cấp này!'}
                </div>
              </div>
            </div>

            <div className="my-2.5 flex flex-wrap justify-center gap-2">
              {[
                { ok: winSummary.looked, label: '👀 Mắt quan sát — đã nhìn trái-phải-trái' },
                { ok: winSummary.waited, label: '✋ Biết chờ xe tải ở ô vàng' },
                { ok: winSummary.quizScore === 3, label: '🎓 Trả lời đúng hết đố vui' },
                { ok: winSummary.mistakes === 0, label: '🌟 Không mắc lỗi nào' },
              ].map((b) => (
                <span
                  key={b.label}
                  className={`rounded-lg border-2 px-3 py-1.5 text-[14px] font-extrabold ${
                    b.ok
                      ? 'border-[#14324a] bg-[#fff3bf] text-[#14324a]'
                      : 'border-[#aaaaaa] bg-[#eeeeee] text-[#777777]'
                  }`}
                >
                  {b.ok ? '🏅 ' : ''}
                  {b.label}
                </span>
              ))}
            </div>

            <div className="my-2.5 space-y-1 text-left text-[15px] leading-relaxed font-bold">
              <p>
                {winSummary.offRoadFault
                  ? '• Lần sau nhớ chỉ qua đường ở vạch kẻ trắng, đừng đi xuống lòng đường nhé.'
                  : '✅ Em đã đi trên vỉa hè và lối đi an toàn, không đi xuống lòng đường.'}
              </p>
              <p>
                {winSummary.looked
                  ? '✅ Em đã nhìn Trái – Phải – Trái trước khi qua đường đúng vạch.'
                  : '• Lần sau nhớ bấm nút NHÌN trái – phải – trái trước khi qua đường nhé.'}
              </p>
              <p>
                {winSummary.waited
                  ? '✅ Khi còi kêu và đèn chớp, em đã dừng chờ xe tải ra khỏi công trình.'
                  : '• Khi nghe còi và thấy đèn chớp ở cổng công trình, hãy dừng ở ô vàng chờ xe tải đi qua.'}
              </p>
              <p>
                {winSummary.blindFault
                  ? '• Lần sau nhớ tránh xa vùng đỏ quanh xe tải — đó là điểm mù, tài xế không nhìn thấy em.'
                  : '✅ Em đã tránh xa vùng điểm mù màu đỏ — nơi tài xế xe tải không nhìn thấy người đi bộ.'}
              </p>
              <p>
                📚 Hãy nhớ 5 quy tắc vàng: vỉa hè · vạch trắng · nhìn 3 phía · tránh điểm mù · nghe còi là dừng chờ.
              </p>
            </div>

            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {winSummary.level < 5 && (
                <button
                  type="button"
                  onClick={() => startLevel((winSummary.level + 1) as LevelId)}
                  className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#1463a8] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
                >
                  {winSummary.level === 3
                    ? 'Sang Màn 2 ➜'
                    : winSummary.level === 4
                      ? 'Sang Màn phụ ➜'
                      : 'Cấp tiếp theo ➜'}
                </button>
              )}
              <button
                type="button"
                onClick={() => startLevel(winSummary.level)}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#2a9d8f] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                ↺ Chơi lại cấp này
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.stopToMenu();
                  setScreen('start');
                }}
                className="font-display min-h-[54px] cursor-pointer rounded-2xl border-[3px] border-[#14324a] bg-[#6c757d] px-5 py-3 text-[18px] font-bold text-white shadow-[0_4px_0_#14324a]"
              >
                Chọn cấp độ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
