import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiUser, FiLock, FiDownload, FiUpload, FiTrash2,
  FiDollarSign, FiCheck, FiAlertTriangle, FiCamera, FiVolume2,
  FiSliders, FiTag, FiDatabase,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import Avatar from '../UI/Avatar';
import { compressImage } from '../../utils/imageUtils';
import Modal from '../UI/Modal';
import PinInput from '../UI/PinInput';
import CategoryManager from './CategoryManager';

const currencies = ['USD', 'EUR', 'GBP', 'INR', 'BDT', 'JPY', 'CAD', 'AUD'];

const tabs = [
  { id: 'profile', label: 'Profile', icon: FiUser },
  { id: 'preferences', label: 'Preferences', icon: FiSliders },
  { id: 'categories', label: 'Categories', icon: FiTag },
  { id: 'security', label: 'Security', icon: FiLock },
  { id: 'data', label: 'Data', icon: FiDatabase },
];

export default function Settings() {
  const { user, updateProfile, updateAvatar, changePin, deleteAccount } = useAuth();
  const { settings, updateSettings, exportAllData, importAllData, transactions } = useData();
  const [activeTab, setActiveTab] = useState('profile');
  const [name, setName] = useState(user?.name || '');
  const [showPinModal, setShowPinModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [deletePin, setDeletePin] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  const handleAvatarUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const base64 = await compressImage(file, 200, 0.8);
        await updateAvatar(base64);
        showMsg('Profile photo updated');
      } catch {
        showMsg('Failed to upload image', 'error');
      }
    };
    input.click();
  };

  const handleRemoveAvatar = async () => {
    await updateAvatar(null);
    showMsg('Profile photo removed');
  };

  const handleUpdateName = async () => {
    if (!name.trim()) return;
    await updateProfile(name.trim());
    showMsg('Name updated successfully');
  };

  const handleChangePin = async () => {
    const result = await changePin(oldPin, newPin);
    if (result.success) {
      showMsg('PIN changed successfully');
      setShowPinModal(false);
      setOldPin('');
      setNewPin('');
    } else {
      showMsg(result.error, 'error');
    }
  };

  const handleExport = async () => {
    const data = await exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vaultx-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showMsg('Data exported successfully');
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          await importAllData(data);
          showMsg('Data imported successfully');
        } catch {
          showMsg('Invalid backup file', 'error');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleDelete = async () => {
    const result = await deleteAccount(deletePin);
    if (!result.success) {
      showMsg(result.error, 'error');
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full max-w-[760px] min-w-0">
      <AnimatePresence>
        {message.text && (
          <motion.div
            className={`flex items-center gap-2.5 py-3 px-[18px] rounded-xl text-[0.85rem] font-medium sticky top-3 z-30 backdrop-blur-md ${
              message.type === 'success'
                ? 'bg-neon-green/[0.12] border border-neon-green/30 text-neon-green'
                : 'bg-neon-red/[0.12] border border-neon-red/30 text-neon-red'
            }`}
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
          >
            {message.type === 'success' ? <FiCheck /> : <FiAlertTriangle />}
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass-card p-1.5 flex items-center gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 py-2.5 px-4 max-[480px]:px-3 rounded-[10px] font-semibold text-[0.82rem] max-[480px]:text-[0.75rem] transition-all duration-200 whitespace-nowrap ${active ? 'bg-neon-cyan/[0.12] text-neon-cyan' : 'text-text-dim hover:bg-white-2 hover:text-text-link bg-transparent'}`}
            >
              <Icon className="text-[0.95rem]" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'profile' && (
        <div className="glass-card p-5 flex flex-col gap-5">
          <div className="flex items-center gap-5">
            <div className="relative group cursor-pointer" onClick={handleAvatarUpload}>
              <Avatar user={user} size={64} className="!rounded-2xl" />
              <div className="absolute inset-0 rounded-2xl bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <FiCamera className="text-white text-lg" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                className="text-neon-cyan text-[0.8rem] font-semibold text-left hover:underline cursor-pointer bg-transparent"
                onClick={handleAvatarUpload}
              >
                Upload Photo
              </button>
              {user?.photo && (
                <button
                  className="text-neon-red text-[0.75rem] text-left hover:underline cursor-pointer bg-transparent"
                  onClick={handleRemoveAvatar}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
          <div>
            <label className="block text-text-secondary text-[0.78rem] uppercase tracking-[0.5px] mb-2">
              Display Name
            </label>
            <div className="flex gap-2.5 max-[480px]:flex-col">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="glass-input flex-1 py-[11px] px-4 text-[0.9rem]"
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
                data-lpignore="true"
                data-form-type="other"
              />
              <button
                className="gradient-btn py-[11px] px-6 rounded-xl text-black font-semibold text-[0.85rem]"
                onClick={handleUpdateName}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'preferences' && (
        <div className="flex flex-col gap-5">
          <div>
            <h4 className="flex items-center gap-2 text-text-secondary text-[0.78rem] uppercase tracking-[0.5px] mb-2.5">
              <FiDollarSign className="text-[0.95rem]" /> Currency
            </h4>
            <div className="glass-card p-5">
              <div className="flex flex-wrap gap-2">
                {currencies.map((c) => (
                  <button
                    key={c}
                    className={`py-2.5 px-5 bg-white-3 border-2 border-white-6 rounded-[10px] text-text-link font-semibold text-[0.82rem] transition-all duration-200 hover:bg-white-6 ${
                      settings.currency === c
                        ? '!border-neon-cyan !text-neon-cyan bg-neon-cyan/[0.08]'
                        : ''
                    }`}
                    onClick={async () => {
                      await updateSettings({ currency: c });
                      showMsg(`Currency set to ${c}`);
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h4 className="flex items-center gap-2 text-text-secondary text-[0.78rem] uppercase tracking-[0.5px] mb-2.5">
              <FiVolume2 className="text-[0.95rem]" /> Sound Effects
            </h4>
            <div className="glass-card p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="block text-text-primary text-[0.9rem] font-semibold mb-1">Transaction sounds</span>
                  <span className="block text-text-muted text-[0.78rem]">
                    Subtle chime on income, soft tick on expense.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const next = !settings.soundsEnabled;
                    await updateSettings({ soundsEnabled: next });
                    showMsg(next ? 'Sound effects enabled' : 'Sound effects disabled');
                  }}
                  className={`relative w-12 h-7 rounded-full transition-colors duration-200 shrink-0 ${
                    settings.soundsEnabled ? 'bg-neon-cyan/40' : 'bg-white-8'
                  }`}
                  aria-label="Toggle sound effects"
                >
                  <span
                    className={`absolute top-0.5 w-6 h-6 rounded-full transition-all duration-200 ${
                      settings.soundsEnabled
                        ? 'left-[22px] bg-neon-cyan shadow-[0_0_10px_rgba(0,240,255,0.5)]'
                        : 'left-0.5 bg-text-muted'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'categories' && <CategoryManager showMsg={showMsg} />}

      {activeTab === 'security' && (
        <div className="glass-card p-5">
          <button
            className="flex items-center gap-2.5 py-3 px-5 bg-white-4 border border-white-8 rounded-xl text-text-hover text-[0.85rem] transition-all duration-200 w-full hover:bg-white-6 hover:border-neon-cyan/[0.15] hover:text-text-primary"
            onClick={() => setShowPinModal(true)}
          >
            <FiLock />
            Change PIN
          </button>
        </div>
      )}

      {activeTab === 'data' && (
        <div className="flex flex-col gap-5">
          <div className="glass-card p-5">
            <div className="text-text-dim text-[0.82rem] mb-3.5">
              <span>{transactions.length} transactions stored locally</span>
            </div>
            <div className="flex gap-2.5 max-[480px]:flex-col">
              <button
                className="flex items-center gap-2.5 py-3 px-5 bg-white-4 border border-white-8 rounded-xl text-text-hover text-[0.85rem] transition-all duration-200 w-full hover:bg-white-6 hover:border-neon-cyan/[0.15] hover:text-text-primary"
                onClick={handleExport}
              >
                <FiDownload />
                Export Backup
              </button>
              <button
                className="flex items-center gap-2.5 py-3 px-5 bg-white-4 border border-white-8 rounded-xl text-text-hover text-[0.85rem] transition-all duration-200 w-full hover:bg-white-6 hover:border-neon-cyan/[0.15] hover:text-text-primary"
                onClick={handleImport}
              >
                <FiUpload />
                Import Backup
              </button>
            </div>
          </div>

          <div>
            <h4 className="flex items-center gap-2 text-[0.78rem] uppercase tracking-[0.5px] mb-2.5 !text-neon-red">
              <FiTrash2 className="text-[0.95rem]" /> Danger Zone
            </h4>
            <div className="glass-card p-5 settings-danger">
              <p className="text-text-link text-[0.85rem] mb-4">
                Permanently delete your account and all data. This cannot be undone.
              </p>
              <button
                className="flex items-center justify-center gap-2.5 py-3 px-5 bg-neon-red/[0.12] border border-neon-red/25 rounded-xl text-neon-red font-semibold text-[0.85rem] transition-all duration-200 hover:bg-neon-red/20"
                onClick={() => setShowDeleteModal(true)}
              >
                <FiTrash2 />
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal isOpen={showPinModal} onClose={() => { setShowPinModal(false); setOldPin(''); setNewPin(''); }} title="Change PIN">
        <div className="flex flex-col gap-6">
          <div>
            <label className="block text-text-secondary text-[0.82rem] text-center mb-3">
              Current PIN
            </label>
            <PinInput length={4} onChange={setOldPin} value={oldPin} />
          </div>
          <div>
            <label className="block text-text-secondary text-[0.82rem] text-center mb-3">
              New PIN
            </label>
            <PinInput length={4} onChange={setNewPin} value={newPin} />
          </div>
          <button className="gradient-btn w-full py-[13px] rounded-xl text-black font-bold transition-all duration-200" onClick={handleChangePin}>
            Update PIN
          </button>
        </div>
      </Modal>

      <Modal isOpen={showDeleteModal} onClose={() => { setShowDeleteModal(false); setDeletePin(''); }} title="Delete Account">
        <div>
          <p className="text-neon-red text-center mb-5">
            Enter your PIN to confirm account deletion.
          </p>
          <PinInput length={4} onChange={setDeletePin} value={deletePin} />
          <button
            className="flex items-center justify-center gap-2.5 py-3 px-5 bg-neon-red/[0.12] border border-neon-red/25 rounded-xl text-neon-red font-semibold text-[0.85rem] transition-all duration-200 hover:bg-neon-red/20 w-full mt-5"
            onClick={handleDelete}
          >
            <FiTrash2 />
            Confirm Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
