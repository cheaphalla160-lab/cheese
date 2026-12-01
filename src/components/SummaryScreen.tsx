import React, { useState } from 'react';
import { Award, RotateCcw, Star, Trophy, Volume2 } from 'lucide-react';
import { FOOD_DEFINITIONS } from '../data/foods';
import { audioEngine } from '../utils/audio';

interface SummaryScreenProps {
  studentName: string;
  slicedCount: number;
  slicingScore: number;
  sortingScore: number;
  timeRemaining: number;
  accuracy: number;
  stars: number;
  alreadySaved: boolean;
  onSaveScore: (name: string) => void;
  onPlayAgain: () => void;
  onViewLeaderboard: () => void;
}

export const SummaryScreen: React.FC<SummaryScreenProps> = ({
  studentName,
  slicedCount,
  slicingScore,
  sortingScore,
  timeRemaining,
  accuracy,
  stars,
  alreadySaved,
  onSaveScore,
  onPlayAgain,
  onViewLeaderboard,
}) => {
  const [nameInput, setNameInput] = useState(studentName);
  const totalScore = slicingScore + sortingScore;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveScore(nameInput.trim() || 'Little Chef');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-stone-200 rounded-3xl p-8 shadow-sm text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 mb-4">
          <Award className="w-8 h-8" />
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
          Super Word Chef! · 太棒了！
        </h2>
        <p className="text-stone-600 mt-2">
          You sliced {slicedCount} foods and sorted all 5 vocabulary groups onto their plates.
        </p>

        {/* Stars */}
        <div className="flex items-center justify-center gap-2 my-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Star
              key={idx}
              className={`w-9 h-9 ${
                idx < stars ? 'fill-amber-400 text-amber-500' : 'text-stone-200'
              }`}
            />
          ))}
        </div>

        {/* Score Breakdown Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6 text-left">
          <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4">
            <div className="text-xs font-medium text-stone-500">Total Score</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 mt-1">
              {totalScore}
            </div>
          </div>
          <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4">
            <div className="text-xs font-medium text-stone-500">Foods Sliced</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 mt-1">
              {slicedCount} / 15
            </div>
          </div>
          <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4">
            <div className="text-xs font-medium text-stone-500">Plate Accuracy</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-emerald-700 mt-1">
              {accuracy}%
            </div>
          </div>
          <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4">
            <div className="text-xs font-medium text-stone-500">Time Bonus</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-amber-700 mt-1">
              {timeRemaining}s left
            </div>
          </div>
        </div>

        {/* Save to Leaderboard Form */}
        {!alreadySaved ? (
          <form
            onSubmit={handleSubmit}
            className="max-w-md mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 my-6"
          >
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter student name (e.g. Lily 2A)"
              maxLength={28}
              className="flex-1 px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Save to Leaderboard
            </button>
          </form>
        ) : (
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2 my-4">
            Score saved to the Class Leaderboard!
          </div>
        )}

        {/* Quick Class Review: Read All 5 Words Again */}
        <div className="border-t border-stone-200 pt-6 mt-4">
          <div className="text-xs font-semibold text-stone-500 mb-3">
            Class Review — Tap any word to read aloud together · 齐读复习
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {FOOD_DEFINITIONS.map((def) => (
              <button
                key={def.id}
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.speakWord(def.word);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border ${def.plateRimClass} ${def.plateSurfaceClass} ${def.textAccentClass} font-display font-bold text-base hover:scale-105 transition-transform cursor-pointer`}
              >
                <Volume2 className="w-4 h-4" />
                {def.word}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-base transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onViewLeaderboard}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-slate-800 font-semibold text-base transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-600" />
            View Leaderboard
          </button>
        </div>
      </div>
    </div>
  );
};
