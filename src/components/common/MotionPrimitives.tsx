import React, { useEffect, useRef, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { AlertTriangle, Cloud, Cpu, ShieldCheck, X } from 'lucide-react';
import type { InferenceSource } from '../../types/aegis';
import { useTheme } from '../../contexts/ThemeContext';
import { useAegis } from '../../contexts/AegisContext';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  disabled,
  onClick,
  type = 'button',
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const { tokens, reducedMotion } = useTheme();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || reducedMotion || tokens.animationMultiplier === 0 || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 9;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 7;
    setOffset({ x: dx, y: dy });
  };

  const resetOffset = () => setOffset({ x: 0, y: 0 });

  const sizeClass =
    size === 'sm'
      ? 'px-4 py-2 text-xs'
      : size === 'lg'
      ? 'px-6 py-3.5 text-sm md:text-[15px]'
      : 'px-4.5 py-2.5 text-sm';

  const variantStyle: React.CSSProperties =
    variant === 'primary'
      ? {
          background: tokens.isHighContrast
            ? '#FFFF00'
            : `linear-gradient(135deg, ${tokens.accentPrimary} 0%, ${tokens.accentSecondary} 100%)`,
          color: tokens.isHighContrast ? '#060912' : '#FFFFFF',
          boxShadow: tokens.isHighContrast
            ? 'none'
            : `inset 0 1px 0 rgba(255,255,255,0.48), 0 14px 32px -8px ${tokens.accentPrimary}66`,
          border: '1px solid rgba(255,255,255,0.28)',
          borderRadius: '999px',
        }
      : variant === 'danger'
      ? {
          backgroundColor: 'rgba(255, 122, 138, 0.14)',
          color: 'var(--status-danger)',
          border: '1px solid rgba(255, 122, 138, 0.45)',
          borderRadius: '999px',
        }
      : variant === 'secondary'
      ? {
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-strong)',
          backdropFilter: 'blur(18px)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)',
          borderRadius: '999px',
        }
      : {
          backgroundColor: 'transparent',
          color: 'var(--text-secondary)',
          border: '1px solid transparent',
          borderRadius: '999px',
        };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetOffset}
      animate={{ x: offset.x, y: offset.y }}
      whileTap={disabled || reducedMotion ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      style={{
        borderRadius: 'var(--radius-base)',
        ...variantStyle,
      }}
      className={`font-ui inline-flex items-center justify-center gap-2 font-semibold tracking-tight transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${sizeClass} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
};

interface Spatial3DCardProps {
  children: React.ReactNode;
  className?: string;
  accentHex?: string;
  intensity?: number;
  style?: React.CSSProperties;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const Spatial3DCard: React.FC<Spatial3DCardProps> = ({
  children,
  className = '',
  accentHex,
  intensity = 9,
  style,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { tokens, reducedMotion } = useTheme();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || tokens.animationMultiplier === 0 || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * intensity,
      ry: (px - 0.5) * intensity,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
    onMouseLeave?.();
  };

  const glowColor = accentHex || tokens.accentPrimary;

  return (
    <motion.div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseEnter={() => {
        setTilt((p) => ({ ...p, hovered: true }));
        onMouseEnter?.();
      }}
      onMouseLeave={handleLeave}
      animate={{
        rotateX: tilt.rx,
        rotateY: tilt.ry,
        y: tilt.hovered && !reducedMotion ? -6 : 0,
      }}
      transition={{ type: 'spring', stiffness: 250, damping: 22 }}
      style={{
        transformPerspective: 1050,
        transformStyle: 'preserve-3d',
        borderColor: tilt.hovered ? `${glowColor}66` : undefined,
        boxShadow: tilt.hovered && !tokens.isHighContrast ? `0 26px 56px -16px ${glowColor}2E` : undefined,
        ...style,
      }}
      className={`aegis-panel relative overflow-hidden ${className}`}
    >
      {!tokens.isHighContrast && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: tilt.hovered ? 0.95 : 0,
            background: `radial-gradient(circle 250px at ${tilt.gx}% ${tilt.gy}%, ${glowColor}24, transparent 72%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full" style={{ transform: 'translateZ(14px)' }}>
        {children}
      </div>
    </motion.div>
  );
};

export const AnimatedCounter: React.FC<{
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}> = ({ value, prefix = '', suffix = '', decimals = 0, className = '' }) => {
  const { reducedMotion } = useTheme();
  const spring = useSpring(reducedMotion ? value : 0, {
    stiffness: 90,
    damping: 20,
    mass: 0.8,
  });
  const display = useTransform(spring, (latest) => {
    const formatted =
      decimals > 0
        ? latest.toLocaleString(undefined, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : Math.round(latest).toLocaleString();
    return `${prefix}${formatted}${suffix}`;
  });

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  if (reducedMotion) {
    return (
      <span className={`font-display tabular-nums ${className}`}>
        {prefix}
        {decimals > 0
          ? value.toLocaleString(undefined, {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
            })
          : Math.round(value).toLocaleString()}
        {suffix}
      </span>
    );
  }

  return <motion.span className={`font-display tabular-nums ${className}`}>{display}</motion.span>;
};

export const InferenceSourceBadge: React.FC<{
  source: InferenceSource;
  compact?: boolean;
}> = ({ source, compact = false }) => {
  const config: Record<
    InferenceSource,
    { label: string; short: string; color: string; bg: string; icon: React.ReactNode }
  > = {
    ON_DEVICE: {
      label: 'On-Device · Gemini Nano',
      short: 'ON_DEVICE',
      color: '#5AE0AF',
      bg: 'rgba(90, 224, 175, 0.14)',
      icon: <Cpu className="w-3.5 h-3.5" />,
    },
    IN_CLOUD: {
      label: 'In-Cloud · Redacted Approved',
      short: 'IN_CLOUD',
      color: '#6EE7DF',
      bg: 'rgba(110, 231, 223, 0.14)',
      icon: <Cloud className="w-3.5 h-3.5" />,
    },
    LOCAL_DETERMINISTIC: {
      label: 'On-Device Local Engine',
      short: 'Local Engine',
      color: '#5AE0AF',
      bg: 'rgba(90, 224, 175, 0.12)',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
    },
    UNAVAILABLE: {
      label: 'Unavailable · Local Only',
      short: 'UNAVAILABLE',
      color: '#F7BE6D',
      bg: 'rgba(247, 190, 109, 0.14)',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    PROCESSING_ERROR: {
      label: 'Processing Error',
      short: 'PROCESSING ERROR',
      color: '#FF7A8A',
      bg: 'rgba(255, 122, 138, 0.16)',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
  };

  const current = config[source];

  return (
    <motion.div
      key={source}
      initial={{ rotateX: -75, opacity: 0.4 }}
      animate={{ rotateX: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      style={{
        color: current.color,
        backgroundColor: current.bg,
        border: `1px solid ${current.color}48`,
        backdropFilter: 'blur(12px)',
      }}
      className="font-ui inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-tight select-none whitespace-nowrap"
      title={`Actual inferenceSource reported: ${source}`}
      aria-live="polite"
    >
      {current.icon}
      <span>{compact ? current.short : current.label}</span>
    </motion.div>
  );
};

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useAegis();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const accent =
          t.tone === 'success'
            ? 'var(--status-success)'
            : t.tone === 'warning'
            ? 'var(--status-warning)'
            : t.tone === 'danger'
            ? 'var(--status-danger)'
            : 'var(--accent-primary)';
        return (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            style={{ borderLeft: `3px solid ${accent}` }}
            className="aegis-panel-elevated p-3.5 pointer-events-auto flex items-start justify-between gap-3"
          >
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                {t.title}
              </div>
              {t.description && (
                <div className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {t.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:opacity-80 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        );
      })}
    </div>
  );
};
