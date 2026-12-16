import Logo from '../brand/Logo.jsx';

/**
 * Full-screen loading state: official logo, application name, quiet indeterminate bar.
 * Visually identical to the static splash in index.html so the hand-off from HTML to React is
 * seamless. It is shown only while real work is pending (auth bootstrap, lazy route chunks);
 * there is no artificial minimum duration.
 */
export default function LoadingScreen({ label = 'Loading your workspace' }) {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-canvas px-6 text-ink" role="status" aria-live="polite" aria-busy="true">
      <div className="flex flex-col items-center text-center">
        <Logo size="xl" priority className="motion-safe:animate-[splash-rise_480ms_var(--ease-out)_both]" />
        <h1 className="mt-6 font-display text-[1.65rem] font-semibold tracking-[-0.015em] text-ink">Attendance Register</h1>
        <p className="mt-1.5 text-sm text-slate">{label}</p>
        <div className="loader-track mt-7" aria-hidden="true" />
      </div>
    </main>
  );
}
