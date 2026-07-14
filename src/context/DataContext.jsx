import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { storage } from '../utils/storage';
import { useAuth } from './AuthContext';
import { v4 as uuidv4 } from 'uuid';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);
  const [settings, setSettings] = useState({ currency: 'USD', name: '' });
  const [dataLoading, setDataLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    let [tx, bg, st, wl, cc] = await Promise.all([
      storage.getTransactions(user.id),
      storage.getBudgets(user.id),
      storage.getSettings(user.id),
      storage.getWallets(user.id),
      storage.getCustomCategories(user.id),
    ]);
    const defaultId = `default-cash-${user.id}`;
    const defaults = wl.filter((w) => w.isDefault);
    if (defaults.length > 1) {
      const keep = defaults.find((w) => w.id === defaultId) || defaults[0];
      const duplicates = defaults.filter((w) => w.id !== keep.id);
      for (const dup of duplicates) {
        await Promise.all(
          tx
            .filter((t) => t.walletId === dup.id)
            .map((t) =>
              storage.updateTransaction(user.id, t.id, { walletId: keep.id })
            )
        );
        tx = tx.map((t) => (t.walletId === dup.id ? { ...t, walletId: keep.id } : t));
        await storage.deleteWallet(user.id, dup.id);
      }
      wl = wl.filter((w) => !duplicates.some((d) => d.id === w.id));
    }
    if (wl.length === 0) {
      const defaultWallet = {
        id: defaultId,
        name: 'Cash',
        type: 'cash',
        initialBalance: 0,
        isDefault: true,
        createdAt: new Date().toISOString(),
      };
      await storage.saveWallet(user.id, defaultWallet);
      wl = [defaultWallet];
    }
    if (tx.some((t) => !t.walletId)) {
      const defaultWalletId = wl[0].id;
      tx = tx.map((t) => (t.walletId ? t : { ...t, walletId: defaultWalletId }));
      for (const t of tx) {
        if (!t.walletId) continue;
        await storage.updateTransaction(user.id, t.id, { walletId: t.walletId });
      }
    }
    // Backfill: "Loan Given" entries created before the contact field existed
    // stored the person's name in the description. Adopt it as the debtContact
    // so they group by person on the Debts page.
    const needsContact = (t) =>
      t.category === 'loan_given' && !t.debtContact && t.description?.trim();
    if (tx.some(needsContact)) {
      const toFix = tx.filter(needsContact);
      tx = tx.map((t) =>
        needsContact(t) ? { ...t, debtContact: t.description.trim() } : t
      );
      for (const t of toFix) {
        await storage.updateTransaction(user.id, t.id, { debtContact: t.description.trim() });
      }
    }
    setTransactions(tx);
    setBudgets(bg);
    setSettings(st);
    setWallets(wl);
    setCustomCategories(cc);
    setDataLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addTransaction = async (data) => {
    const transaction = {
      id: uuidv4(),
      ...data,
      amount: parseFloat(data.amount),
      createdAt: new Date().toISOString(),
    };
    await storage.saveTransaction(user.id, transaction);
    setTransactions((prev) => [transaction, ...prev]);
    return transaction;
  };

  const updateTransaction = async (id, updates) => {
    if (updates.amount) updates.amount = parseFloat(updates.amount);
    await storage.updateTransaction(user.id, id, updates);
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
  };

  const deleteTransaction = async (id) => {
    await storage.deleteTransaction(user.id, id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const restoreTransaction = async (transaction) => {
    await storage.saveTransaction(user.id, transaction);
    setTransactions((prev) => [transaction, ...prev.filter((t) => t.id !== transaction.id)]);
  };

  const saveBudget = async (budget) => {
    const updated = [...budgets];
    const idx = updated.findIndex((b) => b.category === budget.category);
    if (idx !== -1) {
      updated[idx] = budget;
    } else {
      updated.push({ id: uuidv4(), ...budget });
    }
    setBudgets(updated);
    await storage.saveBudgets(user.id, updated);
  };

  const deleteBudget = async (category) => {
    const updated = budgets.filter((b) => b.category !== category);
    setBudgets(updated);
    await storage.saveBudgets(user.id, updated);
  };

  const saveWallet = async (wallet) => {
    const isNew = !wallet.id;
    const walletData = {
      id: wallet.id || uuidv4(),
      name: wallet.name,
      type: wallet.type || 'other',
      initialBalance: parseFloat(wallet.initialBalance) || 0,
      isDefault: wallet.isDefault || false,
      createdAt: wallet.createdAt || new Date().toISOString(),
    };
    await storage.saveWallet(user.id, walletData);
    if (isNew) {
      setWallets((prev) => [...prev, walletData]);
    } else {
      setWallets((prev) => prev.map((w) => (w.id === walletData.id ? walletData : w)));
    }
    return walletData;
  };

  const deleteWallet = async (walletId) => {
    const wallet = wallets.find((w) => w.id === walletId);
    if (!wallet || wallet.isDefault) return { success: false, error: 'Cannot delete default wallet' };
    const hasTransactions = transactions.some((t) => t.walletId === walletId);
    if (hasTransactions) {
      return { success: false, error: 'Wallet has transactions. Delete or move them first.' };
    }
    await storage.deleteWallet(user.id, walletId);
    setWallets((prev) => prev.filter((w) => w.id !== walletId));
    return { success: true };
  };

  const saveCustomCategory = async (category) => {
    const isNew = !category.id;
    const data = {
      id: category.id || uuidv4(),
      name: category.name.trim(),
      type: category.type,
      iconKey: category.iconKey,
      color: category.color,
      createdAt: category.createdAt || new Date().toISOString(),
    };
    await storage.saveCustomCategory(user.id, data);
    if (isNew) {
      setCustomCategories((prev) => [...prev, data]);
    } else {
      setCustomCategories((prev) => prev.map((c) => (c.id === data.id ? data : c)));
    }
    return data;
  };

  const deleteCustomCategory = async (categoryId) => {
    const inUse = transactions.some((t) => t.category === categoryId);
    if (inUse) {
      return { success: false, error: 'Category is in use. Move or delete those transactions first.' };
    }
    await storage.deleteCustomCategory(user.id, categoryId);
    setCustomCategories((prev) => prev.filter((c) => c.id !== categoryId));
    return { success: true };
  };

  const updateSettings = async (newSettings) => {
    const merged = { ...settings, ...newSettings };
    setSettings(merged);
    await storage.saveSettings(user.id, merged);
  };

  const exportAllData = async () => {
    return await storage.exportData(user.id);
  };

  const importAllData = async (data) => {
    await storage.importData(user.id, data);
    await loadData();
  };

  return (
    <DataContext.Provider
      value={{
        transactions,
        budgets,
        wallets,
        customCategories,
        settings,
        dataLoading,
        reload: loadData,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        restoreTransaction,
        saveBudget,
        deleteBudget,
        saveWallet,
        deleteWallet,
        saveCustomCategory,
        deleteCustomCategory,
        updateSettings,
        exportAllData,
        importAllData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};
