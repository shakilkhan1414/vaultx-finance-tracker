import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FiChevronDown, FiCalendar, FiArrowRight } from 'react-icons/fi';
import { getExpenseCategories, getIncomeCategories } from '../../utils/categories';
import { getWalletType } from '../../utils/walletTypes';
import { useData } from '../../context/DataContext';
import { useSounds } from '../../utils/useSounds';
import { format } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

const DEBT_CATEGORIES = ['loan_given', 'loan_debt', 'loan_received', 'debt_repaid'];

export default function TransactionForm({ onClose, editData }) {
  const { addTransaction, updateTransaction, transactions, wallets, customCategories } = useData();
  const playSound = useSounds();
  const [type, setType] = useState(editData?.type || 'expense');
  const [amount, setAmount] = useState(editData?.amount?.toString() || '');
  const [category, setCategory] = useState(editData?.category || '');
  const [description, setDescription] = useState(editData?.description || '');
  const [date, setDate] = useState(editData?.date || format(new Date(), 'yyyy-MM-dd'));
  const [debtContact, setDebtContact] = useState(editData?.debtContact || '');
  const [showContactDropdown, setShowContactDropdown] = useState(false);
  const [walletId, setWalletId] = useState(editData?.walletId || wallets[0]?.id || '');
  const [fromWalletId, setFromWalletId] = useState(wallets[0]?.id || '');
  const [toWalletId, setToWalletId] = useState(wallets[1]?.id || '');
  const [error, setError] = useState('');

  const isTransfer = type === 'transfer';
  const categories = type === 'expense'
    ? getExpenseCategories(customCategories)
    : getIncomeCategories(customCategories);
  const isDebtCategory = !isTransfer && DEBT_CATEGORIES.includes(category);
  const isIncomeDebt = ['loan_received', 'debt_repaid'].includes(category);

  const debtContacts = useMemo(() => {
    const contactMap = {};
    transactions
      .filter((t) => DEBT_CATEGORIES.includes(t.category) && t.debtContact)
      .forEach((t) => {
        const name = t.debtContact.toLowerCase();
        if (!contactMap[name]) {
          contactMap[name] = { name: t.debtContact, gave: 0, received: 0 };
        }
        if (t.category === 'loan_given' || t.category === 'loan_debt') {
          contactMap[name].gave += t.amount;
        } else {
          contactMap[name].received += t.amount;
        }
      });
    return Object.values(contactMap).map((c) => ({
      ...c,
      balance: c.gave - c.received,
    }));
  }, [transactions]);

  const filteredContacts = useMemo(() => {
    if (!debtContact.trim()) return debtContacts.filter((c) => c.balance > 0);
    return debtContacts.filter(
      (c) => c.name.toLowerCase().includes(debtContact.toLowerCase()) && c.balance > 0
    );
  }, [debtContacts, debtContact]);

  useEffect(() => {
    if (!editData) {
      setCategory('');
      setDebtContact('');
    }
  }, [type, editData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!amount || parseFloat(amount) <= 0) {
      setError('Enter a valid amount');
      return;
    }

    if (isTransfer) {
      if (!fromWalletId || !toWalletId) {
        setError('Select both wallets');
        return;
      }
      if (fromWalletId === toWalletId) {
        setError('From and To wallets must be different');
        return;
      }
      if (!date) {
        setError('Select a date');
        return;
      }
      const transferId = uuidv4();
      const amt = parseFloat(amount);
      await addTransaction({
        type: 'transfer_out',
        amount: amt,
        category: 'transfer',
        description: description.trim() || `Transfer to ${wallets.find((w) => w.id === toWalletId)?.name}`,
        date,
        walletId: fromWalletId,
        transferId,
        transferTo: toWalletId,
      });
      await addTransaction({
        type: 'transfer_in',
        amount: amt,
        category: 'transfer',
        description: description.trim() || `Transfer from ${wallets.find((w) => w.id === fromWalletId)?.name}`,
        date,
        walletId: toWalletId,
        transferId,
        transferFrom: fromWalletId,
      });
      playSound('income');
      onClose();
      return;
    }

    if (!category) {
      setError('Select a category');
      return;
    }
    if (isDebtCategory && !debtContact.trim()) {
      setError("Enter the person's name for this debt");
      return;
    }
    if (!walletId) {
      setError('Select a wallet');
      return;
    }
    if (!date) {
      setError('Select a date');
      return;
    }

    const data = {
      type,
      amount: parseFloat(amount),
      category,
      description: description.trim(),
      date,
      walletId,
      ...(isDebtCategory ? { debtContact: debtContact.trim() } : {}),
    };

    if (editData) {
      await updateTransaction(editData.id, data);
    } else {
      await addTransaction(data);
      playSound(type === 'income' ? 'income' : 'expense');
    }
    onClose();
  };

  const selectContact = (name) => {
    setDebtContact(name);
    setShowContactDropdown(false);
  };

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      <div className="flex bg-white-3 rounded-xl p-1 gap-1">
        <button
          type="button"
          className={`flex-1 py-2.5 rounded-[10px] bg-transparent text-text-dim font-semibold text-[0.82rem] transition-all duration-200 ${type === 'expense' ? 'bg-neon-red/[0.12] !text-neon-red' : ''}`}
          onClick={() => setType('expense')}
        >
          Expense
        </button>
        <button
          type="button"
          className={`flex-1 py-2.5 rounded-[10px] bg-transparent text-text-dim font-semibold text-[0.82rem] transition-all duration-200 ${type === 'income' ? 'bg-neon-green/[0.12] !text-neon-green' : ''}`}
          onClick={() => setType('income')}
        >
          Income
        </button>
        {!editData && (
          <button
            type="button"
            className={`flex-1 py-2.5 rounded-[10px] bg-transparent text-text-dim font-semibold text-[0.82rem] transition-all duration-200 ${type === 'transfer' ? 'bg-neon-cyan/[0.12] !text-neon-cyan' : ''}`}
            onClick={() => setType('transfer')}
          >
            Transfer
          </button>
        )}
      </div>

      <div>
        <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">Amount</label>
        <input
          type="number"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onWheel={(e) => e.target.blur()}
          className="tx-amount-input glass-input w-full py-4 px-4 text-[1.5rem] font-bold text-center box-border"
          autoFocus
        />
      </div>

      {isTransfer ? (
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
          <div>
            <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">From</label>
            <select
              value={fromWalletId}
              onChange={(e) => setFromWalletId(e.target.value)}
              className="glass-input w-full py-3 px-3 text-[0.9rem] box-border"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          <FiArrowRight className="text-neon-cyan text-xl mb-3.5" />
          <div>
            <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">To</label>
            <select
              value={toWalletId}
              onChange={(e) => setToWalletId(e.target.value)}
              className="glass-input w-full py-3 px-3 text-[0.9rem] box-border"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <>
          <div>
            <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">Category</label>
            <div className="tx-categories grid grid-cols-3 gap-2 max-h-[200px] overflow-y-auto pr-1 max-[480px]:grid-cols-2">
              {categories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <motion.button
                    key={cat.id}
                    type="button"
                    className={`flex flex-col items-center gap-1.5 py-2.5 px-1.5 border-2 border-transparent rounded-xl transition-all duration-200 text-[0.7rem] text-text-link hover:bg-white-5 ${category === cat.id ? '!text-text-primary' : ''}`}
                    style={{
                      borderColor: category === cat.id ? cat.color : 'transparent',
                      background: category === cat.id ? `${cat.color}15` : 'rgba(255,255,255,0.03)',
                    }}
                    onClick={() => setCategory(cat.id)}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Icon style={{ color: cat.color }} className="text-[1.15rem]" />
                    <span>{cat.name}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">Wallet</label>
            <div className="grid grid-cols-3 gap-2 max-[480px]:grid-cols-2">
              {wallets.map((w) => {
                const wt = getWalletType(w.type);
                const Icon = wt.icon;
                const selected = walletId === w.id;
                return (
                  <motion.button
                    key={w.id}
                    type="button"
                    className={`flex items-center gap-2 py-2.5 px-3 border-2 border-transparent rounded-xl transition-all duration-200 text-[0.78rem] text-text-link hover:bg-white-5 ${selected ? '!text-text-primary' : ''}`}
                    style={{
                      borderColor: selected ? wt.color : 'transparent',
                      background: selected ? `${wt.color}15` : 'rgba(255,255,255,0.03)',
                    }}
                    onClick={() => setWalletId(w.id)}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Icon style={{ color: wt.color }} className="text-[0.95rem] shrink-0" />
                    <span className="truncate">{w.name}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {isDebtCategory && (
            <div>
              <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">
                {type === 'expense' ? 'Giving money to' : 'Receiving from'} <span className="text-neon-red">*</span>
              </label>
              <div className="relative">
                {isIncomeDebt && debtContacts.length > 0 ? (
                  <>
                    <div
                      className="glass-input w-full py-3 px-4 text-[0.95rem] box-border flex items-center justify-between cursor-pointer"
                      onClick={() => setShowContactDropdown(!showContactDropdown)}
                    >
                      <span className={debtContact ? 'text-text-primary' : 'text-text-faint'}>
                        {debtContact || 'Select person...'}
                      </span>
                      <FiChevronDown className="text-text-muted" />
                    </div>
                    {showContactDropdown && (
                      <div className="tx-filter-dropdown absolute left-0 right-0 top-[calc(100%+4px)] bg-dark-elevated border border-white-8 rounded-xl overflow-hidden z-20 max-h-[200px] overflow-y-auto">
                        {filteredContacts.length > 0 ? (
                          filteredContacts.map((c) => (
                            <button
                              key={c.name}
                              type="button"
                              className="w-full flex items-center justify-between py-3 px-4 bg-transparent text-left transition-all duration-200 hover:bg-neon-cyan/[0.06]"
                              onClick={() => selectContact(c.name)}
                            >
                              <span className="text-text-primary text-[0.88rem] font-medium">{c.name}</span>
                              <span className="text-neon-red text-[0.78rem] font-semibold">
                                owes {c.balance.toFixed(2)}
                              </span>
                            </button>
                          ))
                        ) : (
                          <div className="py-3 px-4 text-text-muted text-[0.82rem]">No contacts with outstanding debt</div>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <input
                    type="text"
                    placeholder="Person's name"
                    value={debtContact}
                    onChange={(e) => setDebtContact(e.target.value)}
                    className="glass-input w-full py-3 px-4 text-[0.95rem] box-border"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck="false"
                    data-lpignore="true"
                    data-form-type="other"
                  />
                )}
              </div>
            </div>
          )}
        </>
      )}

      <div>
        <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">Description (optional)</label>
        <input
          type="text"
          placeholder="e.g., Lunch with friends"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="glass-input w-full py-3 px-4 text-[0.95rem] box-border"
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
          data-lpignore="true"
          data-form-type="other"
        />
      </div>

      <div>
        <label className="block text-text-secondary text-[0.8rem] mb-2 uppercase tracking-[0.5px]">Date</label>
        <div className="relative">
          <div
            className="glass-input w-full py-3 pl-11 pr-4 text-[0.95rem] box-border cursor-pointer flex items-center"
            onClick={() => document.getElementById('tx-date-picker').showPicker()}
          >
            <FiCalendar className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
            <span className={date ? 'text-text-primary' : 'text-text-faint'}>
              {date ? date.split('-').reverse().join('/') : 'dd/mm/yyyy'}
            </span>
          </div>
          <input
            id="tx-date-picker"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="absolute inset-0 opacity-0 pointer-events-none"
            tabIndex={-1}
          />
        </div>
      </div>

      {error && <div className="bg-neon-red/10 border border-neon-red/20 text-neon-red p-2.5 rounded-[10px] text-[0.82rem] text-center">{error}</div>}

      <div className="flex gap-3">
        <button type="button" className="flex-1 py-[13px] bg-white-4 border border-white-8 rounded-xl text-text-link font-semibold transition-all duration-200 hover:bg-white-8" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="flex-[1.5] py-[13px] gradient-btn rounded-xl text-black font-bold transition-all duration-200">
          {editData ? 'Update' : isTransfer ? 'Transfer' : 'Add Transaction'}
        </button>
      </div>
    </form>
  );
}
