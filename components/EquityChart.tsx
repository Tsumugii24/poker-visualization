import React, { useMemo, useState, useRef, useCallback } from 'react';
import { HandCombo } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { Bookmark } from 'lucide-react';

interface EquityChartProps {
    gridOOP: HandCombo[];
    gridIP: HandCombo[];
    isPreflop?: boolean;
}

interface DetailedCombo {
    handId: string;
    card1: { rank: string; suit: string };
    card2: { rank: string; suit: string };
    equity: number;
    weight: number;
}

interface ComboPoint {
    x: number; // 0-100 percentage
    y: number; // equity 0-100
    combo: DetailedCombo;
    cumWeight: number;
}

// Chart constants
const CHART_WIDTH = 1000;
const CHART_HEIGHT = 320;
const PADDING = { left: 45, right: 15, top: 15, bottom: 35 };
const INNER_WIDTH = CHART_WIDTH - PADDING.left - PADDING.right;
const INNER_HEIGHT = CHART_HEIGHT - PADDING.top - PADDING.bottom;

const SUITS = ['h', 's', 'd', 'c'];
const SUIT_SYMBOLS: Record<string, string> = { 'h': '♥', 'd': '♦', 's': '♠', 'c': '♣' };
const SUIT_COLORS: Record<string, string> = { 'h': '#ef4444', 'd': '#3b82f6', 's': '#374151', 'c': '#22c55e' };

export const EquityChart: React.FC<EquityChartProps> = ({ gridOOP, gridIP, isPreflop = false }) => {
    const { theme } = useTheme();
    const svgRef = useRef<SVGSVGElement>(null);
    const [hoverX, setHoverX] = useState<number | null>(null);
    const [tooltipData, setTooltipData] = useState<{
        oop: DetailedCombo | null;
        ip: DetailedCombo | null;
        x: number;
        y: number;
    } | null>(null);

    // Clamp equity to 0-100 range
    const clampEquity = (equity: number) => Math.min(100, Math.max(0, equity));

    // Expand a HandCombo into detailed combos with suits
    const expandHand = (hand: HandCombo): DetailedCombo[] => {
        const combos: DetailedCombo[] = [];
        const ranks = hand.id.match(/[AKQJT98765432]/g) || [];
        
        if (hand.type === 'pair') {
            // Pair: 6 combos (e.g., AA -> AhAs, AhAd, AhAc, AsAd, AsAc, AdAc)
            for (let i = 0; i < SUITS.length; i++) {
                for (let j = i + 1; j < SUITS.length; j++) {
                    combos.push({
                        handId: hand.id,
                        card1: { rank: ranks[0], suit: SUITS[i] },
                        card2: { rank: ranks[0], suit: SUITS[j] },
                        equity: clampEquity(hand.equity + (Math.random() - 0.5) * 5),
                        weight: hand.rangeWeight
                    });
                }
            }
        } else if (hand.type === 'suited') {
            // Suited: 4 combos (e.g., AKs -> AhKh, AsKs, AdKd, AcKc)
            for (const suit of SUITS) {
                combos.push({
                    handId: hand.id,
                    card1: { rank: ranks[0], suit },
                    card2: { rank: ranks[1], suit },
                    equity: clampEquity(hand.equity + (Math.random() - 0.5) * 5),
                    weight: hand.rangeWeight
                });
            }
        } else {
            // Offsuit: 12 combos
            for (let i = 0; i < SUITS.length; i++) {
                for (let j = 0; j < SUITS.length; j++) {
                    if (i !== j) {
                        combos.push({
                            handId: hand.id,
                            card1: { rank: ranks[0], suit: SUITS[i] },
                            card2: { rank: ranks[1], suit: SUITS[j] },
                            equity: clampEquity(hand.equity + (Math.random() - 0.5) * 5),
                            weight: hand.rangeWeight
                        });
                    }
                }
            }
        }
        
        return combos;
    };

    // Process range data into sorted points with detailed combos
    const processedData = useMemo(() => {
        const processRange = (grid: HandCombo[]): ComboPoint[] => {
            const allCombos: DetailedCombo[] = [];
            
            grid.forEach(hand => {
                if (hand.rangeWeight > 0) {
                    const expanded = expandHand(hand);
                    allCombos.push(...expanded);
                }
            });

            // Sort by equity (ascending: lowest first at x=0)
            allCombos.sort((a, b) => a.equity - b.equity);

            const totalCombos = allCombos.length;
            
            const points: ComboPoint[] = [];

            allCombos.forEach((combo, idx) => {
                // Each combo gets equal space
                const x = ((idx + 0.5) / totalCombos) * 100;

                points.push({
                    x,
                    y: Math.min(100, Math.max(0, combo.equity)),
                    combo,
                    cumWeight: idx + 1
                });
            });

            return points;
        };

        const oopPoints = processRange(gridOOP);
        const ipPoints = processRange(gridIP);

        const maxPoints = Math.max(oopPoints.length, ipPoints.length);
        const stepSize = maxPoints > 0 ? 100 / maxPoints : 1;

        return { oopPoints, ipPoints, stepSize };
    }, [gridOOP, gridIP]);

    // Find closest point on a line for a given x
    const findClosestPoint = useCallback((points: ComboPoint[], x: number): ComboPoint | null => {
        if (points.length === 0) return null;

        let closest = points[0];
        let minDist = Math.abs(points[0].x - x);

        for (const point of points) {
            const dist = Math.abs(point.x - x);
            if (dist < minDist) {
                minDist = dist;
                closest = point;
            }
        }

        return closest;
    }, []);

    // Handle mouse move
    const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        if (!svgRef.current || isPreflop) return;

        const rect = svgRef.current.getBoundingClientRect();
        const scaleX = CHART_WIDTH / rect.width;
        
        const mouseX = (e.clientX - rect.left) * scaleX;
        const mouseY = e.clientY - rect.top;
        
        // Convert to percentage (0-100)
        let xPercent = ((mouseX - PADDING.left) / INNER_WIDTH) * 100;
        xPercent = Math.max(0, Math.min(100, xPercent));

        // Snap to step
        const { stepSize, oopPoints, ipPoints } = processedData;
        const snappedX = Math.round(xPercent / stepSize) * stepSize;

        setHoverX(snappedX);

        // Find closest points
        const oopPoint = findClosestPoint(oopPoints, snappedX);
        const ipPoint = findClosestPoint(ipPoints, snappedX);

        if (oopPoint || ipPoint) {
            setTooltipData({
                oop: oopPoint ? oopPoint.combo : null,
                ip: ipPoint ? ipPoint.combo : null,
                x: e.clientX - rect.left,
                y: mouseY
            });
        }
    }, [processedData, findClosestPoint, isPreflop]);

    const handleMouseLeave = useCallback(() => {
        setHoverX(null);
        setTooltipData(null);
    }, []);

    // Convert percentage to SVG coordinates
    const toSvgX = (percent: number) => PADDING.left + (percent / 100) * INNER_WIDTH;
    const toSvgY = (equity: number) => PADDING.top + INNER_HEIGHT - (equity / 100) * INNER_HEIGHT;

    // Format combo with suit symbols
    const formatCombo = (combo: DetailedCombo) => {
        return (
            <span className="inline-flex items-center">
                <span>{combo.card1.rank}</span>
                <span style={{ color: SUIT_COLORS[combo.card1.suit] }}>{SUIT_SYMBOLS[combo.card1.suit]}</span>
                <span>{combo.card2.rank}</span>
                <span style={{ color: SUIT_COLORS[combo.card2.suit] }}>{SUIT_SYMBOLS[combo.card2.suit]}</span>
            </span>
        );
    };

    // Preflop placeholder
    if (isPreflop) {
        return (
            <div className="w-full h-[400px] bg-[#0f1115] border-t border-gray-800 flex flex-col">
                <div className="flex items-center justify-between px-3 py-2 border-b border-gray-800/50">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-gray-400">Equity Chart</span>
                    </div>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center">
                    <p className="text-sm text-gray-400 text-center mb-4">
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

    const { oopPoints, ipPoints } = processedData;

    // Generate path strings
    const generateLinePath = (points: ComboPoint[]) => {
        if (points.length === 0) return '';
        return points.map((p, i) => {
            const x = toSvgX(p.x);
            const y = toSvgY(p.y);
            return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
        }).join(' ');
    };

    const generateAreaPath = (points: ComboPoint[]) => {
        if (points.length === 0) return '';
        const linePath = generateLinePath(points);
        const lastX = toSvgX(points[points.length - 1]?.x || 0);
        const firstX = toSvgX(points[0]?.x || 0);
        const bottomY = PADDING.top + INNER_HEIGHT;
        return `${linePath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
    };

    // Get hover equity values for Y-axis labels
    const oopHoverPoint = hoverX !== null ? findClosestPoint(oopPoints, hoverX) : null;
    const ipHoverPoint = hoverX !== null ? findClosestPoint(ipPoints, hoverX) : null;

    return (
        <div className="w-full h-[400px] bg-[#0f1115] border-t border-gray-800 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-gray-800/50">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-400">Equity Chart</span>
                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                    </svg>
                </div>
                <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: theme.colors.players.ip }} />
                        <span className="text-gray-400 font-medium">BTN</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: theme.colors.players.oop }} />
                        <span className="text-gray-400 font-medium">BB</span>
                    </div>
                </div>
            </div>

            {/* Chart */}
            <div className="flex-1 relative">
                <svg
                    ref={svgRef}
                    className="w-full h-full"
                    viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                    preserveAspectRatio="none"
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                >
                    <defs>
                        <linearGradient id="gradOOP" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={theme.colors.players.oop} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={theme.colors.players.oop} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradIP" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={theme.colors.players.ip} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={theme.colors.players.ip} stopOpacity={0} />
                        </linearGradient>
                    </defs>

                    {/* Grid Lines */}
                    {[0, 25, 50, 75, 100].map(val => (
                        <g key={val}>
                            {/* Horizontal grid line */}
                            <line
                                x1={PADDING.left}
                                y1={toSvgY(val)}
                                x2={CHART_WIDTH - PADDING.right}
                                y2={toSvgY(val)}
                                stroke="#1f2937"
                                strokeDasharray="3 3"
                            />
                            {/* Y-axis label - skip 0, will be shared with X-axis */}
                            {val !== 0 && (
                                <text
                                    x={PADDING.left - 6}
                                    y={toSvgY(val) + 3}
                                    fill="#6b7280"
                                    fontSize="8"
                                    textAnchor="end"
                                >
                                    {val}
                                </text>
                            )}
                        </g>
                    ))}

                    {/* X-axis labels */}
                    {[0, 25, 50, 75, 100].map(val => (
                        <text
                            key={`x-${val}`}
                            x={val === 0 ? toSvgX(val) - 3 : toSvgX(val)}
                            y={val === 0 ? CHART_HEIGHT - 12 : CHART_HEIGHT - 12}
                            fill="#6b7280"
                            fontSize="8"
                            textAnchor={val === 0 ? 'end' : 'middle'}
                        >
                            {val}
                        </text>
                    ))}

                    {/* X-axis line */}
                    <line
                        x1={PADDING.left}
                        y1={PADDING.top + INNER_HEIGHT}
                        x2={CHART_WIDTH - PADDING.right}
                        y2={PADDING.top + INNER_HEIGHT}
                        stroke="#374151"
                        strokeWidth={1}
                    />

                    {/* OOP Area */}
                    <path
                        d={generateAreaPath(oopPoints)}
                        fill="url(#gradOOP)"
                    />
                    
                    {/* IP Area */}
                    <path
                        d={generateAreaPath(ipPoints)}
                        fill="url(#gradIP)"
                    />

                    {/* OOP Line */}
                    <path
                        d={generateLinePath(oopPoints)}
                        fill="none"
                        stroke={theme.colors.players.oop}
                        strokeWidth={2}
                    />
                    
                    {/* IP Line */}
                    <path
                        d={generateLinePath(ipPoints)}
                        fill="none"
                        stroke={theme.colors.players.ip}
                        strokeWidth={2}
                    />

                    {/* Hover Line and Points */}
                    {hoverX !== null && (() => {
                        const lineX = toSvgX(hoverX);

                        return (
                            <>
                                {/* Vertical Line */}
                                <line
                                    x1={lineX}
                                    y1={PADDING.top}
                                    x2={lineX}
                                    y2={PADDING.top + INNER_HEIGHT}
                                    stroke="#fff"
                                    strokeWidth={1}
                                    strokeDasharray="4 2"
                                    opacity={0.6}
                                />

                                {/* X-axis label for hover position */}
                                <text
                                    x={lineX}
                                    y={CHART_HEIGHT - 12}
                                    fill="#fff"
                                    fontSize="9"
                                    fontWeight="bold"
                                    textAnchor="middle"
                                >
                                    {hoverX.toFixed(1)}
                                </text>

                                {/* OOP Point */}
                                {oopHoverPoint && (
                                    <>
                                        <circle
                                            cx={toSvgX(oopHoverPoint.x)}
                                            cy={toSvgY(oopHoverPoint.y)}
                                            r={6}
                                            fill={theme.colors.players.oop}
                                            stroke="#fff"
                                            strokeWidth={2}
                                        />
                                        {/* Y-axis label for OOP equity */}
                                        <text
                                            x={PADDING.left - 6}
                                            y={toSvgY(oopHoverPoint.y) + 3}
                                            fill={theme.colors.players.oop}
                                            fontSize="9"
                                            fontWeight="bold"
                                            textAnchor="end"
                                        >
                                            {oopHoverPoint.y.toFixed(1)}
                                        </text>
                                        {/* Horizontal dashed line to Y-axis */}
                                        <line
                                            x1={PADDING.left}
                                            y1={toSvgY(oopHoverPoint.y)}
                                            x2={toSvgX(oopHoverPoint.x) - 8}
                                            y2={toSvgY(oopHoverPoint.y)}
                                            stroke={theme.colors.players.oop}
                                            strokeWidth={1}
                                            strokeDasharray="2 2"
                                            opacity={0.5}
                                        />
                                    </>
                                )}

                                {/* IP Point */}
                                {ipHoverPoint && (
                                    <>
                                        <circle
                                            cx={toSvgX(ipHoverPoint.x)}
                                            cy={toSvgY(ipHoverPoint.y)}
                                            r={6}
                                            fill={theme.colors.players.ip}
                                            stroke="#fff"
                                            strokeWidth={2}
                                        />
                                        {/* Y-axis label for IP equity */}
                                        <text
                                            x={PADDING.left - 6}
                                            y={toSvgY(ipHoverPoint.y) + 3}
                                            fill={theme.colors.players.ip}
                                            fontSize="9"
                                            fontWeight="bold"
                                            textAnchor="end"
                                        >
                                            {ipHoverPoint.y.toFixed(1)}
                                        </text>
                                        {/* Horizontal dashed line to Y-axis */}
                                        <line
                                            x1={PADDING.left}
                                            y1={toSvgY(ipHoverPoint.y)}
                                            x2={toSvgX(ipHoverPoint.x) - 8}
                                            y2={toSvgY(ipHoverPoint.y)}
                                            stroke={theme.colors.players.ip}
                                            strokeWidth={1}
                                            strokeDasharray="2 2"
                                            opacity={0.5}
                                        />
                                    </>
                                )}
                            </>
                        );
                    })()}
                </svg>

                {/* Tooltip */}
                {tooltipData && (() => {
                    const containerWidth = svgRef.current?.getBoundingClientRect().width || 800;
                    const tooltipWidth = 180;
                    const isRightSide = tooltipData.x > containerWidth - tooltipWidth - 30;
                    
                    return (
                        <div
                            className="absolute pointer-events-none bg-[#1a1d24] border border-gray-700 rounded px-3 py-2 text-xs shadow-lg z-50"
                            style={{
                                left: isRightSide ? tooltipData.x - tooltipWidth - 10 : tooltipData.x + 10,
                                top: Math.max(10, tooltipData.y - 70),
                            }}
                        >
                        {tooltipData.oop && (
                            <div className="flex items-center gap-2 mb-1">
                                <span className="w-2 h-2 rounded-full" style={{ background: theme.colors.players.oop }} />
                                <span className="text-gray-400">BB:</span>
                                <span className="font-bold text-white">{formatCombo(tooltipData.oop)}</span>
                                <span className="text-gray-400">{tooltipData.oop.equity.toFixed(1)}%</span>
                            </div>
                        )}
                        {tooltipData.ip && (
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full" style={{ background: theme.colors.players.ip }} />
                                <span className="text-gray-400">BTN:</span>
                                <span className="font-bold text-white">{formatCombo(tooltipData.ip)}</span>
                                <span className="text-gray-400">{tooltipData.ip.equity.toFixed(1)}%</span>
                            </div>
                        )}
                    </div>
                    );
                })()}
            </div>
        </div>
    );
};
