import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiLock } from 'react-icons/fi';
import PinInput from '../UI/PinInput';
import Avatar from '../UI/Avatar';
import { useAuth } from '../../context/AuthContext';

export default function LockScreen() {
  const { user, unlock, logout } = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handlePinChange = async (value) => {
    setPin(value);
    if (value.length === 4) {
      setError('');
      setChecking(true);
      try {
        const result = await unlock(value);
        if (!result.success) {
          setError(result.error);
          setPin('');
        }
      } finally {
        setChecking(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-base relative overflow-hidden p-5">
      <div className="absolute inset-0 pointer-events-none">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-grid" />
      </div>

      <motion.div
        className="auth-container relative z-10 w-full max-w-[380px] rounded-[28px] px-8 py-10"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex flex-col items-center mb-8">
          <Avatar user={user} size={72} className="!rounded-2xl mb-4" />
          <h2 className="text-text-primary text-[1.1rem] font-semibold">{user?.name}</h2>
          <p className="text-text-muted text-[0.78rem] mt-1">Session locked due to inactivity</p>
        </div>

        <div className="mb-6">
          <label className="flex items-center gap-2 text-text-secondary text-[0.85rem] mb-3.5 justify-center">
            <FiLock /> Enter PIN to unlock
          </label>
          <PinInput length={4} onChange={handlePinChange} value={pin} />
        </div>

        {checking && (
          <div className="flex justify-center mb-4">
            <motion.div
              className="w-6 h-6 rounded-full border-[2.5px] border-neon-cyan/20 border-t-neon-cyan"
              animate={{ rotate: 360 }}
              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
            />
          </div>
        )}

        {error && (
          <motion.div
            className="bg-neon-red/10 border border-neon-red/20 text-neon-red py-2.5 px-4 rounded-[10px] text-[0.85rem] text-center mb-4"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {error}
          </motion.div>
        )}

        <button
          onClick={logout}
          className="w-full text-center text-text-dim text-[0.82rem] mt-2 bg-transparent hover:text-neon-red transition-colors duration-200"
        >
          Switch Account
        </button>
      </motion.div>
    </div>
  );
}
