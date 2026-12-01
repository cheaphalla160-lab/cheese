import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Music, Play, Scissors, Sparkles, UtensilsCrossed, Volume2, VolumeX } from 'lucide-react';
import { FoodArtwork } from './components/FoodArtwork';
import { LeaderboardView } from './components/LeaderboardView';
import { SlicingStage } from './components/SlicingStage';
import { SortingStage } from './components/SortingStage';
import { SummaryScreen } from './components/SummaryScreen';
import { WordCardsView } from './components/WordCardsView';
import { FOOD_DEFINITIONS, KITCHEN_BACKDROP_IMAGE, TOTAL_SLICING_ITEMS } from './data/foods';
import { AppView, GamePhase, LeaderboardEntry, SlicedToken } from './types/game';
import { audioEngine } from './utils/audio';
import {
  getLeaderboard,
  resetLeaderboardToEmpty,
  restoreSampleLeaderboard,
  saveLeaderboardEntry,
} from './utils/leaderboard';

export default function App() {
  const [view, setView] = useState<AppView>('PLAY');
  const [phase, setPhase] = useState<GamePhase>('READY');
  const [musicOn, setMusicOn] = useState(true);
  const [studentName, setStudentName] = useState('');

  // Active round state
  const [roundKey, setRoundKey] = useState(1);
  const [slicedTokens, setSlicedTokens] = useState<SlicedToken[]>([]);
  const [slicingScore, setSlicingScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [sortingScore, setSortingScore] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [stars, setStars] = useState(3);
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => getLeaderboard());

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    audioEngine.unlock();
    audioEngine.setMusicEnabled(next);
  };

  const startNewRound = useCallback(() => {
    audioEngine.unlock();
    if (musicOn) {
      audioEngine.startMusic();
    }
    setView('PLAY');
    setSlicedTokens([]);
    setSlicingScore(0);
    setTimeRemaining(60);
    setSortingScore(0);
    setAccuracy(100);
    setStars(3);
    setSavedEntryId(null);
    setRoundKey((k) => k + 1);
    setPhase('SLICING');
  }, [musicOn]);

  const handleSlicingComplete = useCallback(
    (tokens: SlicedToken[], scoreFromSlice: number, remainingSec: number) => {
      setSlicedTokens(tokens);
      setSlicingScore(scoreFromSlice);
      setTimeRemaining(remainingSec);
      setPhase('PHASE_TRANSITION');
    },
    []
  );

  // Auto-advance transition banner if at least 1 item was sliced
  useEffect(() => {
    if (phase !== 'PHASE_TRANSITION' || slicedTokens.length === 0) return;
    const t = window.setTimeout(() => {
      setPhase('SORTING');
    }, 1700);
    return () => clearTimeout(t);
  }, [phase, slicedTokens.length]);

  const handleSortingComplete = useCallback(
    (scoreFromSort: number, totalAttempts: number, correctFirstTry: number) => {
      setSortingScore(scoreFromSort);
      const calcAccuracy =
        totalAttempts > 0 ? Math.round((correctFirstTry / totalAttempts) * 100) : 100;
      setAccuracy(calcAccuracy);

      const calcStars =
        slicedTokens.length >= 14 && calcAccuracy >= 85
          ? 3
          : slicedTokens.length >= 10 && calcAccuracy >= 65
            ? 2
            : 1;
      setStars(calcStars);
      setPhase('SUMMARY');
    },
    [slicedTokens.length]
  );

  const handleSaveScore = (finalName: string) => {
    const entry: LeaderboardEntry = {
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: finalName,
      score: slicingScore + sortingScore,
      slicedCount: slicedTokens.length,
      accuracy,
      stars,
      timeRemaining,
      createdAt: new Date().toISOString(),
    };
    const updated = saveLeaderboardEntry(entry);
    setLeaderboard(updated);
    setSavedEntryId(entry.id);
    setStudentName(finalName);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-slate-900">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FFFDF7]/95 backdrop-blur-sm border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('PLAY');
              if (phase === 'SUMMARY') setPhase('READY');
            }}
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Yummy Word Chef
          </button>

          {/* Zone 2: Clean Text Nav Links */}
          <nav className="flex items-center gap-6 sm:gap-8 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setView('PLAY')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                view === 'PLAY'
                  ? 'border-amber-500 text-slate-900'
                  : 'border-transparent text-stone-500 hover:text-slate-900'
              }`}
            >
              Play Game
            </button>
            <button
              type="button"
              onClick={() => setView('WORDS')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                view === 'WORDS'
                  ? 'border-amber-500 text-slate-900'
                  : 'border-transparent text-stone-500 hover:text-slate-900'
              }`}
            >
              Word Cards
            </button>
            <button
              type="button"
              onClick={() => setView('LEADERBOARD')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                view === 'LEADERBOARD'
                  ? 'border-amber-500 text-slate-900'
                  : 'border-transparent text-stone-500 hover:text-slate-900'
              }`}
            >
              Leaderboard
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (Music Toggle) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={toggleMusic}
              aria-label={musicOn ? 'Mute background music' : 'Play background music'}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                musicOn
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-stone-200 hover:bg-stone-300 text-stone-700'
              }`}
            >
              {musicOn ? <Music className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline">{musicOn ? 'Music On' : 'Music Off'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8">
        {view === 'WORDS' && <WordCardsView onStartGame={startNewRound} />}

        {view === 'LEADERBOARD' && (
          <LeaderboardView
            entries={leaderboard}
            highlightEntryId={savedEntryId}
            onClear={() => setLeaderboard(resetLeaderboardToEmpty())}
            onRestoreSample={() => setLeaderboard(restoreSampleLeaderboard())}
            onPlayNow={startNewRound}
          />
        )}

        {view === 'PLAY' && phase === 'READY' && (
          <div className="w-full max-w-6xl mx-auto space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              {/* Left Hero Control Panel */}
              <div className="lg:col-span-6 bg-white border border-stone-200 rounded-3xl p-7 sm:p-9 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold text-amber-700 mb-3">
                    Primary English · 5 Food Words · 1-Minute Challenge
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight text-balance">
                    Slice 15 Yummy Foods, Sort &amp; Read Aloud!
                  </h1>
                  <p className="text-stone-600 mt-3 leading-relaxed">
                    Help students master <strong className="text-slate-900">cheese</strong>,{' '}
                    <strong className="text-slate-900">soup</strong>,{' '}
                    <strong className="text-slate-900">pasta</strong>,{' '}
                    <strong className="text-slate-900">vegetables</strong>, and{' '}
                    <strong className="text-slate-900">sandwich</strong> through fast slicing, plate sorting, and cheerful read-aloud practice.
                  </p>

                  {/* Clear 2-Step Gameplay Guide */}
                  <div className="mt-6 space-y-3 border-t border-stone-100 pt-5">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Scissors className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-slate-900">
                          Step 1 · Slice 15 Foods in 60s
                        </div>
                        <div className="text-xs text-stone-500 mt-0.5">
                          3 cheese · 3 soup · 3 pasta · 3 vegetables · 3 sandwich
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                        <UtensilsCrossed className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-slate-900">
                          Step 2 · Sort onto 5 Plates &amp; Read Aloud
                        </div>
                        <div className="text-xs text-stone-500 mt-0.5">
                          每一次放入盘子，跟着发音大声读出食物单词！
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-7 pt-5 border-t border-stone-100 space-y-3">
                  <div>
                    <label
                      htmlFor="chef-name"
                      className="block text-xs font-semibold text-stone-600 mb-1.5"
                    >
                      Student / Chef Name (for Leaderboard)
                    </label>
                    <input
                      id="chef-name"
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g. Lily · Class 2A"
                      maxLength={28}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-stone-50/50 text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-400"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={startNewRound}
                    className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-display font-bold text-lg shadow-sm transition-colors cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    Start Game · 开始游戏
                  </button>
                </div>
              </div>

              {/* Right Interactive Warm-up Kitchen Preview */}
              <div className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-stone-200 bg-[#FDF6E9] p-6 sm:p-7 flex flex-col justify-between shadow-sm">
                <img
                  src={KITCHEN_BACKDROP_IMAGE}
                  alt="Sunny classroom kitchen backdrop"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Tap to Hear Today’s 5 Words
                    </h2>
                    <span className="text-xs font-medium text-stone-600">
                      点击图片听发音预习
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                    {FOOD_DEFINITIONS.map((def) => (
                      <button
                        key={def.id}
                        type="button"
                        onClick={() => {
                          audioEngine.unlock();
                          audioEngine.speakWord(def.word);
                        }}
                        className={`bg-white/95 hover:bg-white rounded-2xl border-2 ${def.plateRimClass} p-3.5 flex flex-col items-center text-center shadow-sm hover:scale-[1.03] transition-transform cursor-pointer`}
                      >
                        <div className="w-20 h-20 rounded-xl flex items-center justify-center mb-2">
                          <FoodArtwork category={def.id} className="w-full h-full" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={`font-display font-bold text-base ${def.textAccentClass}`}>
                            {def.word}
                          </span>
                          <Volume2 className="w-3.5 h-3.5 text-stone-400" />
                        </div>
                        <span className="text-xs text-stone-500 mt-0.5">{def.zhHint}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 mt-6 bg-white/90 backdrop-blur-xs border border-stone-200/80 rounded-2xl px-4 py-3 flex items-center justify-between text-xs text-stone-600">
                  <span>Top Score: <strong className="font-mono text-slate-900">{leaderboard[0]?.score ?? 0}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>15 Items Total</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setView('WORDS')}
                    className="font-semibold text-amber-700 hover:underline cursor-pointer"
                  >
                    Open Flashcards →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'PLAY' && phase === 'SLICING' && (
          <SlicingStage key={roundKey} onComplete={handleSlicingComplete} />
        )}

        {view === 'PLAY' && phase === 'PHASE_TRANSITION' && (
          <div className="w-full max-w-xl mx-auto my-12 bg-white border border-stone-200 rounded-3xl p-8 text-center shadow-md space-y-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700">
              <Sparkles className="w-7 h-7" />
            </div>
            {slicedTokens.length === 0 ? (
              <>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Time’s Up! Ready to Try Again?
                </h2>
                <p className="text-stone-600 text-sm">
                  Swipe or tap the flying foods to slice them before sorting onto the 5 plates.
                </p>
                <button
                  type="button"
                  onClick={startNewRound}
                  className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold cursor-pointer"
                >
                  Try Slicing Again
                </button>
              </>
            ) : (
              <>
                <h2 className="font-display text-3xl font-extrabold text-slate-900">
                  Awesome Slicing! {slicedTokens.length} / {TOTAL_SLICING_ITEMS} Cut
                </h2>
                <p className="text-stone-600">
                  Now sort your sliced foods onto the 5 plates and read each word aloud!
                </p>
                <button
                  type="button"
                  onClick={() => setPhase('SORTING')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  Go to 5 Plates
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        )}

        {view === 'PLAY' && phase === 'SORTING' && (
          <SortingStage
            initialTokens={slicedTokens}
            slicingScore={slicingScore}
            onComplete={handleSortingComplete}
          />
        )}

        {view === 'PLAY' && phase === 'SUMMARY' && (
          <SummaryScreen
            studentName={studentName}
            slicedCount={slicedTokens.length}
            slicingScore={slicingScore}
            sortingScore={sortingScore}
            timeRemaining={timeRemaining}
            accuracy={accuracy}
            stars={stars}
            alreadySaved={savedEntryId !== null}
            onSaveScore={handleSaveScore}
            onPlayAgain={startNewRound}
            onViewLeaderboard={() => setView('LEADERBOARD')}
          />
        )}
      </main>
    </div>
  );
}
