import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { useData } from '../../context/DataContext';
import { iconKeys, getIconComponent, colorPalette } from '../../utils/customCategoryIcons';
import { expenseCategories, incomeCategories } from '../../utils/categories';
import Modal from '../UI/Modal';

function CategoryFormModal({ isOpen, onClose, editData, onSaved }) {
  const { saveCustomCategory } = useData();
  const [name, setName] = useState(editData?.name || '');
  const [type, setType] = useState(editData?.type || 'expense');
  const [iconKey, setIconKey] = useState(editData?.iconKey || iconKeys[0]);
  const [color, setColor] = useState(editData?.color || colorPalette[0]);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Enter a category name');
      return;
    }
    await saveCustomCategory({
      ...editData,
      name: name.trim(),
      type,
      iconKey,
      color,
    });
    onSaved?.();
    onClose();
  };

  const SelectedIcon = getIconComponent(iconKey);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editData ? 'Edit Category' : 'New Category'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex items-center justify-center">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-[1.6rem]"
            style={{ background: `${color}20`, color }}
          >
            <SelectedIcon />
          </div>
        </div>

        <div className="flex bg-white-3 rounded-xl p-1 gap-1">
          <button
            type="button"
            className={`flex-1 py-2 rounded-[10px] font-semibold text-[0.85rem] transition-all duration-200 ${type === 'expense' ? 'bg-neon-red/[0.12] text-neon-red' : 'text-text-dim bg-transparent'}`}
            onClick={() => setType('expense')}
          >
            Expense
          </button>
          <button
            type="button"
            className={`flex-1 py-2 rounded-[10px] font-semibold text-[0.85rem] transition-all duration-200 ${type === 'income' ? 'bg-neon-green/[0.12] text-neon-green' : 'text-text-dim bg-transparent'}`}
            onClick={() => setType('income')}
          >
            Income
          </button>
        </div>

        <div>
          <label className="block text-text-secondary text-[0.78rem] mb-2 uppercase tracking-[0.5px]">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Gym, Pet Food, Side Job"
            className="glass-input w-full py-3 px-4 text-[0.95rem]"
            autoFocus
            autoComplete="off"
            spellCheck="false"
          />
        </div>

        <div>
          <label className="block text-text-secondary text-[0.78rem] mb-2 uppercase tracking-[0.5px]">Color</label>
          <div className="grid grid-cols-12 gap-2 max-[480px]:grid-cols-8">
            {colorPalette.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`aspect-square rounded-lg transition-all duration-150 ${color === c ? 'ring-2 ring-offset-2 ring-offset-dark-elevated scale-110' : 'hover:scale-105'}`}
                style={{ background: c, '--tw-ring-color': c }}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="block text-text-secondary text-[0.78rem] mb-2 uppercase tracking-[0.5px]">Icon</label>
          <div className="grid grid-cols-8 gap-2 max-h-[180px] overflow-y-auto pr-1 max-[480px]:grid-cols-6">
            {iconKeys.map((key) => {
              const I = getIconComponent(key);
              const selected = iconKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIconKey(key)}
                  className="aspect-square rounded-lg flex items-center justify-center transition-all duration-150 border-2"
                  style={{
                    borderColor: selected ? color : 'transparent',
                    background: selected ? `${color}15` : 'rgba(255,255,255,0.03)',
                    color: selected ? color : '#777',
                  }}
                >
                  <I />
                </button>
              );
            })}
          </div>
        </div>

        {error && <div className="bg-neon-red/10 border border-neon-red/20 text-neon-red p-2.5 rounded-[10px] text-[0.82rem] text-center">{error}</div>}

        <div className="flex gap-3">
          <button type="button" className="flex-1 py-3 bg-white-4 border border-white-8 rounded-xl text-text-link font-semibold transition-all duration-200 hover:bg-white-8" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="flex-[1.5] py-3 gradient-btn rounded-xl text-black font-bold transition-all duration-200">
            {editData ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function CategoryManager({ showMsg }) {
  const { customCategories, deleteCustomCategory } = useData();
  const [tab, setTab] = useState('expense');
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const expenseCustom = customCategories.filter((c) => c.type === 'expense');
  const incomeCustom = customCategories.filter((c) => c.type === 'income');
  const builtinList = tab === 'expense' ? expenseCategories : incomeCategories;
  const customList = tab === 'expense' ? expenseCustom : incomeCustom;

  const handleDelete = async (id) => {
    const result = await deleteCustomCategory(id);
    if (!result.success) {
      showMsg?.(result.error, 'error');
    } else {
      showMsg?.('Category deleted');
    }
    setConfirmDelete(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 max-md:flex-col max-md:items-stretch">
        <div className="flex bg-white-3 rounded-xl p-1 gap-1">
          <button
            className={`py-2 px-5 rounded-[10px] font-semibold text-[0.85rem] transition-all duration-200 ${tab === 'expense' ? 'bg-neon-red/[0.12] text-neon-red' : 'text-text-dim bg-transparent'}`}
            onClick={() => setTab('expense')}
          >
            Expense
          </button>
          <button
            className={`py-2 px-5 rounded-[10px] font-semibold text-[0.85rem] transition-all duration-200 ${tab === 'income' ? 'bg-neon-green/[0.12] text-neon-green' : 'text-text-dim bg-transparent'}`}
            onClick={() => setTab('income')}
          >
            Income
          </button>
        </div>
        <button
          className="gradient-btn flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl text-black font-semibold text-[0.85rem] transition-all duration-200"
          onClick={() => { setEditItem(null); setShowForm(true); }}
        >
          <FiPlus /> Add Category
        </button>
      </div>

      {customList.length > 0 && (
        <div className="glass-card p-4">
          <h4 className="text-text-secondary text-[0.72rem] uppercase tracking-[0.5px] font-semibold mb-3">Your Custom</h4>
          <div className="grid grid-cols-2 gap-2 max-md:grid-cols-1">
            {customList.map((c) => {
              const Icon = getIconComponent(c.iconKey);
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white-2 hover:bg-white-3 transition-colors duration-150"
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                    style={{ background: `${c.color}18`, color: c.color }}
                  >
                    <Icon />
                  </div>
                  <span className="flex-1 text-text-primary text-[0.88rem] font-medium truncate">{c.name}</span>
                  <button
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white-4 text-[#42a5f5] hover:bg-[rgba(66,165,245,0.12)] transition-all duration-150 text-[0.78rem]"
                    onClick={() => { setEditItem(c); setShowForm(true); }}
                  >
                    <FiEdit2 />
                  </button>
                  <button
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-white-4 text-neon-red hover:bg-neon-red/[0.12] transition-all duration-150 text-[0.78rem]"
                    onClick={() => setConfirmDelete(c)}
                  >
                    <FiTrash2 />
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      <div className="glass-card p-4">
        <h4 className="text-text-secondary text-[0.72rem] uppercase tracking-[0.5px] font-semibold mb-3">Built-in</h4>
        <div className="grid grid-cols-2 gap-2 max-md:grid-cols-1">
          {builtinList.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-white-2"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                  style={{ background: `${c.color}18`, color: c.color }}
                >
                  <Icon />
                </div>
                <span className="flex-1 text-text-primary text-[0.88rem] font-medium truncate">{c.name}</span>
                <span className="text-text-muted text-[0.65rem] uppercase tracking-[0.5px]">Default</span>
              </div>
            );
          })}
        </div>
      </div>

      <CategoryFormModal
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditItem(null); }}
        editData={editItem}
        onSaved={() => showMsg?.(editItem ? 'Category updated' : 'Category created')}
      />

      <Modal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Category"
      >
        <div className="text-center">
          <p className="text-text-hover mb-5">
            Delete <strong className="text-text-primary">{confirmDelete?.name}</strong>? Transactions using this category must be moved or deleted first.
          </p>
          <div className="flex gap-3">
            <button className="flex-1 py-[13px] bg-white-4 border border-white-8 rounded-xl text-text-link font-semibold transition-all duration-200 hover:bg-white-8" onClick={() => setConfirmDelete(null)}>
              Cancel
            </button>
            <button className="flex-1 py-3 bg-neon-red/[0.15] border border-neon-red/30 rounded-xl text-neon-red font-semibold transition-all duration-200 hover:bg-neon-red/25" onClick={() => handleDelete(confirmDelete.id)}>
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
