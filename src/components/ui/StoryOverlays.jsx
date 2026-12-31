import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';

export function StoryOverlays({
  entered,
  activeScene,
  lakeSecondQuote,
  proposalReady,
  proposalAccepted,
  proposalReplyLabel,
  onEnterWorld,
  onAcceptProposal,
  onJumpToScene,
}) {
  const id = activeScene?.id || 'welcome';
  const [countdownStep, setCountdownStep] = useState(null);

  // Brief thrilling Midnight New Year Countdown when entering Scene 6
  useEffect(() => {
    if (id !== 'newyear') {
      setCountdownStep(null);
      return;
    }
    setCountdownStep('3');
    const t1 = setTimeout(() => setCountdownStep('2'), 850);
    const t2 = setTimeout(() => setCountdownStep('1'), 1700);
    const t3 = setTimeout(() => setCountdownStep('00:00 · 2027!'), 2550);
    const t4 = setTimeout(() => setCountdownStep(null), 4600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [id]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:py-8">
      {/* Scene 1: Magical Welcome Overlay */}
      <AnimatePresence>
        {!entered && (
          <motion.div
            key="welcome-gate"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24, transition: { duration: 0.7 } }}
            className="pointer-events-auto m-auto flex max-h-full w-full max-w-2xl flex-col items-center overflow-y-auto px-2 py-4 text-center"
          >
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-black/35 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-amber-100/85 backdrop-blur-md sm:mb-5 sm:px-4 sm:py-1.5 sm:text-xs sm:tracking-[0.26em]">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              New Year 2027 · A World For Two
            </div>

            <h1 className="glow-text-rose font-romantic text-3xl font-semibold tracking-wide text-white sm:text-6xl md:text-7xl">
              Hey Kirti ❤️
            </h1>

            <p className="glow-text-gold mt-3 max-w-xl font-romantic text-lg italic leading-relaxed text-rose-50/95 sm:mt-5 sm:text-2xl md:text-3xl">
              Someone has created a little magical world just for you...
            </p>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              onClick={onEnterWorld}
              className="btn-romantic-glow mt-6 inline-flex items-center gap-2.5 rounded-full border border-rose-200/45 bg-gradient-to-r from-rose-500/85 via-pink-500/80 to-amber-400/80 px-6 py-3 font-display text-xs font-semibold tracking-[0.18em] text-white transition sm:mt-10 sm:px-9 sm:py-4 sm:text-sm sm:tracking-[0.2em]"
            >
              ENTER OUR WORLD
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Midnight New Year Countdown Flash (Top Center) */}
      <AnimatePresence mode="wait">
        {entered && id === 'newyear' && countdownStep && (
          <motion.div
            key={countdownStep}
            initial={{ scale: 0.72, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.25, opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto mt-12 text-center sm:mt-14"
          >
            <span className="glow-text-gold font-display text-2xl font-bold tracking-[0.18em] text-amber-200 drop-shadow-[0_4px_20px_rgba(255,180,80,0.6)] sm:text-5xl sm:tracking-[0.22em]">
              {countdownStep}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pure Cinema Subtitles & Responsive Proposal Card */}
      {entered && (
        <div className="pointer-events-none flex flex-1 flex-col justify-end pb-1 sm:pb-4">
          <AnimatePresence mode="wait">
            {id === 'welcome' && (
              <motion.p
                key="cap-welcome"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="glow-text-gold mx-auto max-w-2xl px-2 text-center font-romantic text-base italic leading-snug text-amber-50/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-2xl md:text-3xl"
              >
                Follow the starlight path into our New Year story...
              </motion.p>
            )}

            {id === 'journey' && (
              <motion.p
                key="cap-journey"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mx-auto max-w-2xl px-2 text-center font-romantic text-base italic leading-snug text-rose-50/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-2xl md:text-3xl"
              >
                Side by side through every season, every bloom, every smile.
              </motion.p>
            )}

            {id === 'lake' && (
              <motion.p
                key="cap-lake"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mx-auto max-w-2xl px-2 text-center font-romantic text-base italic leading-snug text-amber-50/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-2xl md:text-3xl"
              >
                {!lakeSecondQuote
                  ? '“Every step beside you turns ordinary time into magic...”'
                  : '“With you, even silence feels like my favorite song.”'}
              </motion.p>
            )}

            {id === 'dinner' && (
              <motion.p
                key="cap-dinner"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mx-auto max-w-2xl px-2 text-center font-romantic text-base italic leading-snug text-amber-50/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-2xl md:text-3xl"
              >
                Across a glowing table, watching your smile outshine the city lights.
              </motion.p>
            )}

            {id === 'proposal' && (
              <motion.div
                key="cap-proposal"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="pointer-events-auto mx-auto w-full max-w-md px-0.5 sm:max-w-2xl sm:px-1"
              >
                {!proposalAccepted ? (
                  proposalReady ? (
                    <div className="glass-panel rounded-2xl border-rose-200/25 px-3.5 py-3 text-center sm:rounded-3xl sm:px-8 sm:py-6">
                      <div className="space-y-0.5 font-romantic text-sm italic leading-snug text-white sm:space-y-1.5 sm:text-2xl">
                        <p>Kirti, you make every moment of my life beautiful.</p>
                        <p>Will you make every New Year of my life special?</p>
                        <p className="font-semibold text-amber-200">
                          Will you stay with me, today, tomorrow and forever?
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:mt-5 sm:gap-4">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onAcceptProposal('YES ❤️')}
                          className="btn-romantic-glow rounded-full border border-rose-200/50 bg-gradient-to-r from-rose-500 to-pink-500 px-5 py-2 font-display text-[11px] font-semibold tracking-[0.16em] text-white sm:px-8 sm:py-2.5 sm:text-sm sm:tracking-[0.18em]"
                        >
                          YES ❤️
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onAcceptProposal('Of Course, Ashis! ❤️')}
                          className="btn-romantic-glow rounded-full border border-amber-200/50 bg-gradient-to-r from-amber-500/90 to-rose-500/90 px-5 py-2 font-display text-[11px] font-semibold tracking-[0.1em] text-white sm:px-8 sm:py-2.5 sm:text-sm sm:tracking-[0.12em]"
                        >
                          Of Course, Ashis! ❤️
                        </motion.button>
                      </div>
                    </div>
                  ) : (
                    <p className="mx-auto max-w-xl px-2 text-center font-romantic text-base italic leading-snug text-rose-100 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-2xl">
                      Ashis is walking toward you beneath the fairy lights...
                    </p>
                  )
                ) : (
                  <motion.div
                    initial={{ scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="mx-auto max-w-lg text-center"
                  >
                    <p className="glow-text-rose font-romantic text-xl font-semibold text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)] sm:text-3xl">
                      She said “{proposalReplyLabel}”
                    </p>
                    <button
                      onClick={() => onJumpToScene(5)}
                      className="mt-2 inline-flex items-center gap-2 rounded-full border border-amber-200/40 bg-black/45 px-5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-100 backdrop-blur-md transition hover:bg-amber-400/30 sm:text-xs"
                    >
                      Continue to New Year 2027
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                )}
              </motion.div>
            )}

            {id === 'newyear' && (
              <motion.p
                key="cap-newyear"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="glow-text-gold mx-auto max-w-2xl px-2 text-center font-romantic text-base italic leading-snug text-amber-100 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-2xl md:text-3xl"
              >
                Ashis ❤️ Kirti · 365 New Days, 365 New Reasons to Love You.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
