import React from 'react';
import { GameState } from '../types';
import { useTheme } from '../contexts/ThemeContext';

interface TableVisualizerProps {
  gameState: GameState;
}

export const TableVisualizer: React.FC<TableVisualizerProps> = ({ gameState }) => {
  const { pot, board, bets, stacks } = gameState;
  const { theme } = useTheme();

  // Determine current actor position
  const currentPos = gameState.currentActor === 'IP' ? 'BTN' : 'BB';

  const renderPlayer = (pos: string, label: string, x: string, y: string, isActive: boolean) => {
    const isCurrentTurn = pos === currentPos;

    // Identity & Stats
    const isIP = pos === 'BTN';
    const isOOP = pos === 'BB';
    const isSB = pos === 'SB';

    let stack = 100;
    let bet = 0;

    if (isIP) {
      stack = stacks?.IP ?? 100;
      bet = bets?.IP ?? 0;
    } else if (isOOP) {
      stack = stacks?.OOP ?? 99; // Default 1.0 bet
      bet = bets?.OOP ?? 1;
    } else if (isSB) {
      stack = 99.5;
      bet = 0.5;
    }

    // Rounding
    stack = Math.round(stack * 10) / 10;
    bet = Math.round(bet * 10) / 10;

    // Base styles
    let borderColor = '#374151'; // gray-700
    let bgClass = 'bg-[#1a1d24]';
    let textClass = 'text-gray-500 opacity-60';
    let shadowStyle = 'none';
    let zIndex = 'z-0';
    let stackClass = 'text-gray-600';

    if (isActive || isSB) { // SB visible too
      zIndex = 'z-10';
      bgClass = 'bg-[#2d3748]';

      if (isCurrentTurn) {
        borderColor = '#facc15';
        textClass = 'text-white font-bold opacity-100';
        shadowStyle = '0 0 20px rgba(250, 204, 21, 0.5)';
        zIndex = 'z-20';
        stackClass = 'text-gray-300';
      } else {
        if (isIP) {
          borderColor = theme.colors.players.ip;
          textClass = 'font-bold opacity-100';
          shadowStyle = `0 0 10px ${theme.colors.players.ip}40`;
          stackClass = 'text-gray-300';
        } else if (isOOP) {
          borderColor = theme.colors.players.oop;
          textClass = 'font-bold opacity-100';
          shadowStyle = `0 0 10px ${theme.colors.players.oop}40`;
          stackClass = 'text-gray-300';
        } else if (isSB) {
          // SB Styling (dimmer but visible)
          textClass = 'text-gray-400 font-bold opacity-80';
          borderColor = '#4b5563';
          stackClass = 'text-gray-500';
        }
      }
    }

    return (
      <React.Fragment key={pos}>
        <div
          className={`absolute w-14 h-14 rounded-full flex flex-col items-center justify-center border-2 transition-all duration-300 ${bgClass} ${textClass} ${zIndex}`}
          style={{
            left: x,
            top: y,
            transform: 'translate(-50%, -50%)',
            borderColor: borderColor,
            boxShadow: shadowStyle,
            color: (!isCurrentTurn && isActive && isIP) ? theme.colors.players.ip :
              (!isCurrentTurn && isActive && isOOP) ? theme.colors.players.oop : undefined
          }}
        >
          <div className="leading-tight flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-wide">{label}</span>
            <span className={`text-[10px] font-mono leading-none ${stackClass}`}>{stack}</span>
          </div>

          {/* Dealer Button for BTN */}
          {pos === 'BTN' && (
            <div className="absolute -left-2 top-0 w-4 h-4 bg-white text-black text-[8px] font-bold rounded-full flex items-center justify-center border border-gray-400 z-20 shadow-sm">
              D
            </div>
          )}
        </div>

        {/* Bet Display */}
        {bet > 0 && (isActive || isSB) && (
          <div
            className="absolute text-xs font-bold text-blue-300 bg-gray-900/90 px-2 py-1 rounded shadow-sm z-30 backdrop-blur-sm border border-blue-500/30"
            style={{
              left: x,
              top: y,
              transform: pos === 'BTN' ? 'translate(-50%, 36px)' :    // Below
                pos === 'BB' ? 'translate(-50%, -60px)' :    // Above
                  pos === 'SB' ? 'translate(-75px, -50%)' :    // Left
                    'translate(0, 0)'
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block mr-1.5 align-middle"></span>
            <span className="align-middle">{bet}</span>
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="w-full h-64 md:h-80 relative bg-[#13151b] rounded-lg border border-gray-700 overflow-hidden flex items-center justify-center select-none">

      {/* Table Felt */}
      <div className="w-[80%] h-[60%] bg-[#1a1d24] rounded-[100px] border border-gray-700 relative shadow-2xl">

        {/* Center Board & Pot */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2">
          <div className="text-gray-400 text-[10px] font-bold tracking-widest uppercase">
            Pot: {pot} BB
          </div>
          <div className="flex gap-1">
            {board.map((card, idx) => {
              const suitColors: any = { 'h': 'text-red-500', 'd': 'text-blue-500', 's': 'text-gray-400', 'c': 'text-green-500' };
              const suitIcons: any = { 'h': '♥', 'd': '♦', 's': '♠', 'c': '♣' };
              return (
                <div key={idx} className="w-8 h-12 bg-white rounded-sm shadow text-black flex flex-col items-center justify-center leading-none">
                  <span className="font-bold text-sm">{card.rank}</span>
                  <span className={`text-base ${suitColors[card.suit]}`}>{suitIcons[card.suit]}</span>
                </div>
              );
            })}
            {board.length === 0 && (
              <div className="w-32 h-10 border-2 border-dashed border-gray-700 rounded-lg flex items-center justify-center">
                <span className="text-[10px] text-gray-600">COMMUNITY CARDS</span>
              </div>
            )}
          </div>
        </div>

        {/* Players - Absolute to correct positions on/around felt */}
        {/* HJ - Left */}
        {renderPlayer('HJ', 'HJ', '0%', '50%', false)}

        {/* CO - Top Left */}
        {renderPlayer('CO', 'CO', '25%', '0%', false)}

        {/* BTN - Top Right (Active) */}
        {renderPlayer('BTN', 'BTN', '75%', '0%', true, true)}

        {/* SB - Right */}
        {renderPlayer('SB', 'SB', '100%', '50%', false)}

        {/* BB - Bottom Right (Active) */}
        {renderPlayer('BB', 'BB', '75%', '100%', true)}

        {/* UTG - Bottom Left */}
        {renderPlayer('UTG', 'UTG', '25%', '100%', false)}

      </div>
    </div>
  );
};
