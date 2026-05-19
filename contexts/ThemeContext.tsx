import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface Theme {
  id: string;
  name: string;
  colors: {
    actions: {
      check: string;
      call: string;
      fold: string;
      raise: string;
      betSmall: string;
      betMedium: string;
      betLarge: string;
      betOver: string;
      allIn: string;
    };
    players: {
      oop: string;
      ip: string;
      oopPlus1: string;
    };
    range: {
        solid: string;
        gradientStart: string;
        gradientEnd: string;
    }
  };
}

const DEFAULT_THEME: Theme = {
  id: 'gto-wizard',
  name: 'Default (GTO Wizard)',
  colors: {
    actions: {
      call: '#4ade80',    // Green-400
      check: '#4ade80',   // Green-400
      fold: '#3b82f6',    // Blue-500 (As per screenshot)
      raise: '#ef4444',   // Red-500
      betSmall: '#f87171', // Red-400
      betMedium: '#ef4444', // Red-500
      betLarge: '#b91c1c',  // Red-700
      betOver: '#7f1d1d',   // Red-900
      allIn: '#991b1b',     // Red-800
    },
    players: {
      oop: '#67e8f9', // Cyan-300 (Out Of Position)
      ip: '#4ade80',  // Green-400 (In Position)
      oopPlus1: '#ef4444' // Red-500
    },
    range: {
        solid: '#f59e0b', // Amber-500
        gradientStart: '#fef3c7',
        gradientEnd: '#b45309'
    }
  }
};

const PRESETS: Theme[] = [
    DEFAULT_THEME,
    {
        id: 'tadara',
        name: 'Tadara',
        colors: {
            ...DEFAULT_THEME.colors,
            actions: { ...DEFAULT_THEME.colors.actions, fold: '#64748b', check: '#facc15' }
        }
    },
    {
        id: 'pio',
        name: 'PIO',
        colors: {
            ...DEFAULT_THEME.colors,
            actions: { 
                ...DEFAULT_THEME.colors.actions, 
                fold: '#9ca3af', 
                check: '#22c55e',
                betSmall: '#eab308',
                betLarge: '#ef4444'
            }
        }
    },
    {
        id: 'high-contrast',
        name: 'High Contrast',
        colors: {
            ...DEFAULT_THEME.colors,
            range: { solid: '#ffffff', gradientStart: '#000', gradientEnd: '#fff' }
        }
    }
];

interface ThemeContextType {
  theme: Theme;
  setThemeId: (id: string) => void;
  presets: Theme[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState<Theme>(DEFAULT_THEME);

  const setThemeId = (id: string) => {
      const found = PRESETS.find(p => p.id === id);
      if (found) setCurrentTheme(found);
  };

  return (
    <ThemeContext.Provider value={{ theme: currentTheme, setThemeId, presets: PRESETS }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
