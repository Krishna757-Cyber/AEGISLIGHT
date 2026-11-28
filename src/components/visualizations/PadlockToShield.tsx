import React from 'react';
import { motion } from 'framer-motion';
import { Lock, ShieldCheck, Cloud } from 'lucide-react';

interface PadlockToShieldProps {
  stage: 'idle' | 'scanning' | 'redacted' | 'cloud_approved';
}

export const PadlockToShield: React.FC<PadlockToShieldProps> = ({ stage }) => {
  const isShielded = stage === 'redacted' || stage === 'cloud_approved';

  return (
    <div
      className="relative h-28 w-full rounded-xl overflow-hidden flex items-center justify-center"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, rgba(54,217,255,0.12), rgba(8,11,18,0.6) 72%)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {/* Orbiting privacy ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 14, ease: 'linear' }}
        className="absolute w-24 h-24 rounded-full border border-dashed"
        style={{
          borderColor: isShielded ? 'rgba(66, 214, 164, 0.55)' : 'rgba(54, 217, 255, 0.45)',
        }}
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ repeat: Infinity, duration: 20, ease: 'linear' }}
        className="absolute w-32 h-32 rounded-full border"
        style={{
          borderColor:
            stage === 'cloud_approved'
              ? 'rgba(54, 217, 255, 0.4)'
              : 'rgba(140, 124, 255, 0.25)',
        }}
      />

      {/* Disassembling Padlock -> Reassembled Shield */}
      <div className="relative z-10 flex items-center gap-4">
        <motion.div
          animate={{
            scale: isShielded ? 0.85 : 1,
            opacity: isShielded ? 0.35 : 1,
            x: isShielded ? -18 : 0,
            rotate: isShielded ? -18 : 0,
          }}
          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          className="w-11 h-11 rounded-lg flex items-center justify-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <Lock className="w-5 h-5" style={{ color: 'var(--status-warning)' }} />
        </motion.div>

        <motion.div
          animate={{
            scale: isShielded ? 1.15 : 0.9,
            opacity: isShielded ? 1 : 0.45,
          }}
          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          className="w-12 h-12 rounded-xl flex items-center justify-center"
          style={{
            backgroundColor:
              stage === 'cloud_approved'
                ? 'rgba(54, 217, 255, 0.16)'
                : 'rgba(66, 214, 164, 0.15)',
            border: `1px solid ${
              stage === 'cloud_approved' ? '#36D9FF' : '#42D6A4'
            }`,
            boxShadow: isShielded ? '0 0 22px rgba(66, 214, 164, 0.35)' : 'none',
          }}
        >
          {stage === 'cloud_approved' ? (
            <Cloud className="w-6 h-6 text-cyan-400" />
          ) : (
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          )}
        </motion.div>
      </div>

      <span
        className="absolute bottom-2 right-3 font-mono text-[10px] uppercase tracking-wider"
        style={{ color: 'var(--text-muted)' }}
      >
        {stage === 'idle' && 'Awaiting Local Inspection'}
        {stage === 'scanning' && 'Scanning Identifiers Locally...'}
        {stage === 'redacted' && 'PII Locked Locally · Shield Ready'}
        {stage === 'cloud_approved' && 'Approved Sanitized Payload Ready'}
      </span>
    </div>
  );
};
