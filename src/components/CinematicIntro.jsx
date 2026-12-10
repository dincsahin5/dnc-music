import React, { useEffect, useState } from 'react';
import { Disc, Sparkles } from 'lucide-react';

export default function CinematicIntro({ onComplete, welcomeName = null }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), 1150);
    const doneTimer = setTimeout(() => {
      if (onComplete) onComplete();
    }, 1520);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => {
      if (onComplete) onComplete();
    }, 240);
  };

  return (
    <div
      onClick={handleSkip}
      style={{
        paddingTop: 'var(--safe-top)',
        paddingBottom: 'var(--safe-bottom)',
      }}
      className={`fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#090f1e] overflow-hidden cursor-pointer transition-opacity duration-350 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Zero-blur Radial Spotlights (120fps on mobile) */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[34rem] h-[34rem] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.2) 0%, rgba(45,212,191,0.14) 38%, transparent 72%)',
          }}
        />
      </div>

      {/* Center Emblem & Soundwave Rings */}
      <div className="relative flex flex-col items-center text-center px-6 z-10">
        <div className="relative mb-7 flex items-center justify-center">
          {/* Expanding Luminous Pulse Rings */}
          <span className="absolute w-24 h-24 rounded-full border border-amber-400/50 intro-ring-1" />
          <span className="absolute w-24 h-24 rounded-full border border-teal-400/40 intro-ring-2" />

          {/* Main Vinyl / Disc Emblem */}
          <div className="intro-disc-enter relative w-24 h-24 rounded-3xl bg-gradient-to-tr from-amber-500 via-amber-300 to-teal-300 p-[2px] shadow-[0_0_55px_rgba(251,191,36,0.45)]">
            <div className="w-full h-full rounded-[22px] bg-gradient-to-br from-[#17213a] via-[#0e162a] to-[#132535] flex items-center justify-center">
              <Disc className="w-12 h-12 text-amber-300 animate-spin-slow drop-shadow-[0_0_14px_rgba(251,191,36,0.7)]" />
            </div>
          </div>
        </div>

        {/* Kinetic Brand Title */}
        <div className="intro-title-reveal flex items-baseline justify-center gap-2.5">
          <span className="text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-white via-amber-100 to-teal-200 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(255,255,255,0.2)]">
            DNC
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-amber-300 via-amber-400 to-teal-300 bg-clip-text text-transparent uppercase">
            MUSIC
          </span>
        </div>

        {/* Subtitle / Personalized Welcome */}
        <div className="intro-sub-reveal mt-3 flex flex-col items-center gap-3">
          {welcomeName ? (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.07] border border-teal-400/30 text-sm font-bold text-teal-200 backdrop-blur-md">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Hoş geldin, {welcomeName}</span>
            </div>
          ) : (
            <p className="text-xs sm:text-sm font-bold text-slate-300/90 uppercase tracking-[0.32em]">
              Sahne &amp; Repertuvar Stüdyosu
            </p>
          )}

          {/* Animated Studio Equalizer */}
          <div className="flex items-end justify-center gap-1 h-5 mt-1">
            <span className="w-1 rounded-full bg-gradient-to-t from-amber-500 to-amber-300 eq-bar-1" />
            <span className="w-1 rounded-full bg-gradient-to-t from-amber-400 to-teal-300 eq-bar-2" />
            <span className="w-1 rounded-full bg-gradient-to-t from-teal-400 to-sky-300 eq-bar-3" />
            <span className="w-1 rounded-full bg-gradient-to-t from-sky-400 to-amber-300 eq-bar-4" />
            <span className="w-1 rounded-full bg-gradient-to-t from-amber-500 to-rose-300 eq-bar-5" />
          </div>

          {/* Sleek Progress Sweep */}
          <div className="w-44 h-1 rounded-full bg-white/10 overflow-hidden mt-2">
            <div className="h-full w-full rounded-full bg-gradient-to-r from-amber-400 via-teal-300 to-sky-400 intro-progress-bar" />
          </div>
        </div>
      </div>

      {/* Subtle Skip Hint */}
      <span className="absolute bottom-7 text-[11px] font-medium text-slate-400/70 tracking-wider">
        Geçmek için dokunun
      </span>
    </div>
  );
}
