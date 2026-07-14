import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUser, FiLock, FiArrowRight, FiShield } from 'react-icons/fi';
import PinInput from '../UI/PinInput';
import { useAuth } from '../../context/AuthContext';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useAuth();

  const attemptLogin = async (pinValue) => {
    setError('');
    setSubmitting(true);
    try {
      const result = await login(pinValue);
      if (!result.success) {
        setError(result.error);
        setPin('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePinChange = (value) => {
    setPin(value);
    if (mode === 'login' && value.length === 4) {
      attemptLogin(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your name');
        return;
      }
      if (pin.length !== 4) {
        setError('PIN must be 4 digits');
        return;
      }
      setSubmitting(true);
      try {
        const result = await register(name.trim(), pin);
        if (!result.success) {
          setError(result.error);
        } else {
          setSuccess('Account created! Logging in...');
        }
      } finally {
        setSubmitting(false);
      }
    }
  };

  const toggleMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setError('');
    setSuccess('');
    setPin('');
    setName('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-base relative overflow-hidden p-5">
      <div className="absolute inset-0 pointer-events-none">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
        <div className="auth-grid" />
      </div>

      <motion.div
        className="auth-container relative z-10 w-full max-w-[440px] rounded-[28px] px-8 py-10 max-[480px]:px-5 max-[480px]:py-7.5 max-[480px]:rounded-[20px]"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <motion.div
          className="text-center mb-9"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
        >
          <div className="auth-logo-icon w-16 h-16 mx-auto mb-4 rounded-[20px] flex items-center justify-center text-[1.8rem] text-neon-cyan">
            <FiShield />
          </div>
          <h1 className="gradient-text text-[2rem] max-[480px]:text-[1.6rem] font-extrabold tracking-[2px] m-0">VaultX</h1>
          <p className="text-text-dim text-[0.85rem] mt-1.5 tracking-[1px] uppercase">Personal Finance Tracker</p>
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.form
            key={mode}
            onSubmit={handleSubmit}
            initial={{ opacity: 0, x: mode === 'login' ? -30 : 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: mode === 'login' ? 30 : -30 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-center text-text-primary text-[1.25rem] font-semibold mb-7">
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h2>

            {mode === 'register' && (
              <div className="relative mb-6">
                <FiUser className="auth-input-icon absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-[1.1rem] transition-colors duration-300" />
                <input
                  type="text"
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="auth-input w-full py-3.5 pr-4 pl-[46px] rounded-[14px] text-text-primary text-base outline-none box-border"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  data-lpignore="true"
                  data-form-type="other"
                />
              </div>
            )}

            <div className="mb-6">
              <label className="flex items-center gap-2 text-text-secondary text-[0.85rem] mb-3.5 justify-center">
                <FiLock /> {mode === 'login' ? 'Enter your PIN' : 'Set a 4-digit PIN'}
              </label>
              <PinInput length={4} onChange={handlePinChange} value={pin} />
            </div>

            {error && (
              <motion.div
                className="bg-neon-red/10 border border-neon-red/20 text-neon-red py-2.5 px-4 rounded-[10px] text-[0.85rem] text-center mb-4"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {error}
              </motion.div>
            )}

            {success && (
              <motion.div
                className="bg-neon-green/[0.08] border border-neon-green/20 text-neon-green py-2.5 px-4 rounded-[10px] text-[0.85rem] text-center mb-4"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {success}
              </motion.div>
            )}

            {mode === 'login' && submitting && (
              <div className="flex justify-center mb-4">
                <motion.div
                  className="w-6 h-6 rounded-full border-[2.5px] border-neon-cyan/20 border-t-neon-cyan"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                />
              </div>
            )}

            {mode === 'register' && (
              <motion.button
                type="submit"
                disabled={submitting}
                className="auth-submit gradient-btn w-full py-[15px] rounded-[14px] text-black text-base font-bold flex items-center justify-center gap-2.5 transition-all duration-300 tracking-[0.5px] disabled:opacity-60"
                whileHover={submitting ? {} : { scale: 1.02 }}
                whileTap={submitting ? {} : { scale: 0.98 }}
              >
                {submitting ? (
                  <motion.div
                    className="w-5 h-5 rounded-full border-2 border-black/30 border-t-black"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                  />
                ) : (
                  <>
                    Create Vault
                    <FiArrowRight />
                  </>
                )}
              </motion.button>
            )}

            <p className="text-center text-text-dim text-[0.85rem] mt-5">
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
              <button
                type="button"
                onClick={toggleMode}
                className="bg-transparent border-none text-neon-cyan font-semibold ml-1.5 text-[0.85rem] cursor-pointer transition-colors duration-200 hover:text-neon-purple"
              >
                {mode === 'login' ? 'Register' : 'Login'}
              </button>
            </p>
          </motion.form>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
