import React from 'react';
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

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-4 py-8 sm:px-8">
      {/* Scene 1: Magical Welcome Overlay */}
      <AnimatePresence>
        {!entered && (
          <motion.div
            key="welcome-gate"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24, transition: { duration: 0.7 } }}
            className="pointer-events-auto m-auto flex max-w-2xl flex-col items-center text-center"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-black/35 px-4 py-1.5 text-xs uppercase tracking-[0.28em] text-amber-100/80 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              New Year 2027 · A World For Two
            </div>

            <h1 className="glow-text-rose font-romantic text-5xl font-semibold tracking-wide text-white sm:text-7xl">
              Hey Kirti ❤️
            </h1>

            <p className="glow-text-gold mt-5 max-w-xl font-romantic text-2xl italic leading-relaxed text-rose-50/90 sm:text-3xl">
              Someone has created a little magical world just for you...
            </p>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              onClick={onEnterWorld}
              className="btn-romantic-glow mt-10 inline-flex items-center gap-3 rounded-full border border-rose-200/45 bg-gradient-to-r from-rose-500/85 via-pink-500/80 to-amber-400/80 px-9 py-4 font-display text-sm font-semibold tracking-[0.2em] text-white transition"
            >
              ENTER OUR WORLD
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pure Cinema Subtitles (no boxed website bars) */}
      {entered && (
        <div className="pointer-events-none flex flex-1 flex-col justify-end pb-3 sm:pb-5">
          <AnimatePresence mode="wait">
            {id === 'welcome' && (
              <motion.p
                key="cap-welcome"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="glow-text-gold mx-auto max-w-2xl text-center font-romantic text-2xl italic text-amber-50/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-3xl"
              >
                Follow the starlight path into our story...
              </motion.p>
            )}

            {id === 'journey' && (
              <motion.p
                key="cap-journey"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mx-auto max-w-2xl text-center font-romantic text-2xl italic text-rose-50/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-3xl"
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
                className="mx-auto max-w-2xl text-center font-romantic text-2xl italic text-amber-50/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-3xl"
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
                className="mx-auto max-w-2xl text-center font-romantic text-2xl italic text-amber-50/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-3xl"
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
                className="pointer-events-auto mx-auto w-full max-w-2xl"
              >
                {!proposalAccepted ? (
                  proposalReady ? (
                    <div className="glass-panel rounded-3xl border-rose-200/25 px-6 py-5 text-center sm:px-8 sm:py-6">
                      <div className="space-y-1.5 font-romantic text-xl italic leading-snug text-white sm:text-2xl">
                        <p>Kirti, you make every moment of my life beautiful.</p>
                        <p>Will you make every New Year of my life special?</p>
                        <p className="font-semibold text-amber-200">
                          Will you stay with me, today, tomorrow and forever?
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onAcceptProposal('YES ❤️')}
                          className="btn-romantic-glow rounded-full border border-rose-200/50 bg-gradient-to-r from-rose-500 to-pink-500 px-8 py-2.5 font-display text-sm font-semibold tracking-[0.18em] text-white"
                        >
                          YES ❤️
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onAcceptProposal('Of Course, Ashis! ❤️')}
                          className="btn-romantic-glow rounded-full border border-amber-200/50 bg-gradient-to-r from-amber-500/90 to-rose-500/90 px-8 py-2.5 font-display text-sm font-semibold tracking-[0.14em] text-white"
                        >
                          Of Course, Ashis! ❤️
                        </motion.button>
                      </div>
                    </div>
                  ) : (
                    <p className="mx-auto max-w-xl text-center font-romantic text-2xl italic text-rose-100 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
                      Ashis is walking toward you beneath the fairy lights...
                    </p>
                  )
                ) : (
                  <motion.div
                    initial={{ scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="mx-auto max-w-lg text-center"
                  >
                    <p className="glow-text-rose font-romantic text-3xl font-semibold text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)]">
                      She said “{proposalReplyLabel}”
                    </p>
                    <button
                      onClick={() => onJumpToScene(5)}
                      className="mt-2 inline-flex items-center gap-2 rounded-full border border-amber-200/40 bg-black/45 px-5 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-100 backdrop-blur-md transition hover:bg-amber-400/30"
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
                className="glow-text-gold mx-auto max-w-2xl text-center font-romantic text-2xl italic text-amber-100 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-3xl"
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
