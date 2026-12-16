import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import { X } from 'lucide-react';
import Logo from '../brand/Logo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getHomePath, getNavigationForRole, ROLE_LABELS } from './navigation.js';
import SidebarProfile from './SidebarProfile.jsx';
import CountBadge from '../common/CountBadge.jsx';
import { useBadges } from '../../context/BadgeContext.jsx';

export default function MobileNav({ isOpen, onClose }) {
  const { user } = useAuth();
  const closeRef = useRef(null);
  const sections = getNavigationForRole(user?.role);
  const badges = useBadges();
  const roleLabel = ROLE_LABELS[user?.role] || 'Account';

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const handleKeyDown = (event) => { if (event.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[900] lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <motion.button type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 h-full w-full cursor-default bg-nav-deep/75" onClick={onClose} aria-label="Close navigation" />
          <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }} className="absolute left-0 top-0 flex h-full w-[min(21rem,88vw)] flex-col bg-nav text-white shadow-[18px_0_50px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between border-b border-white/[0.07] bg-nav-deep px-5 py-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="flex items-center gap-3">
                <Logo size="sm" plate="always" priority />
                <div><p className="font-display text-base font-semibold leading-tight text-white">Attendance Register</p><p className="mt-0.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-gold">{roleLabel}</p></div>
              </div>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Close navigation" className="flex h-11 w-11 items-center justify-center rounded-xl text-white/60 transition-[background-color,color,transform] duration-160 hover:bg-white/12 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"><X size={19} /></button>
            </div>
            <nav className="flex-1 space-y-6 overflow-y-auto p-4" aria-label="Mobile primary navigation">
              {sections.map((section) => (
                <section key={section.label}>
                  <p className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/35">{section.label}</p>
                  <div className="space-y-1">
                    {section.items.map(({ to, label, icon: Icon, badge, badgeLabel }) => (
                      <NavLink key={to} to={to} end={to === getHomePath(user?.role)} onClick={onClose} className={({ isActive }) => clsx('relative flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-[14px] transition-[background-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold', isActive ? 'bg-white/[0.12] font-semibold text-white' : 'text-white/70 hover:bg-white/[0.07] hover:text-white')}>
                        {({ isActive }) => <>{isActive && <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-gold" aria-hidden="true" />}<Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} className={isActive ? 'text-gold' : 'text-white/55'} aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{label}</span><CountBadge count={badge ? badges[badge] : 0} label={badgeLabel} /></>}
                      </NavLink>
                    ))}
                  </div>
                </section>
              ))}
            </nav>
            <SidebarProfile onNavigate={onClose} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
