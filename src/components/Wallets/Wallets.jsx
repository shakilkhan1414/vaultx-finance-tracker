import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  FiPlus, FiEdit2, FiTrash2, FiArrowUpRight, FiArrowDownLeft, FiLock,
} from 'react-icons/fi';
import { useData } from '../../context/DataContext';
import { getWalletType } from '../../utils/walletTypes';
import { formatCurrency, calculateWalletBalance, calculateWalletMonthFlow } from '../../utils/helpers';
import { useNavigate } from 'react-router-dom';
import Modal from '../UI/Modal';
import WalletForm from './WalletForm';
import AnimatedNumber from '../UI/AnimatedNumber';

export default function Wallets() {
  const navigate = useNavigate();
  const { wallets, transactions, settings, deleteWallet } = useData();
  const currency = settings.currency || 'USD';
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const walletData = useMemo(() => {
    return wallets.map((w) => ({
      ...w,
      balance: calculateWalletBalance(w, transactions),
      flow: calculateWalletMonthFlow(w, transactions),
    }));
  }, [wallets, transactions]);

  const totalBalance = walletData.reduce((sum, w) => sum + w.balance, 0);

  const handleDelete = async (id) => {
    setDeleteError('');
    const result = await deleteWallet(id);
    if (!result.success) {
      setDeleteError(result.error);
    } else {
      setDeleteConfirm(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="glass-card p-5 flex items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        <div>
          <span className="block text-text-muted text-[0.72rem] uppercase tracking-[0.5px] mb-1">Total Across All Wallets</span>
          <AnimatedNumber value={totalBalance} currency={currency} className="text-[1.6rem] font-bold gradient-text" />
        </div>
        <button
          className="gradient-btn flex items-center gap-2 py-2.5 px-5 rounded-xl text-black font-semibold text-[0.85rem] transition-all duration-200"
          onClick={() => { setEditItem(null); setShowForm(true); }}
        >
          <FiPlus />
          <span>Add Wallet</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 max-lg:grid-cols-2 max-md:grid-cols-1">
        {walletData.map((w) => {
          const type = getWalletType(w.type);
          const Icon = type.icon;
          return (
            <motion.div
              key={w.id}
              className="glass-card p-5 relative overflow-hidden cursor-pointer hover:border-neon-cyan/30 transition-colors duration-200"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => navigate(`/wallets/${w.id}`)}
            >
              <div
                className="absolute -right-8 -top-8 w-32 h-32 rounded-full opacity-10 blur-2xl"
                style={{ background: type.color }}
              />
              <div className="relative">
                <div className="flex items-start justify-between mb-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-[1.15rem] shrink-0"
                      style={{ background: `${type.color}18`, color: type.color }}
                    >
                      <Icon />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-text-primary text-[0.95rem] font-semibold flex items-center gap-1.5">
                        {w.name}
                        {w.isDefault && <FiLock className="text-text-muted text-[0.7rem]" title="Default wallet" />}
                      </span>
                      <span className="text-text-muted text-[0.72rem]">{type.name}</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-white-4 transition-all duration-200 text-[0.85rem] text-[#42a5f5] hover:bg-[rgba(66,165,245,0.12)]"
                      onClick={(e) => { e.stopPropagation(); setEditItem(w); setShowForm(true); }}
                    >
                      <FiEdit2 />
                    </button>
                    {!w.isDefault && (
                      <button
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-white-4 transition-all duration-200 text-[0.85rem] text-neon-red hover:bg-neon-red/[0.12]"
                        onClick={(e) => { e.stopPropagation(); setDeleteConfirm(w.id); setDeleteError(''); }}
                      >
                        <FiTrash2 />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <span className="block text-text-muted text-[0.7rem] uppercase tracking-[0.5px] mb-1">Current Balance</span>
                  <AnimatedNumber
                    value={w.balance}
                    currency={currency}
                    className="text-[1.4rem] font-bold"
                    style={{ color: w.balance >= 0 ? type.color : '#ff6b6b' }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white-5">
                  <div className="flex items-center gap-1.5 text-[0.78rem]">
                    <FiArrowDownLeft className="text-neon-green" />
                    <span className="text-text-link">+{formatCurrency(w.flow.income, currency)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[0.78rem]">
                    <FiArrowUpRight className="text-neon-red" />
                    <span className="text-text-link">-{formatCurrency(w.flow.expense, currency)}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <Modal
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditItem(null); }}
        title={editItem ? 'Edit Wallet' : 'Add Wallet'}
      >
        <WalletForm
          onClose={() => { setShowForm(false); setEditItem(null); }}
          editData={editItem}
        />
      </Modal>

      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => { setDeleteConfirm(null); setDeleteError(''); }}
        title="Delete Wallet"
      >
        <div className="text-center">
          <p className="text-text-hover mb-5">Are you sure? This cannot be undone.</p>
          {deleteError && (
            <div className="bg-neon-red/10 border border-neon-red/20 text-neon-red p-2.5 rounded-[10px] text-[0.82rem] text-center mb-4">
              {deleteError}
            </div>
          )}
          <div className="flex gap-3">
            <button className="flex-1 py-[13px] bg-white-4 border border-white-8 rounded-xl text-text-link font-semibold transition-all duration-200 hover:bg-white-8" onClick={() => { setDeleteConfirm(null); setDeleteError(''); }}>
              Cancel
            </button>
            <button className="flex-1 py-3 bg-neon-red/[0.15] border border-neon-red/30 rounded-xl text-neon-red font-semibold transition-all duration-200 hover:bg-neon-red/25" onClick={() => handleDelete(deleteConfirm)}>
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
