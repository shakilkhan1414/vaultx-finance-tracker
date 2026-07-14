import Dexie from 'dexie';

const db = new Dexie('VaultXDB');

db.version(1).stores({
  users: 'id, name',
  transactions: 'id, userId, type, category, date, createdAt',
  budgets: 'id, userId, category',
  settings: 'userId',
  session: 'key',
});

db.version(2).stores({
  users: 'id, name',
  transactions: 'id, userId, type, category, date, createdAt, debtContact',
  budgets: 'id, userId, category',
  settings: 'userId',
  session: 'key',
});

db.version(3).stores({
  users: 'id, name',
  transactions: 'id, userId, type, category, date, createdAt, debtContact, walletId',
  budgets: 'id, userId, category',
  settings: 'userId',
  session: 'key',
  wallets: 'id, userId, name',
});

db.version(4).stores({
  users: 'id, name',
  transactions: 'id, userId, type, category, date, createdAt, debtContact, walletId',
  budgets: 'id, userId, category',
  settings: 'userId',
  session: 'key',
  wallets: 'id, userId, name',
  customCategories: 'id, userId, type',
});

export default db;
