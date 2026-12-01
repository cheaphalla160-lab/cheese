import React, { useState } from 'react';
import { RotateCcw, Star, Trash2, Trophy } from 'lucide-react';
import { LeaderboardEntry } from '../types/game';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  highlightEntryId?: string | null;
  onClear: () => void;
  onRestoreSample: () => void;
  onPlayNow: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  entries,
  highlightEntryId,
  onClear,
  onRestoreSample,
  onPlayNow,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-slate-900">
            Class Leaderboard · 课堂积分排行榜
          </h2>
          <p className="text-stone-600 mt-1">
            Top chefs ranked by slicing speed, vocabulary sorting accuracy, and total score.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {entries.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Board
            </button>
          )}
          {confirmClear && (
            <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">
              <span className="text-xs font-semibold text-rose-800">Reset all scores?</span>
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setConfirmClear(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onPlayNow}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Play New Round
          </button>
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      {entries.length >= 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {entries.slice(0, 3).map((entry, idx) => {
            const medalColors = [
              'border-amber-300 bg-amber-50/70',
              'border-stone-300 bg-stone-50/80',
              'border-orange-200 bg-orange-50/50',
            ];
            return (
              <div
                key={entry.id}
                className={`rounded-2xl border-2 p-5 ${medalColors[idx]} flex items-center justify-between gap-4`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-mono font-bold text-stone-500">
                    Rank #{idx + 1}
                  </div>
                  <div className="font-display text-xl font-bold text-slate-900 truncate mt-0.5">
                    {entry.name}
                  </div>
                  <div className="text-xs text-stone-600 mt-1 tabular-nums">
                    {entry.slicedCount}/15 sliced · {entry.accuracy}% accuracy
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                    {entry.score}
                  </div>
                  <div className="flex items-center justify-end gap-0.5 mt-1">
                    {Array.from({ length: 3 }).map((_, sIdx) => (
                      <Star
                        key={sIdx}
                        className={`w-4 h-4 ${
                          sIdx < entry.stars
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Score Table */}
      <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm">
        {entries.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <Trophy className="w-10 h-10 text-stone-300 mx-auto" />
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Leaderboard is empty
              </h3>
              <p className="text-sm text-stone-500 mt-1">
                Play a round to record your first student score, or restore sample scores.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onPlayNow}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer"
              >
                Start Playing
              </button>
              <button
                type="button"
                onClick={onRestoreSample}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-sm font-semibold text-stone-700 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restore Sample Class
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/70 text-xs font-semibold text-stone-500">
                  <th className="py-3.5 px-5">Rank</th>
                  <th className="py-3.5 px-5">Student / Chef</th>
                  <th className="py-3.5 px-5 text-right">Sliced</th>
                  <th className="py-3.5 px-5 text-right">Accuracy</th>
                  <th className="py-3.5 px-5 text-right">Stars</th>
                  <th className="py-3.5 px-5 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {entries.map((entry, idx) => {
                  const isHighlighted = highlightEntryId === entry.id;
                  return (
                    <tr
                      key={entry.id}
                      className={isHighlighted ? 'bg-amber-50/80 font-semibold' : 'hover:bg-stone-50/60'}
                    >
                      <td className="py-3.5 px-5 font-mono tabular-nums text-stone-600">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-5 text-slate-900 font-medium">
                        {entry.name}
                        {isHighlighted && (
                          <span className="ml-2 text-xs font-semibold text-amber-700">
                            · Just Added
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-stone-700">
                        {entry.slicedCount}/15
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-stone-700">
                        {entry.accuracy}%
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-0.5">
                          {Array.from({ length: 3 }).map((_, sIdx) => (
                            <Star
                              key={sIdx}
                              className={`w-4 h-4 ${
                                sIdx < entry.stars
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-stone-200'
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-bold tabular-nums text-slate-900">
                        {entry.score}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
