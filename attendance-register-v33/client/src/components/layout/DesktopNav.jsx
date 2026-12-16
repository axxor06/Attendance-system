/* eslint-disable react-refresh/only-export-components -- sidebar state hook is intentionally colocated with the rail */
import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getHomePath, getNavigationForRole, ROLE_LABELS } from './navigation.js';
import SidebarProfile from './SidebarProfile.jsx';
import CountBadge from '../common/CountBadge.jsx';
import DeveloperCredit from '../common/DeveloperCredit.jsx';
import Logo from '../brand/Logo.jsx';
import { useBadges } from '../../context/BadgeContext.jsx';

const STORAGE_KEY = 'attendance-register.sidebar-collapsed';

/** Text that fades and collapses with the rail instead of popping in and out (no layout jump). */
function RailText({ collapsed, className, children }) {
  return (
    <span
      aria-hidden={collapsed || undefined}
      className={clsx(
        'min-w-0 overflow-hidden whitespace-nowrap transition-[opacity,max-width] duration-200 ease-out',
        collapsed ? 'max-w-0 opacity-0' : 'max-w-[14rem] opacity-100',
        className,
      )}
    >
      {children}
    </span>
  );
}

export default function DesktopNav({ collapsed, onToggle }) {
  const { user } = useAuth();
  const sections = getNavigationForRole(user?.role);
  const badges = useBadges();

  return (
    <aside
      className={clsx(
        'relative z-30 hidden h-full shrink-0 flex-col bg-nav text-white transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] lg:flex',
        collapsed ? 'w-[var(--sidebar-width-collapsed)]' : 'w-[var(--sidebar-width)]',
      )}
      aria-label="Primary navigation"
    >
      {/* Brand */}
      <div className="flex h-[72px] shrink-0 items-center gap-3 border-b border-white/[0.07] bg-nav-deep px-[1.05rem]">
        <Logo size="sm" plate="always" priority />
        <div className="min-w-0 flex-1">
          <RailText collapsed={collapsed} className="block font-display text-[1.05rem] font-semibold leading-tight tracking-[-0.01em] text-white">Attendance Register</RailText>
          <RailText collapsed={collapsed} className="mt-0.5 block text-[10.5px] font-medium uppercase tracking-[0.12em] text-gold">{ROLE_LABELS[user?.role] || 'Workspace'}</RailText>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4" aria-label="Primary navigation">
        {sections.map((section, sectionIndex) => (
          <section key={section.label} className={clsx(sectionIndex > 0 && 'mt-5')}>
            {collapsed ? (
              sectionIndex > 0 && <div className="mx-3 mb-3 h-px bg-white/10" aria-hidden="true" />
            ) : (
              <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/35">{section.label}</p>
            )}

            <div className="flex flex-col gap-0.5">
              {section.items.map(({ to, label, icon: Icon, badge, badgeLabel }) => {
                const count = badge ? badges[badge] : 0;
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === getHomePath(user?.role)}
                    title={collapsed ? label : undefined}
                    aria-label={collapsed ? `${label}${count > 0 ? `, ${count} ${badgeLabel}` : ''}` : undefined}
                    className={({ isActive }) => clsx(
                      'group relative flex h-10 items-center gap-3 rounded-lg px-3 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                      isActive ? 'bg-white/[0.11] text-white' : 'text-white/65 hover:bg-white/[0.06] hover:text-white',
                    )}
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          aria-hidden="true"
                          className={clsx('absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold transition-[opacity,transform] duration-200', isActive ? 'scale-y-100 opacity-100' : 'scale-y-50 opacity-0')}
                        />
                        <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                          <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} className={clsx('transition-colors', isActive ? 'text-gold' : 'text-white/55 group-hover:text-white')} aria-hidden="true" />
                          {collapsed && <CountBadge count={count} label={badgeLabel} floating />}
                        </span>
                        <RailText collapsed={collapsed} className={clsx('flex-1 truncate text-[13.5px]', isActive ? 'font-semibold' : 'font-medium')}>{label}</RailText>
                        {!collapsed && <CountBadge count={count} label={badgeLabel} />}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      {/* Account + attribution */}
      <SidebarProfile collapsed={collapsed} showActions={false} />
      <div className={clsx('shrink-0 border-t border-white/[0.07] py-3 transition-[padding] duration-300', collapsed ? 'px-2' : 'px-4')}>
        <DeveloperCredit variant="sidebar" collapsed={collapsed} />
      </div>

      {/* Collapse / Expand */}
      <button
        type="button"
        onClick={onToggle}
        title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
        aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
        aria-expanded={!collapsed}
        className="absolute -right-3 top-[30px] z-20 flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-nav text-white/70 shadow-[0_2px_8px_rgba(0,0,0,0.35)] transition-colors hover:bg-nav-deep hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        {collapsed ? <ChevronRight size={13} aria-hidden="true" /> : <ChevronLeft size={13} aria-hidden="true" />}
      </button>
    </aside>
  );
}

export function useSidebarState() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(collapsed));
    } catch {
      // Storage is optional.
    }
  }, [collapsed]);

  return [collapsed, () => setCollapsed((value) => !value)];
}
