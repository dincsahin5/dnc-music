import React, { useState } from 'react';
import { Plus, Search, Layers, Play, X, LogOut, Users, Disc } from 'lucide-react';

export default function Navbar({
  currentUser,
  onLogout,
  searchTerm,
  setSearchTerm,
  onOpenAddModal,
  onOpenCategoryModal,
  onOpenFriendsModal,
  onStartStageMode,
  songCount,
  pendingAccessCount = 0,
}) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <header
      style={{ paddingTop: 'calc(var(--safe-top) + 0.625rem)' }}
      className="header-drop-in sticky top-0 z-30 bg-[#0d152a]/96 sm:bg-[#0d152a]/88 sm:backdrop-blur-md px-3 sm:px-6 pb-2.5 transition-all shadow-[0_10px_30px_rgba(2,6,23,0.45)]"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Brand: DNC MUSIC with Luminous Equalizer */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative group shrink-0">
            <div className="absolute -inset-1 bg-gradient-to-tr from-amber-400 via-teal-400 to-sky-400 rounded-2xl blur-md opacity-45 group-hover:opacity-85 transition duration-500" />
            <div className="relative h-10 w-10 rounded-xl bg-gradient-to-br from-[#1b2949] via-[#101a32] to-[#132c3d] border border-amber-300/40 flex items-center justify-center text-amber-300 font-black shadow-inner">
              <Disc className="w-5 h-5 text-amber-300 animate-spin-slow" />
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg sm:text-xl font-black tracking-tight bg-gradient-to-r from-white via-amber-100 to-teal-100 bg-clip-text text-transparent">
                  DNC
                </span>
                <span className="text-xs sm:text-sm font-extrabold tracking-[0.25em] bg-gradient-to-r from-amber-300 via-amber-400 to-teal-300 bg-clip-text text-transparent uppercase">
                  MUSIC
                </span>
              </div>

              {/* Animated Studio Equalizer */}
              <div className="hidden sm:flex items-end gap-[3px] h-5 px-2 py-1 rounded-lg bg-teal-400/10 border border-teal-300/30 shadow-[0_0_12px_rgba(45,212,191,0.18)]">
                <span className="w-[2.5px] bg-amber-300 rounded-full eq-bar-1" />
                <span className="w-[2.5px] bg-teal-300 rounded-full eq-bar-2" />
                <span className="w-[2.5px] bg-sky-300 rounded-full eq-bar-3" />
                <span className="w-[2.5px] bg-amber-400 rounded-full eq-bar-4" />
                <span className="w-[2.5px] bg-rose-300 rounded-full eq-bar-5" />
              </div>

              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-400/12 border border-sky-400/25 text-sky-200 font-mono">
                {songCount} Parça
              </span>
              <span className="inline-block text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-teal-400/15 border border-teal-400/30 text-teal-300">
                v2.2
              </span>
            </div>

            {currentUser && (
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300 truncate">
                <span className="w-2 h-2 rounded-full bg-teal-400 shadow-[0_0_10px_#2dd4bf] shrink-0" />
                <span className="text-white font-bold truncate">{currentUser.name}</span>
                <span className="text-slate-400 text-[10px] hidden md:inline">• {currentUser.instrument}</span>
              </div>
            )}
          </div>
        </div>

        {/* Cinematic Search Bar */}
        <div className="hidden md:block relative flex-1 max-w-xs lg:max-w-md mx-4">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-teal-300/75" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Şarkı, türkü, makam veya akor ara..."
            className="w-full bg-[#0a1224]/85 border border-white/12 rounded-xl pl-10 pr-8 py-2 text-xs font-medium text-slate-100 placeholder-slate-400 focus:outline-none focus:border-teal-400/75 focus:ring-2 focus:ring-teal-400/20 shadow-inner transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Mobile Search Button */}
          <button
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="md:hidden p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/12 transition-all"
            title="Arama"
          >
            {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          {/* Friends Repertoire */}
          <button
            onClick={onOpenFriendsModal}
            className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-b from-amber-400/15 to-amber-500/5 hover:from-amber-400/25 text-amber-200 border border-amber-400/35 text-xs font-bold transition-all hover:-translate-y-0.5 active:scale-95 shadow-sm"
            title="Müzisyen Arkadaşlarının Repertuvarı"
          >
            <Users className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">Arkadaşlarım</span>
            {pendingAccessCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-[0_0_12px_rgba(244,63,94,0.85)] border border-[#0d152a] animate-pulse">
                {pendingAccessCount > 9 ? '9+' : pendingAccessCount}
              </span>
            )}
          </button>

          {/* Categories Button */}
          <button
            onClick={onOpenCategoryModal}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/12 text-xs font-semibold transition-all hover:-translate-y-0.5 active:scale-95"
            title="Kategorileri Düzenle"
          >
            <Layers className="w-3.5 h-3.5 text-sky-300" />
            <span>Kategoriler</span>
          </button>

          {/* Stage Mode Button (Vibrant Teal-Emerald Glow) */}
          <button
            onClick={onStartStageMode}
            disabled={songCount === 0}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:brightness-110 text-slate-950 text-xs font-black tracking-wider uppercase shadow-[0_6px_22px_rgba(20,184,166,0.38)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-40"
            title="Canlı Sahne Modu"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Sahne</span>
          </button>

          {/* Add Song Button (Warm Sunset Gold) */}
          <button
            onClick={onOpenAddModal}
            className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 hover:brightness-110 text-slate-950 text-xs font-black shadow-[0_6px_22px_rgba(245,158,11,0.35)] hover:-translate-y-0.5 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Şarkı Ekle</span>
          </button>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white/[0.05] hover:bg-rose-500/15 text-slate-300 hover:text-rose-300 border border-white/10 hover:border-rose-400/35 text-xs font-semibold flex items-center gap-1.5 transition-all"
            title="Çıkış Yap / Kullanıcı Değiştir"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search */}
      {mobileSearchOpen && (
        <div className="tab-content-in md:hidden mt-2.5 pt-2.5 border-t border-white/10">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-teal-300" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Şarkı, türkü, makam ara..."
              className="w-full bg-[#0a1224] border border-teal-400/40 rounded-xl pl-9 pr-8 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400/25"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle Luminous Bottom Edge */}
      <div className="animated-accent-strip absolute bottom-0 left-0 right-0 h-[1.5px] opacity-45 pointer-events-none" />
    </header>
  );
}
