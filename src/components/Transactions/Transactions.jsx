import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSearch, FiEdit2, FiTrash2, FiFilter, FiChevronDown, FiArrowRight, FiCalendar, FiX } from 'react-icons/fi';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { useSounds } from '../../utils/useSounds';
import { getCategoryById } from '../../utils/categories';
import { getWalletType } from '../../utils/walletTypes';
import { formatCurrency, formatDate } from '../../utils/helpers';
import Modal from '../UI/Modal';
import TransactionForm from './TransactionForm';
import PullToRefresh from '../UI/PullToRefresh';

const TRANSFER_CATEGORY = { id: 'transfer', name: 'Transfer', color: '#00f0ff', icon: FiArrowRight };

export default function Transactions({ showForm, onCloseForm }) {
  const { transactions, deleteTransaction, restoreTransaction, settings, wallets, customCategories, reload } = useData();
  const { info } = useToast();
  const playSound = useSounds();
  const currency = settings.currency || 'USD';
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterWallet, setFilterWallet] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [walletFilterOpen, setWalletFilterOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const getCategoryOrTransfer = (catId) => (catId === 'transfer' ? TRANSFER_CATEGORY : getCategoryById(catId, customCategories));

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const cat = getCategoryOrTransfer(t.category);
      const matchSearch =
        !search ||
        t.description?.toLowerCase().includes(search.toLowerCase()) ||
        cat.name.toLowerCase().includes(search.toLowerCase());
      const isTransfer = t.type === 'transfer_in' || t.type === 'transfer_out';
      const matchType =
        filterType === 'all' ||
        (filterType === 'transfer' && isTransfer) ||
        (!isTransfer && t.type === filterType);
      const matchWallet = filterWallet === 'all' || t.walletId === filterWallet;
      const matchFrom = !dateFrom || t.date >= dateFrom;
      const matchTo = !dateTo || t.date <= dateTo;
      return matchSearch && matchType && matchWallet && matchFrom && matchTo;
    });
  }, [transactions, search, filterType, filterWallet, dateFrom, dateTo]);

  const grouped = useMemo(() => {
    const groups = {};
    filtered.forEach((t) => {
      const key = t.date;
      if (!groups[key]) groups[key] = [];
      groups[key].push(t);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const handleDelete = async (id) => {
    const tx = transactions.find((t) => t.id === id);
    if (!tx) return;
    const pair = tx.transferId
      ? transactions.find((t) => t.transferId === tx.transferId && t.id !== id)
      : null;
    await deleteTransaction(id);
    if (pair) await deleteTransaction(pair.id);
    playSound('delete');
    setDeleteConfirm(null);

    info('Transaction deleted', {
      duration: 5000,
      action: {
        label: 'Undo',
        onClick: async () => {
          await restoreTransaction(tx);
          if (pair) await restoreTransaction(pair);
          playSound('undo');
        },
      },
    });
  };

  return (
    <PullToRefresh onRefresh={reload}>
    <div className="flex flex-col gap-5">
      <div className="flex gap-3 items-center max-md:flex-col">
        <div className="flex-1 relative max-md:w-full">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-base" />
          <input
            type="text"
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="glass-input w-full py-3 pr-3.5 pl-[42px] text-[0.88rem] box-border"
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
            data-lpignore="true"
            data-form-type="other"
          />
        </div>

        <div className="relative max-md:w-full">
          <button
            className="flex items-center gap-2 py-3 px-4 bg-white-4 border border-white-8 rounded-xl text-[#aaa] text-[0.85rem] transition-all duration-200 whitespace-nowrap hover:bg-white-6 max-md:w-full max-md:justify-center"
            onClick={() => { setFilterOpen(!filterOpen); setWalletFilterOpen(false); }}
          >
            <FiFilter />
            <span>{filterType === 'all' ? 'All' : filterType.charAt(0).toUpperCase() + filterType.slice(1)}</span>
            <FiChevronDown />
          </button>
          {filterOpen && (
            <div className="tx-filter-dropdown absolute right-0 top-[calc(100%+6px)] bg-dark-elevated border border-white-8 rounded-xl overflow-hidden z-20 min-w-[140px]">
              {['all', 'income', 'expense', 'transfer'].map((f) => (
                <button
                  key={f}
                  className={`block w-full py-2.5 px-4 bg-transparent text-text-link text-[0.85rem] text-left transition-all duration-200 hover:bg-neon-cyan/[0.06] hover:text-text-primary ${filterType === f ? '!text-neon-cyan bg-neon-cyan/[0.08]' : ''}`}
                  onClick={() => { setFilterType(f); setFilterOpen(false); }}
                >
                  {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative max-md:w-full">
          <button
            className="flex items-center gap-2 py-3 px-4 bg-white-4 border border-white-8 rounded-xl text-[#aaa] text-[0.85rem] transition-all duration-200 whitespace-nowrap hover:bg-white-6 max-md:w-full max-md:justify-center"
            onClick={() => { setWalletFilterOpen(!walletFilterOpen); setFilterOpen(false); }}
          >
            <span>{filterWallet === 'all' ? 'All Wallets' : wallets.find((w) => w.id === filterWallet)?.name || 'Wallet'}</span>
            <FiChevronDown />
          </button>
          {walletFilterOpen && (
            <div className="tx-filter-dropdown absolute right-0 top-[calc(100%+6px)] bg-dark-elevated border border-white-8 rounded-xl overflow-hidden z-20 min-w-[160px]">
              <button
                className={`block w-full py-2.5 px-4 bg-transparent text-text-link text-[0.85rem] text-left transition-all duration-200 hover:bg-neon-cyan/[0.06] hover:text-text-primary ${filterWallet === 'all' ? '!text-neon-cyan bg-neon-cyan/[0.08]' : ''}`}
                onClick={() => { setFilterWallet('all'); setWalletFilterOpen(false); }}
              >
                All Wallets
              </button>
              {wallets.map((w) => (
                <button
                  key={w.id}
                  className={`block w-full py-2.5 px-4 bg-transparent text-text-link text-[0.85rem] text-left transition-all duration-200 hover:bg-neon-cyan/[0.06] hover:text-text-primary ${filterWallet === w.id ? '!text-neon-cyan bg-neon-cyan/[0.08]' : ''}`}
                  onClick={() => { setFilterWallet(w.id); setWalletFilterOpen(false); }}
                >
                  {w.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 max-md:flex-col max-md:items-stretch">
        <div className="relative flex items-center gap-2 flex-1 max-md:w-full">
          <FiCalendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-[0.95rem] z-10" />
          <div
            className="glass-input flex-1 py-3 pl-10 pr-4 text-[0.85rem] cursor-pointer flex items-center"
            onClick={() => document.getElementById('tx-date-from').showPicker?.()}
          >
            <span className={dateFrom ? 'text-text-primary' : 'text-text-faint'}>
              {dateFrom ? `From: ${dateFrom.split('-').reverse().join('/')}` : 'From date'}
            </span>
          </div>
          <input
            id="tx-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="absolute inset-0 opacity-0 pointer-events-none"
            tabIndex={-1}
          />
        </div>
        <div className="relative flex items-center gap-2 flex-1 max-md:w-full">
          <FiCalendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-[0.95rem] z-10" />
          <div
            className="glass-input flex-1 py-3 pl-10 pr-4 text-[0.85rem] cursor-pointer flex items-center"
            onClick={() => document.getElementById('tx-date-to').showPicker?.()}
          >
            <span className={dateTo ? 'text-text-primary' : 'text-text-faint'}>
              {dateTo ? `To: ${dateTo.split('-').reverse().join('/')}` : 'To date'}
            </span>
          </div>
          <input
            id="tx-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="absolute inset-0 opacity-0 pointer-events-none"
            tabIndex={-1}
          />
        </div>
        {(dateFrom || dateTo) && (
          <button
            onClick={() => { setDateFrom(''); setDateTo(''); }}
            className="flex items-center gap-1.5 py-3 px-4 bg-white-4 border border-white-8 rounded-xl text-text-link text-[0.82rem] hover:bg-neon-red/[0.1] hover:text-neon-red transition-all duration-200 whitespace-nowrap max-md:justify-center"
          >
            <FiX /> Clear dates
          </button>
        )}
      </div>

      {grouped.length === 0 ? (
        <div className="text-center py-[60px] px-5 text-text-muted">
          <p className="text-[1.05rem] text-[#777] mb-1.5">No transactions found</p>
          <span className="text-[0.82rem]">Add your first transaction to get started</span>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {grouped.map(([date, txs]) => (
            <div key={date}>
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-text-secondary text-[0.82rem] font-semibold">{formatDate(date)}</span>
                <span className="text-text-faint text-[0.72rem]">{txs.length} transaction{txs.length > 1 ? 's' : ''}</span>
              </div>
              <AnimatePresence>
                {txs.map((tx) => {
                  const isTransfer = tx.type === 'transfer_in' || tx.type === 'transfer_out';
                  const cat = isTransfer ? TRANSFER_CATEGORY : getCategoryById(tx.category, customCategories);
                  const CatIcon = cat.icon;
                  const wallet = wallets.find((w) => w.id === tx.walletId);
                  const wt = wallet ? getWalletType(wallet.type) : null;
                  const isIncomeLike = tx.type === 'income' || tx.type === 'transfer_in';
                  const sign = isTransfer ? (tx.type === 'transfer_in' ? '+' : '-') : (tx.type === 'income' ? '+' : '-');
                  return (
                    <motion.div
                      key={tx.id}
                      className="tx-item flex items-center gap-3 py-3.5 px-4 bg-dark-card/60 border border-white-4 rounded-[14px] mb-1.5 transition-all duration-200 max-[480px]:p-3 max-[480px]:gap-2.5"
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                    >
                      <div
                        className="w-[42px] h-[42px] rounded-xl flex items-center justify-center text-[1.05rem] shrink-0"
                        style={{ background: `${cat.color}18`, color: cat.color }}
                      >
                        <CatIcon />
                      </div>
                      <div className="flex-1 flex flex-col min-w-0">
                        <span className="text-[#d0d0d0] text-[0.9rem] font-medium whitespace-nowrap overflow-hidden text-ellipsis">{tx.description || cat.name}</span>
                        <span className="text-text-muted text-[0.72rem] mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span>{cat.name}</span>
                          {wallet && (
                            <>
                              <span>&middot;</span>
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md" style={{ background: `${wt.color}15`, color: wt.color }}>
                                {wt.icon && <wt.icon className="text-[0.65rem]" />}
                                {wallet.name}
                              </span>
                            </>
                          )}
                        </span>
                      </div>
                      <span
                        className={`font-bold text-[0.92rem] whitespace-nowrap mr-2 max-[480px]:text-[0.78rem] max-[480px]:mr-0 ${isTransfer ? 'text-neon-cyan' : isIncomeLike ? 'text-neon-green' : 'text-neon-red'}`}
                      >
                        {sign}
                        {formatCurrency(tx.amount, currency)}
                      </span>
                      <div className="tx-item-actions flex gap-1 opacity-0 transition-opacity duration-200 max-md:opacity-100">
                        {!isTransfer && (
                          <button
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white-4 transition-all duration-200 text-[0.85rem] text-[#42a5f5] hover:bg-[rgba(66,165,245,0.12)]"
                            onClick={() => setEditItem(tx)}
                          >
                            <FiEdit2 />
                          </button>
                        )}
                        <button
                          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white-4 transition-all duration-200 text-[0.85rem] text-neon-red hover:bg-neon-red/[0.12]"
                          onClick={() => setDeleteConfirm(tx.id)}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!editItem}
        onClose={() => { setEditItem(null); }}
        title="Edit Transaction"
      >
        <TransactionForm
          onClose={() => setEditItem(null)}
          editData={editItem}
        />
      </Modal>

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Transaction"
      >
        <div className="text-center">
          <p className="text-text-hover mb-5">Are you sure? This action cannot be undone.</p>
          <div className="flex gap-3">
            <button className="flex-1 py-[13px] bg-white-4 border border-white-8 rounded-xl text-text-link font-semibold transition-all duration-200 hover:bg-white-8" onClick={() => setDeleteConfirm(null)}>
              Cancel
            </button>
            <button className="flex-1 py-3 bg-neon-red/[0.15] border border-neon-red/30 rounded-xl text-neon-red font-semibold transition-all duration-200 hover:bg-neon-red/25" onClick={() => handleDelete(deleteConfirm)}>
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
    </PullToRefresh>
  );
}
