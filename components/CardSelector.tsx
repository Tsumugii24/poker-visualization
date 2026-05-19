import React, { useState, useEffect } from 'react';
import { Card, Rank, Suit } from '../types';
import { RANKS } from '../constants';
import { X, Check, Shuffle } from 'lucide-react';

interface CardSelectorProps {
  currentCards: Card[];
  maxCards: number;
  onConfirm: (cards: Card[]) => void;
  onCancel: () => void;
  unavailableCards?: Card[]; // Cards already on board/hand elsewhere
}

const SUITS_LIST: Suit[] = ['s', 'h', 'c', 'd'];

const SUITS: { suit: Suit; label: string; color: string; bg: string }[] = [
  { suit: 's', label: '♠', color: 'text-white', bg: 'bg-slate-800' },
  { suit: 'h', label: '♥', color: 'text-white', bg: 'bg-red-600' },
  { suit: 'c', label: '♣', color: 'text-white', bg: 'bg-green-600' },
  { suit: 'd', label: '♦', color: 'text-white', bg: 'bg-blue-600' },
];

export const CardSelector: React.FC<CardSelectorProps> = ({ currentCards, maxCards, onConfirm, onCancel, unavailableCards = [] }) => {
  const [selected, setSelected] = useState<Card[]>([...currentCards]);

  const toggleCard = (rank: Rank, suit: Suit) => {
    const existsIndex = selected.findIndex(c => c.rank === rank && c.suit === suit);
    if (existsIndex >= 0) {
      const newSel = [...selected];
      newSel.splice(existsIndex, 1);
      setSelected(newSel);
    } else {
      if (selected.length < maxCards) {
        setSelected([...selected, { rank, suit }]);
      }
    }
  };

  const isSelected = (rank: Rank, suit: Suit) => {
    return selected.some(c => c.rank === rank && c.suit === suit);
  };

  const isUnavailable = (rank: Rank, suit: Suit) => {
    return unavailableCards.some(c => c.rank === rank && c.suit === suit);
  };

  // Remove a specific card from selection by index
  const removeCard = (index: number) => {
    const newSel = [...selected];
    newSel.splice(index, 1);
    setSelected(newSel);
  };

  // Generate random cards
  const randomDeal = () => {
    const allCards: Card[] = [];
    
    // Generate all possible cards
    for (const rank of RANKS) {
      for (const suit of SUITS_LIST) {
        // Skip unavailable cards and already selected cards
        if (!isUnavailable(rank, suit)) {
          allCards.push({ rank, suit });
        }
      }
    }

    // Shuffle array
    const shuffled = allCards.sort(() => Math.random() - 0.5);

    // Take required number of cards
    const randomCards = shuffled.slice(0, maxCards);
    setSelected(randomCards);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-[#1a1d24] border border-gray-700 rounded-lg shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-[#13151b] border-b border-gray-800">
           <div className="flex items-center gap-2">
               <span className="text-white font-bold text-sm">Select Board Cards</span>
               <span className="text-gray-500 text-xs">({selected.length}/{maxCards})</span>
           </div>
           
           {/* Selected Preview - Clickable to remove */}
           <div className="flex gap-1">
               {selected.map((c, i) => {
                   const sObj = SUITS.find(s => s.suit === c.suit)!;
                   return (
                       <div 
                           key={i} 
                           onClick={() => removeCard(i)}
                           className={`w-8 h-10 ${sObj.bg} rounded flex items-center justify-center text-white font-bold border border-white/20 shadow-sm cursor-pointer hover:opacity-80 hover:ring-2 hover:ring-red-400 transition-all`}
                           title="Click to remove"
                       >
                           {c.rank}
                       </div>
                   );
               })}
               {Array.from({ length: maxCards - selected.length }).map((_, i) => (
                   <div key={`empty-${i}`} className="w-8 h-10 bg-gray-800 rounded border border-gray-700 border-dashed"></div>
               ))}
           </div>

           <button onClick={onCancel} className="text-gray-400 hover:text-white">
               <X size={20} />
           </button>
        </div>

        {/* Grid */}
        <div className="p-4 flex flex-col gap-1 overflow-y-auto">
            {SUITS.map((suitData) => (
                <div key={suitData.suit} className="flex gap-1">
                    {/* Suit Label (Optional, maybe just color helps) */}
                    <div className={`w-8 h-10 md:w-10 md:h-12 flex items-center justify-center ${suitData.bg} rounded-l text-lg shadow-sm border-r border-black/20`}>
                        {suitData.label}
                    </div>
                    {/* Ranks */}
                    {RANKS.map((rank) => {
                        const active = isSelected(rank, suitData.suit);
                        const unavail = isUnavailable(rank, suitData.suit);
                        return (
                            <button
                                key={rank}
                                onClick={() => !unavail && toggleCard(rank, suitData.suit)}
                                disabled={unavail}
                                className={`
                                    w-8 h-10 md:w-10 md:h-12 flex items-center justify-center font-bold text-sm md:text-lg transition-all
                                    ${unavail 
                                        ? 'bg-gray-900 text-gray-600 cursor-not-allowed opacity-50'
                                        : active 
                                            ? `${suitData.bg} text-white ring-2 ring-white z-10` 
                                            : 'bg-[#252932] text-gray-400 hover:bg-gray-700 hover:text-white'
                                    }
                                    ${rank === '2' ? 'rounded-r' : ''}
                                `}
                            >
                                {rank}
                            </button>
                        );
                    })}
                </div>
            ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 flex justify-between bg-[#13151b]">
            <div className="flex gap-2">
                <button 
                    onClick={() => setSelected([])}
                    className="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white uppercase"
                >
                    Clear All
                </button>
                <button 
                    onClick={randomDeal}
                    className="px-4 py-2 text-xs font-bold text-yellow-400 hover:text-yellow-300 uppercase flex items-center gap-1"
                >
                    <Shuffle size={14} />
                    Random
                </button>
            </div>
            <div className="flex gap-2">
                <button 
                    onClick={onCancel}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white text-xs font-bold rounded uppercase"
                >
                    Cancel
                </button>
                <button 
                    onClick={() => onConfirm(selected)}
                    disabled={selected.length !== maxCards}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded uppercase flex items-center gap-2"
                >
                    <Check size={14} />
                    Confirm
                </button>
            </div>
        </div>

      </div>
    </div>
  );
};
