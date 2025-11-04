"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export interface AppearanceSettings {
  theme: 'light' | 'dark' | 'auto';
  accentColor: string;
  sidebarMode: 'expanded' | 'auto' | 'collapsed';
}

interface ThemeContextType {
  appearance: AppearanceSettings;
  isDarkMode: boolean;
  updateAppearance: (newAppearance: Partial<AppearanceSettings>) => void;
  applyTheme: (settings: AppearanceSettings) => void;
}

const defaultAppearance: AppearanceSettings = {
  theme: 'light',
  accentColor: '#9333ea',
  sidebarMode: 'expanded'
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [appearance, setAppearance] = useState<AppearanceSettings>(defaultAppearance);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Apply theme function with accent color system
  const applyTheme = (settings: AppearanceSettings | null) => {
    console.log('[ThemeContext] applyTheme called with:', settings);
    
    // Add null check for settings
    if (!settings) {
      console.warn('applyTheme called with null settings, using default appearance');
      settings = defaultAppearance;
    }
    
    const root = document.documentElement;
    
    // Apply theme
    let shouldBeDark = false;
    if (settings.theme === 'dark') {
      shouldBeDark = true;
    } else if (settings.theme === 'light') {
      shouldBeDark = false;
    } else { // auto
      shouldBeDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    console.log(`[ThemeContext] Theme: ${settings.theme}, shouldBeDark: ${shouldBeDark}`);

    if (shouldBeDark) {
      root.classList.add('dark');
      console.log('[ThemeContext] Added dark class to root');
    } else {
      root.classList.remove('dark');
      console.log('[ThemeContext] Removed dark class from root');
    }
    
    setIsDarkMode(shouldBeDark);
    console.log('[ThemeContext] setIsDarkMode:', shouldBeDark);

    // Apply accent color system
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : { r: 147, g: 51, b: 234 }; // fallback to purple-600
    };
    
    const rgbToHex = (r: number, g: number, b: number) => {
      return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    };
    
    // Generate color scale from the selected accent color
    const baseRgb = hexToRgb(settings.accentColor);
    const generateColorScale = (base: {r: number, g: number, b: number}) => {
      return {
        50: rgbToHex(
          Math.min(255, Math.floor(base.r + (255 - base.r) * 0.95)),
          Math.min(255, Math.floor(base.g + (255 - base.g) * 0.95)),
          Math.min(255, Math.floor(base.b + (255 - base.b) * 0.95))
        ),
        100: rgbToHex(
          Math.min(255, Math.floor(base.r + (255 - base.r) * 0.8)),
          Math.min(255, Math.floor(base.g + (255 - base.g) * 0.8)),
          Math.min(255, Math.floor(base.b + (255 - base.b) * 0.8))
        ),
        200: rgbToHex(
          Math.min(255, Math.floor(base.r + (255 - base.r) * 0.6)),
          Math.min(255, Math.floor(base.g + (255 - base.g) * 0.6)),
          Math.min(255, Math.floor(base.b + (255 - base.b) * 0.6))
        ),
        300: rgbToHex(
          Math.min(255, Math.floor(base.r + (255 - base.r) * 0.4)),
          Math.min(255, Math.floor(base.g + (255 - base.g) * 0.4)),
          Math.min(255, Math.floor(base.b + (255 - base.b) * 0.4))
        ),
        400: rgbToHex(
          Math.min(255, Math.floor(base.r + (255 - base.r) * 0.2)),
          Math.min(255, Math.floor(base.g + (255 - base.g) * 0.2)),
          Math.min(255, Math.floor(base.b + (255 - base.b) * 0.2))
        ),
        500: rgbToHex(
          Math.floor(base.r * 0.9),
          Math.floor(base.g * 0.9),
          Math.floor(base.b * 0.9)
        ),
        600: settings.accentColor, // Base color
        700: rgbToHex(
          Math.floor(base.r * 0.8),
          Math.floor(base.g * 0.8),
          Math.floor(base.b * 0.8)
        ),
        800: rgbToHex(
          Math.floor(base.r * 0.6),
          Math.floor(base.g * 0.6),
          Math.floor(base.b * 0.6)
        ),
        900: rgbToHex(
          Math.floor(base.r * 0.4),
          Math.floor(base.g * 0.4),
          Math.floor(base.b * 0.4)
        )
      };
    };
    
    const colorScale = generateColorScale(baseRgb);
    
    // Create dynamic CSS for the complete purple color scale
    let accentStyleSheet = document.getElementById('global-accent-colors') as HTMLStyleElement;
    if (!accentStyleSheet) {
      accentStyleSheet = document.createElement('style');
      accentStyleSheet.id = 'global-accent-colors';
      document.head.appendChild(accentStyleSheet);
    }
    
    const accentCSS = `
      /* Purple color scale replacement */
      .bg-purple-50 { background-color: ${colorScale[50]} !important; }
      .bg-purple-100 { background-color: ${colorScale[100]} !important; }
      .bg-purple-200 { background-color: ${colorScale[200]} !important; }
      .bg-purple-300 { background-color: ${colorScale[300]} !important; }
      .bg-purple-400 { background-color: ${colorScale[400]} !important; }
      .bg-purple-500 { background-color: ${colorScale[500]} !important; }
      .bg-purple-600 { background-color: ${colorScale[600]} !important; }
      .bg-purple-700 { background-color: ${colorScale[700]} !important; }
      .bg-purple-800 { background-color: ${colorScale[800]} !important; }
      .bg-purple-900 { background-color: ${colorScale[900]} !important; }
      
      .text-purple-50 { color: ${colorScale[50]} !important; }
      .text-purple-100 { color: ${colorScale[100]} !important; }
      .text-purple-200 { color: ${colorScale[200]} !important; }
      .text-purple-300 { color: ${colorScale[300]} !important; }
      .text-purple-400 { color: ${colorScale[400]} !important; }
      .text-purple-500 { color: ${colorScale[500]} !important; }
      .text-purple-600 { color: ${colorScale[600]} !important; }
      .text-purple-700 { color: ${colorScale[700]} !important; }
      .text-purple-800 { color: ${colorScale[800]} !important; }
      .text-purple-900 { color: ${colorScale[900]} !important; }
      
      .border-purple-50 { border-color: ${colorScale[50]} !important; }
      .border-purple-100 { border-color: ${colorScale[100]} !important; }
      .border-purple-200 { border-color: ${colorScale[200]} !important; }
      .border-purple-300 { border-color: ${colorScale[300]} !important; }
      .border-purple-400 { border-color: ${colorScale[400]} !important; }
      .border-purple-500 { border-color: ${colorScale[500]} !important; }
      .border-purple-600 { border-color: ${colorScale[600]} !important; }
      .border-purple-700 { border-color: ${colorScale[700]} !important; }
      .border-purple-800 { border-color: ${colorScale[800]} !important; }
      .border-purple-900 { border-color: ${colorScale[900]} !important; }
      
      /* Focus and ring colors */
      .focus\\:ring-purple-500 { --tw-ring-color: ${colorScale[500]} !important; }
      .focus\\:ring-purple-300 { --tw-ring-color: ${colorScale[300]} !important; }
      .focus\\:border-purple-500 { --tw-border-opacity: 1; border-color: ${colorScale[500]} !important; }
      .peer-focus\\:ring-purple-300 { --tw-ring-color: ${colorScale[300]} !important; }
      
      /* Hover states */
      .hover\\:bg-purple-50:hover { background-color: ${colorScale[50]} !important; }
      .hover\\:bg-purple-100:hover { background-color: ${colorScale[100]} !important; }
      .hover\\:bg-purple-200:hover { background-color: ${colorScale[200]} !important; }
      .hover\\:bg-purple-700:hover { background-color: ${colorScale[700]} !important; }
      .hover\\:border-purple-400:hover { border-color: ${colorScale[400]} !important; }
      
      /* Peer checked states for toggles */
      .peer:checked ~ .peer-checked\\:bg-purple-600 { background-color: ${colorScale[600]} !important; }
      
      /* Accent color classes for components */
      .accent-bg-50 { background-color: ${colorScale[50]} !important; }
      .accent-bg-100 { background-color: ${colorScale[100]} !important; }
      .accent-bg-200 { background-color: ${colorScale[200]} !important; }
      .accent-bg-500 { background-color: ${colorScale[500]} !important; }
      .accent-bg-600 { background-color: ${colorScale[600]} !important; }
      .accent-bg-700 { background-color: ${colorScale[700]} !important; }
      
      .accent-text-600 { color: ${colorScale[600]} !important; }
      .accent-text-700 { color: ${colorScale[700]} !important; }
      .accent-50 { color: ${colorScale[50]} !important; }
      .accent-100 { color: ${colorScale[100]} !important; }
      .accent-200 { color: ${colorScale[200]} !important; }
      .accent-500 { color: ${colorScale[500]} !important; }
      .accent-600 { color: ${colorScale[600]} !important; }
      .accent-700 { color: ${colorScale[700]} !important; }
      
      .accent-border-200 { border-color: ${colorScale[200]} !important; }
      .accent-border-500 { border-color: ${colorScale[500]} !important; }
      .border-accent-200 { border-color: ${colorScale[200]} !important; }
      .border-accent-500 { border-color: ${colorScale[500]} !important; }
      
      .accent-ring-500 { --tw-ring-color: ${colorScale[500]} !important; }
      
      .hover\\:accent-bg-700:hover { background-color: ${colorScale[700]} !important; }
    `;
    
    accentStyleSheet.textContent = accentCSS;
  };

  // Initialize theme synchronously to prevent flickering
  useEffect(() => {
    const initializeTheme = () => {
      try {
        const savedAppearance = localStorage.getItem('serena_appearance');
        let initialAppearance = defaultAppearance;
        
        if (savedAppearance) {
          initialAppearance = { ...defaultAppearance, ...JSON.parse(savedAppearance) };
        }
        
        setAppearance(initialAppearance);
        applyTheme(initialAppearance);
        setIsInitialized(true);
      } catch (error) {
        console.error('Error loading appearance settings:', error);
        applyTheme(defaultAppearance);
        setIsInitialized(true);
      }
    };

    initializeTheme();
  }, []);

  // Listen for appearance changes
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'serena_appearance') {
        try {
          const newAppearance = e.newValue ? JSON.parse(e.newValue) : defaultAppearance;
          setAppearance(newAppearance);
          applyTheme(newAppearance);
        } catch (error) {
          console.error('Error parsing appearance settings:', error);
        }
      }
    };

    const handleCustomEvent = (e: CustomEvent) => {
      const newAppearance = e.detail;
      setAppearance(newAppearance);
      applyTheme(newAppearance);
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('appearanceChanged', handleCustomEvent as EventListener);
    window.addEventListener('brandingUpdated', handleCustomEvent as EventListener);
    window.addEventListener('settingsUpdated', handleCustomEvent as EventListener);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('appearanceChanged', handleCustomEvent as EventListener);
      window.removeEventListener('brandingUpdated', handleCustomEvent as EventListener);
      window.removeEventListener('settingsUpdated', handleCustomEvent as EventListener);
    };
  }, []);

  const updateAppearance = (newAppearance: Partial<AppearanceSettings>) => {
    console.log('[ThemeContext] updateAppearance called with:', newAppearance);
    console.log('[ThemeContext] Current appearance:', appearance);
    
    // Ensure we have a valid base appearance to merge with
    const currentAppearance = appearance || defaultAppearance;
    
    // If newAppearance is a complete AppearanceSettings object, use it directly
    // Otherwise, merge it with the current appearance
    const updatedAppearance = Object.keys(newAppearance).length === Object.keys(defaultAppearance).length &&
                               'theme' in newAppearance && 'accentColor' in newAppearance && 'sidebarMode' in newAppearance
      ? newAppearance as AppearanceSettings
      : { ...currentAppearance, ...newAppearance };
    
    console.log('[ThemeContext] Updated appearance:', updatedAppearance);
    
    setAppearance(updatedAppearance);
    applyTheme(updatedAppearance);
    
    // Save to localStorage
    localStorage.setItem('serena_appearance', JSON.stringify(updatedAppearance));
    console.log('[ThemeContext] Saved to localStorage:', updatedAppearance);
    
    // Dispatch custom event for other components
    window.dispatchEvent(new CustomEvent('appearanceChanged', { detail: updatedAppearance }));
  };

  // Don't render children until theme is initialized to prevent flickering
  if (!isInitialized) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{
      appearance,
      isDarkMode,
      updateAppearance,
      applyTheme
    }}>
      {children}
    </ThemeContext.Provider>
  );
};
