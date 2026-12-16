import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from '../common/Button.jsx';

/** Shape-matched skeleton so the page does not jump when data arrives. */
export function DashSkeleton({ label = 'Loading dashboard' }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label={label}>
      <div className="skeleton h-[230px] w-full rounded-[1.1rem] sm:h-[250px]" />
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="skeleton h-[320px] rounded-xl" />
        <div className="skeleton h-[320px] rounded-xl" />
      </div>
      <div className="skeleton h-[200px] rounded-xl" />
    </div>
  );
}

export function DashError({ title = 'Unable to load your overview', message, onRetry }) {
  return (
    <div className="notice-error" role="alert">
      <AlertTriangle size={18} aria-hidden="true" />
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm">{message || 'No dashboard data is available yet.'}</p>
        {onRetry && <Button type="button" variant="outline" icon={RefreshCw} className="mt-4" onClick={onRetry}>Try again</Button>}
      </div>
    </div>
  );
}
