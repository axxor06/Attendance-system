import { motion, useReducedMotion } from 'framer-motion';
import { attendanceTone } from '../../utils/greeting.js';

const TONE_VAR = { sage: 'var(--color-sage)', amber: 'var(--color-amber)', clay: 'var(--color-clay)', slate: 'var(--color-slate)' };

/**
 * Circular percentage gauge. `onDark` styles it for the navy hero band (light track, gold/teal
 * ink); otherwise it reads attendance tone from the 75% / 85% thresholds.
 */
export default function RingGauge({ percentage, size = 152, stroke = 10, caption = 'attendance', onDark = false, tone, empty = false }) {
  const reduce = useReducedMotion();
  const safe = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const color = onDark ? 'var(--color-gold)' : TONE_VAR[tone || attendanceTone(safe)];
  const track = onDark ? 'rgba(244,239,227,0.16)' : 'var(--color-line)';
  const offset = circumference * (1 - safe / 100);
  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={empty ? 'No attendance recorded yet' : `${safe}% ${caption}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        {!empty && (
          <motion.circle
            cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: reduce ? offset : circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: reduce ? 0 : 0.9, ease: [0.23, 1, 0.32, 1] }}
          />
        )}
      </svg>
      <div className="absolute text-center">
        {empty ? (
          <p className={onDark ? 'hero-muted px-4 text-xs leading-4' : 'px-4 text-xs leading-4 text-slate'}>Nothing recorded yet</p>
        ) : (
          <>
            <p className={`font-display font-semibold leading-none tracking-[-0.03em] tabular-nums ${onDark ? 'text-[#f7f2e6]' : 'text-ink'}`} style={{ fontSize: size * 0.24 }}>{safe}<span className="text-[0.55em]">%</span></p>
            <p className={`mt-1 text-[11px] ${onDark ? 'hero-muted' : 'text-slate'}`}>{caption}</p>
          </>
        )}
      </div>
    </div>
  );
}
