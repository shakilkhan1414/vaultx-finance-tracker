import {
  FiDollarSign, FiCreditCard, FiSmartphone,
  FiBriefcase, FiTrendingUp, FiPackage,
} from 'react-icons/fi';

export const walletTypes = [
  { id: 'cash', name: 'Cash', icon: FiDollarSign, color: '#00ff88' },
  { id: 'bank', name: 'Bank', icon: FiBriefcase, color: '#42a5f5' },
  { id: 'card', name: 'Credit Card', icon: FiCreditCard, color: '#ff6b6b' },
  { id: 'mobile', name: 'Mobile Wallet', icon: FiSmartphone, color: '#ab47bc' },
  { id: 'savings', name: 'Savings', icon: FiTrendingUp, color: '#00f0ff' },
  { id: 'other', name: 'Other', icon: FiPackage, color: '#90a4ae' },
];

export const getWalletType = (typeId) =>
  walletTypes.find((w) => w.id === typeId) || walletTypes[walletTypes.length - 1];
