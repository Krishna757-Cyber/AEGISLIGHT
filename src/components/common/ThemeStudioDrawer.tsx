import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Palette, RotateCcw, Save, Sparkles, X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { BackgroundPreset } from '../../types/aegis';
import { MagneticButton } from './MotionPrimitives';

interface ThemeStudioDrawerProps {
  open: boolean;
  onClose: () => void;
}

const ACCENT_SWATCHES = ['#36D9FF', '#287CF0', '#42D6A4', '#8C7CFF', '#FFB84D', '#FFFF00'];

export const ThemeStudioDrawer: React.FC<ThemeStudioDrawerProps> = ({ open, onClose }) => {
  const {
    mode,
    setMode,
    customConfig,
    updateCustomConfig,
    saveCustomTheme,
    resetCustomTheme,
    applyHighContrastPreset,
    reducedMotion,
    setReducedMotion,
    savedNotice,
  } = useTheme();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            aria-label="Appearance and Custom Studio"
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md p-5 overflow-y-auto aegis-panel-elevated flex flex-col gap-5"
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <Palette className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                <div>
                  <h2 className="font-display text-base font-bold">Appearance &amp; Custom Studio</h2>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Live preview across DOM &amp; 3D WebGL environment
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Appearance Studio"
                className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Appearance Mode
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'dark_command' as const, label: 'Dark Command' },
                  { id: 'light_intelligence' as const, label: 'Light Intel' },
                  { id: 'custom_studio' as const, label: 'Custom Studio' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className="px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                    style={{
                      backgroundColor:
                        mode === opt.id ? 'var(--accent-primary)' : 'var(--bg-canvas)',
                      color: mode === opt.id ? '#070B13' : 'var(--text-primary)',
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* High Contrast Accessible Preset */}
            <div
              className="p-3 rounded-lg flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div>
                <div className="text-xs font-semibold">High Contrast Accessible Mode</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Pure black, #FFFF00 thick borders, wireframe 3D
                </div>
              </div>
              <button
                type="button"
                onClick={applyHighContrastPreset}
                className="px-3 py-1.5 rounded text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: '#000000',
                  color: '#FFFF00',
                  border: '2px solid #FFFF00',
                }}
              >
                Apply
              </button>
            </div>

            {/* Custom Controls */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Custom Studio Parameters
                </span>
                <span className="text-[10px] font-mono" style={{ color: 'var(--accent-primary)' }}>
                  Auto-activates Custom Studio
                </span>
              </div>

              {/* Primary & Secondary Accents */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">Primary Accent</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={customConfig.primaryAccent}
                      onChange={(e) =>
                        updateCustomConfig({
                          primaryAccent: e.target.value,
                          highContrastPreset: false,
                        })
                      }
                      aria-label="Primary accent color"
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs">{customConfig.primaryAccent}</span>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set primary color ${hex}`}
                        onClick={() =>
                          updateCustomConfig({ primaryAccent: hex, highContrastPreset: false })
                        }
                        className="w-4 h-4 rounded-full cursor-pointer border border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium block">Secondary Accent</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={customConfig.secondaryAccent}
                      onChange={(e) =>
                        updateCustomConfig({
                          secondaryAccent: e.target.value,
                          highContrastPreset: false,
                        })
                      }
                      aria-label="Secondary accent color"
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs">{customConfig.secondaryAccent}</span>
                  </div>
                </div>
              </div>

              {/* Background Appearance */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium block">Background Appearance</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'obsidian', label: 'Obsidian' },
                      { id: 'midnight', label: 'Midnight' },
                      { id: 'pearl', label: 'Pearl' },
                      { id: 'custom', label: 'Custom' },
                    ] as Array<{ id: BackgroundPreset; label: string }>
                  ).map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() =>
                        updateCustomConfig({
                          backgroundPreset: bg.id,
                          highContrastPreset: false,
                        })
                      }
                      className="py-1.5 px-2 rounded text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor:
                          customConfig.backgroundPreset === bg.id
                            ? 'var(--accent-primary)'
                            : 'var(--bg-canvas)',
                        color:
                          customConfig.backgroundPreset === bg.id
                            ? '#060A12'
                            : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
                {customConfig.backgroundPreset === 'custom' && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="color"
                      value={customConfig.customBgColor}
                      onChange={(e) => updateCustomConfig({ customBgColor: e.target.value })}
                      aria-label="Custom background hex"
                      className="w-8 h-8 rounded cursor-pointer"
                    />
                    <span className="text-xs font-mono">{customConfig.customBgColor}</span>
                  </div>
                )}
              </div>

              {/* Sliders */}
              {[
                {
                  label: 'Surface Transparency',
                  val: customConfig.surfaceTransparency,
                  min: 0.4,
                  max: 0.96,
                  step: 0.02,
                  fmt: (v: number) => `${Math.round(v * 100)}%`,
                  onChange: (v: number) => updateCustomConfig({ surfaceTransparency: v }),
                },
                {
                  label: 'Border Intensity',
                  val: customConfig.borderIntensity,
                  min: 0.1,
                  max: 1.0,
                  step: 0.05,
                  fmt: (v: number) => `${Math.round(v * 100)}%`,
                  onChange: (v: number) => updateCustomConfig({ borderIntensity: v }),
                },
                {
                  label: 'Glow Intensity',
                  val: customConfig.glowIntensity,
                  min: 0,
                  max: 1.0,
                  step: 0.05,
                  fmt: (v: number) => `${Math.round(v * 100)}%`,
                  onChange: (v: number) => updateCustomConfig({ glowIntensity: v }),
                },
                {
                  label: 'Animation Intensity',
                  val: customConfig.animationIntensity,
                  min: 0,
                  max: 1.0,
                  step: 0.05,
                  fmt: (v: number) => `${Math.round(v * 100)}%`,
                  onChange: (v: number) => updateCustomConfig({ animationIntensity: v }),
                },
                {
                  label: 'Corner Radius',
                  val: customConfig.cornerRadius,
                  min: 2,
                  max: 20,
                  step: 1,
                  fmt: (v: number) => `${v}px`,
                  onChange: (v: number) => updateCustomConfig({ cornerRadius: v }),
                },
                {
                  label: 'Typography Scale',
                  val: customConfig.typographyScale,
                  min: 0.9,
                  max: 1.15,
                  step: 0.01,
                  fmt: (v: number) => `${Math.round(v * 100)}%`,
                  onChange: (v: number) => updateCustomConfig({ typographyScale: v }),
                },
              ].map((slider) => (
                <label key={slider.label} className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--text-secondary)' }}>{slider.label}</span>
                    <span className="font-mono" style={{ color: 'var(--accent-primary)' }}>
                      {slider.fmt(slider.val)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    value={slider.val}
                    onChange={(e) => slider.onChange(Number.parseFloat(e.target.value))}
                    className="w-full cursor-pointer accent-cyan-400"
                  />
                </label>
              ))}

              {/* Spacing & Reduced Motion */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <span className="text-xs font-medium block">Spacing</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['comfortable', 'compact'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => updateCustomConfig({ spacingDensity: sp })}
                        className="py-1.5 rounded text-xs capitalize cursor-pointer"
                        style={{
                          backgroundColor:
                            customConfig.spacingDensity === sp
                              ? 'var(--accent-primary)'
                              : 'var(--bg-canvas)',
                          color:
                            customConfig.spacingDensity === sp
                              ? '#050911'
                              : 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-medium block">Accessibility</span>
                  <button
                    type="button"
                    onClick={() => setReducedMotion(!reducedMotion)}
                    className="w-full py-1.5 px-2 rounded text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: reducedMotion
                        ? 'var(--status-success)'
                        : 'var(--bg-canvas)',
                      color: reducedMotion ? '#04120B' : 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {reducedMotion ? 'Reduced Motion: ON' : 'Reduced Motion: OFF'}
                  </button>
                </div>
              </div>
            </div>

            {/* Live Preview Card */}
            <div className="aegis-panel p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                  Live Theme Preview
                </span>
                <span
                  className="text-[10px] font-mono px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--accent-secondary)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  AEGIS CAPSULE
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Typography scale, transparency, borders, and 3D WebGL lighting adapt instantaneously.
              </p>
            </div>

            {savedNotice && (
              <div
                className="text-xs font-medium px-3 py-2 rounded-lg"
                style={{
                  backgroundColor: 'rgba(66, 214, 164, 0.14)',
                  color: 'var(--status-success)',
                  border: '1px solid rgba(66, 214, 164, 0.35)',
                }}
              >
                {savedNotice}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2 mt-auto">
              <MagneticButton onClick={saveCustomTheme} className="flex-1">
                <Save className="w-4 h-4" /> Save Custom Theme
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={resetCustomTheme}>
                <RotateCcw className="w-4 h-4" /> Reset
              </MagneticButton>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
