export type Rank = 'A' | 'K' | 'Q' | 'J' | 'T' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2';
export type Suit = 'c' | 'd' | 'h' | 's'; // club, diamond, heart, spade
export type Street = 'Preflop' | 'Flop' | 'Turn' | 'River';
export type Player = 'OOP' | 'IP';

export interface Card {
  rank: Rank;
  suit: Suit;
}

export interface HandCombo {
  id: string; // e.g., "AKs", "TT", "72o"
  type: 'suited' | 'offsuit' | 'pair';
  row: number; // 0-12
  col: number; // 0-12
  // Weight of this combo in the player's range (0-1)
  rangeWeight: number;
  // Strategy frequencies sum to 1
  strategy: {
    check?: number;
    fold?: number;
    call?: number;
    betSmall?: number; // 33%
    betMedium?: number; // 50%
    betLarge?: number; // 75%
    betHuge?: number; // 150%
    allIn?: number;
    raise?: number;
    [key: string]: number | undefined;
  };
  ev: number;
  equity: number;
}

export interface GameState {
  pot: number;
  stack: number;
  board: Card[];
  heroPos: string;
  villainPos: string;
  street: Street;
  currentActor: Player;
  bets?: { IP: number; OOP: number }; // Current street bet or total chips in?
  stacks?: { IP: number; OOP: number };
}

export interface ScenarioConfig {
  pot: number;
  effectiveStack: number;
  board: string[];
  rangeOOP: string;
  rangeIP: string;
  betSizes: Record<string, string[]>;
}

export enum ActionType {
  CHECK = 'Check',
  FOLD = 'Fold',
  CALL = 'Call',
  BET_SMALL = 'Bet 33%',
  BET_MEDIUM = 'Bet 50%',
  BET_LARGE = 'Bet 75%',
  BET_HUGE = 'Bet 150%',
  ALL_IN = 'All-in'
}

export interface TimelineEvent {
  id: string;
  type: 'street' | 'action' | 'end';
  street: Street;
  player?: Player; // For action type
  action?: string; // Selected action
  actionOptions?: { label: string; value: string }[]; // Available options
  cards?: Card[]; // For street type
  pot: number;
  isComplete: boolean; // True if selection made
  bets?: { IP: number; OOP: number }; // Cumulative chips put in per player
  raiseCount?: number; // Number of raises on current street (for raise limit)
  facingBet?: boolean; // True if facing a bet/raise
}

export interface GameState {
  pot: number;
  stack: number;
  board: Card[];
  heroPos: string;
  villainPos: string;
  street: Street;
  currentActor: Player;
  // Visualizer Data
  bets?: { IP: number; OOP: number };
  stacks?: { IP: number; OOP: number };
}
