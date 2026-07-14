import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiGrid, FiList, FiBarChart2, FiSettings,
  FiLogOut, FiShield, FiX, FiUsers, FiCreditCard, FiCalendar, FiPieChart,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../UI/Avatar';

const navItems = [
  { path: '/', icon: FiGrid, label: 'Dashboard' },
  { path: '/wallets', icon: FiCreditCard, label: 'Wallets' },
  { path: '/transactions', icon: FiList, label: 'Transactions' },
  { path: '/calendar', icon: FiCalendar, label: 'Calendar' },
  { path: '/category-stats', icon: FiPieChart, label: 'Category Stats' },
  { path: '/debts', icon: FiUsers, label: 'Debts' },
  { path: '/reports', icon: FiBarChart2, label: 'Reports' },
  { path: '/settings', icon: FiSettings, label: 'Settings' },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <>
      {isOpen && <div className="hidden max-md:block fixed inset-0 bg-black/60 backdrop-blur-sm z-[99]" onClick={onClose} />}
      <motion.aside
        className={`sidebar fixed left-0 top-0 bottom-0 w-[260px] flex flex-col z-[100] ${isOpen ? 'sidebar-open' : ''}`}
        initial={false}
      >
        <div className="px-5 pt-5 pb-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <FiShield className="sidebar-logo-icon text-[1.5rem] text-neon-cyan" />
            <span className="gradient-text text-[1.3rem] font-extrabold tracking-[1.5px]">VaultX</span>
          </div>
          <button className="hidden max-md:flex items-center justify-center bg-white-5 text-text-secondary w-[34px] h-[34px] rounded-[10px] text-[1.1rem]" onClick={onClose}>
            <FiX />
          </button>
        </div>

        <div className="sidebar-user-box px-4 py-3 mx-3 mb-2 rounded-[14px] flex items-center gap-3 shrink-0">
          <Avatar user={user} size={38} />
          <div className="flex flex-col min-w-0">
            <span className="text-text-primary font-semibold text-[0.9rem] truncate">{user?.name}</span>
            <span className="text-text-muted text-[0.7rem] uppercase tracking-[1px]">Personal Vault</span>
          </div>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-1 flex flex-col gap-0.5 sidebar-nav-scroll">
          {navItems.map(({ path, icon: Icon, label }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `relative flex items-center gap-3 px-4 py-2.5 text-[#777] no-underline text-[0.9rem] font-medium rounded-xl transition-colors duration-200 hover:text-text-hover shrink-0 ${isActive ? '!text-neon-cyan' : ''}`
              }
              onClick={onClose}
              end={path === '/'}
            >
              {location.pathname === path && (
                <motion.div
                  className="sidebar-link-bg absolute inset-0 rounded-xl -z-[1]"
                  layoutId="activeNav"
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
              )}
              <Icon className="text-[1.15rem]" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pt-3 pb-4 border-t border-white-5 shrink-0">
          <button className="sidebar-logout w-full flex items-center gap-3 px-4 py-2.5 bg-neon-red/[0.06] border border-neon-red/10 rounded-xl text-neon-red text-[0.9rem] font-medium transition-all duration-200" onClick={logout}>
            <FiLogOut />
            <span>Logout</span>
          </button>
        </div>
      </motion.aside>
    </>
  );
}
