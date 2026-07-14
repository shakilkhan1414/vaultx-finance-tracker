import { motion } from 'framer-motion';

export default function Loader({ fullScreen = false, size = 'md', text = '' }) {
  const sizes = {
    sm: { ring: 28, dot: 5, border: 2.5 },
    md: { ring: 48, dot: 7, border: 3 },
    lg: { ring: 64, dot: 9, border: 3.5 },
  };
  const s = sizes[size];

  const spinner = (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: s.ring, height: s.ring }}>
        {/* Outer ring */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            border: `${s.border}px solid rgba(0, 240, 255, 0.08)`,
            borderTopColor: '#00f0ff',
            borderRightColor: 'rgba(168, 85, 247, 0.5)',
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
        {/* Inner ring */}
        <motion.div
          className="absolute rounded-full"
          style={{
            inset: s.border + 4,
            border: `${s.border - 1}px solid rgba(168, 85, 247, 0.06)`,
            borderBottomColor: '#a855f7',
            borderLeftColor: 'rgba(0, 240, 255, 0.4)',
          }}
          animate={{ rotate: -360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
        />
        {/* Center dot */}
        <motion.div
          className="absolute rounded-full bg-neon-cyan"
          style={{
            width: s.dot,
            height: s.dot,
            top: '50%',
            left: '50%',
            marginTop: -s.dot / 2,
            marginLeft: -s.dot / 2,
            boxShadow: '0 0 12px rgba(0, 240, 255, 0.6)',
          }}
          animate={{ scale: [1, 1.4, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
      {text && (
        <motion.p
          className="text-[0.82rem] text-text-muted tracking-[1.5px] uppercase font-medium"
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          {text}
        </motion.p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[9999] bg-dark-base flex items-center justify-center">
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute w-[300px] h-[300px] rounded-full opacity-20 blur-[80px] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ background: 'radial-gradient(circle, #00f0ff, transparent)' }}
          />
        </div>
        <div className="relative z-10">{spinner}</div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-16">{spinner}</div>
  );
}
