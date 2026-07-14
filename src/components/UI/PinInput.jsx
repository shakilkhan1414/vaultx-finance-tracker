import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';

export default function PinInput({ length = 4, onChange, value = '' }) {
  const [pins, setPins] = useState(Array(length).fill(''));
  const inputRefs = useRef([]);

  useEffect(() => {
    if (value === '') {
      setPins(Array(length).fill(''));
      inputRefs.current[0]?.focus();
    }
  }, [value, length]);

  const handleChange = (index, val) => {
    if (!/^\d*$/.test(val)) return;
    const newPins = [...pins];
    newPins[index] = val.slice(-1);
    setPins(newPins);
    const combined = newPins.join('');
    onChange(combined);
    if (val && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !pins[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    const newPins = Array(length).fill('');
    pasted.split('').forEach((ch, i) => { newPins[i] = ch; });
    setPins(newPins);
    onChange(newPins.join(''));
    const nextIdx = Math.min(pasted.length, length - 1);
    inputRefs.current[nextIdx]?.focus();
  };

  return (
    <div className="flex gap-3 justify-center max-[480px]:gap-2">
      {pins.map((pin, idx) => (
        <motion.input
          key={idx}
          ref={(el) => (inputRefs.current[idx] = el)}
          type="password"
          inputMode="numeric"
          maxLength={1}
          value={pin}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={idx === 0 ? handlePaste : undefined}
          className="pin-input-box w-[52px] h-[60px] text-center text-[1.5rem] font-bold rounded-[14px] text-neon-cyan outline-none max-[480px]:w-11 max-[480px]:h-[52px] max-[480px]:text-[1.2rem]"
          whileFocus={{ scale: 1.1, borderColor: '#00f0ff' }}
          transition={{ type: 'spring', stiffness: 300 }}
        />
      ))}
    </div>
  );
}
