import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  List,
  KeyRound,
  Gauge,
  Maximize2,
  Minimize2,
  Sun,
  Disc,
} from 'lucide-react';

export default function StageModeView({
  songs,
  currentSongIndex,
  onSelectSongIndex,
  onClose,
  categories,
}) {
  const [fontSize, setFontSize] = useState(22);
  const [imageScale, setImageScale] = useState(1);
  const [showSongList, setShowSongList] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isWakeLocked, setIsWakeLocked] = useState(false);
  const wakeLockRef = useRef(null);

  const currentSong = songs[currentSongIndex];
  const category = categories.find((c) => c.id === currentSong?.categoryId);
  const accentColor = category?.color || '#f59e0b';

  const goToNext = useCallback(() => {
    if (currentSongIndex < songs.length - 1) {
      onSelectSongIndex(currentSongIndex + 1);
      setImageScale(1);
    }
  }, [currentSongIndex, songs.length, onSelectSongIndex]);

  const goToPrev = useCallback(() => {
    if (currentSongIndex > 0) {
      onSelectSongIndex(currentSongIndex - 1);
      setImageScale(1);
    }
  }, [currentSongIndex, onSelectSongIndex]);

  // Keep phone screen awake during stage performance
  useEffect(() => {
    async function requestWakeLock() {
      if ('wakeLock' in navigator) {
        try {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
          setIsWakeLocked(true);
          wakeLockRef.current.addEventListener('release', () => {
            setIsWakeLocked(false);
          });
        } catch (err) {
          console.warn('WakeLock unavailable:', err);
        }
      }
    }

    requestWakeLock();

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
      }
    };
  }, []);

  // Keyboard navigation on stage
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        goToNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        goToPrev();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev, onClose]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  if (!currentSong) return null;

  return (
    <div className="modal-backdrop-in fixed inset-0 z-50 bg-[#050914] text-white flex flex-col select-none overflow-hidden font-sans">
      {/* Subtle Top Stage Spotlight Wash matching Category Color */}
      <div
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[48rem] h-40 rounded-full blur-[120px] opacity-20 transition-colors duration-700"
        style={{ backgroundColor: accentColor }}
      />

      {/* Top Console Bar */}
      <div className="relative shrink-0 bg-[#0a1224]/92 backdrop-blur-xl border-b border-white/[0.09] px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 shadow-2xl">
        <div className="animated-accent-strip absolute top-0 left-0 right-0 h-[2px] opacity-70" />

        {/* Left: Quick Nav & Index */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={goToPrev}
            disabled={currentSongIndex === 0}
            className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 disabled:opacity-20 text-xs font-bold transition-all border border-white/12"
            title="Önceki Şarkı"
          >
            <ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4 text-amber-300" />
          </button>

          <span className="text-[11px] sm:text-xs font-mono font-black text-amber-300 bg-amber-400/12 px-2.5 py-1 rounded-lg border border-amber-400/30">
            {currentSongIndex + 1}/{songs.length}
          </span>

          <button
            onClick={goToNext}
            disabled={currentSongIndex === songs.length - 1}
            className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] active:scale-95 disabled:opacity-20 text-xs font-bold transition-all border border-white/12"
            title="Sonraki Şarkı"
          >
            <ChevronRight className="w-5 h-5 sm:w-4 sm:h-4 text-amber-300" />
          </button>
        </div>

        {/* Center: DNC MUSIC Stage Song Header */}
        <div className="text-center flex-1 min-w-0 px-2">
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <span className="text-[9px] font-black tracking-[0.28em] bg-gradient-to-r from-amber-300 to-teal-300 bg-clip-text text-transparent uppercase">
              DNC STAGE CONSOLE
            </span>
          </div>
          <h1 className="text-base sm:text-2xl font-black text-white uppercase tracking-wide truncate drop-shadow-[0_0_16px_rgba(255,255,255,0.22)]">
            {currentSong.title}
          </h1>
          {currentSong.artist && (
            <p className="text-[10px] sm:text-xs font-bold text-slate-300 uppercase tracking-widest truncate">
              {currentSong.artist}
            </p>
          )}
        </div>

        {/* Right: Stage Controls & Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Repertoire Songlist Drawer */}
          <button
            onClick={() => setShowSongList(!showSongList)}
            className={`p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
              showSongList
                ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 border-transparent shadow-[0_0_18px_rgba(245,158,11,0.45)] font-black'
                : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border-white/12'
            }`}
            title="Şarkı Listesi"
          >
            <List className="w-4 h-4" />
            <span className="hidden sm:inline">Akış</span>
          </button>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/12 hidden xs:flex transition-all"
            title="Tam Ekran"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Close */}
          <button
            onClick={onClose}
            className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border border-rose-500/40 text-xs font-bold transition-all"
            title="Sahneden Çık (ESC)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Illuminated Stage Ribbon */}
      <div className="relative shrink-0 bg-[#0c162b]/85 border-b border-white/[0.07] px-3 sm:px-6 py-2 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 flex-nowrap shrink-0">
          {category && (
            <span
              className="text-[10px] font-black px-2.5 py-0.5 rounded-md text-white uppercase whitespace-nowrap shadow-sm"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 0 12px ${accentColor}55`,
              }}
            >
              {category.name}
            </span>
          )}

          {currentSong.key && (
            <span className="flex items-center gap-1 font-mono font-black px-2.5 py-0.5 rounded-md bg-amber-400/18 text-amber-200 border border-amber-400/40 text-xs whitespace-nowrap shadow-[0_0_12px_rgba(251,191,36,0.2)]">
              <KeyRound className="w-3.5 h-3.5 text-amber-300" />
              TON: {currentSong.key}
            </span>
          )}

          {currentSong.capo && currentSong.capo !== 'Yok' && (
            <span className="font-mono font-bold px-2.5 py-0.5 rounded-md bg-violet-400/18 text-violet-200 border border-violet-400/40 text-xs whitespace-nowrap">
              CAPO {currentSong.capo}
            </span>
          )}

          {currentSong.bpm && (
            <span className="flex items-center gap-1 font-mono font-bold px-2.5 py-0.5 rounded-md bg-sky-400/18 text-sky-200 border border-sky-400/40 text-xs whitespace-nowrap">
              <Gauge className="w-3.5 h-3.5 text-sky-300" />
              {currentSong.bpm} BPM
            </span>
          )}

          {isWakeLocked && (
            <span className="flex items-center gap-1 text-[10px] text-teal-200 font-bold bg-teal-400/15 px-2 py-0.5 rounded border border-teal-400/35 whitespace-nowrap">
              <Sun className="w-3 h-3 text-teal-300 animate-pulse" /> Ekran Uyanık
            </span>
          )}
        </div>

        {/* Zoom & Font Controls */}
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {currentSong.imageData ? (
            <div className="flex items-center gap-1 bg-[#121f3a] px-2 py-1 rounded-xl border border-white/12">
              <button
                onClick={() => setImageScale((s) => Math.max(0.6, s - 0.2))}
                className="p-1 text-slate-300 hover:text-amber-300"
                title="Küçült"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[10px] text-slate-200 font-bold px-1">
                %{Math.round(imageScale * 100)}
              </span>
              <button
                onClick={() => setImageScale((s) => Math.min(2.5, s + 0.2))}
                className="p-1 text-slate-300 hover:text-amber-300"
                title="Büyüt"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setImageScale(1)}
                className="p-1 text-slate-300 hover:text-teal-300"
                title="Sıfırla"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 bg-[#121f3a] px-2 py-1 rounded-xl border border-white/12">
              <button
                onClick={() => setFontSize((s) => Math.max(14, s - 2))}
                className="px-2 py-0.5 font-bold text-slate-300 hover:text-amber-300 text-xs"
              >
                A-
              </button>
              <span className="font-mono text-[10px] text-slate-200 font-bold px-1">
                {fontSize}px
              </span>
              <button
                onClick={() => setFontSize((s) => Math.min(36, s + 2))}
                className="px-2 py-0.5 font-bold text-slate-300 hover:text-amber-300 text-xs"
              >
                A+
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Prova / Sahne Notları */}
      {currentSong.notes && (
        <div className="bg-amber-400/10 border-b border-amber-400/25 px-4 py-1.5 text-xs text-amber-200 flex items-center gap-2">
          <span className="font-black text-amber-300 shrink-0">💡 NOT:</span>
          <span className="truncate italic font-medium">{currentSong.notes}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 relative flex overflow-hidden">
        <div
          key={currentSong.id}
          className="song-switch-in flex-1 overflow-y-auto p-3 sm:p-8 flex justify-center items-start"
        >
          {currentSong.imageData ? (
            <div className="w-full flex justify-center py-2">
              <img
                src={currentSong.imageData}
                alt={currentSong.title}
                style={{ transform: `scale(${imageScale})`, transformOrigin: 'top center' }}
                className="max-w-full h-auto rounded-2xl shadow-2xl transition-transform duration-150 border border-white/12"
              />
            </div>
          ) : currentSong.content ? (
            <div className="w-full max-w-4xl bg-[#0a1224]/92 p-5 sm:p-10 rounded-3xl border border-white/12 shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
              <pre
                style={{ fontSize: `${fontSize}px`, lineHeight: '1.65' }}
                className="whitespace-pre-wrap font-mono text-slate-50 font-bold tracking-wide select-text"
              >
                {currentSong.content}
              </pre>
            </div>
          ) : (
            <div className="text-center text-slate-400 mt-20">
              <p className="text-base font-bold">Bu parça için henüz içerik eklenmemiş.</p>
            </div>
          )}
        </div>

        {/* Floating Mobile Next / Prev Buttons */}
        <div className="sm:hidden fixed bottom-5 left-4 right-4 flex items-center justify-between pointer-events-none z-40">
          <button
            onClick={goToPrev}
            disabled={currentSongIndex === 0}
            className="pointer-events-auto p-4 rounded-full bg-[#101c36]/95 text-amber-300 border border-amber-400/40 shadow-[0_0_24px_rgba(0,0,0,0.85)] active:scale-90 transition-all disabled:opacity-0"
            title="Önceki Şarkı"
          >
            <ChevronLeft className="w-6 h-6 stroke-[3]" />
          </button>

          <button
            onClick={goToNext}
            disabled={currentSongIndex === songs.length - 1}
            className="pointer-events-auto p-4 rounded-full bg-[#101c36]/95 text-amber-300 border border-amber-400/40 shadow-[0_0_24px_rgba(0,0,0,0.85)] active:scale-90 transition-all disabled:opacity-0"
            title="Sonraki Şarkı"
          >
            <ChevronRight className="w-6 h-6 stroke-[3]" />
          </button>
        </div>

        {/* Animated Fast Song Drawer */}
        {showSongList && (
          <div className="drawer-slide-in absolute right-0 top-0 bottom-0 w-72 sm:w-88 bg-[#0c152b]/96 border-l border-white/12 z-50 flex flex-col shadow-2xl backdrop-blur-2xl">
            <div className="p-3.5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Disc className="w-4 h-4 text-amber-300 animate-spin-slow" />
                <h3 className="font-black text-xs uppercase tracking-wider text-amber-300">
                  Sahne Akışı ({songs.length})
                </h3>
              </div>
              <button
                onClick={() => setShowSongList(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {songs.map((song, idx) => {
                const isSelected = idx === currentSongIndex;
                const cat = categories.find((c) => c.id === song.categoryId);

                return (
                  <button
                    key={song.id}
                    onClick={() => {
                      onSelectSongIndex(idx);
                      setImageScale(1);
                      setShowSongList(false);
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between gap-2 border ${
                      isSelected
                        ? 'bg-gradient-to-r from-amber-400/20 to-teal-400/15 border-amber-400/55 text-white shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                        : 'bg-[#121e38]/85 hover:bg-[#19284a] border-white/[0.06] text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-xs font-bold text-slate-400 w-4">
                        {idx + 1}
                      </span>
                      <div className="truncate">
                        <div className="text-xs font-black uppercase truncate">
                          {song.title}
                        </div>
                        {cat && (
                          <div className="text-[10px] text-slate-300 truncate mt-0.5">
                            {cat.name}
                          </div>
                        )}
                      </div>
                    </div>

                    {song.key && (
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-200 border border-amber-400/25 shrink-0">
                        {song.key}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
