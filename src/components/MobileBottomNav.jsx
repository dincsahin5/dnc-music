import React from 'react';
import { Home, Layers, Plus, Play, Users } from 'lucide-react';

export default function MobileBottomNav({
  onOpenAddModal,
  onOpenCategoryModal,
  onOpenFriendsModal,
  onStartStageMode,
  onResetCategoryFilter,
  selectedCategory,
  songCount,
  pendingAccessCount = 0,
}) {
  return (
    <div
      style={{ paddingBottom: 'calc(0.5rem + var(--safe-bottom))' }}
      className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0d152a]/98 border-t border-white/[0.1] px-3 pt-2 shadow-[0_-10px_28px_rgba(2,6,23,0.75)]"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {/* All Songs / Home */}
        <button
          onClick={onResetCategoryFilter}
          className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition-all ${
            selectedCategory === null ? 'text-amber-300 font-bold' : 'text-slate-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Repertuvar</span>
        </button>

        {/* Friends Repertoire */}
        <button
          onClick={onOpenFriendsModal}
          className="relative flex flex-col items-center gap-1 py-1 px-2 rounded-xl text-slate-300 active:text-amber-300 transition-all"
        >
          <div className="relative">
            <Users className="w-5 h-5 text-amber-300" />
            {pendingAccessCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-[0_0_10px_rgba(244,63,94,0.85)] border border-[#0d152a] animate-pulse">
                {pendingAccessCount > 9 ? '9+' : pendingAccessCount}
              </span>
            )}
          </div>
          <span className="text-[10px] tracking-tight">Arkadaşlar</span>
        </button>

        {/* Center Big Add Button (Luminous Gold-Teal Glow) */}
        <button
          onClick={onOpenAddModal}
          className="flex items-center justify-center -mt-6 w-13 h-13 rounded-full bg-gradient-to-tr from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-[0_0_28px_rgba(245,158,11,0.5)] border-2 border-[#0d152a] active:scale-90 transition-transform"
          title="Yeni Şarkı Ekle"
        >
          <Plus className="w-7 h-7 stroke-[3]" />
        </button>

        {/* Categories */}
        <button
          onClick={onOpenCategoryModal}
          className="flex flex-col items-center gap-1 py-1 px-2 rounded-xl text-slate-300 active:text-sky-300 transition-all"
        >
          <Layers className="w-5 h-5 text-sky-300" />
          <span className="text-[10px] tracking-tight">Kategori</span>
        </button>

        {/* Stage Mode (Vibrant Teal-Cyan Glow) */}
        <button
          onClick={onStartStageMode}
          disabled={songCount === 0}
          className="flex flex-col items-center gap-1 py-1 px-2 rounded-xl text-teal-300 active:text-teal-200 disabled:opacity-40 transition-all"
        >
          <Play className="w-5 h-5 fill-current" />
          <span className="text-[10px] font-black uppercase tracking-wider">Sahne</span>
        </button>
      </div>
    </div>
  );
}
