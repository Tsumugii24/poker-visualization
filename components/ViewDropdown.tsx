import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ViewDropdownProps {
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
}

export const ViewDropdown: React.FC<ViewDropdownProps> = ({ value, onChange, options }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const currentOption = options.find(opt => opt.value === value);

    return (
        <div ref={dropdownRef} className="relative">
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-1 px-2 py-1 text-xs text-gray-300 hover:text-white transition-colors"
            >
                <span className="capitalize">{currentOption?.label || value}</span>
                {isOpen ? (
                    <ChevronUp size={12} className="text-gray-500" />
                ) : (
                    <ChevronDown size={12} className="text-gray-500" />
                )}
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute top-full left-0 mt-1 bg-[#1a1d24] border border-gray-700 rounded shadow-xl z-50 min-w-[90px] overflow-hidden">
                    {options.map((option, index) => {
                        const isSelected = option.value === value;
                        return (
                            <button
                                key={option.value}
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                                className={`
                                    w-full px-3 py-1.5 text-left text-xs transition-colors
                                    ${index < options.length - 1 ? 'border-b border-gray-700' : ''}
                                    ${isSelected 
                                        ? 'text-green-400 bg-[#252830]' 
                                        : 'text-gray-400 hover:text-white hover:bg-[#252830]'
                                    }
                                `}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
