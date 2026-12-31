import React, { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart } from 'lucide-react';

export function LoadingScreen({ onReady }) {
  const { progress, active } = useProgress();
  const [displayProgress, setDisplayProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setDisplayProgress((prev) => {
        const target = active ? Math.max(prev, Math.round(progress)) : 100;
        const next = Math.min(100, prev + Math.max(2, Math.ceil((target - prev) * 0.25)));
        if (next >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            setDone(true);
            if (onReady) onReady();
          }, 380);
        }
        return next;
      });
    }, 55);

    return () => clearInterval(timer);
  }, [active, progress, onReady]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: 'easeInOut' } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040611] px-6 text-center"
        >
          <motion.div
            animate={{ scale: [1, 1.12, 1], opacity: [0.85, 1, 0.85] }}
            transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
            className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-rose-300/30 bg-rose-500/10 shadow-[0_0_40px_rgba(244,114,182,0.3)]"
          >
            <Heart className="h-7 w-7 fill-rose-400 text-rose-300" />
          </motion.div>

          <h1 className="font-display text-xl tracking-[0.22em] text-champagne sm:text-2xl">
            ASHIS ❤️ KIRTI · 2027
          </h1>
          <p className="mt-2 font-romantic text-lg italic text-rose-100/75">
            Weaving starlight, memories, and New Year magic...
          </p>

          <div className="mt-8 w-64 overflow-hidden rounded-full bg-white/10 p-[2px]">
            <div
              className="h-1.5 rounded-full bg-gradient-to-r from-rose-400 via-amber-200 to-rose-300 transition-all duration-150"
              style={{ width: `${displayProgress}%` }}
            />
          </div>
          <span className="mt-3 font-sans text-xs tracking-[0.25em] text-amber-100/70">
            {displayProgress}%
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
