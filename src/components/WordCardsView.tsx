import React, { useState } from 'react';
import { Eye, EyeOff, Volume2 } from 'lucide-react';
import { FOOD_DEFINITIONS } from '../data/foods';
import { audioEngine } from '../utils/audio';
import { FoodArtwork } from './FoodArtwork';

interface WordCardsViewProps {
  onStartGame: () => void;
}

export const WordCardsView: React.FC<WordCardsViewProps> = ({ onStartGame }) => {
  const [hideWords, setHideWords] = useState(false);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const handleCardSpeak = (id: string, word: string) => {
    audioEngine.unlock();
    audioEngine.speakWord(word);
    setActiveCardId(id);
    window.setTimeout(() => {
      setActiveCardId((curr) => (curr === id ? null : curr));
    }, 1000);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-slate-900">
            Food Word Flashcards · 单词认读卡
          </h2>
          <p className="text-stone-600 mt-1">
            Tap any food card to hear its English pronunciation and practice reading aloud with your class.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setHideWords((h) => !h)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-sm font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            {hideWords ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {hideWords ? 'Show Words' : 'Quiz Mode (Hide Words)'}
          </button>
          <button
            type="button"
            onClick={onStartGame}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Play Game
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        {FOOD_DEFINITIONS.map((def) => {
          const isActive = activeCardId === def.id;
          return (
            <button
              key={def.id}
              type="button"
              onClick={() => handleCardSpeak(def.id, def.word)}
              className={`group text-left bg-white rounded-3xl border-2 p-5 transition-all duration-150 cursor-pointer flex flex-col items-center shadow-sm hover:shadow-md ${
                isActive
                  ? 'border-amber-500 scale-[1.03] ring-4 ring-amber-200'
                  : `${def.plateRimClass} hover:-translate-y-0.5`
              }`}
            >
              <div className="w-full flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-stone-500">{def.zhHint}</span>
                <span className="w-8 h-8 rounded-full bg-stone-100 group-hover:bg-amber-100 text-stone-700 group-hover:text-amber-800 flex items-center justify-center transition-colors">
                  <Volume2 className="w-4 h-4" />
                </span>
              </div>

              <div className={`w-40 h-40 rounded-2xl ${def.plateSurfaceClass} p-3 mb-4 flex items-center justify-center`}>
                <FoodArtwork category={def.id} className="w-full h-full" />
              </div>

              {hideWords ? (
                <div className="text-center py-1">
                  <div className="font-display text-lg font-bold text-stone-400">
                    Tap to listen
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <div className={`font-display text-2xl font-extrabold ${def.textAccentClass}`}>
                    {def.word}
                  </div>
                  <div className="text-xs text-stone-500 mt-1">{def.syllables}</div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
