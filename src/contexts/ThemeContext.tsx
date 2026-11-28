import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AppearanceMode, CustomThemeConfig } from '../types/aegis';
import {
  applyThemeTokensToDocument,
  DEFAULT_CUSTOM_THEME,
  HIGH_CONTRAST_THEME,
  resolveThemeTokens,
  type ResolvedThemeTokens,
} from '../themes/themeSystem';

const MODE_STORAGE_KEY = 'aegislight_appearance_mode_v2';
const CUSTOM_STORAGE_KEY = 'aegislight_custom_theme_v1';
const REDUCED_MOTION_KEY = 'aegislight_reduced_motion_v1';

interface ThemeContextValue {
  mode: AppearanceMode;
  setMode: (mode: AppearanceMode) => void;
  customConfig: CustomThemeConfig;
  updateCustomConfig: (partial: Partial<CustomThemeConfig>) => void;
  saveCustomTheme: () => void;
  resetCustomTheme: () => void;
  applyHighContrastPreset: () => void;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;
  tokens: ResolvedThemeTokens;
  savedNotice: string | null;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadStoredMode(): AppearanceMode {
  try {
    const raw = localStorage.getItem(MODE_STORAGE_KEY);
    if (raw === 'dark_command' || raw === 'light_intelligence' || raw === 'custom_studio') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'light_intelligence';
}

function loadStoredCustomConfig(): CustomThemeConfig {
  try {
    const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CustomThemeConfig>;
      return { ...DEFAULT_CUSTOM_THEME, ...parsed };
    }
  } catch {
    // Ignore parse errors
  }
  return DEFAULT_CUSTOM_THEME;
}

function loadReducedMotion(): boolean {
  try {
    const raw = localStorage.getItem(REDUCED_MOTION_KEY);
    if (raw !== null) return raw === 'true';
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  } catch {
    // Ignore
  }
  return false;
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<AppearanceMode>(loadStoredMode);
  const [customConfig, setCustomConfig] = useState<CustomThemeConfig>(loadStoredCustomConfig);
  const [reducedMotion, setReducedMotionState] = useState<boolean>(loadReducedMotion);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const tokens = useMemo(
    () => resolveThemeTokens(mode, customConfig, reducedMotion),
    [mode, customConfig, reducedMotion]
  );

  useEffect(() => {
    applyThemeTokensToDocument(tokens);
  }, [tokens]);

  const setMode = (nextMode: AppearanceMode) => {
    setModeState(nextMode);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore
    }
  };

  const updateCustomConfig = (partial: Partial<CustomThemeConfig>) => {
    setCustomConfig((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    if (mode !== 'custom_studio') {
      setMode('custom_studio');
    }
  };

  const saveCustomTheme = () => {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode);
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(customConfig));
      setSavedNotice('Custom theme saved to local storage.');
      window.setTimeout(() => setSavedNotice(null), 2600);
    } catch {
      setSavedNotice('Unable to write local storage in this browser context.');
    }
  };

  const resetCustomTheme = () => {
    setCustomConfig(DEFAULT_CUSTOM_THEME);
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(DEFAULT_CUSTOM_THEME));
      setSavedNotice('Custom theme reset to Dark Command baseline.');
      window.setTimeout(() => setSavedNotice(null), 2600);
    } catch {
      // Ignore
    }
  };

  const applyHighContrastPreset = () => {
    setCustomConfig(HIGH_CONTRAST_THEME);
    setMode('custom_studio');
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(HIGH_CONTRAST_THEME));
      localStorage.setItem(MODE_STORAGE_KEY, 'custom_studio');
    } catch {
      // Ignore
    }
  };

  const setReducedMotion = (val: boolean) => {
    setReducedMotionState(val);
    try {
      localStorage.setItem(REDUCED_MOTION_KEY, String(val));
    } catch {
      // Ignore
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        mode,
        setMode,
        customConfig,
        updateCustomConfig,
        saveCustomTheme,
        resetCustomTheme,
        applyHighContrastPreset,
        reducedMotion,
        setReducedMotion,
        tokens,
        savedNotice,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
