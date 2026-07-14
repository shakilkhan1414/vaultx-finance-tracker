import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  FiSearch, FiX, FiList, FiCreditCard, FiUsers, FiTag, FiCornerDownRight,
} from 'react-icons/fi';
import { useData } from '../../context/DataContext';
import { getCategoryById } from '../../utils/categories';
import { getWalletType } from '../../utils/walletTypes';
import { formatCurrency, formatDate } from '../../utils/helpers';

export default function GlobalSearch({ open, onClose }) {
  const navigate = useNavigate();
  const { transactions, wallets, customCategories, settings } = useData();
  const currency = settings.currency || 'USD';
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setActiveIdx(0);
    }
  }, [open]);

  const debtContacts = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => ['loan_debt', 'loan_received', 'debt_repaid'].includes(t.category) && t.debtContact)
      .forEach((t) => {
        const k = t.debtContact.toLowerCase();
        if (!map[k]) map[k] = { name: t.debtContact, count: 0, total: 0 };
        map[k].count += 1;
        map[k].total += t.amount;
      });
    return Object.values(map);
  }, [transactions]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const out = [];

    // Transactions: match desc / category name / amount / contact
    const numericQuery = parseFloat(q);
    transactions.forEach((t) => {
      const cat = getCategoryById(t.category, customCategories);
      const matchDesc = t.description?.toLowerCase().includes(q);
      const matchCat = cat.name.toLowerCase().includes(q);
      const matchContact = t.debtContact?.toLowerCase().includes(q);
      const matchAmount = !isNaN(numericQuery) && numericQuery > 0 && t.amount === numericQuery;
      if (matchDesc || matchCat || matchContact || matchAmount) {
        out.push({
          kind: 'transaction',
          id: t.id,
          tx: t,
          cat,
        });
      }
    });

    // Wallets
    wallets.forEach((w) => {
      if (w.name.toLowerCase().includes(q)) {
        out.push({ kind: 'wallet', id: w.id, wallet: w });
      }
    });

    // Debt contacts
    debtContacts.forEach((c) => {
      if (c.name.toLowerCase().includes(q)) {
        out.push({ kind: 'debt', id: c.name, contact: c });
      }
    });

    // Categories
    [...customCategories].forEach((c) => {
      if (c.name.toLowerCase().includes(q)) {
        out.push({ kind: 'category', id: c.id, category: c });
      }
    });

    return out.slice(0, 30);
  }, [query, transactions, wallets, customCategories, debtContacts]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const handleSelect = (r) => {
    if (r.kind === 'transaction') navigate('/transactions');
    else if (r.kind === 'wallet') navigate(`/wallets/${r.id}`);
    else if (r.kind === 'debt') navigate('/debts');
    else if (r.kind === 'category') navigate('/category-stats');
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      handleSelect(results[activeIdx]);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 bg-black/70 backdrop-blur-[8px] flex items-start justify-center z-[1000] p-5 pt-[8vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-content rounded-[20px] w-full max-w-[600px] max-h-[80vh] overflow-hidden flex flex-col"
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex items-center border-b border-white-5">
              <FiSearch className="absolute left-5 text-text-muted text-[1.1rem]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search transactions, wallets, contacts, categories..."
                className="w-full bg-transparent border-none py-4 px-14 text-text-primary text-[0.95rem] outline-none"
                autoComplete="off"
                spellCheck="false"
              />
              <button
                onClick={onClose}
                className="absolute right-3 w-8 h-8 flex items-center justify-center rounded-lg bg-white-4 text-text-muted hover:text-neon-red hover:bg-neon-red/10 transition-all duration-150"
              >
                <FiX />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              {!query.trim() ? (
                <div className="p-8 text-center">
                  <FiSearch className="text-text-muted text-[2rem] mx-auto mb-3 opacity-50" />
                  <p className="text-text-link text-[0.88rem] mb-1">Find anything fast</p>
                  <p className="text-text-muted text-[0.75rem]">
                    Search by description, category, amount, contact name or wallet
                  </p>
                  <div className="flex justify-center gap-2 mt-4 text-[0.7rem] text-text-muted">
                    <kbd className="px-2 py-1 bg-white-4 rounded">↑ ↓</kbd>
                    navigate
                    <kbd className="px-2 py-1 bg-white-4 rounded ml-2">⏎</kbd>
                    select
                    <kbd className="px-2 py-1 bg-white-4 rounded ml-2">esc</kbd>
                    close
                  </div>
                </div>
              ) : results.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-text-link text-[0.88rem]">No results for "{query}"</p>
                </div>
              ) : (
                <div className="py-2">
                  {results.map((r, idx) => {
                    const active = idx === activeIdx;
                    if (r.kind === 'transaction') {
                      const Icon = r.cat.icon;
                      const isIncome = r.tx.type === 'income' || r.tx.type === 'transfer_in';
                      return (
                        <button
                          key={`tx-${r.id}`}
                          onClick={() => handleSelect(r)}
                          onMouseEnter={() => setActiveIdx(idx)}
                          className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors duration-100 bg-transparent ${active ? 'bg-neon-cyan/[0.08]' : ''}`}
                        >
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                            style={{ background: `${r.cat.color}18`, color: r.cat.color }}
                          >
                            <Icon />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-text-primary text-[0.88rem] font-medium block truncate">
                              {r.tx.description || r.cat.name}
                            </span>
                            <span className="text-text-muted text-[0.72rem]">
                              {r.cat.name} · {formatDate(r.tx.date)}
                            </span>
                          </div>
                          <span className={`font-bold text-[0.85rem] tabular-nums ${isIncome ? 'text-neon-green' : 'text-neon-red'}`}>
                            {isIncome ? '+' : '-'}{formatCurrency(r.tx.amount, currency)}
                          </span>
                          <FiCornerDownRight className="text-text-muted text-[0.85rem]" />
                        </button>
                      );
                    }
                    if (r.kind === 'wallet') {
                      const wt = getWalletType(r.wallet.type);
                      const Icon = wt.icon;
                      return (
                        <button
                          key={`wal-${r.id}`}
                          onClick={() => handleSelect(r)}
                          onMouseEnter={() => setActiveIdx(idx)}
                          className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors duration-100 bg-transparent ${active ? 'bg-neon-cyan/[0.08]' : ''}`}
                        >
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0" style={{ background: `${wt.color}18`, color: wt.color }}>
                            <Icon />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-text-primary text-[0.88rem] font-medium block truncate">{r.wallet.name}</span>
                            <span className="text-text-muted text-[0.72rem] flex items-center gap-1.5">
                              <FiCreditCard className="text-[0.7rem]" /> Wallet · {wt.name}
                            </span>
                          </div>
                          <FiCornerDownRight className="text-text-muted text-[0.85rem]" />
                        </button>
                      );
                    }
                    if (r.kind === 'debt') {
                      return (
                        <button
                          key={`debt-${r.id}`}
                          onClick={() => handleSelect(r)}
                          onMouseEnter={() => setActiveIdx(idx)}
                          className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors duration-100 bg-transparent ${active ? 'bg-neon-cyan/[0.08]' : ''}`}
                        >
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 bg-gradient-to-br from-neon-cyan to-neon-purple text-black font-bold">
                            {r.contact.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-text-primary text-[0.88rem] font-medium block truncate">{r.contact.name}</span>
                            <span className="text-text-muted text-[0.72rem] flex items-center gap-1.5">
                              <FiUsers className="text-[0.7rem]" /> Contact · {r.contact.count} transactions
                            </span>
                          </div>
                          <FiCornerDownRight className="text-text-muted text-[0.85rem]" />
                        </button>
                      );
                    }
                    if (r.kind === 'category') {
                      const I = r.category.iconKey ? null : null;
                      return (
                        <button
                          key={`cat-${r.id}`}
                          onClick={() => handleSelect(r)}
                          onMouseEnter={() => setActiveIdx(idx)}
                          className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors duration-100 bg-transparent ${active ? 'bg-neon-cyan/[0.08]' : ''}`}
                        >
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0" style={{ background: `${r.category.color}18`, color: r.category.color }}>
                            <FiTag />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-text-primary text-[0.88rem] font-medium block truncate">{r.category.name}</span>
                            <span className="text-text-muted text-[0.72rem]">Custom Category · {r.category.type}</span>
                          </div>
                          <FiCornerDownRight className="text-text-muted text-[0.85rem]" />
                        </button>
                      );
                    }
                    return null;
                  })}
                </div>
              )}
            </div>

            {results.length > 0 && (
              <div className="border-t border-white-5 px-4 py-2.5 text-text-muted text-[0.7rem] flex items-center justify-between">
                <span>{results.length} result{results.length !== 1 ? 's' : ''}</span>
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 bg-white-4 rounded text-[0.7rem]">⏎</kbd>
                  <span>open</span>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
