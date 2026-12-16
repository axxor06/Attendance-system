import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import clsx from 'clsx';

/** Titled block with an optional "view all" link. `bare` drops the panel for hairline-ledger layouts. */
export default function Section({ title, hint, to, linkLabel = 'View all', bare = false, className, bodyClassName, children }) {
  return (
    <section className={clsx(!bare && 'panel', 'min-w-0', className)}>
      <header className={clsx('flex flex-wrap items-end justify-between gap-x-4 gap-y-1', bare ? 'pb-3' : 'px-5 pb-3 pt-5 sm:px-6 sm:pt-6')}>
        <div className="min-w-0">
          <h2 className="section-title">{title}</h2>
          {hint && <p className="mt-1 pl-[1.1rem] text-[13px] text-slate">{hint}</p>}
        </div>
        {to && (
          <Link to={to} className="group inline-flex min-h-8 items-center gap-1 text-[13px] font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            {linkLabel}
            <ArrowRight size={13} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        )}
      </header>
      <div className={clsx(!bare && 'px-5 pb-5 sm:px-6 sm:pb-6', bodyClassName)}>{children}</div>
    </section>
  );
}
