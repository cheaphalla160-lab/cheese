import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Volume2 } from 'lucide-react';
import { FOOD_DEFINITIONS, FOOD_MAP } from '../data/foods';
import { FoodCategory, SlicedToken } from '../types/game';
import { audioEngine } from '../utils/audio';
import { FoodArtwork } from './FoodArtwork';

interface SortingStageProps {
  initialTokens: SlicedToken[];
  slicingScore: number;
  onComplete: (sortingScore: number, totalAttempts: number, correctFirstTry: number) => void;
}

interface ReadAloudPrompt {
  category: FoodCategory;
  key: number;
}

export const SortingStage: React.FC<SortingStageProps> = ({
  initialTokens,
  slicingScore,
  onComplete,
}) => {
  // Shuffle tokens slightly so sorting feels engaging
  const [remaining, setRemaining] = useState<SlicedToken[]>(() => {
    const copy = [...initialTokens];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  });

  const [placedByPlate, setPlacedByPlate] = useState<Record<FoodCategory, SlicedToken[]>>({
    cheese: [],
    soup: [],
    pasta: [],
    vegetables: [],
    sandwich: [],
  });

  const [selectedUid, setSelectedUid] = useState<string | null>(() =>
    initialTokens.length > 0 ? initialTokens[0].uid : null
  );
  const [sortingScore, setSortingScore] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [firstTryCount, setFirstTryCount] = useState(0);

  const [readPrompt, setReadPrompt] = useState<ReadAloudPrompt | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string>(
    'Drag a sliced food to its plate, or tap a plate to sort and read aloud!'
  );
  const [wobblePlate, setWobblePlate] = useState<FoodCategory | null>(null);
  const [popPlate, setPopPlate] = useState<FoodCategory | null>(null);

  // Pointer drag state
  const [draggingToken, setDraggingToken] = useState<SlicedToken | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredPlate, setHoveredPlate] = useState<FoodCategory | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; uid: string } | null>(null);
  const isDraggingActiveRef = useRef(false);
  const plateRefs = useRef<Partial<Record<FoodCategory, HTMLDivElement | null>>>({});

  // Keep selectedUid valid whenever remaining updates
  useEffect(() => {
    if (remaining.length > 0 && !remaining.some((t) => t.uid === selectedUid)) {
      setSelectedUid(remaining[0].uid);
    }
  }, [remaining, selectedUid]);

  // Expected count per plate based on what was actually sliced
  const expectedPerPlate = initialTokens.reduce<Record<FoodCategory, number>>(
    (acc, t) => {
      acc[t.category] += 1;
      return acc;
    },
    { cheese: 0, soup: 0, pasta: 0, vegetables: 0, sandwich: 0 }
  );

  const attemptPlace = useCallback(
    (token: SlicedToken, targetPlate: FoodCategory) => {
      audioEngine.unlock();
      const nextAttempts = totalAttempts + 1;
      setTotalAttempts(nextAttempts);

      if (token.category === targetPlate) {
        // Correct placement!
        const def = FOOD_MAP[targetPlate];
        const pts = token.failedAttempts === 0 ? 20 : 10;
        const nextSortingScore = sortingScore + pts;
        const nextFirstTry = firstTryCount + (token.failedAttempts === 0 ? 1 : 0);

        setSortingScore(nextSortingScore);
        setFirstTryCount(nextFirstTry);

        setPlacedByPlate((prev) => ({
          ...prev,
          [targetPlate]: [...prev[targetPlate], token],
        }));

        const nextRemaining = remaining.filter((t) => t.uid !== token.uid);
        setRemaining(nextRemaining);

        setPopPlate(targetPlate);
        window.setTimeout(() => setPopPlate(null), 340);

        // Audio + Read-Aloud Prompt ("每一次放要跟着读")
        audioEngine.playCorrectSound();
        window.setTimeout(() => {
          audioEngine.speakWord(def.word);
        }, 120);

        setReadPrompt({ category: targetPlate, key: Date.now() });
        setFeedbackMessage(`Great! Say it aloud: "${def.word}" (${def.zhHint})`);

        if (nextRemaining.length === 0) {
          window.setTimeout(() => {
            audioEngine.playFanfareSound();
            onComplete(nextSortingScore, nextAttempts, nextFirstTry);
          }, 1350);
        }
      } else {
        // Gentle mismatch feedback
        const actualDef = FOOD_MAP[token.category];
        const targetDef = FOOD_MAP[targetPlate];
        audioEngine.playWrongSound();
        setSortingScore((prev) => Math.max(0, prev - 5));

        setRemaining((prev) =>
          prev.map((t) =>
            t.uid === token.uid ? { ...t, failedAttempts: t.failedAttempts + 1 } : t
          )
        );

        setWobblePlate(targetPlate);
        window.setTimeout(() => setWobblePlate(null), 440);

        setFeedbackMessage(
          `Not "${targetDef.word}" — look closely at the picture and try another plate!`
        );
        // Subtle audio cue only if they've missed twice on the same item
        if (token.failedAttempts >= 1) {
          setFeedbackMessage(
            `Hint: That food is "${actualDef.word}"! Find the "${actualDef.word}" plate.`
          );
        }
      }
    },
    [firstTryCount, onComplete, remaining, sortingScore, totalAttempts]
  );

  const detectPlateUnderPoint = (clientX: number, clientY: number): FoodCategory | null => {
    for (const def of FOOD_DEFINITIONS) {
      const el = plateRefs.current[def.id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        return def.id;
      }
    }
    return null;
  };

  // Global pointer listeners during drag
  useEffect(() => {
    if (!dragStartRef.current && !draggingToken) return;

    const handleMove = (e: PointerEvent) => {
      if (!dragStartRef.current) return;
      const dist = Math.hypot(
        e.clientX - dragStartRef.current.x,
        e.clientY - dragStartRef.current.y
      );
      if (dist > 6 && !isDraggingActiveRef.current) {
        const found = remaining.find((t) => t.uid === dragStartRef.current?.uid);
        if (found) {
          isDraggingActiveRef.current = true;
          setDraggingToken(found);
          setSelectedUid(found.uid);
        }
      }
      if (isDraggingActiveRef.current) {
        setDragPos({ x: e.clientX, y: e.clientY });
        setHoveredPlate(detectPlateUnderPoint(e.clientX, e.clientY));
      }
    };

    const handleUp = (e: PointerEvent) => {
      if (isDraggingActiveRef.current && draggingToken) {
        const dropPlate = detectPlateUnderPoint(e.clientX, e.clientY);
        if (dropPlate) {
          attemptPlace(draggingToken, dropPlate);
        }
      }
      dragStartRef.current = null;
      isDraggingActiveRef.current = false;
      setDraggingToken(null);
      setHoveredPlate(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [attemptPlace, draggingToken, remaining]);

  const handleTokenPointerDown = (e: React.PointerEvent, token: SlicedToken) => {
    audioEngine.unlock();
    setSelectedUid(token.uid);
    dragStartRef.current = { x: e.clientX, y: e.clientY, uid: token.uid };
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handlePlateClick = (plateId: FoodCategory) => {
    if (remaining.length === 0) return;
    const token = remaining.find((t) => t.uid === selectedUid) || remaining[0];
    if (token) {
      attemptPlace(token, plateId);
    }
  };

  const totalInitial = initialTokens.length;
  const totalPlaced = totalInitial - remaining.length;
  const activeReadDef = readPrompt ? FOOD_MAP[readPrompt.category] : null;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-5">
      {/* Top Progress & Read-Aloud Banner */}
      <div className="bg-white border border-stone-200 rounded-2xl px-5 py-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-xs font-medium text-stone-500">Sorted onto Plates</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {totalPlaced} / {totalInitial}
            </div>
          </div>
          <div className="h-9 w-px bg-stone-200" />
          <div>
            <div className="text-xs font-medium text-stone-500">Total Score</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {slicingScore + sortingScore}
            </div>
          </div>
        </div>

        {/* Read Aloud Spotlight ("每一次放要跟着读") */}
        {activeReadDef ? (
          <div
            key={readPrompt?.key}
            className="flex items-center justify-between gap-4 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 flex-1 max-w-xl"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-end gap-1 h-5 shrink-0" aria-hidden="true">
                <span className="w-1 h-4 bg-amber-600 rounded-full animate-sound-bar" />
                <span
                  className="w-1 h-5 bg-amber-600 rounded-full animate-sound-bar"
                  style={{ animationDelay: '0.15s' }}
                />
                <span
                  className="w-1 h-3 bg-amber-600 rounded-full animate-sound-bar"
                  style={{ animationDelay: '0.3s' }}
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-amber-800">
                  Read Aloud Together · 请大声跟读
                </div>
                <div className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 truncate">
                  “{activeReadDef.word}”
                  <span className="ml-2 text-sm font-sans font-medium text-stone-600">
                    ({activeReadDef.syllables})
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => audioEngine.speakWord(activeReadDef.word)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              Say Again
            </button>
          </div>
        ) : (
          <div className="text-sm font-medium text-stone-600 bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5">
            {feedbackMessage}
          </div>
        )}
      </div>

      {/* 5 Distinct Ceramic Plates */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {FOOD_DEFINITIONS.map((def) => {
          const itemsOnPlate = placedByPlate[def.id];
          const targetCount = expectedPerPlate[def.id];
          const isComplete = targetCount > 0 && itemsOnPlate.length >= targetCount;
          const isHovered = hoveredPlate === def.id;
          const isWobbling = wobblePlate === def.id;
          const isPopping = popPlate === def.id;

          return (
            <div
              key={def.id}
              ref={(el) => {
                plateRefs.current[def.id] = el;
              }}
              onClick={() => handlePlateClick(def.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handlePlateClick(def.id);
                }
              }}
              aria-label={`Place food on ${def.word} plate`}
              className={`relative rounded-3xl bg-white border-2 p-4 flex flex-col items-center text-center transition-transform duration-150 cursor-pointer select-none shadow-sm ${
                def.plateRimClass
              } ${isHovered ? 'scale-[1.04] ring-4 ring-amber-300 shadow-md' : 'hover:shadow-md'} ${
                isWobbling ? 'animate-gentle-wobble' : ''
              } ${isPopping ? 'animate-plate-pop' : ''}`}
            >
              {/* Top row: count + speaker */}
              <div className="w-full flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-bold tabular-nums text-stone-500">
                  {itemsOnPlate.length} / {targetCount}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    audioEngine.unlock();
                    audioEngine.speakWord(def.word);
                    setReadPrompt({ category: def.id, key: Date.now() });
                  }}
                  aria-label={`Listen to ${def.word}`}
                  className="w-8 h-8 rounded-full bg-stone-100 hover:bg-amber-100 text-stone-700 hover:text-amber-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {/* Ceramic Plate Well */}
              <div
                className={`w-32 h-32 sm:w-36 sm:h-36 rounded-full border-4 border-dashed ${
                  isComplete ? 'border-emerald-400 bg-emerald-50/60' : `${def.plateRimClass} ${def.plateSurfaceClass}`
                } flex items-center justify-center p-2 relative shadow-inner mb-3`}
              >
                {itemsOnPlate.length === 0 ? (
                  <span className="text-xs font-medium text-stone-400 px-3">
                    Drop {def.word} here
                  </span>
                ) : (
                  <div className="flex items-center justify-center -space-x-4">
                    {itemsOnPlate.map((tok, i) => (
                      <div
                        key={tok.uid}
                        style={{ zIndex: i + 1 }}
                        className="w-16 h-16 rounded-full bg-white border-2 border-stone-200 shadow-sm p-1"
                      >
                        <FoodArtwork category={tok.category} className="w-full h-full rounded-full" />
                      </div>
                    ))}
                  </div>
                )}

                {isComplete && (
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow">
                    <Check className="w-4 h-4" />
                  </div>
                )}
              </div>

              {/* Big Clear English Word Label */}
              <div className={`font-display text-xl font-extrabold tracking-tight ${def.textAccentClass}`}>
                {def.word}
              </div>
              <div className="text-xs text-stone-500 mt-0.5">
                {def.syllables} · {def.zhHint}
              </div>
            </div>
          );
        })}
      </div>

      {/* Wooden Cutting Board Tray of Sliced Foods */}
      <div className="rounded-3xl bg-[#F3E5CE] border-2 border-[#DFC49C] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-amber-950">
              Your Sliced Foods · 切好的食物 ({remaining.length} left)
            </h3>
            <p className="text-xs text-amber-900/75">
              Drag any food onto its matching plate above, or tap a food and tap its plate!
            </p>
          </div>
          {remaining.length > 0 && selectedUid && (
            <div className="text-xs font-semibold text-amber-950 bg-white/80 border border-amber-300 rounded-xl px-3 py-1.5">
              Selected food ready — tap its plate above!
            </div>
          )}
        </div>

        {remaining.length === 0 ? (
          <div className="py-6 text-center font-display text-xl font-bold text-emerald-800">
            All foods sorted onto the 5 plates! Great job reading aloud!
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3.5">
            {remaining.map((token) => {
              const isSelected = token.uid === selectedUid;
              const isBeingDragged = draggingToken?.uid === token.uid;
              return (
                <button
                  key={token.uid}
                  type="button"
                  onPointerDown={(e) => handleTokenPointerDown(e, token)}
                  style={{ opacity: isBeingDragged ? 0.35 : 1 }}
                  className={`group relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white p-2.5 shadow-md transition-transform duration-150 touch-none select-none cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'ring-4 ring-amber-500 scale-105'
                      : 'border-2 border-amber-200 hover:scale-105'
                  }`}
                >
                  <FoodArtwork category={token.category} className="w-full h-full rounded-full" />
                  {/* Subtle cut line indicator */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 top-1/2 h-0.5 -rotate-12 bg-amber-300/60 pointer-events-none"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Drag Follower */}
      {draggingToken && (
        <div
          style={{
            left: `${dragPos.x - 52}px`,
            top: `${dragPos.y - 52}px`,
          }}
          className="fixed z-50 w-[104px] h-[104px] rounded-full bg-white border-4 border-amber-500 shadow-2xl p-2 pointer-events-none scale-110"
        >
          <FoodArtwork category={draggingToken.category} className="w-full h-full rounded-full" />
        </div>
      )}
    </div>
  );
};
