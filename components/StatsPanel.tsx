import React, { useMemo } from 'react';
import { HandCombo, Player, Card } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { MatrixMode } from './HandMatrix';
import { Lock, Unlock } from 'lucide-react';

interface StatsPanelProps {
    selectedHand: HandCombo | null;
    selectedPlayer: Player | null;
    mode?: MatrixMode;
    board?: Card[];
    isPreflop?: boolean;
    isLocked?: boolean;
    onToggleLock?: () => void;
}

interface ComboData {
    c1: { rank: string; suit: string };
    c2: { rank: string; suit: string };
    isActive: boolean;
    isBlocked: boolean;
    strategy: { [key: string]: number };
    ev: number;
    eq: number;
    range: number;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ 
    selectedHand, 
    selectedPlayer, 
    mode = 'strategy',
    board = [],
    isPreflop = false,
    isLocked = false,
    onToggleLock
}) => {
    const { theme } = useTheme();

    const suitIcons: Record<string, string> = { 'h': '♥', 'd': '♦', 's': '♠', 'c': '♣' };
    const suitColors: Record<string, string> = { 
        'h': 'text-red-500', 
        'd': 'text-blue-500', 
        's': 'text-gray-800', 
        'c': 'text-green-600' 
    };

    const blockedCards = useMemo(() => {
        return new Set(board.map(card => `${card.rank}${card.suit}`));
    }, [board]);

    const combos = useMemo(() => {
        if (!selectedHand) {
            return { list: [], type: 'pair' as const, handId: '' };
        }

        const list: ComboData[] = [];
        const { id, type, rangeWeight, ev, equity, strategy } = selectedHand;
        
        let ranks: string[];
        if (type === 'pair') {
            ranks = [id[0], id[0]];
        } else {
            ranks = [id[0], id[1]];
        }
        
        const suits = ['h', 's', 'd', 'c'];

        const isCardBlocked = (rank: string, suit: string) => {
            return blockedCards.has(`${rank}${suit}`);
        };

        const generateStrategy = () => {
            const baseStrategy = { ...strategy };
            const result: { [key: string]: number } = {};
            for (const key in baseStrategy) {
                const val = baseStrategy[key as keyof typeof baseStrategy];
                if (val && val > 0) {
                    result[key] = Math.max(0, val + (Math.random() - 0.5) * 0.1);
                }
            }
            const total = Object.values(result).reduce((sum, v) => sum + v, 0);
            if (total > 0) {
                for (const key in result) {
                    result[key] = result[key] / total;
                }
            }
            return result;
        };

        const createCombo = (c1Rank: string, c1Suit: string, c2Rank: string, c2Suit: string): ComboData => {
            const blocked = isCardBlocked(c1Rank, c1Suit) || isCardBlocked(c2Rank, c2Suit);
            const active = !blocked && rangeWeight > 0;
            
            // EV can be any value (negative or > 100)
            const comboEv = active ? ev + (Math.random() - 0.5) * 20 : 0;
            // EQ must be clamped to 0-100%
            const comboEq = active ? Math.min(100, Math.max(0, equity + (Math.random() - 0.5) * 10)) : 0;
            
            return {
                c1: { rank: c1Rank, suit: c1Suit },
                c2: { rank: c2Rank, suit: c2Suit },
                isActive: active,
                isBlocked: blocked,
                strategy: active ? generateStrategy() : {},
                ev: comboEv,
                eq: comboEq,
                range: active ? rangeWeight : 0,
            };
        };

        if (type === 'suited') {
            suits.forEach(s => {
                list.push(createCombo(ranks[0], s, ranks[1], s));
            });
        } else if (type === 'pair') {
            for (let i = 0; i < suits.length; i++) {
                for (let j = i + 1; j < suits.length; j++) {
                    list.push(createCombo(ranks[0], suits[i], ranks[1], suits[j]));
                }
            }
        } else {
            for (let i = 0; i < suits.length; i++) {
                for (let j = 0; j < suits.length; j++) {
                    if (i !== j) {
                        list.push(createCombo(ranks[0], suits[i], ranks[1], suits[j]));
                    }
                }
            }
        }

        return { list, type, handId: id };
    }, [selectedHand, blockedCards]);

    const renderCellStyle = (combo: ComboData) => {
        if (!combo.isActive || combo.range === 0) {
            return { background: 'transparent' };
        }

        if (mode === 'range') {
            return { background: theme.colors.range.solid };
        }

        if (mode === 'equity') {
            const val = Math.min(100, Math.max(0, combo.eq));
            const hue = (val / 100) * 120;
            return { background: `hsl(${hue}, 100%, 40%)` };
        }

        if (mode === 'ev') {
            const ev = combo.ev;
            if (ev <= 0) return { background: 'hsl(0, 100%, 40%)' };
            if (ev >= 100) return { background: 'hsl(120, 100%, 40%)' };
            const hue = (ev / 100) * 120;
            return { background: `hsl(${hue}, 100%, 40%)` };
        }

        if (mode === 'strategy') {
            const stops: string[] = [];
            let currentPos = 0;

            const addStop = (val: number, color: string) => {
                if (val <= 0.001) return;
                const nextPos = currentPos + (val * 100);
                stops.push(`${color} ${currentPos}% ${nextPos}%`);
                currentPos = nextPos;
            };

            if (combo.strategy.allIn) addStop(combo.strategy.allIn, theme.colors.actions.allIn);
            if (combo.strategy.raise) addStop(combo.strategy.raise, theme.colors.actions.raise);
            if (combo.strategy.betHuge) addStop(combo.strategy.betHuge, theme.colors.actions.betOver);
            if (combo.strategy.betLarge) addStop(combo.strategy.betLarge, theme.colors.actions.betLarge);
            if (combo.strategy.betMedium) addStop(combo.strategy.betMedium, theme.colors.actions.betMedium);
            if (combo.strategy.betSmall) addStop(combo.strategy.betSmall, theme.colors.actions.betSmall);
            if (combo.strategy.call) addStop(combo.strategy.call, theme.colors.actions.call);
            if (combo.strategy.check) addStop(combo.strategy.check, theme.colors.actions.check);
            if (combo.strategy.fold) addStop(combo.strategy.fold, theme.colors.actions.fold);

            if (stops.length === 0) return { background: theme.colors.actions.fold };
            return { background: `linear-gradient(to right, ${stops.join(', ')})` };
        }

        return { background: '#333' };
    };

    // Get strategy actions for display
    const getStrategyActions = (strategy: { [key: string]: number }) => {
        const actions: { name: string; value: number }[] = [];
        
        if (strategy.allIn !== undefined) actions.push({ name: 'Allin', value: strategy.allIn * 100 });
        if (strategy.raise !== undefined) actions.push({ name: 'Raise', value: strategy.raise * 100 });
        if (strategy.betHuge !== undefined) actions.push({ name: 'Bet 150%', value: strategy.betHuge * 100 });
        if (strategy.betLarge !== undefined) actions.push({ name: 'Bet 75%', value: strategy.betLarge * 100 });
        if (strategy.betMedium !== undefined) actions.push({ name: 'Bet 50%', value: strategy.betMedium * 100 });
        if (strategy.betSmall !== undefined) actions.push({ name: 'Bet 33%', value: strategy.betSmall * 100 });
        if (strategy.call !== undefined) actions.push({ name: 'Call', value: strategy.call * 100 });
        if (strategy.check !== undefined) actions.push({ name: 'Check', value: strategy.check * 100 });
        if (strategy.fold !== undefined) actions.push({ name: 'Fold', value: strategy.fold * 100 });
        
        return actions.filter(a => a.value > 0.1);
    };

    const getGridConfig = () => {
        switch (combos.type) {
            case 'suited': return { cols: 2, rows: 2 };
            case 'pair': return { cols: 3, rows: 2 };
            case 'offsuit': return { cols: 3, rows: 4 };
            default: return { cols: 3, rows: 4 };
        }
    };

    const { cols } = getGridConfig();
    const gridColsClass = cols === 2 ? 'grid-cols-2' : 'grid-cols-3';

    if (!selectedHand) {
        return (
            <div className="flex flex-col h-full bg-[#1a1d24]">
                <div className="flex items-center gap-1 text-sm border-b border-gray-800 pb-0 mb-2">
                    <span className="text-white font-medium px-3 py-2 border-b-2 border-white cursor-pointer">
                        Hands
                    </span>
                </div>
                <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
                    Click a hand in the matrix to see combo details
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-[#1a1d24]">
            {/* Header */}
            <div className="flex items-center justify-between px-2 py-2 border-b border-gray-800">
                <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-lg">{combos.handId}</span>
                    <span className="text-xs text-gray-500 capitalize px-2 py-0.5 bg-gray-800 rounded">
                        {mode}
                    </span>
                    {/* Lock Icon */}
                    <button
                        onClick={onToggleLock}
                        className={`p-1 rounded transition-colors ${
                            isLocked 
                                ? 'text-yellow-400 hover:text-yellow-300 bg-yellow-400/10' 
                                : 'text-gray-500 hover:text-gray-300'
                        }`}
                        title={isLocked ? 'Unlock selection' : 'Lock selection'}
                    >
                        {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                    </button>
                </div>
                <span className="text-xs text-gray-500">
                    {combos.list.filter(c => c.isActive).length} / {combos.list.length} combos
                </span>
            </div>

            {/* Combo Grid */}
            <div className="overflow-y-auto flex-1 p-1">
                <div className={`grid ${gridColsClass} gap-1`}>
                    {combos.list.map((c, i) => {
                        const cellStyle = renderCellStyle(c);
                        const heightPercent = Math.min(100, Math.max(0, c.range * 100));
                        const strategyActions = getStrategyActions(c.strategy);

                        return (
                            <div
                                key={i}
                                className={`
                                    relative flex flex-col overflow-hidden rounded border
                                    ${c.isBlocked 
                                        ? 'bg-[#20242d] border-gray-700' 
                                        : c.isActive 
                                            ? 'bg-white border-gray-300 cursor-pointer hover:border-gray-400' 
                                            : 'bg-[#20242d] border-gray-700'
                                    }
                                `}
                                style={{ minHeight: mode === 'strategy' ? '110px' : '80px' }}
                            >
                                {/* Range Bar from bottom */}
                                {c.isActive && c.range > 0 && (
                                    <div
                                        className="absolute bottom-0 left-0 w-full transition-all duration-300"
                                        style={{
                                            height: `${heightPercent}%`,
                                            ...cellStyle
                                        }}
                                    />
                                )}

                                {/* Content overlay */}
                                <div className="relative z-10 flex flex-col h-full p-1.5">
                                    {/* Card Header */}
                                    <div className="flex justify-between items-center">
                                        <div className={`flex items-center gap-0.5 px-1 py-0.5 rounded ${
                                            c.isBlocked || !c.isActive ? 'bg-transparent' : 'bg-white/60'
                                        }`}>
                                            <span className={`font-bold text-sm ${c.isBlocked ? 'text-gray-600' : 'text-gray-900'}`}>
                                                {c.c1.rank}
                                            </span>
                                            <span className={`text-sm ${c.isBlocked ? 'text-gray-600' : suitColors[c.c1.suit]}`}>
                                                {suitIcons[c.c1.suit]}
                                            </span>
                                            <span className={`font-bold text-sm ${c.isBlocked ? 'text-gray-600' : 'text-gray-900'}`}>
                                                {c.c2.rank}
                                            </span>
                                            <span className={`text-sm ${c.isBlocked ? 'text-gray-600' : suitColors[c.c2.suit]}`}>
                                                {suitIcons[c.c2.suit]}
                                            </span>
                                        </div>
                                        {/* Right side: only show % for strategy mode */}
                                        {c.isActive && mode === 'strategy' && (
                                            <span className="text-[10px] font-mono text-gray-700 font-bold">%</span>
                                        )}
                                    </div>

                                    {/* Content area */}
                                    {c.isActive && (
                                        <div className="flex-1 flex flex-col justify-center mt-1">
                                            {/* Strategy mode: show action list */}
                                            {mode === 'strategy' && strategyActions.length > 0 && (
                                                <div className="flex flex-col gap-[1px]">
                                                    {strategyActions.slice(0, 5).map((action, idx) => (
                                                        <div key={idx} className="flex justify-between items-center text-[10px] px-0.5">
                                                            <span className="text-gray-800 font-medium">{action.name}</span>
                                                            <span className="text-gray-900 font-bold">{action.value.toFixed(0)}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Range/EV/Equity mode: show stats list */}
                                            {mode !== 'strategy' && (
                                                <div className="flex flex-col gap-[2px]">
                                                    <div className="flex justify-between items-center text-[11px] px-0.5">
                                                        <span className="text-gray-700">Range</span>
                                                        <span className="text-gray-900 font-bold font-mono">{c.range.toFixed(2)}</span>
                                                    </div>
                                                    <div className="flex justify-between items-center text-[11px] px-0.5">
                                                        <span className="text-gray-700">EV</span>
                                                        <span className="text-gray-900 font-bold font-mono">{c.ev.toFixed(2)}</span>
                                                    </div>
                                                    {/* Only show EQ for non-preflop */}
                                                    {!isPreflop && (
                                                        <div className="flex justify-between items-center text-[11px] px-0.5">
                                                            <span className="text-gray-700">EQ</span>
                                                            <span className="text-gray-900 font-bold font-mono">{c.eq.toFixed(1)}%</span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Blocked indicator */}
                                    {c.isBlocked && (
                                        <div className="flex-1 flex items-center justify-center">
                                            <span className="text-xs text-gray-600">BLOCKED</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Footer */}
            <div className="px-2 py-1.5 border-t border-gray-800 text-xs text-gray-500">
                <div className="flex items-center justify-between">
                    <span>{combos.type === 'suited' ? '2×2' : combos.type === 'pair' ? '2×3' : '4×3'} grid</span>
                    <span>{combos.list.filter(c => c.isBlocked).length} blocked</span>
                </div>
            </div>
        </div>
    );
};
