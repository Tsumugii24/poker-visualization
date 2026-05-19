import React, { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { HandMatrix, MatrixMode } from './components/HandMatrix';
import { TableVisualizer } from './components/TableVisualizer';
import { ActionPanel } from './components/ActionPanel';
import { StatsPanel } from './components/StatsPanel';
import { ComparisonPanel } from './components/ComparisonPanel';
import { EquityChart } from './components/EquityChart';
import { HandTimeline } from './components/HandTimeline';
import { CardSelector } from './components/CardSelector';
import { HandCombo, GameState, Player, Street, TimelineEvent, Card } from './types';
import { analyzeSpot } from './services/geminiService';
import { parseRange, generateGrid } from './services/pokerEngine';
import { Bot, Sparkles, Loader2, Bookmark } from 'lucide-react';
import { ViewDropdown } from './components/ViewDropdown';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { SettingsModal } from './components/SettingsModal';
import { AiCoachModal } from './components/AiCoachModal';

const generateId = () => Math.random().toString(36).substr(2, 9);

// Postflop Bet Sizing Configuration
const BET_SIZES: Record<string, Record<string, Record<string, number[]>>> = {
    OOP: {
        Flop: { bet: [33], raise: [50, 100] },
        Turn: { bet: [25, 50, 75, 150], raise: [150], donk: [33] },
        River: { bet: [30, 50, 75, 125, 200], raise: [75, 175], donk: [33] }
    },
    IP: {
        Flop: { bet: [30, 50, 70], raise: [50] },
        Turn: { bet: [50, 80, 150], raise: [75] },
        River: { bet: [30, 50, 75, 125, 200], raise: [75, 175] }
    }
};

const ALLIN_THRESHOLD = 0.5; // Show allin when stack/pot < 0.5
const RAISE_LIMIT = 2; // Max raises per street

// Helper: Generate action options based on configuration
const generateActionOptions = (
    player: 'OOP' | 'IP',
    street: Street,
    facingBet: boolean,
    isDonk: boolean,
    raiseCount: number,
    pot: number,
    effectiveStack: number
): { label: string; value: string }[] => {
    const options: { label: string; value: string }[] = [];
    const config = BET_SIZES[player]?.[street];
    
    if (!config) return options;
    
    const stackToPot = effectiveStack / pot;
    const canRaise = raiseCount < RAISE_LIMIT;
    const showAllin = stackToPot < ALLIN_THRESHOLD || street === 'River';
    
    if (facingBet) {
        // Facing a bet/raise: Fold, Call, Raise options
        options.push({ label: 'Fold', value: 'Fold' });
        options.push({ label: 'Call', value: 'Call' });
        
        if (canRaise && config.raise) {
            config.raise.forEach(size => {
                options.push({ label: `Raise ${size}%`, value: `Raise ${size}%` });
            });
        }
        
        // Allin option
        if (showAllin) {
            options.push({ label: 'Allin', value: 'Allin' });
        }
    } else {
        // First to act or checked to: Check, Bet options
        options.push({ label: 'Check', value: 'Check' });
        
        // Use donk sizes if applicable (OOP after IP checked)
        const betSizes = isDonk && config.donk ? config.donk : config.bet;
        
        if (betSizes) {
            betSizes.forEach(size => {
                options.push({ label: `Bet ${size}%`, value: `Bet ${size}%` });
            });
        }
        
        // Allin option on river
        if (showAllin && street === 'River') {
            options.push({ label: 'Allin', value: 'Allin' });
        }
    }
    
    return options;
};

// Initial Scenario Data
const INITIAL_RANGE_OOP = "AQs,AJs,ATs,A9s,A8s,A7s,A6s,A5s:0.75,A4s:0.75,A3s,A2s,AKo:0.25,KQs,KJs,KTs,K9s,K8s,K7s,K6s,K5s,K4s,K3s,K2s,AQo,KQo,QQ:0.25,QJs,QTs,Q9s,Q8s,Q7s,Q6s,Q5s,Q4s:0.75,Q3s:0.75,Q2s:0.75,AJo,KJo,QJo,JJ:0.75,JTs,J9s,J8s,J7s,J6s,J5s,J4s:0.75,J3s:0.75,J2s:0.75,ATo,KTo,QTo,JTo,TT:0.75,T9s,T8s,T7s:0.984,T6s:0.75,A9o,K9o,Q9o,J9o,T9o,99,98s,97s,96s:0.75,A8o:0.25,98o:0.25,88,87s,86s,85s:0.75,A7o:0.25,87o:0.25,77,76s,75s,74s:0.596,A6o:0.25,76o:0.25,66,65s,64s,A5o:0.25,65o:0.25,55,54s,53s,52s,A4o:0.25,54o:0.25,44:0.996,43s,42s,A3o:0.25,33,32s,A2o:0.25,22";
const INITIAL_RANGE_IP = "AA,AKs,AQs,AJs,ATs,A9s,A8s,A7s,A6s,A5s,A4s,A3s,A2s,AKo,KK,KQs,KJs,KTs,K9s,K8s:0.261,K7s:0.261,K6s:0.261,K5s:0.261,K4s:0.261,K3s:0.261,K2s:0.261,AQo,KQo,QQ,QJs,QTs,Q9s,AJo,KJo,QJo,JJ,JTs,J9s,ATo,KTo:0.261,TT,T9s,T8s:0.002,99,98s,88,87s,77,76s,66,65s,55,54s,44,33,22";

const AppContent: React.FC = () => {
    const { theme } = useTheme();
    const [selectedHand, setSelectedHand] = useState<HandCombo | null>(null);
    const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
    const [isHandLocked, setIsHandLocked] = useState(false);

    const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
    const [isLoadingAi, setIsLoadingAi] = useState(false);
    const [showAiPanel, setShowAiPanel] = useState(false);
    const [showSettings, setShowSettings] = useState(false);

    // Matrix View States
    const [oopView, setOopView] = useState<MatrixMode>('strategy');
    const [ipView, setIpView] = useState<MatrixMode>('strategy');

    // Timeline State
    const [events, setEvents] = useState<TimelineEvent[]>([]);
    const [currentEventId, setCurrentEventId] = useState<string | null>(null);
    const [showCardSelector, setShowCardSelector] = useState<{ isOpen: boolean; eventId: string | null; maxCards: number }>({ isOpen: false, eventId: null, maxCards: 0 });

    // Init Timeline - Fixed Preflop: BTN Raise 2.5 -> BB Call -> Flop
    useEffect(() => {
        // Fixed Preflop sequence (locked, not editable)
        // BTN Raise 2.5
        const evt1: TimelineEvent = {
            id: generateId(),
            type: 'action',
            street: 'Preflop',
            player: 'IP',
            action: 'Raise 2.5',
            pot: 1.5,
            isComplete: true,
            bets: { IP: 2.5, OOP: 1 },
            actionOptions: [] // No options - locked
        };

        // BB Call
        const evt2: TimelineEvent = {
            id: generateId(),
            type: 'action',
            street: 'Preflop',
            player: 'OOP',
            action: 'Call',
            pot: 5.5, // 0.5 (SB dead) + 2.5 (BTN) + 2.5 (BB)
            isComplete: true,
            bets: { IP: 2.5, OOP: 2.5 },
            actionOptions: [] // No options - locked
        };

        // Flop - waiting for card selection
        const evt3: TimelineEvent = {
            id: generateId(),
            type: 'street',
            street: 'Flop',
            pot: 5.5,
            isComplete: false,
            bets: { IP: 2.5, OOP: 2.5 },
            cards: []
        };

        setEvents([evt1, evt2, evt3]);
        setCurrentEventId(evt3.id);
        // Auto-open card selector for Flop
        setShowCardSelector({ isOpen: true, eventId: evt3.id, maxCards: 3 });
    }, []);

    // Derived GameState from Timeline
    const gameState = useMemo<GameState>(() => {
        const idx = events.findIndex(e => e.id === currentEventId);
        const activeEvent = idx >= 0 ? events[idx] : events[events.length - 1];

        if (!activeEvent) return {
            pot: 1.5, stack: 100, board: [], heroPos: 'BB', villainPos: 'BTN', street: 'Preflop', currentActor: 'IP'
        };

        let board: Card[] = [];
        events.forEach((e, i) => {
            if (i <= idx && e.type === 'street' && e.cards) {
                board = [...board, ...e.cards];
            }
        });

        const currentBets = activeEvent.bets || { IP: 0, OOP: 1 };

        return {
            pot: activeEvent.pot,
            stack: 100,
            board,
            heroPos: 'BB',
            villainPos: 'BTN',
            street: activeEvent.street,
            currentActor: activeEvent.type === 'action' && activeEvent.player ? activeEvent.player : 'OOP',
            bets: currentBets,
            stacks: {
                IP: 100 - currentBets.IP,
                OOP: 100 - currentBets.OOP
            }
        };
    }, [events, currentEventId]);

    // View Mode Logic: Force inactive players away from 'Strategy' view if selected
    useEffect(() => {
        if (gameState.currentActor === 'OOP') {
            if (ipView === 'strategy') setIpView('range');
            if (oopView === 'range') setOopView('strategy');
        } else {
            if (oopView === 'strategy') setOopView('range');
            if (ipView === 'range') setIpView('strategy');
        }
    }, [gameState.currentActor]);

    // Grids
    const rangeOOP = useMemo(() => parseRange(INITIAL_RANGE_OOP), []);
    const rangeIP = useMemo(() => parseRange(INITIAL_RANGE_IP), []);
    const gridOOP = useMemo(() => generateGrid('OOP', rangeOOP, gameState.board, gameState.currentActor), [rangeOOP, gameState]);
    const gridIP = useMemo(() => generateGrid('IP', rangeIP, gameState.board, gameState.currentActor), [rangeIP, gameState]);


    // Logic: When an event is clicked
    const handleEventClick = (event: TimelineEvent) => {
        setCurrentEventId(event.id);

        if (event.type === 'street') {
            const max = event.street === 'Flop' ? 3 : 1;
            setShowCardSelector({ isOpen: true, eventId: event.id, maxCards: max });
        }
    };

    // Central Game State Logic
    const getNextEvent = (
        currentEvent: TimelineEvent, 
        action: string, 
        currentPot: number,
        newBets: { IP: number; OOP: number }
    ): TimelineEvent | null => {
        const st = currentEvent.street;
        const pl = currentEvent.player;
        const currentRaiseCount = currentEvent.raiseCount || 0;

        // Utils
        const isCheck = action.includes('Check');
        const isFold = action.includes('Fold');
        const isCall = action.includes('Call');
        const isBet = action.includes('Bet');
        const isRaise = action.includes('Raise');
        const isAllin = action.includes('Allin');
        const isAggressive = isBet || isRaise || isAllin;

        const nextId = generateId();
        const opponent: Player = pl === 'IP' ? 'OOP' : 'IP';
        
        // Calculate effective stack (min of both players' remaining stacks)
        const effectiveStack = Math.min(100 - newBets.IP, 100 - newBets.OOP);

        if (isFold) {
            return { id: nextId, type: 'end', street: st, pot: currentPot, isComplete: true };
        }

        // Allin ends the action (opponent can only call or fold)
        if (isAllin) {
            return {
                id: nextId, 
                type: 'action', 
                street: st, 
                player: opponent, 
                pot: currentPot, 
                isComplete: false,
                raiseCount: RAISE_LIMIT, // No more raises after allin
                facingBet: true,
                actionOptions: [
                    { label: 'Fold', value: 'Fold' },
                    { label: 'Call', value: 'Call' }
                ]
            };
        }

        if (st === 'Preflop') {
            if (pl === 'IP') {
                if (isAggressive) {
                    return {
                        id: nextId, type: 'action', street: st, player: 'OOP', pot: currentPot, isComplete: false,
                        actionOptions: [{ label: 'Fold', value: 'Fold' }, { label: 'Call', value: 'Call' }, { label: 'Raise', value: 'Raise' }]
                    };
                } else if (isCall) {
                    return {
                        id: nextId, type: 'action', street: st, player: 'OOP', pot: currentPot, isComplete: false,
                        actionOptions: [{ label: 'Check', value: 'Check' }, { label: 'Raise', value: 'Raise' }]
                    };
                }
            } else { // OOP (BB)
                if (isAggressive) {
                    return {
                        id: nextId, type: 'action', street: st, player: 'IP', pot: currentPot, isComplete: false,
                        actionOptions: [{ label: 'Fold', value: 'Fold' }, { label: 'Call', value: 'Call' }, { label: 'Raise', value: 'Raise' }]
                    };
                } else if (isCall || isCheck) {
                    return { id: nextId, type: 'street', street: 'Flop', pot: currentPot, isComplete: false, cards: [], raiseCount: 0 };
                }
            }
        }

        // POSTFLOP LOGIC
        const nextSt: Street | null = st === 'Flop' ? 'Turn' : st === 'Turn' ? 'River' : null;
        
        // Calculate new raise count
        const newRaiseCount = isRaise ? currentRaiseCount + 1 : (isBet ? 1 : currentRaiseCount);

        if (pl === 'OOP') {
            if (isCheck) {
                // OOP checks -> IP acts (not facing bet, can bet)
                const options = generateActionOptions('IP', st, false, false, 0, currentPot, effectiveStack);
                return {
                    id: nextId, 
                    type: 'action', 
                    street: st, 
                    player: 'IP', 
                    pot: currentPot, 
                    isComplete: false,
                    raiseCount: 0,
                    facingBet: false,
                    actionOptions: options
                };
            } else if (isAggressive) {
                // OOP bets/raises -> IP faces bet
                const options = generateActionOptions('IP', st, true, false, newRaiseCount, currentPot, effectiveStack);
                return {
                    id: nextId, 
                    type: 'action', 
                    street: st, 
                    player: 'IP', 
                    pot: currentPot, 
                    isComplete: false,
                    raiseCount: newRaiseCount,
                    facingBet: true,
                    actionOptions: options
                };
            } else if (isCall) {
                // OOP calls -> next street or showdown
                if (nextSt) {
                    return { id: nextId, type: 'street', street: nextSt, pot: currentPot, isComplete: false, cards: [], raiseCount: 0 };
                } else {
                    return { id: nextId, type: 'end', street: st, pot: currentPot, isComplete: true };
                }
            }
        } else { // IP
            if (isCheck) {
                // IP checks after OOP check -> next street or showdown
                if (nextSt) {
                    return { id: nextId, type: 'street', street: nextSt, pot: currentPot, isComplete: false, cards: [], raiseCount: 0 };
                } else {
                    return { id: nextId, type: 'end', street: st, pot: currentPot, isComplete: true };
                }
            } else if (isAggressive) {
                // IP bets/raises -> OOP faces bet (donk scenario if IP bet after OOP checked)
                const isDonk = !currentEvent.facingBet && isBet; // IP betting, OOP will respond with donk-style facing
                const options = generateActionOptions('OOP', st, true, false, newRaiseCount, currentPot, effectiveStack);
                return {
                    id: nextId, 
                    type: 'action', 
                    street: st, 
                    player: 'OOP', 
                    pot: currentPot, 
                    isComplete: false,
                    raiseCount: newRaiseCount,
                    facingBet: true,
                    actionOptions: options
                };
            } else if (isCall) {
                // IP calls -> next street or showdown
                if (nextSt) {
                    return { id: nextId, type: 'street', street: nextSt, pot: currentPot, isComplete: false, cards: [], raiseCount: 0 };
                } else {
                    return { id: nextId, type: 'end', street: st, pot: currentPot, isComplete: true };
                }
            }
        }

        return null;
    };

    // Logic: When an action is selected
    const handleActionSelect = (event: TimelineEvent, actionValue: string) => {
        const eventIndex = events.findIndex(e => e.id === event.id);
        if (eventIndex === -1) return;

        // Base Bets Source: Previous event or Initial
        const baseBets = event.bets ? { ...event.bets } : { IP: 0, OOP: 1 };

        let added = 0;
        let nextPot = event.pot;

        const actor = event.player || 'OOP';
        const opponent = actor === 'IP' ? 'OOP' : 'IP';
        
        // Extract percentage from action string (e.g., "Bet 33%" -> 33, "Raise 75%" -> 75)
        const percentMatch = actionValue.match(/(\d+)%/);
        const percent = percentMatch ? parseInt(percentMatch[1]) / 100 : 0;

        if (actionValue.includes('Raise 2.5')) {
            // Preflop raise to 2.5bb total
            added = 2.5 - baseBets[actor];
        }
        else if (actionValue.includes('Allin')) {
            // All-in: bet remaining stack
            added = 100 - baseBets[actor];
        }
        else if (actionValue.includes('Raise') && percent > 0) {
            // Raise X% of pot
            const toCall = Math.max(0, baseBets[opponent] - baseBets[actor]);
            const potAfterCall = event.pot + toCall;
            const raiseAmount = potAfterCall * percent;
            added = toCall + raiseAmount;
        }
        else if (actionValue.includes('Raise')) {
            // Generic raise (preflop style)
            const toCall = Math.max(0, baseBets[opponent] - baseBets[actor]);
            const raiseAmount = toCall + baseBets[opponent];
            added = raiseAmount;
        }
        else if (actionValue.includes('Call')) {
            added = Math.max(0, baseBets[opponent] - baseBets[actor]);
        }
        else if (actionValue.includes('Bet') && percent > 0) {
            // Bet X% of pot
            added = event.pot * percent;
        }

        // Cap at remaining stack
        const remainingStack = 100 - baseBets[actor];
        added = Math.min(added, remainingStack);

        nextPot += added;
        nextPot = Math.round(nextPot * 10) / 10;
        added = Math.round(added * 10) / 10;

        const isIP = actor === 'IP';
        const newBets = {
            IP: isIP ? baseBets.IP + added : baseBets.IP,
            OOP: !isIP ? baseBets.OOP + added : baseBets.OOP
        };

        const updatedEvent = {
            ...event,
            action: actionValue,
            isComplete: true,
            bets: newBets
        };

        const newEvents = events.slice(0, eventIndex + 1);
        newEvents[eventIndex] = updatedEvent;

        const nextEvent = getNextEvent(updatedEvent, actionValue, nextPot, newBets);

        if (nextEvent) {
            nextEvent.bets = { ...newBets };
            newEvents.push(nextEvent);
            setCurrentEventId(nextEvent.id);
            if (nextEvent.type === 'street') {
                const max = nextEvent.street === 'Flop' ? 3 : 1;
                setShowCardSelector({ isOpen: true, eventId: nextEvent.id, maxCards: max });
            }
        } else {
            setCurrentEventId(updatedEvent.id);
        }

        setEvents(newEvents);
    };

    const handleCardConfirm = (cards: Card[]) => {
        if (!showCardSelector.eventId) return;
        const eventId = showCardSelector.eventId;

        const eventIndex = events.findIndex(e => e.id === eventId);
        if (eventIndex === -1) return;

        const updatedEvent = { ...events[eventIndex], cards: cards, isComplete: true };
        const newEvents = events.slice(0, eventIndex + 1);
        newEvents[eventIndex] = updatedEvent;

        // Carry forward the bets from the previous street event
        const previousBets = updatedEvent.bets || { IP: 0, OOP: 0 };
        const effectiveStack = Math.min(100 - previousBets.IP, 100 - previousBets.OOP);

        // Generate OOP's first action options for this street (not facing bet, not donk)
        const actionOptions = generateActionOptions(
            'OOP', 
            updatedEvent.street, 
            false,  // not facing bet
            false,  // not donk (first to act)
            0,      // no raises yet
            updatedEvent.pot, 
            effectiveStack
        );

        const nextEvent: TimelineEvent = {
            id: generateId(),
            type: 'action',
            street: updatedEvent.street,
            player: 'OOP',
            pot: updatedEvent.pot,
            isComplete: false,
            bets: { ...previousBets },
            raiseCount: 0,
            facingBet: false,
            actionOptions
        };

        newEvents.push(nextEvent);
        setCurrentEventId(nextEvent.id);
        setEvents(newEvents);
        setShowCardSelector({ isOpen: false, eventId: null, maxCards: 0 });
    };


    const handleHandHover = (hand: HandCombo | null, player: Player) => {
        // Don't update on hover if locked
        if (isHandLocked) return;
        
        if (hand) {
            setSelectedHand(hand);
            setSelectedPlayer(player);
        }
    };

    const handleHandClick = (hand: HandCombo, player: Player) => {
        // Click on a hand locks it
        setSelectedHand(hand);
        setSelectedPlayer(player);
        setIsHandLocked(true);
    };

    const handleToggleLock = () => {
        setIsHandLocked(!isHandLocked);
    };

    const handleAskAi = async () => {
        setShowAiPanel(true);
        setIsLoadingAi(true);
        setAiAnalysis(null);
        const result = await analyzeSpot(gameState, selectedHand?.id);
        setAiAnalysis(result);
        setIsLoadingAi(false);
    };

    const isOOPActive = gameState.currentActor === 'OOP';
    const isIPActive = gameState.currentActor === 'IP';

    return (
        <div className="min-h-screen bg-poker-bg text-gray-200 font-sans flex flex-col overflow-hidden">
            <Header
                onOpenSettings={() => setShowSettings(true)}
                onOpenAiCoach={() => setShowAiPanel(true)}
            />

            <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />

            <AiCoachModal
                isOpen={showAiPanel}
                onClose={() => setShowAiPanel(false)}
                isLoading={isLoadingAi}
                analysis={aiAnalysis}
                onAsk={handleAskAi}
            />

            {/* Card Selector Modal */}
            {showCardSelector.isOpen && (
                <CardSelector
                    currentCards={events.find(e => e.id === showCardSelector.eventId)?.cards || []}
                    maxCards={showCardSelector.maxCards}
                    onConfirm={handleCardConfirm}
                    onCancel={() => setShowCardSelector(prev => ({ ...prev, isOpen: false }))}
                />
            )}

            {/* Interactive Timeline */}
            <HandTimeline
                events={events}
                currentEventId={currentEventId}
                onEventClick={handleEventClick}
                onActionSelect={handleActionSelect}
            />

            <main className="flex-1 flex flex-col xl:flex-row overflow-hidden">

                {/* Left: Dual Matrices & Chart */}
                <div className="flex-1 flex flex-col border-b md:border-b-0 md:border-r border-gray-800 overflow-y-auto min-h-[500px]">

                    {/* Top Row: Matrix - Stats - Matrix */}
                    <div className="flex w-full min-h-[350px]">

                        {/* OOP Matrix Section */}
                        <div
                            className={`flex-1 p-2 bg-[#0f1115] transition-colors border-l-2`}
                            style={{
                                borderColor: isOOPActive ? '#facc15' : 'transparent',
                                boxShadow: isOOPActive ? '-4px 0 20px rgba(250, 204, 21, 0.2)' : 'none'
                            }}
                        >
                            {/* Show placeholder when preflop and IP is active (BB hasn't acted yet) */}
                            {gameState.street === 'Preflop' && isIPActive ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-500">
                                    <p className="text-sm text-center mb-4">
                                        Select a post-flop spot to see more info.
                                    </p>
                                    <button className="flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 rounded px-3 py-2 transition-colors">
                                        <Bookmark className="w-4 h-4" />
                                        <span className="font-medium">SELECT POSTFLOP</span>
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {/* Header - empty left, dropdown + BB on right */}
                                    <div className="flex justify-end items-center mb-1.5 px-1 gap-2">
                                        {/* View Selector Dropdown */}
                                        <ViewDropdown
                                            value={oopView}
                                            onChange={(val) => setOopView(val as MatrixMode)}
                                            options={[
                                                ...(isOOPActive ? [{ value: 'strategy', label: 'Strategy' }] : []),
                                                { value: 'range', label: 'Range' },
                                                { value: 'ev', label: 'EV' },
                                                ...(gameState.street !== 'Preflop' ? [{ value: 'equity', label: 'Equity' }] : []),
                                            ]}
                                        />

                                        <div className="flex items-center gap-1.5">
                                            <span className="text-xs font-bold" style={{ color: theme.colors.players.oop }}>BB</span>
                                            <span
                                                className={`w-2 h-2 rounded-full ${isOOPActive ? 'animate-pulse' : ''}`}
                                                style={{ backgroundColor: isOOPActive ? theme.colors.players.oop : 'transparent' }}
                                            ></span>
                                        </div>
                                    </div>

                                    <HandMatrix
                                        player="OOP"
                                        data={gridOOP}
                                        onHoverHand={handleHandHover}
                                        onClickHand={handleHandClick}
                                        selectedHand={selectedHand}
                                        mode={oopView}
                                        isPreflop={false}
                                        isLocked={isHandLocked}
                                    />
                                </>
                            )}
                        </div>

                        {/* Center: Comparison Panel */}
                        <ComparisonPanel gridOOP={gridOOP} gridIP={gridIP} isPreflop={gameState.street === 'Preflop'} />

                        {/* IP Matrix Section */}
                        <div
                            className={`flex-1 p-2 bg-[#0f1115] transition-colors border-r-2`}
                            style={{
                                borderColor: isIPActive ? '#facc15' : 'transparent',
                                boxShadow: isIPActive ? '4px 0 20px rgba(250, 204, 21, 0.2)' : 'none'
                            }}
                        >
                            {/* Header - BTN + dropdown on left, empty right */}
                            <div className="flex justify-start items-center mb-1.5 px-1 gap-2">
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className={`w-2 h-2 rounded-full ${isIPActive ? 'animate-pulse' : ''}`}
                                        style={{ backgroundColor: isIPActive ? theme.colors.players.ip : 'transparent' }}
                                    ></span>
                                    <span className="text-xs font-bold" style={{ color: theme.colors.players.ip }}>BTN</span>
                                </div>

                                {/* View Selector Dropdown */}
                                <ViewDropdown
                                    value={ipView}
                                    onChange={(val) => setIpView(val as MatrixMode)}
                                    options={[
                                        ...(isIPActive ? [{ value: 'strategy', label: 'Strategy' }] : []),
                                        { value: 'range', label: 'Range' },
                                        { value: 'ev', label: 'EV' },
                                        ...(gameState.street !== 'Preflop' ? [{ value: 'equity', label: 'Equity' }] : []),
                                    ]}
                                />
                            </div>

                            <HandMatrix
                                player="IP"
                                data={gridIP}
                                onHoverHand={handleHandHover}
                                onClickHand={handleHandClick}
                                selectedHand={selectedHand}
                                mode={ipView}
                                isPreflop={false}
                                isLocked={isHandLocked}
                            />
                        </div>
                    </div>

                    {/* Bottom: Equity Chart */}
                    <EquityChart gridOOP={gridOOP} gridIP={gridIP} isPreflop={gameState.street === 'Preflop'} />

                </div>

                {/* Right: Info & Visualizer */}
                <div className="w-full xl:w-[480px] bg-[#1a1d24] flex flex-col border-l border-gray-800 overflow-y-auto shrink-0">

                    <div className="p-3 border-b border-gray-800 bg-[#13151b]">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-sm font-bold text-gray-300">Table</h3>
                            <div className="text-xs font-mono text-gray-500">6-max</div>
                        </div>
                        <TableVisualizer gameState={gameState} />

                        <ActionPanel
                            isOOP={gameState.currentActor === 'OOP'}
                            onOpenAiCoach={() => setShowAiPanel(true)}
                        />
                    </div>

                    <div className="flex-1 p-4 bg-[#1a1d24] flex flex-col gap-4">
                        <div className="h-full">
                            <StatsPanel
                                selectedHand={selectedHand}
                                selectedPlayer={selectedPlayer}
                                mode={selectedPlayer === 'OOP' ? oopView : ipView}
                                board={gameState.board}
                                isPreflop={gameState.street === 'Preflop'}
                                isLocked={isHandLocked}
                                onToggleLock={handleToggleLock}
                            />
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <ThemeProvider>
            <AppContent />
        </ThemeProvider>
    );
}

export default App;
