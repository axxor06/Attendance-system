import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import clsx from 'clsx';

/**
 * The dominant surface of each dashboard: a deep-navy band with the greeting, a one-sentence
 * summary of what needs attention (derived from real data by the caller), primary actions, and
 * either a gauge or a ledger of key figures on the right.
 */
export default function DashHero({ eyebrow, title, lead, actions = [], figures = [], gauge = null, className }) {
  return (
    <motion.section
      className={clsx('hero-band', className)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
      aria-label="Overview"
    >
      <div className="grid gap-7 p-6 pb-8 sm:p-8 sm:pb-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12">
        <div className="min-w-0">
          {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">{eyebrow}</p>}
          <h1 className="mt-2.5 font-display text-[1.9rem] font-semibold leading-[1.12] tracking-[-0.02em] text-[#f7f2e6] sm:text-[2.4rem]">{title}</h1>
          {lead && <p className="hero-muted mt-3 max-w-xl text-[15px] leading-6">{lead}</p>}
          {actions.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2.5">
              {actions.map(({ to, label, icon: Icon, solid }) => (
                <Link key={to + label} to={to} className={clsx('hero-chip min-h-11 sm:min-h-10', solid && 'hero-chip-solid')}>
                  {Icon && <Icon size={15} aria-hidden="true" />}
                  {label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {gauge && (
          <div className="flex items-center gap-5 lg:flex-col lg:items-center lg:gap-3" aria-live="polite">
            {gauge.children}
          </div>
        )}

        {!gauge && figures.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-8 gap-y-5 border-t border-white/15 pt-6 sm:grid-cols-3 lg:min-w-[22rem] lg:border-l lg:border-t-0 lg:pl-9 lg:pt-0">
            {figures.map(({ label, value, hint }) => (
              <div key={label} className="min-w-0">
                <dd className="font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-[#f7f2e6] tabular-nums">{value}</dd>
                <dt className="hero-muted mt-1.5 text-[12px] font-medium leading-4">{label}</dt>
                {hint && <p className="hero-muted mt-0.5 text-[11px] leading-4 opacity-80">{hint}</p>}
              </div>
            ))}
          </dl>
        )}
      </div>
    </motion.section>
  );
}
