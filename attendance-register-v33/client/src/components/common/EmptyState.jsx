import { motion } from 'framer-motion';

/** Quiet inset empty state: a tinted panel (no dashed outline), short copy, optional action. */
export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col items-center justify-center gap-2.5 rounded-xl bg-paper-dim/70 px-6 py-9 text-center"
    >
      {Icon && (
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-slate shadow-[inset_0_0_0_1px_var(--color-line)]" aria-hidden="true">
          <Icon size={20} />
        </span>
      )}
      <div>
        <p className="font-display text-[15px] font-semibold text-ink">{title}</p>
        {message && <p className="mx-auto mt-1 max-w-sm text-[13px] leading-5 text-slate">{message}</p>}
      </div>
      {action && <div className="mt-1.5">{action}</div>}
    </motion.div>
  );
}
