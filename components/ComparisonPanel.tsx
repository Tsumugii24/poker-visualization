import React, { useMemo, useState } from 'react';
import { HandCombo, Player } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { Bookmark, ChevronDown } from 'lucide-react';

interface ComparisonPanelProps {
    gridOOP: HandCombo[];
    gridIP: HandCombo[];
    isPreflop?: boolean;
}

type ViewType = 'hands' | 'draws';

const HAND_CATEGORIES = [
    { key: 'straight', label: 'Straight' },
    { key: 'set', label: 'Set' },
    { key: 'twoPair', label: 'Two pair' },
    { key: 'overpair', label: 'Overpair' },
    { key: 'topPair', label: 'Top pair' },
    { key: 'secondPair', label: 'Second pair' },
    { key: 'thirdPair', label: 'Third pair' },
    { key: 'aceHigh', label: 'Ace high' },
    { key: 'kingHigh', label: 'King high' },
    { key: 'noMadeHand', label: 'No made hand' },
];

const DRAW_CATEGORIES = [
    { key: 'oesd', label: 'OESD' },
    { key: 'gutshot', label: 'Gutshot' },
    { key: 'bdfd', label: 'BDFD 2 cards' },
    { key: 'noDraw', label: 'No draw' },
];

export const ComparisonPanel: React.FC<ComparisonPanelProps> = ({ gridOOP, gridIP, isPreflop = false }) => {
    const { theme } = useTheme();
    const [viewType, setViewType] = useState<ViewType>('hands');
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const calculateStats = (grid: HandCombo[]) => {
        let totalWeight = 0;
        let weightedEV = 0;
        let weightedEquity = 0;
        let combos = 0;

        grid.forEach(hand => {
            if (hand.rangeWeight > 0) {
                const w = hand.rangeWeight;
                const handCombos = hand.type === 'suited' ? 4 : hand.type === 'pair' ? 6 : 12;
                const actualCombos = w * handCombos;

                totalWeight += actualCombos;
                combos += actualCombos;
                weightedEV += hand.ev * actualCombos;
                weightedEquity += hand.equity * actualCombos;
            }
        });

        if (totalWeight === 0) return { ev: 0, equity: 0, combos: 0, eqr: 0 };

        return {
            ev: weightedEV / totalWeight,
            equity: weightedEquity / totalWeight,
            combos,
            eqr: (weightedEquity / totalWeight) // Simplified EQR
        };
    };

    // Generate mock hand/draw category data
    const generateCategoryData = () => {
        const handData: Record<string, { oop: number; ip: number }> = {};
        const drawData: Record<string, { oop: number; ip: number }> = {};

        // Mock data for hands
        HAND_CATEGORIES.forEach(cat => {
            handData[cat.key] = {
                oop: Math.random() * 30,
                ip: Math.random() * 50
            };
        });

        // Mock data for draws
        DRAW_CATEGORIES.forEach(cat => {
            drawData[cat.key] = {
                oop: Math.random() * 60,
                ip: Math.random() * 60
            };
        });

        return { handData, drawData };
    };

    const statsOOP = useMemo(() => calculateStats(gridOOP), [gridOOP]);
    const statsIP = useMemo(() => calculateStats(gridIP), [gridIP]);
    const categoryData = useMemo(() => generateCategoryData(), [gridOOP, gridIP]);

    const renderStatBar = (label: string, oopVal: number, ipVal: number, showPercent: boolean = false) => {
        const max = Math.max(Math.abs(oopVal), Math.abs(ipVal), 1);
        const oopWidth = (Math.abs(oopVal) / max) * 100;
        const ipWidth = (Math.abs(ipVal) / max) * 100;

        return (
            <div className="flex items-center gap-1 text-xs mb-2">
                <div className="w-16 text-right font-mono" style={{ color: theme.colors.players.oop }}>
                    {oopVal.toFixed(1)}{showPercent ? '%' : ''}
                </div>
                
                <div className="flex-1 flex items-center gap-0.5">
                    <div className="flex-1 flex justify-end">
                        <div 
                            style={{ width: `${Math.min(100, oopWidth)}%`, backgroundColor: theme.colors.players.oop }} 
                            className="h-2 rounded-l-sm"
                        />
                    </div>
                    
                    <div className="w-12 text-center text-[10px] text-gray-500 font-bold uppercase">
                        {label}
                    </div>

                    <div className="flex-1 flex justify-start">
                        <div 
                            style={{ width: `${Math.min(100, ipWidth)}%`, backgroundColor: theme.colors.players.ip }} 
                            className="h-2 rounded-r-sm"
                        />
                    </div>
                </div>

                <div className="w-16 text-right font-mono" style={{ color: theme.colors.players.ip }}>
                    {ipVal.toFixed(1)}{showPercent ? '%' : ''}
                </div>
            </div>
        );
    };

    const renderCategoryBar = (label: string, oopVal: number, ipVal: number) => {
        const maxVal = 100;
        const oopWidth = (oopVal / maxVal) * 100;
        const ipWidth = (ipVal / maxVal) * 100;

        return (
            <div className="flex items-center gap-1 text-[11px] mb-1.5">
                <div className="w-10 text-right font-mono" style={{ color: theme.colors.players.oop }}>
                    {oopVal.toFixed(1)}%
                </div>
                
                <div className="flex-1 flex items-center gap-0.5">
                    <div className="flex-1 flex justify-end bg-gray-800/50 h-2 rounded-l-sm overflow-hidden">
                        <div 
                            style={{ width: `${Math.min(100, oopWidth)}%`, backgroundColor: theme.colors.players.oop }} 
                            className="h-full"
                        />
                    </div>
                    
                    <div className="w-20 text-center text-[10px] text-gray-400 font-medium truncate px-0.5">
                        {label}
                    </div>

                    <div className="flex-1 flex justify-start bg-gray-800/50 h-2 rounded-r-sm overflow-hidden">
                        <div 
                            style={{ width: `${Math.min(100, ipWidth)}%`, backgroundColor: theme.colors.players.ip }} 
                            className="h-full"
                        />
                    </div>
                </div>

                <div className="w-10 text-left font-mono" style={{ color: theme.colors.players.ip }}>
                    {ipVal.toFixed(1)}%
                </div>
            </div>
        );
    };

    const categories = viewType === 'hands' ? HAND_CATEGORIES : DRAW_CATEGORIES;
    const data = viewType === 'hands' ? categoryData.handData : categoryData.drawData;

    return (
        <div className="w-[220px] flex flex-col bg-[#0f1115] border-x border-gray-800 px-2 py-2 shrink-0">
            {/* Header Stats Row */}
            <div className="flex justify-between items-center text-xs text-gray-500 mb-1 px-1">
                <span className="font-mono" style={{ color: theme.colors.players.oop }}>{statsOOP.combos.toFixed(1)}</span>
                <span className="text-gray-600">Combos</span>
                <span className="font-mono" style={{ color: theme.colors.players.ip }}>{statsIP.combos.toFixed(1)}</span>
            </div>

            {/* Combo Bar */}
            <div className="flex h-2 rounded overflow-hidden mb-3 bg-gray-800">
                <div 
                    className="h-full" 
                    style={{ 
                        width: `${(statsOOP.combos / (statsOOP.combos + statsIP.combos || 1)) * 100}%`,
                        backgroundColor: theme.colors.players.oop 
                    }} 
                />
                <div 
                    className="h-full" 
                    style={{ 
                        width: `${(statsIP.combos / (statsOOP.combos + statsIP.combos || 1)) * 100}%`,
                        backgroundColor: theme.colors.players.ip 
                    }} 
                />
            </div>

            {/* Main Stats */}
            {renderStatBar('EV', statsOOP.ev, statsIP.ev, false)}
            {renderStatBar('Equity', statsOOP.equity, statsIP.equity, true)}

            <div className="my-2 border-b border-gray-800" />

            {/* Preflop placeholder for bottom section */}
            {isPreflop ? (
                <div className="flex-1 flex flex-col items-center justify-center">
                    <p className="text-sm text-gray-400 text-center mb-4">
                        Select a post-flop spot to see more info.
                    </p>
                    <button className="flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 rounded px-3 py-2 transition-colors">
                        <Bookmark className="w-4 h-4" />
                        <span className="font-medium">SELECT POSTFLOP</span>
                    </button>
                </div>
            ) : (
                <>
                    {/* View Type Selector */}
                    <div className="relative mb-2">
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="w-full flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 rounded px-3 py-1.5 transition-colors"
                        >
                            <span className="font-medium capitalize">{viewType}</span>
                            <ChevronDown className={`w-3 h-3 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {dropdownOpen && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-[#1a1d24] border border-gray-700 rounded overflow-hidden z-20">
                                <button
                                    onClick={() => { setViewType('hands'); setDropdownOpen(false); }}
                                    className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-700 ${viewType === 'hands' ? 'text-green-400 bg-[#252830]' : 'text-gray-400'}`}
                                >
                                    Hands
                                </button>
                                <button
                                    onClick={() => { setViewType('draws'); setDropdownOpen(false); }}
                                    className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-700 ${viewType === 'draws' ? 'text-green-400 bg-[#252830]' : 'text-gray-400'}`}
                                >
                                    Draws
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Category Breakdown */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {categories.map(cat => (
                            <div key={cat.key}>
                                {renderCategoryBar(cat.label, data[cat.key]?.oop || 0, data[cat.key]?.ip || 0)}
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};
