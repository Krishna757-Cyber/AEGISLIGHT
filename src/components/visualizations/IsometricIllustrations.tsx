import React from 'react';

export const ThreatIllustrationWarning: React.FC = () => (
  <svg viewBox="0 0 110 92" className="w-24 h-20 drop-shadow-md" aria-hidden="true">
    <defs>
      <linearGradient id="twWindow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E0E7FF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.72" />
      </linearGradient>
      <linearGradient id="twAlert" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FF7A8A" />
        <stop offset="100%" stopColor="#EF4444" />
      </linearGradient>
    </defs>
    <rect x="10" y="16" width="66" height="46" rx="8" fill="url(#twWindow)" stroke="#FFFFFF" strokeOpacity="0.8" />
    <rect x="20" y="6" width="66" height="46" rx="8" fill="#C7D2FE" fillOpacity="0.55" stroke="#FFFFFF" strokeOpacity="0.7" />
    <rect x="28" y="18" width="38" height="5" rx="2.5" fill="#6366F1" fillOpacity="0.35" />
    <rect x="28" y="28" width="26" height="5" rx="2.5" fill="#6366F1" fillOpacity="0.25" />
    <path d="M78 32 L100 70 Q102 74 97 74 L59 74 Q54 74 56 70 Z" fill="url(#twAlert)" stroke="#FFE4E6" strokeWidth="1.5" />
    <rect x="76.5" y="46" width="3.2" height="13" rx="1.6" fill="#FFFFFF" />
    <circle cx="78.1" cy="64.5" r="2" fill="#FFFFFF" />
  </svg>
);

export const ThreatIllustrationVault: React.FC = () => (
  <svg viewBox="0 0 110 92" className="w-24 h-20 drop-shadow-md" aria-hidden="true">
    <defs>
      <linearGradient id="tvRack" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
      <linearGradient id="tvShield" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#93C5FD" />
        <stop offset="50%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
    </defs>
    {[14, 32, 50].map((y, idx) => (
      <g key={y}>
        <rect x="14" y={y} width="58" height="14" rx="4" fill="url(#tvRack)" opacity={0.9 - idx * 0.12} stroke="#DBEAFE" strokeWidth="1" />
        <circle cx="23" cy={y + 7} r="2.2" fill="#E0F2FE" />
        <circle cx="30" cy={y + 7} r="2.2" fill="#93C5FD" />
        <rect x="40" y={y + 5.5} width="24" height="3" rx="1.5" fill="#DBEAFE" fillOpacity="0.7" />
      </g>
    ))}
    <path
      d="M78 26 L98 33 V49 C98 63 89 72 78 77 C67 72 58 63 58 49 V33 Z"
      fill="url(#tvShield)"
      stroke="#FFFFFF"
      strokeWidth="1.6"
    />
    <path d="M78 35 V68" stroke="#DBEAFE" strokeOpacity="0.4" strokeWidth="1.5" />
  </svg>
);

export const ThreatIllustrationRelay: React.FC = () => (
  <svg viewBox="0 0 110 92" className="w-24 h-20 drop-shadow-md" aria-hidden="true">
    <defs>
      <linearGradient id="trCard" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#93C5FD" />
        <stop offset="100%" stopColor="#3B82F6" />
      </linearGradient>
      <linearGradient id="trCheck" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
    </defs>
    <rect x="18" y="10" width="66" height="38" rx="8" fill="url(#trCard)" opacity="0.7" stroke="#FFFFFF" strokeOpacity="0.8" />
    <rect x="10" y="24" width="68" height="40" rx="8" fill="#60A5FA" fillOpacity="0.45" stroke="#FFFFFF" strokeOpacity="0.9" />
    <circle cx="24" cy="40" r="6" fill="#EFF6FF" />
    <rect x="35" y="36" width="30" height="4" rx="2" fill="#EFF6FF" />
    <rect x="35" y="44" width="20" height="4" rx="2" fill="#DBEAFE" />
    <circle cx="84" cy="58" r="15" fill="url(#trCheck)" stroke="#ECFDF5" strokeWidth="2" />
    <path d="M77.5 58 L82 62.5 L91 53.5" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Workflow3DIcon: React.FC<{ step: number }> = ({ step }) => {
  switch (step) {
    case 1: // Capture
      return (
        <svg viewBox="0 0 72 72" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="14" width="44" height="44" rx="10" fill="#E0E7FF" fillOpacity="0.55" stroke="#818CF8" strokeWidth="1.8" />
          <path d="M12 24 V14 H22 M50 14 H60 V24 M12 48 V58 H22 M50 58 H60 V48" fill="none" stroke="#4F46E5" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="23" y="26" width="26" height="4" rx="2" fill="#6366F1" />
          <rect x="23" y="34" width="20" height="4" rx="2" fill="#818CF8" />
          <rect x="23" y="42" width="16" height="4" rx="2" fill="#A5B4FC" />
        </svg>
      );
    case 2: // Detect
      return (
        <svg viewBox="0 0 72 72" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
          <circle cx="31" cy="31" r="15" fill="#DBEAFE" fillOpacity="0.6" stroke="#3B82F6" strokeWidth="2.8" />
          <path d="M42 42 L56 56" stroke="#1D4ED8" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M51 16 L63 36 H39 Z" fill="#FF5C70" stroke="#FFE4E6" strokeWidth="1.4" />
          <rect x="50" y="23" width="2" height="6" rx="1" fill="#FFFFFF" />
          <circle cx="51" cy="32" r="1.2" fill="#FFFFFF" />
        </svg>
      );
    case 3: // Redact
      return (
        <svg viewBox="0 0 72 72" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
          <rect x="12" y="18" width="42" height="34" rx="7" fill="#DBEAFE" fillOpacity="0.7" stroke="#60A5FA" strokeWidth="1.6" />
          <rect x="19" y="26" width="24" height="4" rx="2" fill="#2563EB" fillOpacity="0.45" />
          <rect x="19" y="34" width="18" height="4" rx="2" fill="#2563EB" fillOpacity="0.75" />
          <rect x="19" y="42" width="26" height="4" rx="2" fill="#93C5FD" />
          <path d="M44 48 L58 22 L63 25 L49 51 L42 54 Z" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );
    case 4: // Understand
      return (
        <svg viewBox="0 0 72 72" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
          <polygon points="36,12 58,23 36,34 14,23" fill="#818CF8" stroke="#E0E7FF" strokeWidth="1.2" />
          <polygon points="36,24 58,35 36,46 14,35" fill="#6366F1" fillOpacity="0.85" stroke="#E0E7FF" strokeWidth="1.2" />
          <polygon points="36,36 58,47 36,58 14,47" fill="#4338CA" fillOpacity="0.9" stroke="#C7D2FE" strokeWidth="1.2" />
        </svg>
      );
    case 5: // Act
      return (
        <svg viewBox="0 0 72 72" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
          <rect x="14" y="12" width="38" height="48" rx="8" fill="#E0E7FF" fillOpacity="0.7" stroke="#6366F1" strokeWidth="1.6" />
          <path d="M22 26 H42 M22 36 H42 M22 46 H34" stroke="#4F46E5" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="49" cy="48" r="12" fill="#10B981" stroke="#ECFDF5" strokeWidth="2" />
          <path d="M44 48 L47.5 51.5 L54.5 44.5" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    default: // Transfer
      return (
        <svg viewBox="0 0 72 72" className="w-14 h-14 drop-shadow-sm" aria-hidden="true">
          <defs>
            <linearGradient id="wfPlane" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>
          </defs>
          <path d="M12 34 L58 16 L44 56 L33 41 Z" fill="url(#wfPlane)" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M58 16 L33 41" stroke="#E0E7FF" strokeWidth="1.5" />
        </svg>
      );
  }
};

export const SystemIllustrationGuard: React.FC = () => (
  <svg viewBox="0 0 110 88" className="w-22 h-18 drop-shadow-md" aria-hidden="true">
    <defs>
      <linearGradient id="sysGuard" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#93C5FD" />
        <stop offset="50%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
    </defs>
    <ellipse cx="55" cy="48" rx="40" ry="18" fill="none" stroke="#60A5FA" strokeWidth="1.8" strokeDasharray="5 4" opacity="0.7" />
    <ellipse cx="55" cy="48" rx="28" ry="12" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.85" />
    <path d="M55 12 L78 21 V40 C78 56 68 67 55 73 C42 67 32 56 32 40 V21 Z" fill="url(#sysGuard)" stroke="#EFF6FF" strokeWidth="1.8" />
    <circle cx="55" cy="41" r="8" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="1.5" />
    <path d="M52 41 L54.5 43.5 L59 38.5" fill="none" stroke="#1E1B4B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SystemIllustrationAirlock: React.FC = () => (
  <svg viewBox="0 0 110 88" className="w-22 h-18 drop-shadow-md" aria-hidden="true">
    <defs>
      <linearGradient id="sysAir" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#C4B5FD" />
        <stop offset="55%" stopColor="#7C3AED" />
        <stop offset="100%" stopColor="#4F46E5" />
      </linearGradient>
    </defs>
    <polygon points="55,10 86,25 86,58 55,74 24,58 24,25" fill="url(#sysAir)" fillOpacity="0.22" stroke="#A78BFA" strokeWidth="1.6" />
    <polygon points="55,20 75,30 75,52 55,62 35,52 35,30" fill="url(#sysAir)" stroke="#FFFFFF" strokeWidth="1.4" />
    <rect x="46" y="37" width="18" height="14" rx="3" fill="#F5F3FF" />
    <path d="M50 37 V33 A5 5 0 0 1 60 33 V37" fill="none" stroke="#EDE9FE" strokeWidth="2.4" />
    <circle cx="55" cy="44" r="2.2" fill="#6D28D9" />
  </svg>
);

export const SystemIllustrationRelay: React.FC = () => (
  <svg viewBox="0 0 110 88" className="w-22 h-18 drop-shadow-md" aria-hidden="true">
    <defs>
      <linearGradient id="sysRel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6EE7B7" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
    </defs>
    <path d="M26 52 Q 55 18 84 44" fill="none" stroke="#34D399" strokeWidth="2.6" strokeDasharray="4 4" />
    <circle cx="55" cy="30" r="5" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="1.4" />
    <circle cx="26" cy="52" r="14" fill="#DBEAFE" stroke="#60A5FA" strokeWidth="1.8" />
    <circle cx="26" cy="49" r="4" fill="#2563EB" />
    <path d="M19 59 C21 54 31 54 33 59" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
    <circle cx="84" cy="44" r="15" fill="url(#sysRel)" stroke="#ECFDF5" strokeWidth="1.8" />
    <path d="M78 44 L82.5 48.5 L90 40.5" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

