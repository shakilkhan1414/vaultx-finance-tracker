import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiRefreshCw } from 'react-icons/fi';

const THRESHOLD = 70;
const MAX_PULL = 120;

export default function PullToRefresh({ onRefresh, children }) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const pulling = useRef(false);

  useEffect(() => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    if (!isMobile) return;

    const onTouchStart = (e) => {
      if (window.scrollY > 5) return;
      startY.current = e.touches[0].clientY;
      pulling.current = true;
    };

    const onTouchMove = (e) => {
      if (!pulling.current || refreshing) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 0 && window.scrollY <= 0) {
        const eased = Math.min(MAX_PULL, dy * 0.5);
        setPull(eased);
      }
    };

    const onTouchEnd = async () => {
      if (!pulling.current) return;
      pulling.current = false;
      if (pull >= THRESHOLD && !refreshing) {
        setRefreshing(true);
        setPull(THRESHOLD);
        try {
          await onRefresh();
        } finally {
          setTimeout(() => {
            setRefreshing(false);
            setPull(0);
          }, 400);
        }
      } else {
        setPull(0);
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [pull, refreshing, onRefresh]);

  const triggered = pull >= THRESHOLD;
  const opacity = Math.min(1, pull / THRESHOLD);

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 flex items-center justify-center pointer-events-none z-[200] max-md:flex hidden"
        style={{
          height: pull,
          opacity,
        }}
      >
        <motion.div
          className={`w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md ${triggered || refreshing ? 'bg-neon-cyan/20 text-neon-cyan' : 'bg-white-5 text-text-muted'}`}
          animate={refreshing ? { rotate: 360 } : { rotate: pull * 3 }}
          transition={refreshing ? { repeat: Infinity, duration: 0.8, ease: 'linear' } : { duration: 0 }}
        >
          <FiRefreshCw className="text-[1.05rem]" />
        </motion.div>
      </div>
      <motion.div
        animate={{ y: pull * 0.6 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
      >
        {children}
      </motion.div>
    </>
  );
}
