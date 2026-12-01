import React, { useState } from 'react';
import { FOOD_MAP } from '../data/foods';
import { FoodCategory } from '../types/game';

interface FoodArtworkProps {
  category: FoodCategory;
  className?: string;
  half?: 'left' | 'right';
}

function FallbackFoodSvg({ category }: { category: FoodCategory }) {
  switch (category) {
    case 'cheese':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <path d="M12 52 L66 52 L66 32 L22 20 Z" fill="#FBBF24" stroke="#92400E" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="34" cy="40" r="5" fill="#D97706" />
          <circle cx="52" cy="43" r="4" fill="#D97706" />
          <circle cx="44" cy="30" r="3" fill="#D97706" />
        </svg>
      );
    case 'soup':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <path d="M14 38 C14 58, 66 58, 66 38 Z" fill="#FEF3C7" stroke="#9A3412" strokeWidth="3" />
          <ellipse cx="40" cy="38" rx="26" ry="7" fill="#EA580C" stroke="#9A3412" strokeWidth="2.5" />
          <path d="M32 24 Q28 18 33 13 M44 22 Q40 16 45 11" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'pasta':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <ellipse cx="40" cy="48" rx="26" ry="13" fill="#FBBF24" stroke="#92400E" strokeWidth="3" />
          <path d="M22 44 Q40 34 58 44" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" fill="none" />
          <ellipse cx="38" cy="32" rx="6" ry="3.5" fill="#16A34A" />
        </svg>
      );
    case 'vegetables':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <path d="M24 30 L34 62 L18 58 Z" fill="#F97316" stroke="#9A3412" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="48" cy="34" r="12" fill="#16A34A" stroke="#14532D" strokeWidth="2.5" />
          <rect x="44" y="44" width="8" height="14" rx="3" fill="#4ADE80" stroke="#14532D" strokeWidth="2.5" />
        </svg>
      );
    case 'sandwich':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <polygon points="14,34 66,28 54,54 16,52" fill="#FDE68A" stroke="#92400E" strokeWidth="3" strokeLinejoin="round" />
          <line x1="16" y1="44" x2="60" y2="41" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
          <line x1="18" y1="48" x2="58" y2="46" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export const FoodArtwork: React.FC<FoodArtworkProps> = ({ category, className = '', half }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const food = FOOD_MAP[category];

  const clipStyle: React.CSSProperties | undefined =
    half === 'left'
      ? { clipPath: 'inset(0 50% 0 0)' }
      : half === 'right'
        ? { clipPath: 'inset(0 0 0 50%)' }
        : undefined;

  return (
    <div
      className={`relative select-none pointer-events-none overflow-hidden ${className}`}
      style={clipStyle}
    >
      {!imgFailed ? (
        <img
          src={food.image}
          alt={food.word}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain scale-105 mix-blend-multiply"
        />
      ) : (
        <FallbackFoodSvg category={category} />
      )}
    </div>
  );
};
