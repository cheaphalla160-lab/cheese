import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Scissors, Timer } from 'lucide-react';
import {
  FOOD_DEFINITIONS,
  FOOD_MAP,
  ITEMS_PER_CATEGORY,
  KITCHEN_BACKDROP_IMAGE,
  SLICING_DURATION_SECONDS,
  TOTAL_SLICING_ITEMS,
} from '../data/foods';
import { FoodCategory, SlicedToken } from '../types/game';
import { audioEngine } from '../utils/audio';
import { FoodArtwork } from './FoodArtwork';

interface FlyingFood {
  uid: string;
  category: FoodCategory;
  x: number; // px relative to arena
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  radius: number;
}

interface SlicedHalfParticle {
  id: string;
  category: FoodCategory;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  half: 'left' | 'right';
  opacity: number;
}

interface FloatingLabel {
  id: string;
  x: number;
  y: number;
  word: string;
  points: number;
  color: string;
}

interface TrailPoint {
  x: number;
  y: number;
  bornAt: number;
}

interface SlicingStageProps {
  onComplete: (slicedTokens: SlicedToken[], slicingScore: number, timeRemaining: number) => void;
}

function buildShuffledDeck(): FoodCategory[] {
  const deck: FoodCategory[] = [];
  for (const def of FOOD_DEFINITIONS) {
    for (let i = 0; i < ITEMS_PER_CATEGORY; i++) {
      deck.push(def.id);
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function segmentIntersectsCircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  r: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(cx - x1, cy - y1) <= r;
  }
  let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;
  return Math.hypot(cx - closestX, cy - closestY) <= r;
}

export const SlicingStage: React.FC<SlicingStageProps> = ({ onComplete }) => {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [timeLeft, setTimeLeft] = useState<number>(SLICING_DURATION_SECONDS);
  const [isPaused, setIsPaused] = useState(false);
  const [slicedTokens, setSlicedTokens] = useState<SlicedToken[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);

  const [flyingFoods, setFlyingFoods] = useState<FlyingFood[]>([]);
  const [halves, setHalves] = useState<SlicedHalfParticle[]>([]);
  const [labels, setLabels] = useState<FloatingLabel[]>([]);

  // Mutable simulation refs for 60fps loop without stale closures
  const queueRef = useRef<FoodCategory[]>(buildShuffledDeck());
  const activeFoodsRef = useRef<FlyingFood[]>([]);
  const halvesRef = useRef<SlicedHalfParticle[]>([]);
  const slicedRef = useRef<SlicedToken[]>([]);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const lastSliceTimeRef = useRef(0);
  const timeLeftRef = useRef(SLICING_DURATION_SECONDS);
  const pausedRef = useRef(false);
  const completedRef = useRef(false);

  const pointerDownRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const trailRef = useRef<TrailPoint[]>([]);
  const lastSpawnAtRef = useRef(0);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  const finishStage = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    const bonus = slicedRef.current.length === TOTAL_SLICING_ITEMS ? timeLeftRef.current * 4 : 0;
    onComplete(slicedRef.current, scoreRef.current + bonus, timeLeftRef.current);
  }, [onComplete]);

  // Countdown timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (pausedRef.current || completedRef.current) return;
      timeLeftRef.current = Math.max(0, timeLeftRef.current - 1);
      setTimeLeft(timeLeftRef.current);

      if (timeLeftRef.current > 0 && timeLeftRef.current <= 5) {
        audioEngine.playTickSound();
      }
      if (timeLeftRef.current <= 0) {
        finishStage();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [finishStage]);

  // Spawn helper
  const spawnNextFood = useCallback((arenaWidth: number, arenaHeight: number) => {
    if (queueRef.current.length === 0) return;
    if (activeFoodsRef.current.length >= 4) return;

    const category = queueRef.current.shift()!;
    const radius = arenaWidth < 640 ? 48 : 58;
    const margin = radius + 28;
    const x = margin + Math.random() * Math.max(80, arenaWidth - margin * 2);

    // Gentle upward arc tuned to reach upper-mid arena comfortably
    const centerBias = (arenaWidth / 2 - x) * 0.35;
    const vx = centerBias + (Math.random() - 0.5) * 90;
    const targetPeakY = arenaHeight * (0.16 + Math.random() * 0.22);
    const gravity = 460;
    const riseDist = arenaHeight + radius - targetPeakY;
    const vy = -Math.sqrt(2 * gravity * riseDist);

    const item: FlyingFood = {
      uid: `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      category,
      x,
      y: arenaHeight + radius - 6,
      vx,
      vy,
      rotation: (Math.random() - 0.5) * 18,
      vRot: (Math.random() - 0.5) * 65,
      radius,
    };
    activeFoodsRef.current.push(item);
  }, []);

  // Slice a specific food item
  const sliceFoodById = useCallback(
    (uid: string) => {
      if (pausedRef.current || completedRef.current) return;
      const idx = activeFoodsRef.current.findIndex((f) => f.uid === uid);
      if (idx === -1) return;

      const food = activeFoodsRef.current[idx];
      activeFoodsRef.current.splice(idx, 1);

      const now = performance.now();
      if (now - lastSliceTimeRef.current < 1300) {
        comboRef.current += 1;
      } else {
        comboRef.current = 1;
      }
      lastSliceTimeRef.current = now;
      setCombo(comboRef.current);

      const earned = 10 + Math.min(comboRef.current - 1, 3) * 5;
      scoreRef.current += earned;
      setScore(scoreRef.current);

      const token: SlicedToken = {
        uid: food.uid,
        category: food.category,
        slicedAt: Date.now(),
        failedAttempts: 0,
      };
      slicedRef.current = [...slicedRef.current, token];
      setSlicedTokens(slicedRef.current);

      audioEngine.playSliceSound();

      // Create two flying halves
      const leftHalf: SlicedHalfParticle = {
        id: `${food.uid}-L`,
        category: food.category,
        x: food.x - 8,
        y: food.y,
        vx: -135 + food.vx * 0.3,
        vy: Math.min(food.vy * 0.4, -120),
        rotation: food.rotation - 10,
        vRot: -150,
        half: 'left',
        opacity: 1,
      };
      const rightHalf: SlicedHalfParticle = {
        id: `${food.uid}-R`,
        category: food.category,
        x: food.x + 8,
        y: food.y,
        vx: 135 + food.vx * 0.3,
        vy: Math.min(food.vy * 0.4, -120),
        rotation: food.rotation + 10,
        vRot: 150,
        half: 'right',
        opacity: 1,
      };
      halvesRef.current.push(leftHalf, rightHalf);

      const def = FOOD_MAP[food.category];
      const labelId = `${food.uid}-lbl`;
      setLabels((prev) => [
        ...prev.slice(-6),
        {
          id: labelId,
          x: food.x,
          y: food.y - 16,
          word: def.word,
          points: earned,
          color: def.accentHex,
        },
      ]);
      window.setTimeout(() => {
        setLabels((prev) => prev.filter((l) => l.id !== labelId));
      }, 900);

      if (slicedRef.current.length >= TOTAL_SLICING_ITEMS) {
        window.setTimeout(() => {
          finishStage();
        }, 550);
      }
    },
    [finishStage]
  );

  // Main 60fps physics & trail render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const arena = arenaRef.current;
      const canvas = trailCanvasRef.current;

      if (arena && canvas) {
        const rect = arena.getBoundingClientRect();
        if (canvas.width !== Math.floor(rect.width) || canvas.height !== Math.floor(rect.height)) {
          canvas.width = Math.floor(rect.width);
          canvas.height = Math.floor(rect.height);
        }

        if (!pausedRef.current && !completedRef.current) {
          // Steady spawn cadence (~1.75s, faster if queue still full & < 2 active)
          const spawnInterval = activeFoodsRef.current.length === 0 ? 550 : 1650;
          if (
            now - lastSpawnAtRef.current > spawnInterval &&
            queueRef.current.length > 0 &&
            slicedRef.current.length < TOTAL_SLICING_ITEMS
          ) {
            spawnNextFood(rect.width, rect.height);
            // Occasionally launch a friendly pair when time is ticking down
            if (timeLeftRef.current < 32 && queueRef.current.length > 1 && Math.random() < 0.45) {
              spawnNextFood(rect.width, rect.height);
            }
            lastSpawnAtRef.current = now;
          }

          const gravity = 460;
          const nextActive: FlyingFood[] = [];
          for (const f of activeFoodsRef.current) {
            const nx = f.x + f.vx * dt;
            const ny = f.y + f.vy * dt;
            const nvy = f.vy + gravity * dt;
            let nvx = f.vx;

            // Gentle wall bounce
            if (nx < f.radius + 8 && nvx < 0) nvx = -nvx * 0.7;
            if (nx > rect.width - f.radius - 8 && nvx > 0) nvx = -nvx * 0.7;

            if (ny > rect.height + f.radius + 30 && nvy > 0) {
              // Missed item: gently return to back of queue so student can still reach 15
              if (slicedRef.current.length + queueRef.current.length + nextActive.length < TOTAL_SLICING_ITEMS) {
                queueRef.current.push(f.category);
              }
            } else {
              nextActive.push({
                ...f,
                x: nx,
                y: ny,
                vx: nvx,
                vy: nvy,
                rotation: f.rotation + f.vRot * dt,
              });
            }
          }
          activeFoodsRef.current = nextActive;
          setFlyingFoods([...nextActive]);

          // Update sliced half particles
          const nextHalves: SlicedHalfParticle[] = [];
          for (const h of halvesRef.current) {
            const ny = h.y + h.vy * dt;
            const nvy = h.vy + 760 * dt;
            const nOpacity = h.opacity - dt * 1.45;
            if (nOpacity > 0 && ny < rect.height + 80) {
              nextHalves.push({
                ...h,
                x: h.x + h.vx * dt,
                y: ny,
                vy: nvy,
                rotation: h.rotation + h.vRot * dt,
                opacity: nOpacity,
              });
            }
          }
          halvesRef.current = nextHalves;
          setHalves([...nextHalves]);
        }

        // Draw crisp knife slash trail on canvas
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const cutoff = now - 160;
          trailRef.current = trailRef.current.filter((pt) => pt.bornAt > cutoff);

          if (trailRef.current.length > 1) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let i = 1; i < trailRef.current.length; i++) {
              const p0 = trailRef.current[i - 1];
              const p1 = trailRef.current[i];
              const ageRatio = (p1.bornAt - cutoff) / 160;
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.strokeStyle = `rgba(245, 158, 11, ${Math.min(0.85, ageRatio * 0.9)})`;
              ctx.lineWidth = Math.max(3, ageRatio * 14);
              ctx.stroke();

              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(0.95, ageRatio)})`;
              ctx.lineWidth = Math.max(1.5, ageRatio * 6);
              ctx.stroke();
            }
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [spawnNextFood]);

  const getArenaCoords = (clientX: number, clientY: number) => {
    const arena = arenaRef.current;
    if (!arena) return null;
    const rect = arena.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    audioEngine.unlock();
    pointerDownRef.current = true;
    const pt = getArenaCoords(e.clientX, e.clientY);
    if (!pt) return;
    lastPointerRef.current = pt;
    trailRef.current.push({ x: pt.x, y: pt.y, bornAt: performance.now() });

    // Also allow instant tap-to-slice for young learners
    const hit = activeFoodsRef.current.find(
      (f) => Math.hypot(f.x - pt.x, f.y - pt.y) <= f.radius + 10
    );
    if (hit) {
      sliceFoodById(hit.uid);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current) return;
    const pt = getArenaCoords(e.clientX, e.clientY);
    if (!pt) return;

    const prev = lastPointerRef.current ?? pt;
    trailRef.current.push({ x: pt.x, y: pt.y, bornAt: performance.now() });

    // Check intersection along swipe segment
    const hits = activeFoodsRef.current.filter((f) =>
      segmentIntersectsCircle(prev.x, prev.y, pt.x, pt.y, f.x, f.y, f.radius + 8)
    );
    for (const h of hits) {
      sliceFoodById(h.uid);
    }
    lastPointerRef.current = pt;
  };

  const handlePointerUp = () => {
    pointerDownRef.current = false;
    lastPointerRef.current = null;
  };

  // Count sliced items per category
  const categoryCounts = slicedTokens.reduce<Record<FoodCategory, number>>(
    (acc, t) => {
      acc[t.category] += 1;
      return acc;
    },
    { cheese: 0, soup: 0, pasta: 0, vegetables: 0, sandwich: 0 }
  );

  return (
    <div className="w-full max-w-6xl mx-auto">
      {/* Tidy Game HUD Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-stone-200 rounded-2xl px-5 py-3.5 mb-4 shadow-sm">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                timeLeft <= 10
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-stone-500">Time Left</div>
              <div
                className={`text-xl font-bold font-mono tabular-nums leading-tight ${
                  timeLeft <= 10 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {timeLeft}s
              </div>
            </div>
          </div>

          <div className="h-8 w-px bg-stone-200 hidden sm:block" />

          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-stone-500">Sliced Foods</div>
              <div className="text-xl font-bold font-mono tabular-nums leading-tight text-slate-900">
                {slicedTokens.length} / {TOTAL_SLICING_ITEMS}
              </div>
            </div>
          </div>

          <div className="h-8 w-px bg-stone-200 hidden sm:block" />

          <div>
            <div className="text-xs font-medium text-stone-500">Score</div>
            <div className="text-xl font-bold font-mono tabular-nums leading-tight text-slate-900">
              {score}
              {combo >= 2 && (
                <span className="ml-2 text-sm font-sans font-semibold text-amber-600">
                  ×{combo} Combo
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Category mini progress summary (unboxed text, zero-pill) */}
        <div className="hidden lg:flex items-center gap-3 text-xs font-medium text-stone-600">
          {FOOD_DEFINITIONS.map((def, idx) => (
            <React.Fragment key={def.id}>
              {idx > 0 && <span aria-hidden="true" className="text-stone-300">·</span>}
              <span className="tabular-nums">
                {def.word}{' '}
                <strong className={categoryCounts[def.id] >= 3 ? 'text-emerald-700' : 'text-slate-900'}>
                  {categoryCounts[def.id]}/3
                </strong>
              </span>
            </React.Fragment>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-sm font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </div>

      {/* Main Kitchen Slicing Arena */}
      <div
        ref={arenaRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full h-[500px] sm:h-[560px] rounded-3xl overflow-hidden border-2 border-stone-200 shadow-md select-none touch-none cursor-crosshair bg-[#FDF6E9]"
      >
        {/* Storybook Kitchen Backdrop */}
        <img
          src={KITCHEN_BACKDROP_IMAGE}
          alt="Warm sunny kitchen"
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-amber-950/15 pointer-events-none" />

        {/* Helper Banner inside top of arena */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
          <div className="bg-white/90 backdrop-blur-sm border border-stone-200/80 rounded-xl px-4 py-1.5 text-sm font-semibold text-slate-800 shadow-sm whitespace-nowrap">
            Swipe or Tap to Slice 15 Foods · 划动或点击切开食物
          </div>
        </div>

        {/* Flying Food Items */}
        {flyingFoods.map((food) => {
          const def = FOOD_MAP[food.category];
          const diameter = food.radius * 2;
          return (
            <div
              key={food.uid}
              style={{
                width: `${diameter}px`,
                height: `${diameter}px`,
                transform: `translate3d(${food.x - food.radius}px, ${food.y - food.radius}px, 0) rotate(${food.rotation}deg)`,
                borderColor: def.accentHex,
              }}
              className="absolute top-0 left-0 rounded-full bg-white border-4 shadow-lg flex items-center justify-center p-2 pointer-events-none will-change-transform"
            >
              <FoodArtwork category={food.category} className="w-full h-full rounded-full" />
            </div>
          );
        })}

        {/* Sliced Splitting Halves */}
        {halves.map((h) => {
          const size = 96;
          return (
            <div
              key={h.id}
              style={{
                width: `${size}px`,
                height: `${size}px`,
                opacity: h.opacity,
                transform: `translate3d(${h.x - size / 2}px, ${h.y - size / 2}px, 0) rotate(${h.rotation}deg)`,
              }}
              className="absolute top-0 left-0 rounded-full bg-white/95 border-2 border-amber-300 shadow-md p-1.5 pointer-events-none will-change-transform"
            >
              <FoodArtwork category={h.category} half={h.half} className="w-full h-full rounded-full" />
            </div>
          );
        })}

        {/* Floating Slice Word + Points Callouts */}
        {labels.map((lbl) => (
          <div
            key={lbl.id}
            style={{
              left: `${lbl.x}px`,
              top: `${lbl.y}px`,
              color: lbl.color,
            }}
            className="absolute z-20 pointer-events-none animate-float-up text-center"
          >
            <div className="bg-white/95 border border-stone-200 rounded-xl px-3 py-1 shadow-md whitespace-nowrap">
              <span className="font-display font-bold text-lg">{lbl.word}</span>
              <span className="ml-1.5 font-mono text-sm font-bold text-emerald-600">
                +{lbl.points}
              </span>
            </div>
          </div>
        ))}

        {/* Swipe Ribbon Canvas */}
        <canvas
          ref={trailCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
        />

        {/* Pause Overlay */}
        {isPaused && (
          <div className="absolute inset-0 z-30 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-6">
            <div className="bg-white rounded-2xl border border-stone-200 p-8 max-w-sm w-full text-center shadow-xl">
              <h3 className="font-display text-2xl font-bold text-slate-900 mb-2">Game Paused</h3>
              <p className="text-sm text-stone-600 mb-6">
                Take a breath, then tap Resume to keep slicing!
              </p>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="w-full py-3 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-base transition-colors cursor-pointer"
              >
                Resume Slicing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
