import { useEffect, useState } from 'react';
import { FiMenu, FiPlus, FiSearch } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import GlobalSearch from '../UI/GlobalSearch';

export default function Header({ title, onMenuClick, onAddClick }) {
  const { user } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      const inField = ['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable;
      if (e.key === '/' && !inField) {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [searchOpen]);

  return (
    <>
      <header className="header-glass flex items-center justify-between gap-4 px-7 py-3.5 sticky top-0 z-50 max-md:px-[18px] max-md:py-4 max-md:gap-3">
        <div className="flex items-center gap-4 shrink-0">
          <button className="header-menu hidden items-center justify-center bg-white-5 border border-white-8 text-[#aaa] w-10 h-10 rounded-xl text-[1.15rem] transition-all duration-200 max-md:flex" onClick={onMenuClick}>
            <FiMenu />
          </button>
          <div>
            <h1 className="text-[1.4rem] font-bold text-text-bright m-0 max-md:text-[1.15rem]">{title}</h1>
            <p className="text-text-muted text-[0.8rem] mt-0.5">Welcome, {user?.name}</p>
          </div>
        </div>

        <button
          className="flex-1 max-w-[460px] flex items-center gap-2.5 py-2.5 px-4 bg-white-4 border border-white-8 rounded-xl text-text-link hover:bg-white-6 hover:border-neon-cyan/[0.2] hover:text-text-primary transition-all duration-200 text-[0.85rem] max-md:hidden"
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
        >
          <FiSearch className="text-[1rem] shrink-0" />
          <span className="flex-1 text-left text-text-muted">Search transactions, wallets, contacts…</span>
          <kbd className="px-1.5 py-0.5 bg-dark-base/50 rounded text-[0.7rem] text-text-muted shrink-0">/</kbd>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <button
            className="hidden max-md:flex items-center justify-center w-10 h-10 bg-white-4 border border-white-8 rounded-xl text-text-link hover:bg-white-6 hover:text-text-primary transition-all duration-200"
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
          >
            <FiSearch />
          </button>
          {onAddClick && (
            <button className="gradient-btn flex items-center gap-2 py-2.5 px-5 rounded-xl text-black font-semibold text-[0.85rem] transition-all duration-200 max-md:w-10 max-md:h-10 max-md:p-0 max-md:rounded-xl max-md:justify-center" onClick={onAddClick}>
              <FiPlus />
              <span className="max-md:hidden">New</span>
            </button>
          )}
        </div>
      </header>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
