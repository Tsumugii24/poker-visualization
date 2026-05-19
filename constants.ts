import { Rank } from './types';

export const RANKS: Rank[] = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
export const POSITIONS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];

export const SUIT_COLORS = {
  c: 'text-green-500',   // Clubs
  d: 'text-blue-500',    // Diamonds
  h: 'text-red-500',     // Hearts
  s: 'text-slate-400',   // Spades
};

export const SUIT_ICONS = {
  c: '♣',
  d: '♦',
  h: '♥',
  s: '♠',
};

// Mock data generation helper
export const generateMockStrategy = (row: number, col: number): any => {
    // Generate deterministic pseudo-random strategy based on position in grid
    // High cards (top left) mix bet/check
    // Low pairs (bottom right) mix check/fold
    
    const isPair = row === col;
    const isSuited = col > row;
    const valueScore = (24 - row - col) + (isPair ? 5 : 0) + (isSuited ? 2 : 0);

    let check = 0, betSmall = 0, betLarge = 0, fold = 0;

    if (valueScore > 20) {
        // Monsters
        check = 0.4;
        betSmall = 0.4;
        betLarge = 0.2;
    } else if (valueScore > 15) {
        // Strong
        check = 0.6;
        betSmall = 0.3;
        betLarge = 0.1;
    } else if (valueScore > 10) {
        // Marginal
        check = 0.8;
        betSmall = 0.1;
        fold = 0.1;
    } else {
        // Trash
        check = 0.2;
        fold = 0.8;
    }

    return { check, betSmall, betLarge, allIn: 0, fold };
};
