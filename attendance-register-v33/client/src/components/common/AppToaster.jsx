import { useEffect } from 'react';
import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import { Toaster, resolveValue, toast, useToasterStore } from 'react-hot-toast';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';

const MAX_VISIBLE = 3;
const ICONS = { success: CircleCheck, error: CircleAlert, warning: TriangleAlert, info: Info, loading: LoaderCircle };

function variantOf(t) {
  if (t.className === 'warning') return 'warning';
  if (t.className === 'info') return 'info';
  if (t.type === 'blank' || t.type === 'custom') return 'info';
  return t.type; // success | error | loading
}

function ToastCard({ t }) {
  const variant = variantOf(t);
  const Icon = ICONS[variant] || Info;
  const finite = Number.isFinite(t.duration) && variant !== 'loading';
  return (
    <div
      className="toast-card"
      data-variant={variant}
      data-visible={t.visible}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
    >
      <Icon size={18} aria-hidden="true" className={variant === 'loading' ? 'toast-icon motion-safe:animate-spin' : 'toast-icon'} />
      <p className="min-w-0 flex-1 break-words text-[13px] font-medium leading-5">{resolveValue(t.message, t)}</p>
      {variant !== 'loading' && (
        <button
          type="button"
          onClick={() => toast.dismiss(t.id)}
          aria-label="Dismiss notification"
          className="-mr-1 -mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate transition-colors hover:bg-paper-dim hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
      {finite && <span className="toast-progress" style={{ animationDuration: `${t.duration}ms` }} aria-hidden="true" />}
    </div>
  );
}

/** Collapses identical messages shown together (keeping the newest) and caps the visible stack. */
function useDeduplicatedToasts() {
  const { toasts } = useToasterStore();
  useEffect(() => {
    const seen = new Set();
    let shown = 0;
    // The store lists the newest toast first.
    for (const t of toasts) {
      if (!t.visible) continue;
      if (typeof t.message === 'string') {
        const key = `${variantOf(t)}|${t.message}`;
        if (seen.has(key)) { toast.dismiss(t.id); continue; }
        seen.add(key);
      }
      // Keep the stack short: only the three newest notifications stay on screen.
      shown += 1;
      if (shown > MAX_VISIBLE) toast.dismiss(t.id);
    }
  }, [toasts]);
}

export default function AppToaster() {
  const compact = useMediaQuery('(max-width: 639px)');
  useDeduplicatedToasts();
  return (
    <Toaster
      position={compact ? 'top-center' : 'top-right'}
      gutter={10}
      containerStyle={compact
        ? { top: 'calc(env(safe-area-inset-top, 0px) + 10px)', left: 10, right: 10, zIndex: 1200 }
        : { top: 78, right: 20, zIndex: 1200 }}
      toastOptions={{ duration: 4200, success: { duration: 3500 }, error: { duration: 6000 }, blank: { duration: 4600 } }}
    >
      {(t) => <ToastCard t={t} />}
    </Toaster>
  );
}
