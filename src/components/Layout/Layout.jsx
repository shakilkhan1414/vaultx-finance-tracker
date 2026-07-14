import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import Sidebar from './Sidebar';
import Header from './Header';

const pageTitles = {
  '/': 'Dashboard',
  '/wallets': 'Wallets',
  '/transactions': 'Transactions',
  '/calendar': 'Calendar',
  '/category-stats': 'Category Stats',
  '/debts': 'Debts',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

const FAB_PATHS = ['/', '/transactions', '/calendar', '/category-stats', '/reports', '/debts'];

export default function Layout({ onAddTransaction }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'VaultX';

  const showHeaderAdd = ['/', '/transactions'].includes(location.pathname);
  const showFab = FAB_PATHS.some((p) => p === location.pathname || (p !== '/' && location.pathname.startsWith(p)));

  return (
    <div className="flex min-h-screen bg-dark-base">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="flex-1 min-w-0 ml-[260px] flex flex-col min-h-screen max-md:ml-0">
        <Header
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
          onAddClick={showHeaderAdd ? onAddTransaction : null}
        />
        <div className="flex-1 p-7 overflow-y-auto overflow-x-hidden max-md:p-2.5 max-md:pb-24">
          <Outlet />
        </div>
      </main>

      {showFab && (
        <motion.button
          onClick={onAddTransaction}
          className="hidden max-md:flex fixed bottom-5 right-5 w-14 h-14 rounded-full gradient-btn items-center justify-center text-black text-[1.5rem] z-[80] shadow-[0_8px_30px_rgba(0,240,255,0.4)]"
          aria-label="New transaction"
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 250, damping: 18 }}
          whileTap={{ scale: 0.9 }}
        >
          <FiPlus />
        </motion.button>
      )}
    </div>
  );
}
