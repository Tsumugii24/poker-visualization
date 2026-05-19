import React from 'react';
import { Menu, Settings, HelpCircle, ChevronDown } from 'lucide-react';

interface HeaderProps {
    onOpenSettings?: () => void;
    onOpenAiCoach?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings, onOpenAiCoach }) => {
    return (
        <header className="h-14 bg-poker-panel border-b border-gray-800 flex items-center justify-between px-4 sticky top-0 z-50">
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-white font-bold text-lg tracking-tight">
                    <span className="text-blue-500">♠</span>
                    <span>PokerGTO</span>
                    <span className="bg-blue-600 text-[10px] px-1.5 py-0.5 rounded ml-1 uppercase">Beta</span>
                </div>

                <div className="h-6 w-px bg-gray-700 mx-2 hidden md:block"></div>

                <div className="hidden md:flex items-center gap-2">
                    <button className="flex items-center gap-2 px-3 py-1.5 bg-poker-surface hover:bg-gray-700 rounded text-xs text-gray-300 transition-colors">
                        <span>Stack: 100bb</span>
                        <ChevronDown size={12} />
                    </button>
                    <button className="flex items-center gap-2 px-3 py-1.5 bg-poker-surface hover:bg-gray-700 rounded text-xs text-gray-300 transition-colors">
                        <span>Preflop Action: SRP</span>
                        <ChevronDown size={12} />
                    </button>

                    <button
                        onClick={onOpenAiCoach}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-600/20 to-purple-600/20 hover:from-blue-600/30 hover:to-purple-600/30 border border-blue-500/30 rounded text-xs text-blue-300 font-medium transition-all"
                    >
                        <span>✨</span>
                        <span>GTO Coach</span>
                    </button>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <button
                    onClick={onOpenSettings}
                    className="p-2 text-gray-400 hover:text-white transition-colors"
                >
                    <Settings size={18} />
                </button>
                <button className="p-2 text-gray-400 hover:text-white transition-colors">
                    <HelpCircle size={18} />
                </button>
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white cursor-pointer">
                    JS
                </div>
            </div>
        </header>
    );
};
