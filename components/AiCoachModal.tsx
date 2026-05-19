import React from 'react';
import { Bot, Sparkles, X, Loader2 } from 'lucide-react';

interface AiCoachModalProps {
    isOpen: boolean;
    onClose: () => void;
    isLoading: boolean;
    analysis: string | null;
    onAsk: () => void;
}

export const AiCoachModal: React.FC<AiCoachModalProps> = ({ isOpen, onClose, isLoading, analysis, onAsk }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-[#1a1d24] w-[500px] border border-gray-700 rounded-lg shadow-2xl flex flex-col max-h-[80vh]">
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b border-gray-700 bg-[#13151b] rounded-t-lg">
                    <div className="flex items-center gap-2">
                        <Bot className="text-blue-400" size={18} />
                        <h2 className="text-sm font-bold text-white uppercase tracking-wide">GTO Coach Analysis</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-4 overflow-y-auto flex-1 min-h-[200px]">
                    {!analysis && !isLoading ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
                            <Sparkles size={32} className="text-gray-600" />
                            <p className="text-xs text-center max-w-[250px]">
                                Click the button below to have the AI analyze this specific spot and provide strategic insights.
                            </p>
                        </div>
                    ) : isLoading ? (
                        <div className="flex flex-col items-center justify-center h-full gap-3 text-blue-400">
                            <Loader2 className="animate-spin" size={24} />
                            <span className="text-xs">Analyzing game state...</span>
                        </div>
                    ) : (
                        <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap font-sans">
                            {analysis}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-700 bg-[#13151b] rounded-b-lg">
                    <button
                        onClick={onAsk}
                        disabled={isLoading}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold rounded flex items-center justify-center gap-2 transition-colors uppercase tracking-wide"
                    >
                        <Sparkles size={14} />
                        {analysis ? 'Analyze Again' : 'Analyze Spot'}
                    </button>
                </div>
            </div>
        </div>
    );
};
