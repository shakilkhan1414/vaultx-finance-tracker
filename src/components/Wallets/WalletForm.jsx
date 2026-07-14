import { useState } from 'react';
import { motion } from 'framer-motion';
import { walletTypes } from '../../utils/walletTypes';
import { useData } from '../../context/DataContext';
import { calculateWalletBalance } from '../../utils/helpers';

export default function WalletForm({ onClose, editData }) {
  const { saveWallet, transactions } = useData();
  // Net effect of all transactions on this wallet (current balance - initial balance).
  // When editing, the balance field represents the *current* balance, so we back this
  // out to recompute the stored initialBalance on save.
  const txEffect = editData
    ? calculateWalletBalance(editData, transactions) - (editData.initialBalance || 0)
    : 0;
  const [name, setName] = useState(editData?.name || '');
  const [type, setType] = useState(editData?.type || 'cash');
  const [balance, setBalance] = useState(
    editData ? (txEffect + (editData.initialBalance || 0)).toString() : ''
  );
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Enter a wallet name');
      return;
    }
    // For a new wallet the entered value is the starting balance. For an existing
    // wallet the entered value is the desired current balance, so derive the
    // initialBalance that yields it given the recorded transactions.
    const entered = parseFloat(balance) || 0;
    const initialBalance = editData ? entered - txEffect : entered;
    await saveWallet({
      ...editData,
      name: name.trim(),
      type,
      initialBalance,
    });
    onClose();
  };

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      <div>
        <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">Wallet Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., My Bank, bKash, Cash"
          className="glass-input w-full py-3 px-4 text-[0.95rem] box-border"
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
          autoFocus
        />
      </div>

      <div>
        <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">Type</label>
        <div className="grid grid-cols-3 gap-2">
          {walletTypes.map((t) => {
            const Icon = t.icon;
            const selected = type === t.id;
            return (
              <motion.button
                key={t.id}
                type="button"
                className={`flex flex-col items-center gap-1.5 py-2.5 px-1.5 border-2 border-transparent rounded-xl transition-all duration-200 text-[0.72rem] text-text-link hover:bg-white-5 ${selected ? '!text-text-primary' : ''}`}
                style={{
                  borderColor: selected ? t.color : 'transparent',
                  background: selected ? `${t.color}15` : 'rgba(255,255,255,0.03)',
                }}
                onClick={() => setType(t.id)}
                whileTap={{ scale: 0.95 }}
              >
                <Icon style={{ color: t.color }} className="text-[1.15rem]" />
                <span>{t.name}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">
          {editData ? 'Current Balance' : 'Starting Balance'}
        </label>
        <input
          type="number"
          step="0.01"
          value={balance}
          onChange={(e) => setBalance(e.target.value)}
          onWheel={(e) => e.target.blur()}
          placeholder="0.00"
          className="glass-input w-full py-3 px-4 text-[0.95rem] box-border"
        />
        <p className="text-text-muted text-[0.72rem] mt-2">
          {editData
            ? 'The amount currently in this wallet. Editing this adjusts the balance to match.'
            : 'The balance currently in this wallet before tracking starts.'}
        </p>
      </div>

      {error && (
        <div className="bg-neon-red/10 border border-neon-red/20 text-neon-red p-2.5 rounded-[10px] text-[0.82rem] text-center">
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <button type="button" className="flex-1 py-[13px] bg-white-4 border border-white-8 rounded-xl text-text-link font-semibold transition-all duration-200 hover:bg-white-8" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="flex-[1.5] py-[13px] gradient-btn rounded-xl text-black font-bold transition-all duration-200">
          {editData ? 'Update Wallet' : 'Add Wallet'}
        </button>
      </div>
    </form>
  );
}
