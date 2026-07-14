import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { storage } from '../utils/storage';
import { hashPin } from '../utils/helpers';
import { v4 as uuidv4 } from 'uuid';

const AuthContext = createContext(null);
const LOCK_TIMEOUT = 5 * 60 * 1000; // 5 minutes inactivity → lock
const SESSION_TIMEOUT = 60 * 60 * 1000; // 1 hour since last activity → require login
const EXPIRY_KEY = 'vaultx_session_expiry';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const timerRef = useRef(null);

  const bumpExpiry = useCallback(() => {
    localStorage.setItem(EXPIRY_KEY, String(Date.now() + SESSION_TIMEOUT));
  }, []);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setLocked(true);
    }, LOCK_TIMEOUT);
    bumpExpiry();
  }, [bumpExpiry]);

  useEffect(() => {
    const expiry = parseInt(localStorage.getItem(EXPIRY_KEY) || '0', 10);
    if (expiry && Date.now() < expiry) {
      storage.getCurrentUser().then((saved) => {
        if (saved) setUser(saved);
        setLoading(false);
      });
    } else {
      localStorage.removeItem(EXPIRY_KEY);
      storage.clearCurrentUser().then(() => setLoading(false));
    }
  }, []);

  useEffect(() => {
    if (!user || locked) return;
    const events = ['mousemove', 'keydown', 'touchstart', 'scroll', 'click'];
    const handler = () => resetTimer();
    events.forEach((e) => window.addEventListener(e, handler));
    resetTimer();
    return () => {
      events.forEach((e) => window.removeEventListener(e, handler));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [user, locked, resetTimer]);

  const unlock = async (pin) => {
    const users = await storage.getUsers();
    const found = users.find((u) => u.id === user.id && u.pinHash === hashPin(pin));
    if (!found) {
      return { success: false, error: 'Invalid PIN' };
    }
    setLocked(false);
    resetTimer();
    return { success: true };
  };

  const register = async (name, pin) => {
    const users = await storage.getUsers();
    if (users.find((u) => u.name.toLowerCase() === name.toLowerCase())) {
      return { success: false, error: 'Username already exists' };
    }
    if (pin.length !== 4) {
      return { success: false, error: 'PIN must be exactly 4 digits' };
    }
    if (users.find((u) => u.pinHash === hashPin(pin))) {
      return { success: false, error: 'This PIN is already taken' };
    }
    const newUser = {
      id: uuidv4(),
      name,
      pinHash: hashPin(pin),
      createdAt: new Date().toISOString(),
      avatar: name.charAt(0).toUpperCase(),
    };
    await storage.saveUser(newUser);
    await storage.saveSettings(newUser.id, { userId: newUser.id, currency: 'USD', name, soundsEnabled: true });
    const sessionUser = { id: newUser.id, name: newUser.name, avatar: newUser.avatar, photo: null };
    await storage.setCurrentUser(sessionUser);
    bumpExpiry();
    setUser(sessionUser);
    return { success: true };
  };

  const login = async (pin) => {
    const users = await storage.getUsers();
    const found = users.find((u) => u.pinHash === hashPin(pin));
    if (!found) {
      return { success: false, error: 'Invalid PIN' };
    }
    const sessionUser = { id: found.id, name: found.name, avatar: found.avatar, photo: found.photo || null };
    await storage.setCurrentUser(sessionUser);
    bumpExpiry();
    setUser(sessionUser);
    return { success: true };
  };

  const logout = async () => {
    await storage.clearCurrentUser();
    localStorage.removeItem(EXPIRY_KEY);
    setUser(null);
  };

  const updateProfile = async (name) => {
    if (!user) return;
    const users = await storage.getUsers();
    const found = users.find((u) => u.id === user.id);
    if (found) {
      found.name = name;
      found.avatar = name.charAt(0).toUpperCase();
      await storage.saveUser(found);
      const updated = { ...user, name, avatar: name.charAt(0).toUpperCase() };
      await storage.setCurrentUser(updated);
      setUser(updated);
    }
  };

  const updateAvatar = async (photoBase64) => {
    if (!user) return;
    const users = await storage.getUsers();
    const found = users.find((u) => u.id === user.id);
    if (found) {
      found.photo = photoBase64;
      await storage.saveUser(found);
      const updated = { ...user, photo: photoBase64 };
      await storage.setCurrentUser(updated);
      setUser(updated);
    }
  };

  const changePin = async (oldPin, newPin) => {
    const users = await storage.getUsers();
    const found = users.find((u) => u.id === user.id);
    if (!found || found.pinHash !== hashPin(oldPin)) {
      return { success: false, error: 'Current PIN is incorrect' };
    }
    if (newPin.length !== 4) {
      return { success: false, error: 'PIN must be exactly 4 digits' };
    }
    found.pinHash = hashPin(newPin);
    await storage.saveUser(found);
    return { success: true };
  };

  const deleteAccount = async (pin) => {
    const users = await storage.getUsers();
    const found = users.find((u) => u.id === user.id);
    if (!found || found.pinHash !== hashPin(pin)) {
      return { success: false, error: 'Incorrect PIN' };
    }
    await storage.deleteUser(user.id);
    await storage.clearCurrentUser();
    setUser(null);
    return { success: true };
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, locked, register, login, logout, unlock, updateProfile, updateAvatar, changePin, deleteAccount }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
