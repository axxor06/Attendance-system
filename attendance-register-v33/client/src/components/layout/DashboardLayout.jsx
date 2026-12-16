import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Topbar from './Topbar.jsx';
import DesktopNav, { useSidebarState } from './DesktopNav.jsx';
import MobileNav from './MobileNav.jsx';
import DeveloperCredit from '../common/DeveloperCredit.jsx';
import { pageTransition } from '../../utils/motion.js';
import { BadgeProvider } from '../../context/BadgeContext.jsx';

export default function DashboardLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, toggleSidebar] = useSidebarState();
  const location = useLocation();

  return (
    <BadgeProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[1300] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-paper"
      >
        Skip to main content
      </a>
      <div className="flex h-[100dvh] overflow-hidden bg-canvas text-ink">
        <DesktopNav collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-paper">
          <Topbar onOpenMobileNav={() => setMobileNavOpen(true)} sidebarCollapsed={sidebarCollapsed} />
          <MobileNav isOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
          <main
            id="main-content"
            tabIndex={-1}
            className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-8 pt-5 outline-none sm:px-6 sm:pt-7 lg:px-9 lg:pt-8 2xl:px-12"
          >
            <motion.div
              key={location.pathname}
              className="relative mx-auto flex min-h-full w-full min-w-0 max-w-7xl flex-col 2xl:max-w-[96rem]"
              initial={pageTransition.initial}
              animate={pageTransition.animate}
              transition={pageTransition.transition}
            >
              <div className="min-w-0 flex-1"><Outlet /></div>
              <DeveloperCredit variant="footer" />
            </motion.div>
          </main>
        </div>
      </div>
    </BadgeProvider>
  );
}
