import React from 'react';

export default function AmbientBackdrop() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {/* Warm Sunset Gold Orb (Top Left) */}
      <div className="aurora-orb-1 absolute -top-28 -left-24 w-[28rem] h-[28rem] sm:w-[36rem] sm:h-[36rem] rounded-full bg-amber-400/12 blur-[110px]" />

      {/* Refreshing Turquoise / Teal Orb (Top Right) */}
      <div className="aurora-orb-2 absolute -top-20 -right-24 w-[26rem] h-[26rem] sm:w-[34rem] sm:h-[34rem] rounded-full bg-teal-400/12 blur-[115px]" />

      {/* Soft Sky Cyan & Warm Coral Glow (Bottom) */}
      <div className="aurora-orb-3 absolute -bottom-32 left-1/3 w-[24rem] h-[24rem] sm:w-[32rem] sm:h-[32rem] rounded-full bg-sky-400/10 blur-[120px]" />
      <div className="absolute bottom-0 right-10 w-72 h-72 rounded-full bg-rose-400/8 blur-[100px]" />
    </div>
  );
}
