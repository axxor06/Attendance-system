import clsx from 'clsx';

/**
 * Vertical timeline of the day's periods. Each item: { key, start, end, title, meta, state, trailing }
 * state: done | now | upcoming | missed | break
 */
export default function Agenda({ items }) {
  return (
    <ol className="agenda">
      {items.map((item) => (
        <li key={item.key} className="agenda-item">
          <div className="pt-0.5 text-right">
            <p className="font-mono text-[12px] font-medium leading-4 text-ink-light tabular-nums">{item.start || '—'}</p>
            {item.end && <p className="font-mono text-[11px] leading-4 text-slate tabular-nums">{item.end}</p>}
          </div>
          <span className="agenda-dot" data-state={item.state} aria-hidden="true" />
          <div className="agenda-body">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <div className="min-w-0">
                <p className={clsx('truncate text-[14.5px] font-semibold', item.state === 'break' ? 'text-slate' : 'text-ink')}>
                  {item.title}
                  {item.state === 'now' && <span className="ml-2 rounded-full bg-amber-light px-2 py-0.5 align-middle text-[10.5px] font-semibold uppercase tracking-wide text-amber">Now</span>}
                </p>
                {item.meta && <p className="mt-0.5 truncate text-[12.5px] text-slate">{item.meta}</p>}
              </div>
              {item.trailing && <div className="flex shrink-0 items-center gap-2">{item.trailing}</div>}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
