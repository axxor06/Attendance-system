import { motion } from 'framer-motion';
import Logo from '../brand/Logo.jsx';
import DeveloperCredit from '../common/DeveloperCredit.jsx';
import ThemeToggle from '../common/ThemeToggle.jsx';

const ROLE_LINES = [
  ['Heads of Department', 'Approve registrations, steer attendance, and keep the timetable in order.'],
  ['Faculty', 'Take attendance by roster or QR, and correct a past session in seconds.'],
  ['Students', 'See exactly where your attendance stands, subject by subject.'],
];

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-[100dvh] bg-canvas text-ink lg:grid lg:grid-cols-[minmax(440px,0.9fr)_minmax(0,1.1fr)]">
      <main className="relative flex min-h-[100dvh] flex-col bg-surface px-5 pb-6 pt-5 sm:px-10 lg:px-16 lg:pb-8" aria-labelledby="auth-title">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 lg:invisible" aria-hidden={undefined}>
            <Logo size="sm" priority />
            <p className="font-display text-[17px] font-semibold tracking-[-0.01em] text-ink">Attendance Register</p>
          </div>
          <ThemeToggle className="-mr-2" />
        </div>

        <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col justify-center py-8">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <h1 id="auth-title" className="max-w-sm font-display text-[clamp(1.9rem,3.6vw,2.6rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
              {title}
            </h1>
            {subtitle && <p className="mt-4 max-w-md text-[15px] leading-7 text-slate">{subtitle}</p>}
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.08 }} className="mt-9">
            {children}
          </motion.div>
        </div>

        <DeveloperCredit variant="inline" className="mx-auto max-w-[430px]" />
      </main>

      <aside className="relative hidden min-h-[100dvh] flex-col justify-between overflow-hidden bg-nav-deep px-12 py-12 text-white lg:flex xl:px-20" aria-hidden="true">
        <div className="flex items-center gap-4">
          <Logo size="lg" plate="always" priority />
          <div>
            <p className="font-display text-xl font-semibold tracking-[-0.01em]">Attendance Register</p>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-gold">Academic operations</p>
          </div>
        </div>

        <div className="max-w-lg">
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.1 }} className="font-display text-[clamp(2.2rem,3.4vw,3.2rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f7f2e6]">
            Every period,<br />on the record.
          </motion.p>
          <div className="mt-2 h-px w-24 bg-gradient-to-r from-gold to-transparent" />
          <dl className="mt-8 space-y-5">
            {ROLE_LINES.map(([role, line], index) => (
              <motion.div key={role} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 + index * 0.08 }}>
                <dt className="text-[13px] font-semibold text-gold">{role}</dt>
                <dd className="mt-1 text-[14px] leading-6 text-white/65">{line}</dd>
              </motion.div>
            ))}
          </dl>
        </div>

        <p className="text-xs text-white/35">Access is authorised by role on the server.</p>
      </aside>
    </div>
  );
}
