import type { AppearanceMode, BackgroundPreset, CustomThemeConfig } from '../types/aegis';

export const DEFAULT_CUSTOM_THEME: CustomThemeConfig = {
  primaryAccent: '#36D9FF',
  secondaryAccent: '#78BFFF',
  backgroundPreset: 'obsidian',
  customBgColor: '#080B12',
  surfaceTransparency: 0.76,
  borderIntensity: 0.32,
  glowIntensity: 0.65,
  animationIntensity: 0.85,
  cornerRadius: 12,
  typographyScale: 1.0,
  spacingDensity: 'comfortable',
  highContrastPreset: false,
};

export const HIGH_CONTRAST_THEME: CustomThemeConfig = {
  primaryAccent: '#FFFF00',
  secondaryAccent: '#00F0FF',
  backgroundPreset: 'high_contrast',
  customBgColor: '#000000',
  surfaceTransparency: 0.98,
  borderIntensity: 1.0,
  glowIntensity: 0.0,
  animationIntensity: 0.15,
  cornerRadius: 4,
  typographyScale: 1.06,
  spacingDensity: 'comfortable',
  highContrastPreset: true,
};

export interface ResolvedThemeTokens {
  isDark: boolean;
  isHighContrast: boolean;
  bgCanvas: string;
  bgSecondary: string;
  bgTertiary: string;
  bgSurface: string;
  bgSurfaceSolid: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentPrimary: string;
  accentSecondary: string;
  accentViolet: string;
  statusSuccess: string;
  statusWarning: string;
  statusDanger: string;
  borderColor: string;
  borderStrong: string;
  glowPrimary: string;
  glowSecondary: string;
  radiusBase: string;
  radiusLg: string;
  fontScale: number;
  spaceScale: number;
  animationMultiplier: number;
  threeBackground: string;
  threePrimary: string;
  threeSecondary: string;
  threeRim: string;
  threeWireframe: boolean;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 54, g: 217, b: 255 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped.toFixed(3)})`;
}

function isHexLight(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55;
}

const PRESET_BACKGROUNDS: Record<
  Exclude<BackgroundPreset, 'custom'>,
  { canvas: string; secondary: string; tertiary: string; surfaceBase: string; light: boolean }
> = {
  obsidian: {
    canvas: '#080B12',
    secondary: '#0B1220',
    tertiary: '#101B2D',
    surfaceBase: '#0C1424',
    light: false,
  },
  midnight: {
    canvas: '#060A14',
    secondary: '#0D172B',
    tertiary: '#15223C',
    surfaceBase: '#101C33',
    light: false,
  },
  pearl: {
    canvas: '#F7F9FC',
    secondary: '#FFFFFF',
    tertiary: '#EDF3FA',
    surfaceBase: '#FFFFFF',
    light: true,
  },
  high_contrast: {
    canvas: '#000000',
    secondary: '#000000',
    tertiary: '#0A0A0A',
    surfaceBase: '#000000',
    light: false,
  },
};

export function resolveThemeTokens(
  mode: AppearanceMode,
  custom: CustomThemeConfig,
  reducedMotion: boolean
): ResolvedThemeTokens {
  const motionScale = reducedMotion ? 0 : custom.animationIntensity;

  if (mode === 'dark_command') {
    return {
      isDark: true,
      isHighContrast: false,
      bgCanvas: '#090D1C',
      bgSecondary: '#11172E',
      bgTertiary: '#192242',
      bgSurface: 'rgba(18, 25, 48, 0.62)',
      bgSurfaceSolid: '#121933',
      textPrimary: '#F7F8FC',
      textSecondary: '#CED7EE',
      textMuted: '#92A0C2',
      accentPrimary: '#4F7CFF',
      accentSecondary: '#8B5CF6',
      accentViolet: '#A78BFA',
      statusSuccess: '#34D399',
      statusWarning: '#F59E0B',
      statusDanger: '#FF6B7F',
      borderColor: 'rgba(165, 180, 252, 0.18)',
      borderStrong: 'rgba(99, 102, 241, 0.45)',
      glowPrimary: '0 22px 54px -16px rgba(79, 124, 255, 0.28)',
      glowSecondary: '0 22px 54px -16px rgba(139, 92, 246, 0.24)',
      radiusBase: '14px',
      radiusLg: '22px',
      fontScale: 1,
      spaceScale: 1,
      animationMultiplier: reducedMotion ? 0 : 1,
      threeBackground: '#090D1C',
      threePrimary: '#4F7CFF',
      threeSecondary: '#8B5CF6',
      threeRim: '#F5B942',
      threeWireframe: false,
    };
  }

  if (mode === 'light_intelligence') {
    return {
      isDark: false,
      isHighContrast: false,
      bgCanvas: '#EAF0FF',
      bgSecondary: '#FFFFFF',
      bgTertiary: '#DCE6FF',
      bgSurface: 'rgba(255, 255, 255, 0.80)',
      bgSurfaceSolid: '#FFFFFF',
      textPrimary: '#0F172A',
      textSecondary: '#334155',
      textMuted: '#64748B',
      accentPrimary: '#3B5BDB',
      accentSecondary: '#7C3AED',
      accentViolet: '#8B5CF6',
      statusSuccess: '#10B981',
      statusWarning: '#F59E0B',
      statusDanger: '#EF4444',
      borderColor: 'rgba(99, 102, 241, 0.16)',
      borderStrong: 'rgba(79, 70, 229, 0.36)',
      glowPrimary: '0 20px 44px -14px rgba(59, 91, 219, 0.18)',
      glowSecondary: '0 20px 44px -14px rgba(124, 58, 237, 0.14)',
      radiusBase: '14px',
      radiusLg: '22px',
      fontScale: 1,
      spaceScale: 1,
      animationMultiplier: reducedMotion ? 0 : 1,
      threeBackground: '#EAF0FF',
      threePrimary: '#2563EB',
      threeSecondary: '#7C3AED',
      threeRim: '#F59E0B',
      threeWireframe: false,
    };
  }

  // Custom Studio
  const isHC = custom.highContrastPreset || custom.backgroundPreset === 'high_contrast';
  const preset =
    custom.backgroundPreset === 'custom'
      ? {
          canvas: custom.customBgColor,
          secondary: custom.customBgColor,
          tertiary: custom.customBgColor,
          surfaceBase: custom.customBgColor,
          light: isHexLight(custom.customBgColor),
        }
      : PRESET_BACKGROUNDS[custom.backgroundPreset];

  const isLight = !isHC && preset.light;
  const primary = isHC ? '#FFFF00' : custom.primaryAccent;
  const secondary = isHC ? '#00F0FF' : custom.secondaryAccent;

  return {
    isDark: !isLight,
    isHighContrast: isHC,
    bgCanvas: preset.canvas,
    bgSecondary: preset.secondary,
    bgTertiary: preset.tertiary,
    bgSurface: isHC
      ? '#000000'
      : rgba(preset.surfaceBase, custom.surfaceTransparency),
    bgSurfaceSolid: preset.surfaceBase,
    textPrimary: isHC ? '#FFFF00' : isLight ? '#172B48' : '#F1F6FC',
    textSecondary: isHC ? '#FFFFFF' : isLight ? '#384D6B' : '#B8C7DF',
    textMuted: isHC ? '#FFF380' : isLight ? '#5B708E' : '#7F91AD',
    accentPrimary: primary,
    accentSecondary: secondary,
    accentViolet: isHC ? '#FFFF00' : '#8C7CFF',
    statusSuccess: isHC ? '#00FF88' : isLight ? '#199D77' : '#42D6A4',
    statusWarning: isHC ? '#FFFF00' : '#FFB84D',
    statusDanger: isHC ? '#FF4444' : '#FF5C70',
    borderColor: isHC
      ? '#FFFF00'
      : rgba(primary, Math.max(0.08, custom.borderIntensity * 0.45)),
    borderStrong: isHC
      ? '#FFFF00'
      : rgba(primary, Math.min(1, Math.max(0.2, custom.borderIntensity * 0.85))),
    glowPrimary: isHC || custom.glowIntensity <= 0.05
      ? 'none'
      : `0 0 ${Math.round(14 + custom.glowIntensity * 26)}px ${rgba(
          primary,
          custom.glowIntensity * 0.34
        )}`,
    glowSecondary: isHC || custom.glowIntensity <= 0.05
      ? 'none'
      : `0 0 ${Math.round(16 + custom.glowIntensity * 30)}px ${rgba(
          secondary,
          custom.glowIntensity * 0.28
        )}`,
    radiusBase: `${custom.cornerRadius}px`,
    radiusLg: `${Math.min(24, custom.cornerRadius + 4)}px`,
    fontScale: custom.typographyScale,
    spaceScale: custom.spacingDensity === 'compact' ? 0.86 : 1,
    animationMultiplier: isHC ? Math.min(0.2, motionScale) : motionScale,
    threeBackground: preset.canvas,
    threePrimary: primary,
    threeSecondary: secondary,
    threeRim: isHC ? '#FFFF00' : '#8C7CFF',
    threeWireframe: isHC,
  };
}

export function applyThemeTokensToDocument(tokens: ResolvedThemeTokens): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', tokens.isDark);
  root.classList.toggle('light', !tokens.isDark);
  root.classList.toggle('high-contrast', tokens.isHighContrast);

  const vars: Record<string, string> = {
    '--bg-canvas': tokens.bgCanvas,
    '--bg-secondary': tokens.bgSecondary,
    '--bg-tertiary': tokens.bgTertiary,
    '--bg-surface': tokens.bgSurface,
    '--bg-surface-solid': tokens.bgSurfaceSolid,
    '--text-primary': tokens.textPrimary,
    '--text-secondary': tokens.textSecondary,
    '--text-muted': tokens.textMuted,
    '--accent-primary': tokens.accentPrimary,
    '--accent-secondary': tokens.accentSecondary,
    '--accent-violet': tokens.accentViolet,
    '--status-success': tokens.statusSuccess,
    '--status-warning': tokens.statusWarning,
    '--status-danger': tokens.statusDanger,
    '--border-subtle': tokens.borderColor,
    '--border-strong': tokens.borderStrong,
    '--glow-primary': tokens.glowPrimary,
    '--glow-secondary': tokens.glowSecondary,
    '--radius-base': tokens.radiusBase,
    '--radius-lg': tokens.radiusLg,
    '--font-scale': String(tokens.fontScale),
    '--space-scale': String(tokens.spaceScale),
    '--anim-multiplier': String(tokens.animationMultiplier),
  };

  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val);
  }
}
