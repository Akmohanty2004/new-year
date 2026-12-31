import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { SCENES } from '../../state/journeyStore';

/**
 * Graceful fallback experience for devices without WebGL support.
 */
export function FallbackExperience({ musicEnabled, onToggleMusic }) {
  const [step, setStep] = useState(0);
  const [accepted, setAccepted] = useState(null);

  const chapterTexts = [
    {
      heading: 'Hey Kirti ❤️',
      body: 'Someone has created a little magical world just for you... Under starlit branches and drifting fireflies.',
    },
    {
      heading: 'Our Journey',
      body: 'Walking side-by-side beneath cherry blossoms, fountains, and warm lanterns — smiling at every shared moment.',
    },
    {
      heading: 'Romantic Dream Lake',
      body: 'Every step beside you turns ordinary time into magic. With you, even silence feels like my favorite song.',
    },
    {
      heading: 'Romantic Dinner',
      body: 'By candlelight beneath a city skyline and a glowing heart, watching your smile outshine every star.',
    },
    {
      heading: 'The Proposal',
      body: 'Kirti, you make every moment of my life beautiful. Will you make every New Year of my life special? Will you stay with me, today, tomorrow and forever?',
    },
    {
      heading: 'HAPPY NEW YEAR 2027 · Ashis ❤️ Kirti',
      body: '365 New Days, 365 New Reasons to Love You.',
    },
  ];

  const current = chapterTexts[step];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#040611] via-[#170b24] to-[#08091b] px-6 py-16 text-center">
      <button
        onClick={onToggleMusic}
        className="glass-panel fixed right-5 top-5 flex items-center gap-2 rounded-full px-4 py-2 text-xs text-amber-100"
      >
        {musicEnabled ? <Volume2 className="h-4 w-4 text-amber-300" /> : <VolumeX className="h-4 w-4 text-rose-300" />}
        {musicEnabled ? 'Music ON' : 'Music OFF'}
      </button>

      <motion.div
        key={step}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel max-w-2xl rounded-3xl p-8 sm:p-10"
      >
        <div className="mx-auto mb-6 h-40 w-56 overflow-hidden rounded-2xl border border-amber-200/35 shadow-2xl">
          <img src="/images/couple-photo.jpg" alt="Ashis and Kirti" className="h-full w-full object-cover" />
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.26em] text-rose-200/80">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          {SCENES[step].title}
        </span>
        <h2 className="glow-text-rose mt-3 font-romantic text-4xl font-semibold text-white sm:text-5xl">
          {current.heading}
        </h2>
        <p className="mt-4 font-romantic text-2xl italic leading-relaxed text-rose-50/90">{current.body}</p>

        {step === 4 && !accepted && (
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => setAccepted('YES ❤️')}
              className="btn-romantic-glow rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-8 py-3 font-display text-sm font-semibold tracking-widest text-white"
            >
              YES ❤️
            </button>
            <button
              onClick={() => setAccepted('Of Course, Ashis! ❤️')}
              className="btn-romantic-glow rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-8 py-3 font-display text-sm font-semibold tracking-widest text-white"
            >
              Of Course, Ashis! ❤️
            </button>
          </div>
        )}

        {accepted && step === 4 && (
          <p className="mt-5 font-romantic text-2xl text-amber-200">
            <Heart className="mr-2 inline h-5 w-5 fill-rose-400 text-rose-400" />
            Forever begins tonight — “{accepted}”
          </p>
        )}

        <div className="mt-8 flex items-center justify-center gap-3">
          {SCENES.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setStep(idx)}
              className={`h-2.5 rounded-full transition-all ${
                idx === step ? 'w-8 bg-rose-400' : 'w-2.5 bg-white/30 hover:bg-white/60'
              }`}
              aria-label={s.title}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
