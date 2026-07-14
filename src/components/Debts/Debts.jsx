import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiUser, FiArrowUpRight, FiArrowDownLeft, FiChevronDown,
  FiChevronUp, FiDollarSign,
} from 'react-icons/fi';
import { useData } from '../../context/DataContext';
import { formatCurrency, formatDate } from '../../utils/helpers';

const DEBT_CATEGORIES = ['loan_given', 'loan_debt', 'loan_received', 'debt_repaid'];

// Categories where money leaves your wallet (you lent, or you repaid a debt) —
// both move the per-person balance in your favor.
const MONEY_OUT_CATEGORIES = ['loan_given', 'loan_debt'];

const DEBT_TX_LABELS = {
  loan_given: 'Lent out',
  loan_debt: 'You repaid',
  debt_repaid: 'They repaid you',
  loan_received: 'You borrowed',
};

export default function Debts() {
  const { transactions, settings } = useData();
  const currency = settings.currency || 'USD';
  const [expandedContact, setExpandedContact] = useState(null);
  const [filter, setFilter] = useState('all');

  const contacts = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => DEBT_CATEGORIES.includes(t.category) && t.debtContact)
      .forEach((t) => {
        const key = t.debtContact.toLowerCase();
        if (!map[key]) {
          map[key] = { name: t.debtContact, gave: 0, received: 0, transactions: [] };
        }
        if (MONEY_OUT_CATEGORIES.includes(t.category)) {
          map[key].gave += t.amount;
        } else {
          map[key].received += t.amount;
        }
        map[key].transactions.push(t);
      });

    return Object.values(map)
      .map((c) => ({
        ...c,
        balance: c.gave - c.received,
        transactions: c.transactions.sort((a, b) => b.date.localeCompare(a.date)),
      }))
      .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
  }, [transactions]);

  const filtered = useMemo(() => {
    if (filter === 'owed') return contacts.filter((c) => c.balance > 0);
    if (filter === 'settled') return contacts.filter((c) => c.balance === 0);
    return contacts;
  }, [contacts, filter]);

  const totalOwed = contacts.reduce((sum, c) => sum + Math.max(0, c.balance), 0);
  const totalPeople = contacts.length;
  const activeDebts = contacts.filter((c) => c.balance > 0).length;

  const toggleExpand = (name) => {
    setExpandedContact(expandedContact === name ? null : name);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
        <div className="glass-card p-5 flex items-center gap-3.5">
          <div className="w-[46px] h-[46px] rounded-[14px] bg-neon-red/10 flex items-center justify-center text-[1.3rem] text-neon-red shrink-0">
            <FiArrowUpRight />
          </div>
          <div className="flex flex-col">
            <span className="text-[#777] text-[0.75rem] uppercase tracking-[0.5px] mb-1">Total Owed to You</span>
            <span className="text-[1.2rem] font-bold text-neon-red">{formatCurrency(totalOwed, currency)}</span>
          </div>
        </div>
        <div className="glass-card p-5 flex items-center gap-3.5">
          <div className="w-[46px] h-[46px] rounded-[14px] bg-neon-cyan/10 flex items-center justify-center text-[1.3rem] text-neon-cyan shrink-0">
            <FiUser />
          </div>
          <div className="flex flex-col">
            <span className="text-[#777] text-[0.75rem] uppercase tracking-[0.5px] mb-1">Total People</span>
            <span className="text-[1.2rem] font-bold text-neon-cyan">{totalPeople}</span>
          </div>
        </div>
        <div className="glass-card p-5 flex items-center gap-3.5">
          <div className="w-[46px] h-[46px] rounded-[14px] bg-neon-orange/10 flex items-center justify-center text-[1.3rem] text-neon-orange shrink-0">
            <FiDollarSign />
          </div>
          <div className="flex flex-col">
            <span className="text-[#777] text-[0.75rem] uppercase tracking-[0.5px] mb-1">Active Debts</span>
            <span className="text-[1.2rem] font-bold text-neon-orange">{activeDebts}</span>
          </div>
        </div>
      </div>

      <div className="flex bg-white-3 rounded-[14px] p-1 gap-1">
        {[
          { key: 'all', label: 'All' },
          { key: 'owed', label: 'Owes You' },
          { key: 'settled', label: 'Settled' },
        ].map((f) => (
          <button
            key={f.key}
            className={`flex-1 py-2.5 px-4 rounded-[11px] bg-transparent text-text-dim font-semibold text-[0.82rem] transition-all duration-200 border-none cursor-pointer hover:text-[#aaa] ${filter === f.key ? 'bg-neon-cyan/10 !text-neon-cyan' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-text-muted">
          <p className="text-[1.05rem] text-[#777] mb-1.5">No debt records found</p>
          <span className="text-[0.82rem]">Add a transaction with Loan/Debt category to start tracking</span>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((contact) => {
            const isExpanded = expandedContact === contact.name;
            const isOwed = contact.balance > 0;
            const isSettled = contact.balance === 0;

            return (
              <motion.div
                key={contact.name}
                className="glass-card overflow-hidden"
                layout
              >
                <div
                  className="flex items-center gap-4 max-[480px]:gap-3 p-5 max-[480px]:p-3.5 cursor-pointer transition-colors duration-200 hover:bg-white-2"
                  onClick={() => toggleExpand(contact.name)}
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base text-black shrink-0 ${isSettled ? 'bg-neon-green/80' : 'bg-gradient-to-br from-neon-cyan to-neon-purple'}`}>
                    {contact.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-text-primary text-[0.95rem] font-semibold block truncate">{contact.name}</span>
                    <div className="flex items-center gap-3 mt-1 flex-wrap max-[480px]:gap-2">
                      <span className="text-[0.72rem] text-text-muted flex items-center gap-1">
                        <FiArrowUpRight className="text-neon-red" /> Gave: {formatCurrency(contact.gave, currency)}
                      </span>
                      <span className="text-[0.72rem] text-text-muted flex items-center gap-1">
                        <FiArrowDownLeft className="text-neon-green" /> Got: {formatCurrency(contact.received, currency)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      {isSettled ? (
                        <span className="text-neon-green font-bold text-[0.88rem]">Settled</span>
                      ) : (
                        <>
                          <span className={`font-bold text-[1rem] block ${isOwed ? 'text-neon-red' : 'text-neon-green'}`}>
                            {formatCurrency(Math.abs(contact.balance), currency)}
                          </span>
                          <span className="text-[0.68rem] text-text-muted">
                            {isOwed ? 'owes you' : 'you owe'}
                          </span>
                        </>
                      )}
                    </div>
                    {isExpanded ? (
                      <FiChevronUp className="text-text-muted" />
                    ) : (
                      <FiChevronDown className="text-text-muted" />
                    )}
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-white-5 px-5 py-3">
                        <span className="text-[0.75rem] text-text-muted uppercase tracking-[0.5px] font-semibold">Transaction History</span>
                      </div>
                      <div className="px-5 pb-4 flex flex-col gap-1">
                        {contact.transactions.map((tx) => {
                          const isMoneyOut = MONEY_OUT_CATEGORIES.includes(tx.category);
                          const label = DEBT_TX_LABELS[tx.category] || (isMoneyOut ? 'Gave' : 'Received');
                          return (
                            <div key={tx.id} className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-white-2 transition-colors duration-150">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[0.85rem] ${isMoneyOut ? 'bg-neon-red/10 text-neon-red' : 'bg-neon-green/10 text-neon-green'}`}>
                                {isMoneyOut ? <FiArrowUpRight /> : <FiArrowDownLeft />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <span className="text-text-primary text-[0.82rem] font-medium block">
                                  {label}
                                </span>
                                <span className="text-text-muted text-[0.7rem]">
                                  {formatDate(tx.date)}{tx.description ? ` - ${tx.description}` : ''}
                                </span>
                              </div>
                              <span className={`font-bold text-[0.85rem] ${isMoneyOut ? 'text-neon-red' : 'text-neon-green'}`}>
                                {isMoneyOut ? '-' : '+'}{formatCurrency(tx.amount, currency)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
