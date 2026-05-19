import { RANKS } from '../constants';
import { HandCombo, Player, Card, Rank, Suit } from '../types';

// Helper to parse card string (e.g., "Ah")
export const parseCard = (cardStr: string): Card => {
  return {
    rank: cardStr[0] as Rank,
    suit: cardStr[1] as Suit,
  };
};

// Helper to parse range string from the prompt
// Format: "AA,AKs,AQs:0.75,..."
export const parseRange = (rangeStr: string): Map<string, number> => {
  const weights = new Map<string, number>();
  const parts = rangeStr.split(',');

  parts.forEach(part => {
    const [combo, weightStr] = part.split(':');
    const weight = weightStr ? parseFloat(weightStr) : 1.0;
    
    // Handle simplified ranges for 13x13 grid
    // If it's a specific combo "AsKs", we map it to "AKs"
    // Ideally we aggregate, but here we just map the ID
    let id = combo;
    if (combo.length > 3) { // Specific suits like AsKs
         // Simplify to generic for grid
         id = combo.substring(0,2) + (combo[0] === combo[2] ? '' : (combo[1] === combo[3] ? 's' : 'o')); 
    }
    
    // In a real app we would sum weights and average, 
    // here we just take the last seen or max
    weights.set(id, weight);
  });

  return weights;
};

// Generate the 169 hand grid for a player
export const generateGrid = (player: Player, rangeMap: Map<string, number>, board: Card[], currentActor: Player): HandCombo[] => {
  const grid: HandCombo[] = [];

  // Simple deck removal based on board
  const boardCards = new Set(board.map(c => c.rank + c.suit));
  const boardRanks = new Set(board.map(c => c.rank));
  const isBoardAAA = board.filter(c => c.rank === 'A').length >= 3;

  for (let i = 0; i < 13; i++) {
    for (let j = 0; j < 13; j++) {
      const rank1 = RANKS[i];
      const rank2 = RANKS[j];
      let id = '';
      let type: 'suited' | 'offsuit' | 'pair' = 'offsuit';

      if (i < j) {
        id = `${rank1}${rank2}s`;
        type = 'suited';
      } else if (i > j) {
        id = `${rank2}${rank1}o`;
        type = 'offsuit';
      } else {
        id = `${rank1}${rank2}`;
        type = 'pair';
      }

      // Initial weight from config
      let rangeWeight = rangeMap.get(id) || 0;

      // Basic Deck Removal Logic (Mock)
      // If combo requires cards that are on board, weight is 0
      // e.g. AA on AAA board is impossible.
      // e.g. AKs on AAA board. A is on board. 
      // This is a simplification for the 13x13 grid view.
      
      // Determine strategy based on board texture (Mock GTO)
      // Board: Ac Ad Ah (from prompt)
      // Nuts: Quad Aces (Ax). 
      // Strong: KK (Full House).
      // Weak: Low pairs, unconnected cards.

      let strategy: any = { check: 1, fold: 0, betSmall: 0, betLarge: 0 };
      let ev = 0;
      let equity = 0;

      if (rangeWeight > 0) {
        // Calculate mock value
        let strength = 0;
        
        if (isBoardAAA) {
             if (rank1 === 'A' || rank2 === 'A') strength = 10; // Quads (Nuts)
             else if (type === 'pair') strength = 8; // Full House
             else if (rank1 === 'K' || rank2 === 'K') strength = 6; // K kicker
             else strength = 2;
        } else {
             // Random strength for other boards
             strength = Math.random() * 10;
        }

        equity = strength * 10;
        ev = strength * 0.5;

        // Mock Strategy Logic
        if (player === currentActor) {
            if (strength >= 9) { // Nuts
                strategy = { check: 0.1, betLarge: 0.5, betHuge: 0.4 };
            } else if (strength >= 7) { // Strong
                strategy = { check: 0.3, betSmall: 0.5, betLarge: 0.2 };
            } else if (strength >= 4) { // Marginal
                strategy = { check: 0.8, betSmall: 0.2 };
            } else { // Trash
                strategy = { check: 0.4, fold: 0.6 }; // If facing bet, else check
                // If OOP first to act
                if (player === 'OOP') strategy = { check: 1.0 };
            }
        } else {
            // Inactive player doesn't show strategy in this view, usually
            // but we keep the object structure valid
            strategy = { check: 1 }; 
        }
      }

      grid.push({
        id,
        type,
        row: i,
        col: j,
        rangeWeight,
        strategy,
        ev: parseFloat(ev.toFixed(2)),
        equity: parseFloat(equity.toFixed(1))
      });
    }
  }
  return grid;
};
