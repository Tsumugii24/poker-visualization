import React, { useMemo } from 'react';
import { RANKS } from '../constants';
import { HandCombo, Player } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { Bookmark } from 'lucide-react';

export type MatrixMode = 'strategy' | 'range' | 'ev' | 'equity';

interface HandMatrixProps {
  player: Player;
  data: HandCombo[];
  onHoverHand: (hand: HandCombo | null, player: Player) => void;
  onClickHand?: (hand: HandCombo, player: Player) => void;
  selectedHand: HandCombo | null;
  mode?: MatrixMode;
  isSmall?: boolean;
  isPreflop?: boolean;
  isLocked?: boolean;
}

export const HandMatrix: React.FC<HandMatrixProps> = ({
  player,
  data,
  onHoverHand,
  onClickHand,
  selectedHand,
  mode = 'strategy',
  isSmall = false,
  isPreflop = false,
  isLocked = false
}) => {
  const { theme } = useTheme();

  // Calculate stats for normalization
  const stats = useMemo(() => {
    let maxEv = 0;
    let minEv = Infinity;

    data.forEach(h => {
      if (h.rangeWeight > 0) {
        if (h.ev > maxEv) maxEv = h.ev;
        if (h.ev < minEv) minEv = h.ev;
      }
    });
    if (minEv === Infinity) minEv = 0;

    return { maxEv, minEv };
  }, [data]);

  const renderCell = (hand: HandCombo) => {
    // Default for empty/zero weight
    if (hand.rangeWeight === 0) {
      return { background: 'transparent', color: '#4b5563' };
    }

    if (mode === 'range') {
      // Theme: Range Color
      // Previously opacity was used for weight. Now weight is height.
      // We use the solid range color from theme.
      return {
        background: theme.colors.range.solid,
        color: '#fff'
      };
    }

    if (mode === 'equity') {
      // Equity: 0-100, standard red to standard green continuous gradient
      const val = Math.min(100, Math.max(0, hand.equity)); // 0-100
      // Map 0-100 to hue 0-120 (red to green)
      const hue = (val / 100) * 120;
      return {
        background: `hsl(${hue}, 100%, 40%)`,
        color: '#fff'
      };
    }

    if (mode === 'ev') {
      // EV: <=0 = standard red, >=100 = standard green, continuous gradient in between
      const ev = hand.ev;
      
      if (ev <= 0) {
        // Standard red for EV <= 0
        return {
          background: 'hsl(0, 100%, 40%)',
          color: '#fff'
        };
      }
      
      if (ev >= 100) {
        // Standard green for EV >= 100
        return {
          background: 'hsl(120, 100%, 40%)',
          color: '#fff'
        };
      }
      
      // Map 0-100 to hue 0-120 (red to green)
      const hue = (ev / 100) * 120;
      
      return {
        background: `hsl(${hue}, 100%, 40%)`,
        color: '#fff'
      };
    }

    if (mode === 'strategy') {
      const stops = [];
      let currentPos = 0;

      const addStop = (val: number, color: string) => {
        if (val <= 0.001) return;
        const nextPos = currentPos + (val * 100);
        stops.push(`${color} ${currentPos}% ${nextPos}%`);
        currentPos = nextPos;
      };

      // Order: AllIn -> Raise -> Bets (Huge to Small) -> Call -> Check -> Fold
      // Gradient direction: to right (Left is 0%, Right is 100%)

      if (hand.strategy.allIn) addStop(hand.strategy.allIn, theme.colors.actions.allIn);
      if (hand.strategy.raise) addStop(hand.strategy.raise, theme.colors.actions.raise);
      if (hand.strategy.betHuge) addStop(hand.strategy.betHuge, theme.colors.actions.betOver);
      if (hand.strategy.betLarge) addStop(hand.strategy.betLarge, theme.colors.actions.betLarge);
      if (hand.strategy.betMedium) addStop(hand.strategy.betMedium, theme.colors.actions.betMedium);
      if (hand.strategy.betSmall) addStop(hand.strategy.betSmall, theme.colors.actions.betSmall);
      if (hand.strategy.call) addStop(hand.strategy.call, theme.colors.actions.call);
      if (hand.strategy.check) addStop(hand.strategy.check, theme.colors.actions.check);
      if (hand.strategy.fold) addStop(hand.strategy.fold, theme.colors.actions.fold);

      if (stops.length === 0) return { background: theme.colors.actions.fold, color: '#fff' };

      return {
        background: `linear-gradient(to right, ${stops.join(', ')})`,
        color: (hand.strategy.fold || 0) > 0.6 ? '#e5e7eb' : '#fff'
      };
    }

    return { background: '#333', color: '#fff' };
  };

  // Show placeholder for range/ev/equity modes in preflop
  if (isPreflop && (mode === 'range' || mode === 'ev' || mode === 'equity')) {
    return (
      <div className="flex flex-col h-full">
        <div className="relative w-full bg-poker-surface rounded-sm overflow-hidden border border-gray-800 shadow-xl h-full min-h-[280px] flex flex-col items-center justify-center">
          <p className="text-sm text-gray-400 text-center mb-4 px-4">
            Select a post-flop spot to see more info.
          </p>
          <button className="flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 rounded px-3 py-2 transition-colors">
            <Bookmark className="w-4 h-4" />
            <span className="font-medium">SELECT POSTFLOP</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="relative w-full bg-poker-surface rounded-sm overflow-hidden border border-gray-800 shadow-xl">
        <div className="grid grid-cols-13 gap-[1px] bg-gray-900 border border-gray-800 p-0.5">
          {data.map((hand) => {
            const style = renderCell(hand);
            const isSelected = selectedHand?.id === hand.id;
            const heightPercent = Math.min(100, Math.max(0, hand.rangeWeight * 100));

            return (
              <div
                key={hand.id}
                onMouseEnter={() => !isLocked && hand.rangeWeight > 0 && onHoverHand(hand, player)}
                onMouseLeave={() => !isLocked && hand.rangeWeight > 0 && onHoverHand(null, player)}
                onClick={() => hand.rangeWeight > 0 && onClickHand?.(hand, player)}
                className={`relative flex items-center justify-center transition-none bg-[#20242d] overflow-hidden aspect-[1.6/1]
                  ${hand.rangeWeight > 0 ? 'cursor-pointer' : 'cursor-default'}
                  ${isSelected ? 'ring-2 ring-white z-20 shadow-lg' : ''}
                  ${hand.rangeWeight > 0 ? 'hover:brightness-110 z-10' : ''}
                `}
              >
                {/* Weight Bar */}
                {hand.rangeWeight > 0 && (
                  <div
                    className="absolute bottom-0 left-0 w-full transition-all duration-300"
                    style={{
                      height: `${heightPercent}%`,
                      background: style.background
                    }}
                  />
                )}

                {/* Hand Label */}
                <span
                  style={{ color: style.color }}
                  className={`relative z-10 ${isSmall ? 'text-[8px]' : 'text-[11px] md:text-[13px]'} font-semibold drop-shadow-md select-none leading-none`}
                >
                  {hand.id}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
