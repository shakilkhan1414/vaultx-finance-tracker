import db from './db';

export const storage = {
  // ── Session (current user) ──
  async getCurrentUser() {
    const row = await db.session.get('currentUser');
    return row?.value || null;
  },

  async setCurrentUser(user) {
    await db.session.put({ key: 'currentUser', value: user });
  },

  async clearCurrentUser() {
    await db.session.delete('currentUser');
  },

  // ── Users ──
  async getUsers() {
    return await db.users.toArray();
  },

  async saveUser(user) {
    await db.users.put(user);
  },

  async saveUsers(users) {
    await db.users.clear();
    await db.users.bulkPut(users);
  },

  async deleteUser(userId) {
    await db.users.delete(userId);
  },

  // ── Transactions ──
  async getTransactions(userId) {
    if (!userId) return [];
    return await db.transactions
      .where('userId')
      .equals(userId)
      .reverse()
      .sortBy('createdAt');
  },

  async saveTransaction(userId, transaction) {
    await db.transactions.put({ ...transaction, userId });
  },

  async updateTransaction(userId, transactionId, updates) {
    await db.transactions.update(transactionId, updates);
  },

  async deleteTransaction(userId, transactionId) {
    await db.transactions.delete(transactionId);
  },

  // ── Budgets ──
  async getBudgets(userId) {
    if (!userId) return [];
    return await db.budgets.where('userId').equals(userId).toArray();
  },

  async saveBudgets(userId, budgets) {
    await db.budgets.where('userId').equals(userId).delete();
    const withUserId = budgets.map((b) => ({ ...b, userId }));
    await db.budgets.bulkPut(withUserId);
  },

  // ── Custom Categories ──
  async getCustomCategories(userId) {
    if (!userId) return [];
    return await db.customCategories.where('userId').equals(userId).toArray();
  },

  async saveCustomCategory(userId, category) {
    await db.customCategories.put({ ...category, userId });
  },

  async deleteCustomCategory(userId, categoryId) {
    await db.customCategories.delete(categoryId);
  },

  // ── Wallets ──
  async getWallets(userId) {
    if (!userId) return [];
    return await db.wallets.where('userId').equals(userId).sortBy('createdAt');
  },

  async saveWallet(userId, wallet) {
    await db.wallets.put({ ...wallet, userId });
  },

  async deleteWallet(userId, walletId) {
    await db.wallets.delete(walletId);
  },

  // ── Settings ──
  async getSettings(userId) {
    if (!userId) return { currency: 'USD', name: '' };
    const row = await db.settings.get(userId);
    return row || { userId, currency: 'USD', name: '' };
  },

  async saveSettings(userId, settings) {
    await db.settings.put({ ...settings, userId });
  },

  // ── Export / Import ──
  async exportData(userId) {
    const transactions = await this.getTransactions(userId);
    const budgets = await this.getBudgets(userId);
    const settings = await this.getSettings(userId);
    const wallets = await this.getWallets(userId);
    const customCategories = await this.getCustomCategories(userId);
    return {
      transactions,
      budgets,
      settings,
      wallets,
      customCategories,
      exportedAt: new Date().toISOString(),
    };
  },

  async importData(userId, data) {
    if (data.transactions) {
      await db.transactions.where('userId').equals(userId).delete();
      const withUserId = data.transactions.map((t) => ({ ...t, userId }));
      await db.transactions.bulkPut(withUserId);
    }
    if (data.budgets) {
      await this.saveBudgets(userId, data.budgets);
    }
    if (data.settings) {
      await this.saveSettings(userId, data.settings);
    }
    if (data.wallets) {
      await db.wallets.where('userId').equals(userId).delete();
      const withUserId = data.wallets.map((w) => ({ ...w, userId }));
      await db.wallets.bulkPut(withUserId);
    }
    if (data.customCategories) {
      await db.customCategories.where('userId').equals(userId).delete();
      const withUserId = data.customCategories.map((c) => ({ ...c, userId }));
      await db.customCategories.bulkPut(withUserId);
    }
  },
};

export default storage;
