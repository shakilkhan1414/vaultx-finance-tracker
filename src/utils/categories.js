import {
  FiHome, FiShoppingCart, FiTruck, FiHeart, FiBook,
  FiFilm, FiWifi, FiGift, FiCoffee, FiDollarSign,
  FiTrendingUp, FiBriefcase, FiAward, FiPercent,
  FiPackage, FiZap, FiDroplet, FiSmartphone, FiShield,
  FiStar, FiScissors, FiCreditCard, FiUsers,
  FiTool, FiMapPin,
  FiSend, FiPlusCircle, FiActivity,
} from 'react-icons/fi';
import { LuCannabis, LuBeer, LuCigarette } from 'react-icons/lu';

export const expenseCategories = [
  { id: 'food', name: 'Food & Dining', icon: FiCoffee, color: '#ff6b6b' },
  { id: 'cold_drinks', name: 'Cold Drinks & Juice', icon: FiDroplet, color: '#4fc3f7' },
  { id: 'transport', name: 'Transport', icon: FiTruck, color: '#ffa726' },
  { id: 'shopping', name: 'Shopping', icon: FiShoppingCart, color: '#ab47bc' },
  { id: 'entertainment', name: 'Entertainment', icon: FiFilm, color: '#42a5f5' },
  { id: 'health', name: 'Health', icon: FiHeart, color: '#ef5350' },
  { id: 'medicine', name: 'Medicine', icon: FiActivity, color: '#e57373' },
  { id: 'education', name: 'Education', icon: FiBook, color: '#66bb6a' },
  { id: 'bills', name: 'Bills & Utilities', icon: FiZap, color: '#fdd835' },
  { id: 'rent', name: 'Rent / Housing', icon: FiHome, color: '#8d6e63' },
  { id: 'maid', name: 'Maid / Help', icon: FiUsers, color: '#ce93d8' },
  { id: 'loan_debt', name: 'Loan Repayment', icon: FiCreditCard, color: '#f44336' },
  { id: 'loan_given', name: 'Loan Given', icon: FiSend, color: '#ff8a65' },
  { id: 'weed', name: 'Weed', icon: LuCannabis, color: '#81c784' },
  { id: 'alcohol', name: 'Alcohol', icon: LuBeer, color: '#ffb74d' },
  { id: 'smoking', name: 'Cigarette', icon: LuCigarette, color: '#a1887f' },
  { id: 'internet', name: 'Internet & Phone', icon: FiWifi, color: '#26c6da' },
  { id: 'gifts', name: 'Gifts', icon: FiGift, color: '#ec407a' },
  { id: 'insurance', name: 'Insurance', icon: FiShield, color: '#78909c' },
  { id: 'water', name: 'Water', icon: FiDroplet, color: '#29b6f6' },
  { id: 'phone', name: 'Phone / Gadgets', icon: FiSmartphone, color: '#7e57c2' },
  { id: 'subscriptions', name: 'Subscriptions', icon: FiPackage, color: '#00bfa5' },
  { id: 'groceries', name: 'Groceries', icon: FiShoppingCart, color: '#aed581' },
  { id: 'clothing', name: 'Clothing', icon: FiScissors, color: '#f06292' },
  { id: 'haircut', name: 'Haircut / Grooming', icon: FiScissors, color: '#ba68c8' },
  { id: 'travel', name: 'Travel / Trip', icon: FiMapPin, color: '#4dd0e1' },
  { id: 'repair', name: 'Repairs / Maintenance', icon: FiTool, color: '#ffcc80' },
  { id: 'recharge', name: 'Recharge / Top-up', icon: FiSend, color: '#80cbc4' },
  { id: 'donation', name: 'Donation / Charity', icon: FiHeart, color: '#f48fb1' },
  { id: 'tea_coffee', name: 'Tea / Coffee', icon: FiCoffee, color: '#d4e157' },
  { id: 'snacks', name: 'Snacks', icon: FiPackage, color: '#dce775' },
  { id: 'other_expense', name: 'Other', icon: FiStar, color: '#90a4ae' },
];

export const incomeCategories = [
  { id: 'savings', name: 'Savings', icon: FiShield, color: '#4dd0e1' },
  { id: 'salary', name: 'Salary', icon: FiDollarSign, color: '#00e676' },
  { id: 'freelance', name: 'Freelance', icon: FiBriefcase, color: '#00bcd4' },
  { id: 'investment', name: 'Investments', icon: FiTrendingUp, color: '#ffab40' },
  { id: 'bonus', name: 'Bonus', icon: FiAward, color: '#ffd740' },
  { id: 'interest', name: 'Interest', icon: FiPercent, color: '#69f0ae' },
  { id: 'rental', name: 'Rental Income', icon: FiHome, color: '#81d4fa' },
  { id: 'loan_received', name: 'Loan Received', icon: FiCreditCard, color: '#80deea' },
  { id: 'debt_repaid', name: 'Loan Repaid to Me', icon: FiPlusCircle, color: '#a5d6a7' },
  { id: 'gift_received', name: 'Gift / Cash Received', icon: FiGift, color: '#f8bbd0' },
  { id: 'side_hustle', name: 'Side Hustle', icon: FiTool, color: '#b39ddb' },
  { id: 'cashback', name: 'Cashback / Rewards', icon: FiStar, color: '#ffe082' },
  { id: 'other_income', name: 'Other', icon: FiStar, color: '#b0bec5' },
];

import { getIconComponent } from './customCategoryIcons';

export const hydrateCustomCategory = (c) => ({
  ...c,
  icon: getIconComponent(c.iconKey),
  isCustom: true,
});

export const getCategoryById = (id, customCategories = []) => {
  const found =
    expenseCategories.find((c) => c.id === id) ||
    incomeCategories.find((c) => c.id === id) ||
    customCategories.find((c) => c.id === id);
  if (found) {
    if (found.iconKey && !found.icon) return hydrateCustomCategory(found);
    return found;
  }
  return { id: 'unknown', name: 'Unknown', icon: FiStar, color: '#666' };
};

export const getExpenseCategories = (customCategories = []) => [
  ...expenseCategories,
  ...customCategories.filter((c) => c.type === 'expense').map(hydrateCustomCategory),
];

export const getIncomeCategories = (customCategories = []) => [
  ...incomeCategories,
  ...customCategories.filter((c) => c.type === 'income').map(hydrateCustomCategory),
];

export const allCategories = [...expenseCategories, ...incomeCategories];
