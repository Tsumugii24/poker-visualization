import React, { useState } from 'react';
import { X, Globe, Keyboard, Monitor, Layout, Download, Upload, HelpCircle } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ColorBlock: React.FC<{ color: string; label: string; subLabel?: string }> = ({ color, label, subLabel }) => (
    <div className="flex items-center gap-3 mb-2">
        <div 
            className="w-8 h-8 rounded border border-gray-600 shadow-sm flex-shrink-0" 
            style={{ backgroundColor: color }}
        />
        <div className="flex flex-col leading-none">
            <span className="text-sm font-medium text-gray-200">{label}</span>
            {subLabel && <span className="text-[10px] text-gray-500">{subLabel}</span>}
        </div>
    </div>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { theme, setThemeId, presets } = useTheme();
  const [activeTab, setActiveTab] = useState('appearance');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-[#13151b] w-full max-w-5xl h-[85vh] rounded-lg border border-gray-700 shadow-2xl flex overflow-hidden">
        
        {/* Sidebar */}
        <div className="w-48 border-r border-gray-800 bg-[#0f1115] flex flex-col pt-4">
             <div className="px-4 mb-6 text-xs font-bold text-gray-500 uppercase tracking-wider">Settings</div>
             
             <nav className="flex flex-col gap-1 px-2">
                <button 
                    onClick={() => setActiveTab('appearance')}
                    className={`flex items-center gap-3 px-3 py-2 rounded text-sm ${activeTab === 'appearance' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'}`}
                >
                    <Monitor size={16} /> Appearance
                </button>
                <button className="flex items-center gap-3 px-3 py-2 rounded text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-200">
                    <Keyboard size={16} /> Hotkeys
                </button>
                <button className="flex items-center gap-3 px-3 py-2 rounded text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-200">
                    <Layout size={16} /> Analyzer
                </button>
                <button className="flex items-center gap-3 px-3 py-2 rounded text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-200">
                    <Globe size={16} /> Language
                </button>
             </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
             
             {/* Middle Column: Configuration */}
             <div className="flex-1 overflow-y-auto p-8 border-r border-gray-800">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-white">Appearance</h2>
                </div>

                <div className="grid grid-cols-2 gap-8">
                    <div>
                        <h3 className="text-xs font-bold text-gray-500 uppercase mb-4 flex items-center gap-2">
                            Actions <HelpCircle size={12} />
                        </h3>
                        
                        <div className="space-y-1">
                            <ColorBlock color={theme.colors.actions.call} label="Call" />
                            <ColorBlock color={theme.colors.actions.check} label="Check" />
                            <ColorBlock color={theme.colors.actions.fold} label="Fold" />
                            <div className="h-2"></div>
                            <ColorBlock color={theme.colors.actions.raise} label="Raise" />
                            <div className="pl-4 border-l-2 border-gray-800 mt-2 space-y-1">
                                <ColorBlock color={theme.colors.actions.betSmall} label="Small" />
                                <ColorBlock color={theme.colors.actions.betMedium} label="Medium" />
                                <ColorBlock color={theme.colors.actions.betLarge} label="Large" />
                                <ColorBlock color={theme.colors.actions.betOver} label="Overbet" />
                            </div>
                        </div>

                        <h3 className="text-xs font-bold text-gray-500 uppercase mt-8 mb-4">Other</h3>
                        <ColorBlock color={theme.colors.range.solid} label="Range" />
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded border border-gray-600 shadow-sm flex-shrink-0" style={{ background: `linear-gradient(to right, ${theme.colors.range.gradientStart}, ${theme.colors.range.gradientEnd})` }} />
                            <div className="text-sm font-medium text-gray-200">Gradient</div>
                        </div>

                        <h3 className="text-xs font-bold text-gray-500 uppercase mt-8 mb-4">Player</h3>
                        <ColorBlock color={theme.colors.players.oop} label="Out Of Position" />
                        <ColorBlock color={theme.colors.players.ip} label="In Position" />
                        <ColorBlock color={theme.colors.players.oopPlus1} label="Out Of Position +1" />
                    </div>

                    {/* Theme Selector Column */}
                    <div>
                        <h3 className="text-xs font-bold text-gray-500 uppercase mb-4">Themes</h3>
                        <div className="bg-[#1a1d24] p-4 rounded-lg border border-gray-700">
                             <div className="text-xs text-blue-400 mb-2">Join Discord for more themes.</div>
                             <div className="flex gap-2 mb-4">
                                <button className="flex-1 py-1.5 bg-[#252932] border border-gray-600 rounded text-xs text-gray-300 hover:text-white flex items-center justify-center gap-1">
                                    <Upload size={12} /> Import
                                </button>
                                <button className="flex-1 py-1.5 bg-[#252932] border border-gray-600 rounded text-xs text-gray-300 hover:text-white flex items-center justify-center gap-1">
                                    <Download size={12} /> Export
                                </button>
                             </div>

                             <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                 {presets.map(preset => (
                                     <div 
                                        key={preset.id}
                                        onClick={() => setThemeId(preset.id)}
                                        className={`p-2 rounded border cursor-pointer transition-all ${theme.id === preset.id ? 'bg-blue-600/10 border-blue-500 ring-1 ring-blue-500' : 'bg-[#13151b] border-gray-700 hover:border-gray-500'}`}
                                     >
                                        <div className="text-xs font-bold text-gray-200 mb-2">{preset.name}</div>
                                        <div className="flex h-4 w-full rounded overflow-hidden">
                                            <div style={{ flex: 1, background: preset.colors.actions.fold }}></div>
                                            <div style={{ flex: 1, background: preset.colors.actions.check }}></div>
                                            <div style={{ flex: 1, background: preset.colors.actions.betSmall }}></div>
                                            <div style={{ flex: 1, background: preset.colors.actions.betLarge }}></div>
                                            <div style={{ flex: 1, background: preset.colors.players.oop }}></div>
                                            <div style={{ flex: 1, background: preset.colors.players.ip }}></div>
                                        </div>
                                     </div>
                                 ))}
                             </div>
                        </div>
                    </div>
                </div>
             </div>

             {/* Right Column: Preview */}
             <div className="w-80 bg-[#0f1115] p-6 flex flex-col overflow-y-auto">
                 <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xs font-bold text-gray-500 uppercase">Preview</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-white">
                        <X size={20} />
                    </button>
                 </div>

                 <div className="space-y-6">
                     <div>
                         <div className="text-xs text-gray-400 mb-2">Actions</div>
                         {/* Mini Matrix Preview */}
                         <div className="grid grid-cols-13 gap-[1px] bg-gray-800 border border-gray-800 p-0.5 rounded aspect-square">
                             {Array.from({ length: 169 }).map((_, i) => {
                                 const r = Math.random();
                                 let bg = theme.colors.actions.fold;
                                 if (r > 0.8) bg = theme.colors.actions.betLarge;
                                 else if (r > 0.6) bg = theme.colors.actions.betSmall;
                                 else if (r > 0.3) bg = theme.colors.actions.check;
                                 
                                 return <div key={i} className="w-full h-full" style={{ backgroundColor: bg }} />
                             })}
                         </div>
                     </div>

                     <div>
                         <div className="text-xs text-gray-400 mb-2">Range & Gradient</div>
                         <div className="flex gap-4">
                             <div className="w-20 h-20 rounded shadow-lg flex items-end p-1 justify-end" style={{ backgroundColor: theme.colors.range.solid }}>
                                 <span className="text-white text-xs font-bold">100</span>
                             </div>
                             <div className="w-20 h-20 rounded shadow-lg flex items-end p-1 justify-end" style={{ background: `linear-gradient(135deg, ${theme.colors.range.gradientStart}, ${theme.colors.range.gradientEnd})` }}>
                                 <span className="text-white text-xs font-bold">100</span>
                             </div>
                         </div>
                     </div>

                     <div>
                         <div className="text-xs text-gray-400 mb-2">Players</div>
                         <div className="bg-[#1a1d24] p-3 rounded border border-gray-700 h-24 relative">
                             {/* Simple SVG Graph mock */}
                             <svg viewBox="0 0 100 50" className="w-full h-full overflow-visible">
                                 <path d="M0,50 L20,40 L50,35 L100,20" fill="none" stroke={theme.colors.players.ip} strokeWidth="1" />
                                 <path d="M0,50 L20,45 L50,40 L100,25" fill="none" stroke={theme.colors.players.oop} strokeWidth="1" />
                                 <path d="M0,50 L20,48 L50,45 L100,30" fill="none" stroke={theme.colors.players.oopPlus1} strokeWidth="1" />
                             </svg>
                             
                             <div className="absolute top-2 left-2 text-[10px] space-y-1">
                                 <div className="flex items-center gap-1">
                                     <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.colors.players.ip }}></span>
                                     <span className="text-gray-300">BTN</span>
                                 </div>
                                 <div className="flex items-center gap-1">
                                     <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.colors.players.oop }}></span>
                                     <span className="text-gray-300">BB</span>
                                 </div>
                             </div>
                         </div>
                     </div>
                 </div>

             </div>
        </div>

      </div>
    </div>
  );
};
