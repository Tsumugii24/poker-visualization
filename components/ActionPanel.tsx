import React, { useMemo } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { ChevronDown } from 'lucide-react';

interface ActionPanelProps {
  betSizes?: string[];
  isOOP: boolean;
  onOpenAiCoach?: () => void;
}

interface ActionData {
  action: string;
  sizeBB: number;
  freq: number;
  combos: number;
  bgColor: string;
  barColor: string;
}

// Different test cases for various action counts
const testCases: ActionData[][] = [
  // Case 1: 1 action
  [
    { action: 'Check', sizeBB: 0, freq: 100, combos: 1326, bgColor: '#22a652', barColor: '#22c55e' },
  ],
  // Case 2: 2 actions
  [
    { action: 'Raise 3', sizeBB: 3, freq: 35.2, combos: 466.75, bgColor: '#dc3545', barColor: '#ef4444' },
    { action: 'Fold', sizeBB: 0, freq: 64.8, combos: 859.25, bgColor: '#3b82f6', barColor: '#3b82f6' },
  ],
  // Case 3: 3 actions (Preflop example)
  [
    { action: 'Allin', sizeBB: 200, freq: 0, combos: 0, bgColor: '#6b2020', barColor: '#dc2626' },
    { action: 'Raise 2.5', sizeBB: 2.5, freq: 18.7, combos: 248.03, bgColor: '#dc3545', barColor: '#ef4444' },
    { action: 'Fold', sizeBB: 0, freq: 81.3, combos: 1077.97, bgColor: '#3b82f6', barColor: '#3b82f6' },
  ],
  // Case 4: 4 actions (2x2 grid)
  [
    { action: 'Allin', sizeBB: 150, freq: 2.1, combos: 27.85, bgColor: '#5c1a1a', barColor: '#b91c1c' },
    { action: 'Bet 75%', sizeBB: 4.1, freq: 22.4, combos: 297.02, bgColor: '#991b1b', barColor: '#dc2626' },
    { action: 'Bet 33%', sizeBB: 1.8, freq: 31.2, combos: 413.71, bgColor: '#dc3545', barColor: '#ef4444' },
    { action: 'Check', sizeBB: 0, freq: 44.3, combos: 587.42, bgColor: '#22a652', barColor: '#22c55e' },
  ],
  // Case 5: 5 actions (2x3 grid, one empty)
  [
    { action: 'Allin 3591%', sizeBB: 197.5, freq: 0, combos: 0, bgColor: '#5c1a1a', barColor: '#b91c1c' },
    { action: 'Bet 155%', sizeBB: 8.5, freq: 8.9, combos: 24.45, bgColor: '#7f1d1d', barColor: '#dc2626' },
    { action: 'Bet 73%', sizeBB: 4, freq: 11, combos: 30.46, bgColor: '#991b1b', barColor: '#ef4444' },
    { action: 'Bet 36%', sizeBB: 2, freq: 14.3, combos: 39.41, bgColor: '#dc3545', barColor: '#f87171' },
    { action: 'Check', sizeBB: 0, freq: 65.8, combos: 181.45, bgColor: '#22a652', barColor: '#22c55e' },
  ],
  // Case 6: 6 actions (2x3 grid full)
  [
    { action: 'Allin', sizeBB: 200, freq: 1.5, combos: 19.89, bgColor: '#5c1a1a', barColor: '#b91c1c' },
    { action: 'Bet 150%', sizeBB: 8.25, freq: 8.2, combos: 108.73, bgColor: '#7f1d1d', barColor: '#dc2626' },
    { action: 'Bet 75%', sizeBB: 4.1, freq: 12.8, combos: 169.73, bgColor: '#991b1b', barColor: '#ef4444' },
    { action: 'Bet 50%', sizeBB: 2.75, freq: 18.3, combos: 242.66, bgColor: '#b91c1c', barColor: '#f87171' },
    { action: 'Bet 33%', sizeBB: 1.8, freq: 15.7, combos: 208.18, bgColor: '#dc3545', barColor: '#fca5a5' },
    { action: 'Check', sizeBB: 0, freq: 43.5, combos: 576.81, bgColor: '#22a652', barColor: '#22c55e' },
  ],
  // Case 7: 7 actions (2x4 grid, one empty)
  [
    { action: 'Allin', sizeBB: 200, freq: 0.8, combos: 10.61, bgColor: '#5c1a1a', barColor: '#7f1d1d' },
    { action: 'Bet 200%', sizeBB: 11, freq: 3.2, combos: 42.43, bgColor: '#7f1d1d', barColor: '#991b1b' },
    { action: 'Bet 125%', sizeBB: 6.9, freq: 7.5, combos: 99.45, bgColor: '#991b1b', barColor: '#b91c1c' },
    { action: 'Bet 75%', sizeBB: 4.1, freq: 14.2, combos: 188.27, bgColor: '#b91c1c', barColor: '#dc2626' },
    { action: 'Bet 50%', sizeBB: 2.75, freq: 19.8, combos: 262.55, bgColor: '#dc2626', barColor: '#ef4444' },
    { action: 'Bet 33%', sizeBB: 1.8, freq: 12.3, combos: 163.1, bgColor: '#dc3545', barColor: '#f87171' },
    { action: 'Check', sizeBB: 0, freq: 42.2, combos: 559.59, bgColor: '#22a652', barColor: '#22c55e' },
  ],
  // Case 8: 8 actions (2x4 grid full)
  [
    { action: 'Allin', sizeBB: 200, freq: 0.5, combos: 6.63, bgColor: '#5c1a1a', barColor: '#7f1d1d' },
    { action: 'Bet 200%', sizeBB: 11, freq: 2.8, combos: 37.13, bgColor: '#7f1d1d', barColor: '#991b1b' },
    { action: 'Bet 125%', sizeBB: 6.9, freq: 6.4, combos: 84.86, bgColor: '#991b1b', barColor: '#b91c1c' },
    { action: 'Bet 75%', sizeBB: 4.1, freq: 11.3, combos: 149.84, bgColor: '#b91c1c', barColor: '#dc2626' },
    { action: 'Bet 50%', sizeBB: 2.75, freq: 15.6, combos: 206.86, bgColor: '#dc2626', barColor: '#ef4444' },
    { action: 'Bet 33%', sizeBB: 1.8, freq: 9.8, combos: 129.95, bgColor: '#dc3545', barColor: '#f87171' },
    { action: 'Check', sizeBB: 0, freq: 45.2, combos: 599.35, bgColor: '#22a652', barColor: '#22c55e' },
    { action: 'Fold', sizeBB: 0, freq: 8.4, combos: 111.38, bgColor: '#3b82f6', barColor: '#3b82f6' },
  ],
];

export const ActionPanel: React.FC<ActionPanelProps> = ({ betSizes = [], isOOP, onOpenAiCoach }) => {
  const { theme } = useTheme();

  // Randomly select a test case on each render (for demo purposes)
  const actions = useMemo(() => {
    const randomIndex = Math.floor(Math.random() * testCases.length);
    return testCases[randomIndex];
  }, []);

  const n = actions.length;

  // Calculate total frequency for the progress bar
  const totalFreq = actions.reduce((sum, a) => sum + a.freq, 0);

  // Determine grid layout based on action count
  // n=1,2,3: 1 row, n columns
  // n=4: 2x2
  // n=5,6: 2x3
  // n=7,8: 2x4
  const getGridLayout = () => {
    if (n <= 3) {
      return { rows: 1, cols: n };
    } else if (n === 4) {
      return { rows: 2, cols: 2 };
    } else if (n <= 6) {
      return { rows: 2, cols: 3 };
    } else {
      return { rows: 2, cols: 4 };
    }
  };

  const { rows, cols } = getGridLayout();
  const totalSlots = rows * cols;

  // Create slots array with actions and empty slots
  const slots: (ActionData | null)[] = [...actions];
  while (slots.length < totalSlots) {
    slots.push(null);
  }

  // Split into rows
  const rowArrays: (ActionData | null)[][] = [];
  for (let i = 0; i < rows; i++) {
    rowArrays.push(slots.slice(i * cols, (i + 1) * cols));
  }

  return (
    <div className="flex flex-col gap-2 mt-3">
      {/* Header with dropdown */}
      <div className="flex items-center gap-1.5 cursor-pointer hover:opacity-80">
        <span className="text-sm text-gray-300 font-medium">Actions</span>
        <ChevronDown size={14} className="text-gray-500" />
      </div>

      {/* Action Cards Grid */}
      <div className="flex flex-col gap-1">
        {rowArrays.map((row, rowIndex) => (
          <div key={rowIndex} className="flex gap-1">
            {row.map((act, colIndex) => {
              const slotKey = `${rowIndex}-${colIndex}`;
              
              if (!act) {
                // Empty slot - transparent placeholder
                return (
                  <div 
                    key={slotKey}
                    className="flex-1 min-h-[75px]"
                  />
                );
              }

              return (
                <div 
                  key={slotKey}
                  className="flex-1 rounded cursor-pointer hover:brightness-110 transition-all overflow-hidden"
                  style={{ backgroundColor: act.bgColor }}
                >
                  {/* Main Content */}
                  <div className="p-2.5 min-h-[75px] flex flex-col justify-between relative">
                    {/* Top Row: Action Name + Size */}
                    <div className="flex justify-between items-start">
                      <span className="text-base text-white font-semibold leading-tight">
                        {act.action} {act.sizeBB > 0 && act.action !== 'Fold' && (
                          <span className="text-white/60 text-sm">({act.sizeBB})</span>
                        )}
                      </span>
                      {/* Small square indicator */}
                      <div className="w-3.5 h-3.5 bg-white/20 rounded-sm flex items-center justify-center">
                        <div className="w-2 h-2 bg-white/40 rounded-sm" />
                      </div>
                    </div>
                    
                    {/* Bottom Row: Frequency + Combos */}
                    <div className="flex justify-between items-end mt-1">
                      <span className="text-2xl font-bold text-white">{act.freq}%</span>
                      <div className="text-right">
                        <div className="text-sm text-white/70">{act.combos > 0 ? act.combos.toFixed(2) : '0'}</div>
                        <div className="text-[11px] text-white/40">combos</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Unified Progress Bar - Proportional to Frequency */}
      <div className="flex w-full h-3 rounded overflow-hidden">
        {actions.map((act, index) => {
          const widthPercent = totalFreq > 0 ? (act.freq / totalFreq) * 100 : 0;
          // Show at least minimal width for visibility
          const displayWidth = act.freq === 0 ? 0.3 : widthPercent;
          
          return (
            <div
              key={index}
              className="h-full transition-all duration-300 first:rounded-l last:rounded-r"
              style={{ 
                width: `${displayWidth}%`,
                backgroundColor: act.barColor,
                minWidth: act.freq > 0 ? '3px' : '1px'
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
