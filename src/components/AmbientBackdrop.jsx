import React from 'react';

export default function AmbientBackdrop() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {/* Pure Radial Gradient Orbs (zero CSS blur filter = 120fps on mobile GPUs!) */}
      <div className="aurora-orb-1 absolute -top-36 -left-36 w-[34rem] h-[34rem] sm:w-[46rem] sm:h-[46rem] rounded-full" />
      <div className="aurora-orb-2 absolute -top-28 -right-36 w-[32rem] h-[32rem] sm:w-[44rem] sm:h-[44rem] rounded-full" />
      <div className="aurora-orb-3 absolute -bottom-44 left-1/4 w-[32rem] h-[32rem] sm:w-[44rem] sm:h-[44rem] rounded-full" />
    </div>
  );
}
