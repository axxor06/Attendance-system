import { LifeBuoy } from 'lucide-react';
import clsx from 'clsx';

export const SUPPORT_EMAIL = 'arjunkrishnanps6@gmail.com';
const SUPPORT_HREF = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Attendance Register V33 support')}`;

/**
 * Small, static developer attribution. Never fixed or floating, so it cannot cover content.
 *   variant="sidebar"  muted-on-navy, two short lines (hidden icon-only link when the rail is collapsed)
 *   variant="inline"   centred single block for login and error pages
 *   variant="footer"   one quiet line at the end of the page content
 */
export default function DeveloperCredit({ variant = 'inline', collapsed = false, className }) {
  if (variant === 'sidebar') {
    if (collapsed) {
      return (
        <a href={SUPPORT_HREF} title="Contact Developer Support" aria-label="Contact Developer Support"
          className={clsx('mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold', className)}>
          <LifeBuoy size={15} aria-hidden="true" />
        </a>
      );
    }
    return (
      <p className={clsx('px-1 text-[10.5px] leading-4 text-white/45', className)}>
        Developed &amp; maintained by Arjun Krishnan
        <br />
        <a href={SUPPORT_HREF} className="underline decoration-white/25 underline-offset-2 transition-colors hover:text-white hover:decoration-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
          Need help? Contact Developer Support
        </a>
      </p>
    );
  }

  if (variant === 'footer') {
    return (
      <footer className={clsx('mt-10 border-t border-line pt-4 text-center text-[11px] leading-5 text-slate sm:flex sm:items-center sm:justify-between sm:text-left', className)}>
        <span>Attendance Register V33 · Developed &amp; maintained by Arjun Krishnan</span>
        <a href={SUPPORT_HREF} className="mt-1 inline-block font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:mt-0">
          Need help? Contact Developer Support
        </a>
      </footer>
    );
  }

  return (
    <p className={clsx('text-center text-[11.5px] leading-5 text-slate', className)}>
      Developed &amp; maintained by Arjun Krishnan
      <span className="mx-1.5 text-line" aria-hidden="true">·</span>
      <a href={SUPPORT_HREF} className="font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        Need help? Contact Developer Support
      </a>
    </p>
  );
}
