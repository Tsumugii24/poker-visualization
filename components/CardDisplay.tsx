import React from 'react';
import { Card } from '../types';
import { SUIT_COLORS, SUIT_ICONS } from '../constants';

interface CardDisplayProps {
  card?: Card;
  size?: 'sm' | 'md' | 'lg';
  hidden?: boolean;
}

export const CardDisplay: React.FC<CardDisplayProps> = ({ card, size = 'md', hidden = false }) => {
  const sizeClasses = {
    sm: 'w-8 h-12 text-xs',
    md: 'w-12 h-16 text-sm',
    lg: 'w-16 h-24 text-xl font-bold',
  };

  if (hidden || !card) {
    return (
      <div className={`${sizeClasses[size]} bg-indigo-900 border-2 border-indigo-300 rounded flex items-center justify-center card-shadow`}>
        <div className="w-full h-full bg-opacity-20 bg-pattern-cross opacity-50"></div>
      </div>
    );
  }

  const colorClass = SUIT_COLORS[card.suit];
  const icon = SUIT_ICONS[card.suit];

  return (
    <div className={`${sizeClasses[size]} bg-white rounded border border-gray-300 flex flex-col items-center justify-center card-shadow relative select-none`}>
      <span className={`absolute top-0.5 left-1 ${colorClass}`}>{card.rank}</span>
      <span className={`${colorClass} text-lg`}>{icon}</span>
    </div>
  );
};
