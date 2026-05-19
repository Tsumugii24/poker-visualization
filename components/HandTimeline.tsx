import React, { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Card, Street, Player, TimelineEvent } from '../types';
import { ChevronRight, ChevronDown, Save, Flag, ChevronLeft } from 'lucide-react';

interface HandTimelineProps {
    events: TimelineEvent[];
    currentEventId: string | null;
    onEventClick: (event: TimelineEvent) => void;
    onActionSelect: (event: TimelineEvent, action: string) => void;
}

const StreetCard: React.FC<{ card: Card }> = ({ card }) => {
    const getBgColor = (suit: string) => {
        switch (suit) {
            case 'd': return 'bg-blue-600';
            case 'h': return 'bg-red-600';
            case 'c': return 'bg-green-600';
            case 's': return 'bg-slate-700';
            default: return 'bg-gray-700';
        }
    };

    return (
        <div className={`w-8 h-11 md:w-9 md:h-12 ${getBgColor(card.suit)} rounded flex items-center justify-center text-white font-bold text-base md:text-lg shadow-sm border border-black/10`}>
            {card.rank}
        </div>
    );
};

export const HandTimeline: React.FC<HandTimelineProps> = ({
    events,
    currentEventId,
    onEventClick,
    onActionSelect
}) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    // Scroll State
    const [showLeftArrow, setShowLeftArrow] = useState(false);
    const [showRightArrow, setShowRightArrow] = useState(false);
    const animationRef = useRef<number | null>(null);

    // Dropdown Portal State
    const [dropdown, setDropdown] = useState<{
        isOpen: boolean;
        rect: DOMRect | null;
        event: TimelineEvent | null;
    }>({ isOpen: false, rect: null, event: null });

    const checkScroll = () => {
        if (scrollRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
            setShowLeftArrow(scrollLeft > 1);
            setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 1);
        }
    };

    // Auto scroll to right when events change
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
            checkScroll();
        }
    }, [events.length]);

    // Check scroll on resize
    useEffect(() => {
        window.addEventListener('resize', checkScroll);
        return () => window.removeEventListener('resize', checkScroll);
    }, []);

    // Close dropdown on global click or scroll
    useEffect(() => {
        const close = () => setDropdown(prev => ({ ...prev, isOpen: false }));
        window.addEventListener('click', close);
        window.addEventListener('resize', close);
        const scrollContainer = scrollRef.current;
        if (scrollContainer) scrollContainer.addEventListener('scroll', close);

        return () => {
            window.removeEventListener('click', close);
            window.removeEventListener('resize', close);
            if (scrollContainer) scrollContainer.removeEventListener('scroll', close);
        };
    }, []);

    const handleActionBoxClick = (e: React.MouseEvent, ev: TimelineEvent) => {
        e.stopPropagation();
        onEventClick(ev); // Set active

        // Only show dropdown if actionOptions exists and has items (not locked)
        const hasOptions = ev.actionOptions && ev.actionOptions.length > 0;
        
        if (ev.type === 'action' && hasOptions && !ev.isComplete) {
            const rect = e.currentTarget.getBoundingClientRect();
            setDropdown({
                isOpen: true,
                rect,
                event: ev
            });
        } else if (ev.type === 'action' && ev.isComplete && hasOptions) {
            const rect = e.currentTarget.getBoundingClientRect();
            setDropdown({
                isOpen: true,
                rect,
                event: ev
            });
        }
    };

    const handleScrollHover = (direction: 'left' | 'right') => {
        if (animationRef.current) cancelAnimationFrame(animationRef.current);

        const scroll = () => {
            if (!scrollRef.current) return;
            const speed = 10;

            if (direction === 'left') {
                scrollRef.current.scrollLeft -= speed;
            } else {
                scrollRef.current.scrollLeft += speed;
            }

            checkScroll();

            const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
            const canStillScroll = direction === 'left'
                ? scrollLeft > 0
                : scrollLeft < scrollWidth - clientWidth - 1;

            if (canStillScroll) {
                animationRef.current = requestAnimationFrame(scroll);
            }
        };

        animationRef.current = requestAnimationFrame(scroll);
    };

    const stopScrollHover = () => {
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
            animationRef.current = null;
        }
    };

    return (
        <>
            <div className="w-full bg-[#13151b] border-b border-gray-800 overflow-hidden relative group/timeline">

                {/* Left Scroll Arrow Overlay */}
                {showLeftArrow && (
                    <div
                        className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[#13151b] via-[#13151b]/90 to-transparent z-20 flex items-center justify-start pl-2 cursor-pointer transition-opacity"
                        onMouseEnter={() => handleScrollHover('left')}
                        onMouseLeave={stopScrollHover}
                    >
                        <ChevronLeft className="text-gray-400 hover:text-white drop-shadow-lg" size={24} />
                    </div>
                )}

                {/* Timeline Container */}
                <div
                    ref={scrollRef}
                    onScroll={checkScroll}
                    className="flex items-center gap-2 p-3 overflow-x-auto no-scrollbar min-h-[100px]"
                >
                    {events.map((ev, index) => {
                        const isActive = ev.id === currentEventId;

                        if (ev.type === 'end') {
                            return (
                                <div
                                    key={ev.id}
                                    className={`
                                flex-shrink-0 w-16 md:w-20 h-18 md:h-22 rounded transition-all border
                                flex flex-col justify-center items-center gap-1.5
                                ${isActive
                                            ? 'bg-gray-800 border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.15)] z-10'
                                            : 'bg-[#1e2229] border-gray-700'
                                        }
                            `}
                                    style={{ height: '72px' }}
                                >
                                    <span className="text-gray-400 text-sm font-bold">GG</span>
                                    <Save size={18} className="text-gray-500" />
                                </div>
                            );
                        }

                        if (ev.type === 'street') {
                            return (
                                <div
                                    key={ev.id}
                                    onClick={(e) => { e.stopPropagation(); onEventClick(ev); }}
                                    className={`
                                flex-shrink-0 px-3 rounded cursor-pointer transition-all border flex flex-col justify-center gap-1.5 min-w-[70px]
                                ${isActive
                                            ? 'bg-gray-800 border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.15)] z-10'
                                            : 'bg-[#1e2229] border-gray-700 hover:border-gray-600'
                                        }
                            `}
                                    style={{ height: '72px' }}
                                >
                                    <div className="flex justify-between items-center w-full px-0.5 mb-0.5">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase">{ev.street}</span>
                                        <span className="text-[10px] text-gray-500 font-mono">{ev.pot}bb</span>
                                    </div>
                                    <div className="flex gap-1 justify-center">
                                        {ev.cards && ev.cards.length > 0 ? (
                                            ev.cards.map((c, i) => <StreetCard key={i} card={c} />)
                                        ) : (
                                            <span className="text-gray-500 text-[10px] italic border border-dashed border-gray-600 rounded px-1 py-1">Select Cards</span>
                                        )}
                                    </div>
                                </div>
                            );
                        }

                        if (ev.type === 'action') {
                            const label = ev.player === 'IP' ? 'BTN' : 'BB';
                            const mainText = ev.action || 'Select Action';
                            const parts = mainText.split(' ');
                            const actionName = parts[0];
                            const amt = parts[1] ? `(${parts[1]})` : '';
                            const isSelectMode = !ev.action;

                            // Calculate Stack (100 - Chips In)
                            const actor = ev.player || 'OOP';
                            // Default bets: IP=0, OOP=1 (BB)
                            const defaultBet = actor === 'IP' ? 0 : 1;
                            const betAmount = ev.bets?.[actor] ?? defaultBet;
                            const remainingStack = Math.round((100 - betAmount) * 10) / 10;

                            return (
                                <div key={ev.id} className="relative group">
                                    <div
                                        onClick={(e) => handleActionBoxClick(e, ev)}
                                        className={`
                                    flex-shrink-0 w-32 md:w-36 rounded cursor-pointer transition-all border
                                    flex flex-col justify-between p-2 relative overflow-hidden
                                    ${isActive
                                                ? 'bg-gray-800 border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.15)] z-10'
                                                : 'bg-[#1e2229] border-gray-700 hover:border-gray-600'
                                            }
                                    ${!ev.isComplete ? 'border-dashed border-gray-600' : ''}
                                `}
                                        style={{ height: '72px' }}
                                    >
                                        <div className="flex justify-between items-center text-[11px] text-gray-400 font-mono leading-none">
                                            <span className={`font-bold ${ev.player === 'OOP' ? 'text-indigo-400' : 'text-emerald-400'}`}>{label}</span>
                                            <span>{remainingStack}bb</span>
                                        </div>

                                        <div className="flex flex-col justify-center h-full">
                                            <div className={`text-sm md:text-base font-bold truncate flex items-center justify-between ${isActive || ev.isComplete ? 'text-white' : 'text-gray-400'}`}>
                                                <span className={isSelectMode ? "italic text-cyan-400" : ""}>{actionName} {amt}</span>
                                                {isActive && <ChevronDown size={14} className="opacity-50" />}
                                            </div>
                                        </div>

                                        {/* Connector Arrow */}
                                        <div className="absolute -right-2 top-1/2 transform -translate-y-1/2 text-gray-800 z-0">
                                            <ChevronRight size={18} />
                                        </div>
                                    </div>
                                </div>
                            );
                        }
                        return null;
                    })}
                    <div className="w-20 flex-shrink-0"></div>
                </div>

                {/* Right Scroll Arrow Overlay */}
                {showRightArrow && (
                    <div
                        className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[#13151b] via-[#13151b]/90 to-transparent z-20 flex items-center justify-end pr-2 cursor-pointer transition-opacity"
                        onMouseEnter={() => handleScrollHover('right')}
                        onMouseLeave={stopScrollHover}
                    >
                        <ChevronRight className="text-gray-400 hover:text-white drop-shadow-lg" size={24} />
                    </div>
                )}

            </div>

            {/* Render Dropdown via Portal */}
            {dropdown.isOpen && dropdown.event && dropdown.rect && createPortal(
                <div
                    className="fixed z-[9999] bg-[#1a1d24] border border-gray-700 rounded shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-75"
                    style={{
                        top: dropdown.rect.bottom + 6,
                        left: dropdown.rect.left,
                        minWidth: Math.max(dropdown.rect.width, 140)
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {dropdown.event.actionOptions?.map(opt => (
                        <button
                            key={opt.value}
                            onClick={() => {
                                onActionSelect(dropdown.event!, opt.value);
                                setDropdown({ isOpen: false, rect: null, event: null });
                            }}
                            className="px-4 py-2.5 text-left text-sm text-gray-300 hover:bg-blue-600 hover:text-white transition-colors border-b border-gray-800 last:border-0 flex justify-between items-center group"
                        >
                            <span>{opt.label}</span>
                        </button>
                    ))}
                </div>,
                document.body
            )}
        </>
    );
};
