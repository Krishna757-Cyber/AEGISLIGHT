import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Box,
  CheckCircle2,
  Cloud,
  Cpu,
  CreditCard,
  Database,
  ExternalLink,
  Eye,
  FileText,
  Fingerprint,
  Layers,
  Lock,
  Moon,
  PlayCircle,
  Radio,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useAegis } from '../../contexts/AegisContext';
import {
  AnimatedCounter,
  InferenceSourceBadge,
  MagneticButton,
  Spatial3DCard,
} from '../../components/common/MotionPrimitives';
import { ThemeStudioDrawer } from '../../components/common/ThemeStudioDrawer';
import { applyRedactions, detectPiiTokens } from '../../features/redaction/piiDetector';
import {
  SystemIllustrationAirlock,
  SystemIllustrationGuard,
  SystemIllustrationRelay,
  ThreatIllustrationRelay,
  ThreatIllustrationVault,
  ThreatIllustrationWarning,
  Workflow3DIcon,
} from '../../components/visualizations/IsometricIllustrations';
import { AirlockChamber3DCanvas } from '../../components/visualizations/AirlockChamber3DCanvas';

const CAPSULE_LAYERS = [
  {
    key: 'risk',
    step: 'Layer One',
    title: 'Risk Intelligence',
    accent: '#EC4899',
    bgTint: 'rgba(236, 72, 153, 0.12)',
    icon: ShieldAlert,
    summary: 'Risk DNA 78/100 · High Concern (Retroactive APR cliff + 24-hour signature urgency).',
  },
  {
    key: 'evidence',
    step: 'Layer Two',
    title: 'Supporting Evidence',
    accent: '#F59E0B',
    bgTint: 'rgba(245, 158, 11, 0.12)',
    icon: FileText,
    summary: 'Verbatim flagged clauses extracted locally with exact character boundaries.',
  },
  {
    key: 'explanation',
    step: 'Layer Three',
    title: 'Plain-English Clarity',
    accent: '#3B82F6',
    bgTint: 'rgba(59, 130, 246, 0.12)',
    icon: Sparkles,
    summary: 'Zero-jargon human explanation clarifying real obligations before you commit.',
  },
  {
    key: 'financial',
    step: 'Layer Four',
    title: 'Financial Impact',
    accent: '#8B5CF6',
    bgTint: 'rgba(139, 92, 246, 0.12)',
    icon: Activity,
    summary: '5-year total repayment projection ($12,000 principal → $19,840 at 29.99% APR).',
  },
  {
    key: 'deadlines',
    step: 'Layer Five',
    title: 'Critical Deadlines',
    accent: '#D946EF',
    bgTint: 'rgba(217, 70, 239, 0.12)',
    icon: Radio,
    summary: 'Month 12 promotional payoff cutoff highlighted well before penalty triggers.',
  },
  {
    key: 'action',
    step: 'Layer Six',
    title: 'Action Plan',
    accent: '#10B981',
    bgTint: 'rgba(16, 185, 129, 0.12)',
    icon: CheckCircle2,
    summary: 'Step-by-step verification checklist & credit union rate comparison prompt.',
  },
  {
    key: 'ledger',
    step: 'Layer Seven',
    title: 'Privacy Ledger',
    accent: '#0EA5E9',
    bgTint: 'rgba(14, 165, 233, 0.12)',
    icon: Lock,
    summary: 'On-device record trail with encrypted access and strict local token isolation.',
  },
  {
    key: 'handover',
    step: 'Layer Eight',
    title: 'Human Handover',
    accent: '#6366F1',
    bgTint: 'rgba(99, 102, 241, 0.12)',
    icon: Users,
    summary: 'A clear, pre-filled summary for expert review or relationship handoff.',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', code: 'Capture', detail: 'Paste text, extract PDF locally, or capture webpage text in Chrome.', rim: 'rgba(236, 72, 153, 0.42)' },
  { step: '02', code: 'Detect', detail: 'Isolate urgency, hidden fees, and coercive framing on-device.', rim: 'rgba(59, 130, 246, 0.42)' },
  { step: '03', code: 'Redact', detail: 'Tokenize names, SSNs, and accounts with reversible local keys.', rim: 'rgba(14, 165, 233, 0.42)' },
  { step: '04', code: 'Understand', detail: 'Run Deep Audit on approved sanitized text & project 5-year cost.', rim: 'rgba(139, 92, 246, 0.42)' },
  { step: '05', code: 'Act', detail: 'Review a structured Decision Capsule with verifiable next steps.', rim: 'rgba(16, 185, 129, 0.42)' },
  { step: '06', code: 'Transfer', detail: 'Delegate review safely via Relay without exposing private records.', rim: 'rgba(99, 102, 241, 0.42)' },
];

const DEFAULT_AIRLOCK_DEMO_TEXT =
  'URGENT NOTICE for Elena Vance (SSN: 123-45-6789): Wire $1,850 from Account No. 9940128834 before 5:00 PM or contact elena.vance@oakridge-mail.org / (415) 890-3341.';

export const LandingPage: React.FC = () => {
  const { mode, setMode, reducedMotion } = useTheme();
  const {
    ledgerMetrics,
    currentInferenceSource,
    setLandingScrollProgress,
    triggerShieldPulse,
    landingAirlockApproved,
    setLandingAirlockApproved,
    setPendingAirlockDraft,
    activeCapsuleLayerIdx,
    setActiveCapsuleLayerIdx,
    capsuleExploded,
    setCapsuleExploded,
    focusedSystem,
    setFocusedSystem,
  } = useAegis();
  const navigate = useNavigate();

  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);
  const [pulseNotice, setPulseNotice] = useState('Interactive 3D Field Active');
  const [hoveredThreat, setHoveredThreat] = useState<number | null>(null);
  const [demoInput, setDemoInput] = useState(DEFAULT_AIRLOCK_DEMO_TEXT);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      setLandingScrollProgress(pct);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      setLandingScrollProgress(0);
    };
  }, [setLandingScrollProgress]);

  const demoRedaction = useMemo(() => {
    const tokensFound = detectPiiTokens(demoInput);
    return applyRedactions(demoInput, tokensFound);
  }, [demoInput]);

  const sendDemoToAirlock = () => {
    setPendingAirlockDraft({
      title: 'Interactive Airlock Preview',
      text: demoInput,
      sourceReference: 'Landing Interactive Chamber',
      sourceChannel: 'web_paste',
    });
    navigate('/airlock');
  };

  const handleSimulatePulse = () => {
    triggerShieldPulse();
    setPulseNotice('Perimeter Ripple Deflected');
    window.setTimeout(() => setPulseNotice('Interactive 3D Field Active'), 2200);
  };

  return (
    <div className="relative z-10 min-h-screen aegis-atmosphere pt-3 md:pt-4">
      {/* Floating Rounded-Pill Glass Header matching reference screenshots */}
      <div className="sticky top-3 z-40 px-4 md:px-8">
        <header
          className="max-w-7xl mx-auto rounded-full px-4 md:px-6 h-14 flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            backdropFilter: 'blur(26px) saturate(160%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55), var(--glow-primary)',
          }}
        >
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/aegis-logo.png"
              alt="AegisLight logo"
              className="w-10 h-10 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105 select-none"
              style={{ backgroundColor: 'transparent', borderRadius: 0 }}
              draggable={false}
            />
            <span className="font-display font-bold tracking-tight text-base">
              Aegis<span className="font-editorial italic font-normal text-lg" style={{ color: 'var(--accent-primary)' }}>Light</span>
            </span>
          </Link>

          <nav className="font-ui hidden lg:flex items-center gap-6 text-[13px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            <a href="#threat" className="hover:opacity-100 opacity-85 transition-opacity">Digital Threat</a>
            <a href="#systems" className="hover:opacity-100 opacity-85 transition-opacity">Architecture</a>
            <a href="#capsule" className="hover:opacity-100 opacity-85 transition-opacity">Decision Capsule</a>
            <a href="#airlock-preview" className="hover:opacity-100 opacity-85 transition-opacity">Airlock</a>
            <a href="#ledger-preview" className="hover:opacity-100 opacity-85 transition-opacity">Ledger</a>
            <a href="#how-it-works" className="hover:opacity-100 opacity-85 transition-opacity">Workflow</a>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <InferenceSourceBadge source={currentInferenceSource} compact />
            </div>

            <div
              className="flex items-center rounded-full p-0.5"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
              }}
              role="group"
              aria-label="Appearance Mode"
            >
              <button
                type="button"
                onClick={() => setMode('dark_command')}
                aria-label="Dark Command"
                title="Dark Command"
                className="p-1.5 rounded-full cursor-pointer transition-colors"
                style={{
                  backgroundColor: mode === 'dark_command' ? 'var(--accent-primary)' : 'transparent',
                  color: mode === 'dark_command' ? '#FFFFFF' : 'var(--text-muted)',
                }}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMode('light_intelligence')}
                aria-label="Light Intelligence"
                title="Light Intelligence"
                className="p-1.5 rounded-full cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    mode === 'light_intelligence' ? 'var(--accent-primary)' : 'transparent',
                  color: mode === 'light_intelligence' ? '#FFFFFF' : 'var(--text-muted)',
                }}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setThemeDrawerOpen(true)}
                aria-label="Custom Studio"
                title="Custom Studio"
                className="p-1.5 rounded-full cursor-pointer transition-colors"
                style={{
                  backgroundColor: mode === 'custom_studio' ? 'var(--accent-primary)' : 'transparent',
                  color: mode === 'custom_studio' ? '#FFFFFF' : 'var(--text-muted)',
                }}
              >
                <Sliders className="w-3.5 h-3.5" />
              </button>
            </div>

            <MagneticButton size="sm" onClick={() => navigate('/dashboard')}>
              Open Platform
              <ArrowRight className="w-3.5 h-3.5" />
            </MagneticButton>
          </div>
        </header>
      </div>

      <main id="main-content" className="max-w-7xl mx-auto px-4 md:px-10 space-y-32 pb-28">
        {/* SECTION 01 — HERO EXPERIENCE (Matching Image 1) */}
        <section className="min-h-[84vh] pt-8 md:pt-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="font-ui inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold shadow-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--accent-secondary)',
                border: '1px solid var(--border-subtle)',
                backdropFilter: 'blur(16px)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              Digital Trust Infrastructure · Hybrid Intelligence
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06 }}
              className="font-display text-4xl sm:text-5xl xl:text-[3.9rem] font-extrabold leading-[1.06] tracking-tight"
            >
              <span className="inline-flex items-center gap-3">
                <span>Understand the</span>
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-full bg-fuchsia-500 shadow-[0_0_16px_rgba(217,70,239,0.75)] shrink-0"
                />
              </span>
              <br />
              <span className="aegis-gradient-text">threat.</span>
              <br />
              Protect your privacy.
              <br />
              Stay in{' '}
              <span className="relative inline-block">
                <span className="font-editorial italic text-[1.18em] aegis-gradient-text font-normal pr-1">
                  control.
                </span>
                <svg viewBox="0 0 180 14" className="w-full h-3 -mt-1 block" aria-hidden="true">
                  <path
                    d="M4 9 Q 88 2 174 8"
                    fill="none"
                    stroke="url(#heroBrush)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="heroBrush" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#9333EA" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14 }}
              className="text-base md:text-[17px] max-w-xl leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              An intelligent protection layer that identifies manipulative risks, keeps sensitive
              identity details strictly on your device, and helps people act with clarity.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2 }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <MagneticButton size="lg" onClick={() => navigate('/dashboard')}>
                Explore AegisLight
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
              <MagneticButton
                variant="secondary"
                size="lg"
                onClick={() => {
                  document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <PlayCircle className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                See How It Works
              </MagneticButton>
              <button
                type="button"
                onClick={() => navigate('/airlock')}
                className="font-ui inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4 hover:opacity-80 cursor-pointer px-2 py-2"
                style={{ color: 'var(--text-primary)' }}
              >
                Try Airlock Vault
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          </div>

          {/* RIGHT COLUMN: Viewport Anchor for 3D Pedestal Shield + Orbiting Glass Tiles + Bottom Sleek Pill */}
          <div className="lg:col-span-6 relative min-h-[430px] lg:min-h-[540px] flex flex-col justify-between pointer-events-none">
            {/* Exact Anchor where WebGL 3D Pedestal Shield centers itself */}
            <div
              id="aegis-anchor-hero"
              className="relative flex-1 flex items-center justify-center"
            >
              {/* 5 Orbiting Frosted 3D Glass Icon Tiles around the Shield */}
              <div className="hidden sm:block absolute inset-0">
                {[
                  { Icon: Fingerprint, label: 'Biometric Identity', pos: 'top-8 left-12', delay: 0 },
                  { Icon: Cloud, label: 'Consent Cloud', pos: 'top-4 right-12', delay: 0.6 },
                  { Icon: CreditCard, label: 'Redacted ID', pos: 'top-[46%] right-2', delay: 1.1 },
                  { Icon: Layers, label: '8-Layer Capsule', pos: 'bottom-16 left-6', delay: 0.9 },
                  { Icon: Box, label: 'Local Token Vault', pos: 'bottom-10 right-24', delay: 0.3 },
                ].map((tile) => {
                  const Icon = tile.Icon;
                  return (
                    <motion.div
                      key={tile.label}
                      animate={reducedMotion ? undefined : { y: [-5, 5, -5] }}
                      transition={{
                        repeat: Infinity,
                        duration: 4.5,
                        delay: tile.delay,
                        ease: 'easeInOut',
                      }}
                      title={tile.label}
                      className={`absolute ${tile.pos} aegis-panel w-13 h-13 rounded-2xl flex items-center justify-center`}
                    >
                      <Icon className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Clean Single Horizontal Pill matching Image 1 bottom-right */}
            <div className="ml-auto pointer-events-auto">
              <div
                className="aegis-panel rounded-full px-4 py-2 flex items-center gap-4"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-ui text-xs font-semibold">{pulseNotice}</span>
                </div>
                <div className="h-4 w-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
                <button
                  type="button"
                  onClick={handleSimulatePulse}
                  className="font-ui px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: 'rgba(59, 130, 246, 0.14)',
                    color: 'var(--accent-primary)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <Radio className="w-3 h-3" /> Pulse 3D Shield
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02 — THE DIGITAL THREAT (With Unclipped 3D Intertwined Rings Showcase) */}
        <section id="threat" className="relative space-y-10 scroll-mt-24 pt-12">
          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <span
                className="font-ui inline-block text-[11px] font-bold uppercase tracking-[0.18em] pb-1.5 border-b"
                style={{ color: 'var(--accent-secondary)', borderColor: 'var(--border-strong)' }}
              >
                Why Humanized Protection Matters
              </span>
              <h2 className="font-display text-3xl md:text-5xl font-extrabold leading-[1.08]">
                The internet was built for{' '}
                <span className="inline-flex items-center gap-2">
                  <span>information.</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block" />
                </span>
                <br />
                <span className="relative inline-block">
                  <span className="font-editorial italic font-normal aegis-gradient-text text-[1.12em]">
                    Not necessarily for your protection.
                  </span>
                  <svg viewBox="0 0 280 14" className="w-52 h-3 ml-auto -mt-1 block" aria-hidden="true">
                    <path
                      d="M4 9 Q 140 2 276 8"
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h2>
            </div>

            {/* Unobstructed Viewport Anchor for 3 Intertwined 3D Cobalt/Gold/Violet Rings */}
            <div
              id="aegis-anchor-threat"
              className="lg:col-span-5 h-48 md:h-56 pointer-events-none"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-6 relative z-10">
            {[
              {
                icon: ShieldAlert,
                color: '#EF4444',
                illustration: <ThreatIllustrationWarning />,
                title: 'Manipulative Framing',
                summary:
                  'Artificial countdowns, buried retroactive interest, and urgent compliance spoofs rush people into costly commitments.',
                detail:
                  'Guard isolates coercive patterns and rewrites confusing terms into calm, plain language before you act.',
              },
              {
                icon: Lock,
                color: '#3B82F6',
                illustration: <ThreatIllustrationVault />,
                title: 'Sensitive Data Leakage',
                summary:
                  'Seeking help from generic cloud chatbots often forces you to expose bank numbers, SSNs, addresses, and private PDFs.',
                detail:
                  'Airlock strips personal identifiers strictly in-browser first — cloud reasoning only touches approved tokens.',
              },
              {
                icon: Users,
                color: '#10B981',
                illustration: <ThreatIllustrationRelay />,
                title: 'Stranded Responsibilities',
                summary:
                  'When relatives or teammates forward alarming alerts, critical context disappears across messy screenshots.',
                detail:
                  'Relay packages structured Decision Capsules with clear timelines, evidence, and signed responsibility transfer.',
              },
            ].map((panel, idx) => {
              const Icon = panel.icon;
              const isHover = hoveredThreat === idx;
              return (
                <Spatial3DCard
                  key={panel.title}
                  accentHex={panel.color}
                  onMouseEnter={() => {
                    setHoveredThreat(idx);
                    triggerShieldPulse();
                  }}
                  onMouseLeave={() => setHoveredThreat(null)}
                  className="p-6 cursor-default"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${panel.color}18`,
                          border: `1px solid ${panel.color}38`,
                        }}
                      >
                        <Icon className="w-5 h-5" style={{ color: panel.color }} />
                      </div>
                      {panel.illustration}
                    </div>
                    <h3 className="font-heading text-xl font-bold">{panel.title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {panel.summary}
                    </p>
                    <motion.div
                      initial={false}
                      animate={{ opacity: isHover ? 1 : 0.85 }}
                      className="pt-3 border-t text-xs leading-relaxed"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                    >
                      {panel.detail}
                    </motion.div>
                  </div>
                </Spatial3DCard>
              );
            })}
          </div>
        </section>

        {/* SECTION 03 — THREE INTELLIGENCE SYSTEMS (With Panoramic 3D Architecture Bridge) */}
        <section id="systems" className="relative space-y-8 scroll-mt-24 pt-4">
          <div className="space-y-3">
            <span className="font-ui text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--accent-primary)' }}>
              Connected 3D Infrastructure
            </span>
            <h2 className="font-display text-3xl md:text-5xl font-bold leading-tight">
              Three calm systems working as{' '}
              <span className="font-editorial italic font-normal aegis-gradient-text text-[1.16em]">
                one shield.
              </span>
            </h2>
          </div>

          {/* Crystal-Clear Non-Blurred 3D Architecture Portal Stage */}
          <div
            className="relative w-full h-72 md:h-88 rounded-3xl overflow-hidden flex items-center justify-center"
            style={{
              background: 'transparent',
              border: '1px solid var(--border-strong)',
              boxShadow: 'inset 0 0 42px rgba(59, 130, 246, 0.08)',
            }}
          >
            {/* Unobstructed Viewport Anchor for 3D Guard <-> Airlock <-> Relay Tri-Nexus */}
            <div
              id="aegis-anchor-systems"
              className="absolute inset-0 pointer-events-none"
            />

            {/* Compact corner telemetry pill (transparent center so WebGL renders 100% razor-sharp) */}
            <div className="aegis-panel rounded-full px-3.5 py-1.5 absolute top-3.5 left-4 flex items-center gap-2.5 z-10 pointer-events-auto">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-ui text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                Connected 3D Tri-Nexus
              </span>
              <span className="hidden sm:inline-block font-mono text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 border border-blue-500/30">
                Zero-Trust Sync
              </span>
            </div>

            {/* Interactive System Focus Legend */}
            <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2.5 z-10 pointer-events-auto">
              <div className="aegis-panel rounded-full px-3 py-1.5 flex items-center gap-3 text-xs font-ui">
                {[
                  { id: 'guard' as const, label: 'Guard (On-Device)', color: '#3B82F6', dotClass: 'bg-blue-500' },
                  { id: 'airlock' as const, label: 'Airlock (Vault)', color: '#8B5CF6', dotClass: 'bg-purple-500' },
                  { id: 'relay' as const, label: 'Relay (Continuity)', color: '#10B981', dotClass: 'bg-emerald-500' },
                ].map((item) => {
                  const isFocused = focusedSystem === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setFocusedSystem(item.id)}
                      onMouseLeave={() => setFocusedSystem(null)}
                      onClick={() => setFocusedSystem(isFocused ? null : item.id)}
                      className="flex items-center gap-1.5 font-semibold px-2 py-0.5 rounded-full transition-all cursor-pointer"
                      style={{
                        color: item.color,
                        backgroundColor: isFocused ? `${item.color}1F` : 'transparent',
                      }}
                    >
                      <span className={`w-2 h-2 rounded-full ${item.dotClass}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="aegis-panel rounded-full px-3 py-1.5 hidden md:block font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Hover nodes or cards to pulse 3D architecture
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6 relative z-10">
            {[
              {
                key: 'guard' as const,
                name: 'Guard',
                subtitle: 'Digital Threat Intelligence',
                color: '#3B82F6',
                illustration: <SystemIllustrationGuard />,
                points: [
                  'Detects urgency pressure, payment traps & hidden terms',
                  'Visual Risk DNA ring backed by exact source evidence',
                  'Plain-English rewrite & one-click Airlock handoff',
                ],
                route: '/guard',
              },
              {
                key: 'airlock' as const,
                name: 'Airlock',
                subtitle: 'Privacy-First Document Vault',
                color: '#7C3AED',
                illustration: <SystemIllustrationAirlock />,
                points: [
                  'Local PDF.js extraction & PII token replacement',
                  'Editable redaction preview & explicit cloud consent',
                  'Deep Audit + 5-year Cost of Signing projection',
                ],
                route: '/airlock',
              },
              {
                key: 'relay' as const,
                name: 'Relay',
                subtitle: 'Human Responsibility Transfer',
                color: '#10B981',
                illustration: <SystemIllustrationRelay />,
                points: [
                  'Selective field sharing with trusted contacts',
                  'Accept, clarify, or return responsibility cleanly',
                  'Chronological Firestore-backed continuity trail',
                ],
                route: '/relay',
              },
            ].map((sys) => (
              <Spatial3DCard
                key={sys.name}
                accentHex={sys.color}
                onMouseEnter={() => setFocusedSystem(sys.key)}
                onMouseLeave={() => setFocusedSystem(null)}
                className="p-7 h-full"
                style={{ borderTop: `3px solid ${sys.color}` }}
              >
                <div className="h-full flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="font-ui text-xs font-semibold px-3.5 py-1 rounded-full"
                        style={{
                          backgroundColor: `${sys.color}18`,
                          color: sys.color,
                          border: `1px solid ${sys.color}40`,
                        }}
                      >
                        {sys.name}
                      </span>
                      {sys.illustration}
                    </div>
                    <h3 className="font-heading text-xl font-bold">{sys.subtitle}</h3>
                    <ul className="space-y-2.5 text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                      {sys.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: sys.color }} />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <MagneticButton variant="secondary" onClick={() => navigate(sys.route)} className="w-full">
                    Open {sys.name} <ArrowRight className="w-3.5 h-3.5" />
                  </MagneticButton>
                </div>
              </Spatial3DCard>
            ))}
          </div>

          <div className="aegis-panel p-4 flex flex-wrap items-center justify-center gap-3 text-xs font-ui font-medium relative z-10">
            <span style={{ color: '#3B82F6' }}>Guard On-Device Scan</span>
            <span style={{ color: 'var(--text-muted)' }}>→</span>
            <span style={{ color: '#7C3AED' }}>Airlock Tokenization &amp; Consent</span>
            <span style={{ color: 'var(--text-muted)' }}>→</span>
            <span className="font-bold aegis-gradient-text">Decision Capsule</span>
            <span style={{ color: 'var(--text-muted)' }}>→</span>
            <span style={{ color: '#10B981' }}>Relay Human Continuity</span>
          </div>
        </section>

        {/* SECTION 04 — THE DECISION CAPSULE (Balanced 3-Zone 3D Showcase: Layer Grid | 3D Capsule Cylinder | Inspector) */}
        <section id="capsule" className="relative space-y-8 scroll-mt-24 pt-6">
          <div className="flex flex-wrap items-end justify-between gap-4 relative z-10">
            <div className="max-w-xl space-y-2">
              <span className="font-ui text-xs font-bold uppercase tracking-[0.18em]" style={{ color: 'var(--accent-secondary)' }}>
                Central Innovation
              </span>
              <h2 className="font-display text-3xl md:text-5xl font-extrabold">
                The Decision{' '}
                <span className="font-editorial italic font-normal aegis-gradient-text text-[1.16em]">
                  Capsule.
                </span>
              </h2>
              <p className="text-sm md:text-base" style={{ color: 'var(--text-secondary)' }}>
                Every analyzed threat or contract becomes an eight-layer structured, auditable, and
                selectively shareable record.
              </p>
            </div>
            <MagneticButton
              variant="secondary"
              size="sm"
              onClick={() => setCapsuleExploded(!capsuleExploded)}
            >
              <Layers className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
              {capsuleExploded ? 'Stack Capsule Layers' : 'Separate Capsule Layers'}
            </MagneticButton>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 items-center relative z-10">
            <div className="lg:col-span-5 grid sm:grid-cols-2 gap-3">
              {CAPSULE_LAYERS.map((layer, idx) => {
                const active = activeCapsuleLayerIdx === idx;
                const Icon = layer.icon;
                return (
                  <motion.button
                    key={layer.key}
                    type="button"
                    onClick={() => setActiveCapsuleLayerIdx(idx)}
                    animate={{
                      y: capsuleExploded ? 0 : idx * -3,
                      scale: active ? 1.02 : 1,
                    }}
                    className="aegis-panel p-3.5 text-left cursor-pointer transition-all"
                    style={{
                      borderColor: active ? layer.accent : 'var(--border-subtle)',
                      boxShadow: active ? `0 14px 32px -12px ${layer.accent}42` : undefined,
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                        style={{ backgroundColor: layer.bgTint, color: layer.accent }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="font-heading text-[12px] font-bold leading-tight">
                            {layer.title}
                          </span>
                          <span
                            className="font-ui text-[9px] px-1.5 py-0.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              color: 'var(--text-muted)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          >
                            {layer.step}
                          </span>
                        </div>
                        <div className="text-[11px] mt-1 leading-snug line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                          {layer.summary}
                        </div>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Dedicated Unobstructed Center Showcase Column for 3D Decision Capsule Cylinder */}
            <div
              id="aegis-anchor-capsule"
              className="hidden lg:flex lg:col-span-3 h-[420px] relative pointer-events-none items-start justify-end p-2"
            >
              <motion.div
                animate={reducedMotion ? undefined : { y: [-4, 4, -4] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
                className="aegis-panel w-14 h-14 rounded-2xl flex items-center justify-center mt-2"
              >
                <BarChart3 className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
              </motion.div>
            </div>

            <Spatial3DCard
              accentHex={CAPSULE_LAYERS[activeCapsuleLayerIdx].accent}
              className="lg:col-span-4 p-6"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: CAPSULE_LAYERS[activeCapsuleLayerIdx].bgTint,
                        color: CAPSULE_LAYERS[activeCapsuleLayerIdx].accent,
                      }}
                    >
                      <Database className="w-4 h-4" />
                    </div>
                    <span className="font-display font-bold text-lg">
                      {CAPSULE_LAYERS[activeCapsuleLayerIdx].title}
                    </span>
                  </div>
                  <span className="font-ui text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Privacy Verified
                  </span>
                </div>

                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {CAPSULE_LAYERS[activeCapsuleLayerIdx].summary}
                </p>

                <div
                  className="p-4 rounded-2xl space-y-2 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent-secondary)' }}>
                    <Lock className="w-3.5 h-3.5" /> Built-in Privacy Boundaries
                  </div>
                  <ul className="space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      Raw source documents stay strictly off Firestore
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      Reversible PII token maps remain in local IndexedDB
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      Every handover records a human-readable audit step
                    </li>
                  </ul>
                </div>

                <MagneticButton onClick={() => navigate('/capsules')} className="w-full">
                  <Eye className="w-4 h-4" />
                  Inspect Sample &amp; Saved Capsules
                  <ArrowRight className="w-4 h-4" />
                </MagneticButton>
              </div>
            </Spatial3DCard>
          </div>
        </section>

        {/* SECTION 05 — INTERACTIVE PRIVACY AIRLOCK VISUALIZATION (With Live 3D Quantum Iris Portal) */}
        <section id="airlock-preview" className="relative space-y-8 scroll-mt-24 pt-4">
          <div className="space-y-2">
            <span className="font-ui text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--accent-primary)' }}>
              Interactive Airlock Chamber
            </span>
            <h2 className="font-display text-3xl md:text-5xl font-bold">
              See what stays local vs. what you{' '}
              <span className="font-editorial italic font-normal aegis-gradient-text text-[1.16em]">
                approve.
              </span>
            </h2>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 items-stretch relative z-10">
            <Spatial3DCard accentHex="#10B981" intensity={4} className="lg:col-span-4 p-5">
              <div className="flex flex-col gap-3 h-full">
                <div className="flex items-center justify-between">
                  <span className="font-ui text-xs font-semibold flex items-center gap-1.5 text-emerald-500">
                    <Cpu className="w-3.5 h-3.5" /> Local Only · Original Text
                  </span>
                  <span className="font-ui text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {demoInput.length} characters
                  </span>
                </div>
                <textarea
                  value={demoInput}
                  onChange={(e) => setDemoInput(e.target.value)}
                  rows={5}
                  aria-label="Try editing sensitive text in the Privacy Airlock preview"
                  className="w-full p-3.5 rounded-xl text-xs leading-relaxed outline-none resize-none flex-1"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Edit above to watch in-browser PII tokenization update live.
                </div>
              </div>
            </Spatial3DCard>

            <Spatial3DCard accentHex="#3B82F6" intensity={5} className="lg:col-span-4 p-5">
              <div className="flex flex-col justify-between gap-4 text-center h-full">
                <AirlockChamber3DCanvas
                  approved={landingAirlockApproved}
                  tokenCount={demoRedaction.tokens.length}
                />

                <div className="space-y-1">
                  <div className="font-ui text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                    Privacy Airlock Chamber
                  </div>
                  <div className="text-2xl font-display font-bold">
                    {demoRedaction.tokens.length} Identifiers Tokenized
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-1.5">
                  {demoRedaction.tokens.map((t) => (
                    <span
                      key={t.id}
                      className="px-2.5 py-0.5 rounded-full font-mono text-[11px]"
                      style={{
                        backgroundColor: 'rgba(59, 130, 246, 0.14)',
                        color: 'var(--accent-primary)',
                        border: '1px solid rgba(59, 130, 246, 0.35)',
                      }}
                    >
                      {t.token}
                    </span>
                  ))}
                </div>

                <div
                  className="p-3.5 rounded-xl space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: `1px solid ${landingAirlockApproved ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                  }}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Cloud Analysis Gate</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={landingAirlockApproved}
                      onClick={() => setLandingAirlockApproved(!landingAirlockApproved)}
                      className="font-ui px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor: landingAirlockApproved ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                        color: landingAirlockApproved ? '#FFFFFF' : 'var(--text-secondary)',
                      }}
                    >
                      {landingAirlockApproved ? 'Approved' : 'Local Only'}
                    </button>
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {landingAirlockApproved
                      ? '3D Airlock iris open — only the tokenized payload is cleared for cloud deep audit.'
                      : 'Zero bytes transmitted. Toggle consent to open the 3D Airlock iris.'}
                  </p>
                </div>
              </div>
            </Spatial3DCard>

            <Spatial3DCard accentHex="#7C3AED" intensity={4} className="lg:col-span-4 p-5">
              <div className="flex flex-col justify-between gap-3 h-full">
                <div className="flex items-center justify-between">
                  <span
                    className="font-ui text-xs font-semibold flex items-center gap-1.5"
                    style={{ color: landingAirlockApproved ? 'var(--accent-primary)' : 'var(--text-secondary)' }}
                  >
                    {landingAirlockApproved ? <Cloud className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {landingAirlockApproved ? 'Approved Cloud Payload' : 'Redacted Preview'}
                  </span>
                  <span className="font-ui text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {demoRedaction.safeBytesCount} bytes
                  </span>
                </div>

                <div
                  className="p-3.5 rounded-xl font-mono text-xs leading-relaxed flex-1 whitespace-pre-wrap"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {demoRedaction.redactedText}
                </div>

                <MagneticButton onClick={sendDemoToAirlock} className="w-full">
                  Open Full Airlock &amp; PDF Extractor <ArrowRight className="w-3.5 h-3.5" />
                </MagneticButton>
              </div>
            </Spatial3DCard>
          </div>
        </section>

        {/* SECTION 06 — LIVE PRIVACY LEDGER */}
        <section id="ledger-preview" className="space-y-8 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="font-ui text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--accent-primary)' }}>
                Verifiable Telemetry
              </span>
              <h2 className="font-display text-3xl md:text-5xl font-bold">
                The Privacy Ledger
              </h2>
            </div>
            <InferenceSourceBadge source={ledgerMetrics.lastInferenceSource} />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Characters Local', val: ledgerMetrics.charactersProcessedLocally, color: '#10B981' },
              { label: 'IDs Detected', val: ledgerMetrics.identifiersDetected, color: '#3B82F6' },
              { label: 'IDs Redacted', val: ledgerMetrics.identifiersRedacted, color: '#0EA5E9' },
              { label: 'Bytes Approved', val: ledgerMetrics.redactedBytesApproved, color: '#7C3AED' },
              { label: 'Cloud Calls', val: ledgerMetrics.cloudProcessingEvents, color: '#F59E0B' },
            ].map((stat) => (
              <Spatial3DCard key={stat.label} accentHex={stat.color} intensity={5} className="p-5">
                <div className="space-y-1">
                  <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    {stat.label}
                  </div>
                  <div className="text-2xl md:text-3xl font-bold" style={{ color: stat.color }}>
                    <AnimatedCounter value={stat.val} />
                  </div>
                </div>
              </Spatial3DCard>
            ))}
          </div>
        </section>

        {/* SECTION 07 — HOW AEGISLIGHT WORKS (Unclipped 3D Crystal & Gold Padlock Showcase) */}
        <section id="how-it-works" className="relative space-y-8 scroll-mt-24 pt-20 pb-8">
          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-2 relative z-10">
              <span
                className="font-ui inline-block text-xs font-bold uppercase tracking-[0.18em] pb-1 border-b"
                style={{ color: 'var(--accent-secondary)', borderColor: 'var(--border-strong)' }}
              >
                Continuous Pipeline
              </span>
              <h2 className="font-display text-3xl md:text-5xl font-extrabold">
                How AegisLight{' '}
                <span className="aegis-gradient-text">Works</span>
              </h2>
            </div>

            {/* Dedicated Unclipped Showcase Band for Monumental 3D Crystal & Gold Padlock */}
            <div
              id="aegis-anchor-workflow"
              className="lg:col-span-4 h-52 md:h-60 relative pointer-events-none flex items-center justify-center"
            >
              <div className="aegis-panel w-11 h-11 rounded-xl flex items-center justify-center absolute top-3 left-2">
                <FileText className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
              </div>
              <div className="aegis-panel w-11 h-11 rounded-xl flex items-center justify-center absolute top-2 right-2">
                <Shield className="w-5 h-5" style={{ color: 'var(--accent-secondary)' }} />
              </div>
              <div className="aegis-panel w-11 h-11 rounded-xl flex items-center justify-center absolute bottom-4 right-4">
                <Database className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
              </div>
            </div>

            <div className="lg:col-span-3 flex lg:justify-end relative z-10">
              <MagneticButton
                variant="secondary"
                size="sm"
                onClick={() => navigate('/ledger')}
              >
                <Activity className="w-4 h-4" /> Inspect Full Privacy Audit Log
              </MagneticButton>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4 relative z-10">
            {WORKFLOW_STEPS.map((step, i) => (
              <motion.div
                key={step.code}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.4, delay: reducedMotion ? 0 : i * 0.06 }}
                className="aegis-panel p-5 flex flex-col justify-between gap-4 hover:-translate-y-1.5 transition-transform"
                style={{ borderColor: step.rim }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-ui text-sm font-bold" style={{ color: 'var(--accent-secondary)' }}>
                    {step.step}
                  </span>
                  <ArrowRight className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
                </div>

                <div className="py-2 flex justify-center">
                  <Workflow3DIcon step={i + 1} />
                </div>

                <div>
                  <h3 className="font-heading text-base font-bold">{step.code}</h3>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {step.detail}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* SECTION 08 — FINAL CTA (With Subtle Background 3D Shield Anchor) */}
        <section className="relative">
          <div
            id="aegis-anchor-cta"
            className="absolute inset-0 pointer-events-none flex items-center justify-center"
          />
          <Spatial3DCard intensity={3} className="p-10 md:p-16 text-center relative z-10">
            <div className="space-y-5 max-w-2xl mx-auto">
              <h2 className="font-display text-3xl md:text-5xl font-bold leading-tight">
                Your decisions deserve{' '}
                <span className="font-editorial italic font-normal aegis-gradient-text text-[1.18em]">
                  protection.
                </span>
              </h2>
              <p className="text-sm md:text-base" style={{ color: 'var(--text-secondary)' }}>
                Understand what matters. Protect what is private. Never lose control of what happens
                next.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3.5">
                <MagneticButton size="lg" onClick={() => navigate('/dashboard')}>
                  Enter AegisLight <ArrowRight className="w-4 h-4" />
                </MagneticButton>
                <MagneticButton variant="secondary" size="lg" onClick={() => navigate('/guard')}>
                  Try Guard Scanner
                </MagneticButton>
              </div>
            </div>
          </Spatial3DCard>
        </section>
      </main>

      <ThemeStudioDrawer open={themeDrawerOpen} onClose={() => setThemeDrawerOpen(false)} />
    </div>
  );
};
