import React from 'react';
import { Image as ImageIcon, FileText, Play, Edit3, Trash2, KeyRound, Gauge } from 'lucide-react';

export default function SongCard({ song, category, onPlay, onEdit, onDelete, index = 0 }) {
  const hasImage = Boolean(song.imageData);
  const accentColor = category?.color || '#f59e0b';

  return (
    <div
      onClick={onPlay}
      style={{ animationDelay: `${Math.min(index * 55, 440)}ms` }}
      className="card-reveal card-shimmer group relative flex flex-col justify-between glass-card hover:border-amber-300/45 rounded-2xl p-4 sm:p-5 hover:-translate-y-1.5 hover:shadow-[0_20px_42px_rgba(2,6,23,0.68),0_0_26px_rgba(251,191,36,0.14)] transition-all duration-300 cursor-pointer overflow-hidden touch-manipulation"
    >
      {/* Category-Tinted Top Luminous Accent Bar */}
      <div
        className="absolute top-0 left-0 right-0 h-[3px] opacity-80 group-hover:opacity-100 transition-opacity"
        style={{
          background: `linear-gradient(90deg, ${accentColor}, #2dd4bf 75%, transparent)`,
        }}
      />

      {/* Soft Category Corner Tint (zero blur filter for high mobile FPS) */}
      <div
        className="absolute -top-12 -right-12 w-36 h-36 rounded-full opacity-20 group-hover:opacity-35 transition-opacity duration-300 pointer-events-none"
        style={{ background: `radial-gradient(circle, ${accentColor} 0%, transparent 70%)` }}
      />

      {/* Top Header: Category & Musician Key/Capo/BPM Badges */}
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2 mb-3">
          {category ? (
            <span
              className="text-[10px] font-black px-2.5 py-1 rounded-lg text-white uppercase tracking-wider shadow-sm truncate max-w-[140px]"
              style={{
                backgroundColor: accentColor,
                boxShadow: `0 4px 14px ${accentColor}50`,
              }}
            >
              {category.name}
            </span>
          ) : (
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white/10 text-slate-300 uppercase">
              Genel
            </span>
          )}

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {song.key && (
              <span className="flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-md bg-amber-400/15 text-amber-200 border border-amber-400/35 shadow-[0_0_12px_rgba(251,191,36,0.18)] font-mono">
                <KeyRound className="w-3 h-3 text-amber-300" />
                {song.key}
              </span>
            )}
            {song.capo && song.capo !== 'Yok' && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-violet-400/15 text-violet-200 border border-violet-400/35 font-mono">
                Capo {song.capo}
              </span>
            )}
            {song.bpm && (
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-400/15 text-sky-200 border border-sky-400/35 font-mono">
                <Gauge className="w-3 h-3 text-sky-300" />
                {song.bpm}
              </span>
            )}
          </div>
        </div>

        {/* Cinematic Song Title */}
        <h2 className="text-lg sm:text-xl font-black tracking-tight text-white uppercase group-hover:text-amber-300 transition-colors line-clamp-2 leading-snug">
          {song.title}
        </h2>

        {song.artist && (
          <p className="text-[11px] font-bold text-slate-300/85 uppercase tracking-widest mt-0.5 mb-2.5">
            {song.artist}
          </p>
        )}

        {/* Preview Frame */}
        <div className="mt-2.5 rounded-xl bg-[#0a1224]/85 border border-white/[0.08] p-3 h-32 flex flex-col justify-center relative overflow-hidden group-hover:border-teal-300/30 transition-all shadow-inner">
          {hasImage ? (
            <div className="w-full h-full relative flex items-center justify-center">
              <img
                src={song.imageData}
                alt={song.title}
                className="w-full h-full object-contain filter brightness-95 contrast-105 group-hover:brightness-105 group-hover:scale-[1.02] transition-all duration-300"
              />
              <div className="absolute bottom-1 right-1 flex items-center gap-1 bg-[#0b1326]/90 text-amber-300 text-[9px] font-bold px-2 py-0.5 rounded-md border border-amber-400/30 backdrop-blur-sm">
                <ImageIcon className="w-3 h-3" />
                Görsel
              </div>
            </div>
          ) : song.content ? (
            <div className="w-full h-full overflow-hidden text-[11px] font-mono text-slate-300 leading-relaxed select-none">
              <pre className="whitespace-pre-wrap font-mono line-clamp-5 text-slate-200/90">
                {song.content}
              </pre>
              <div className="absolute bottom-1 right-1 flex items-center gap-1 bg-[#0b1326]/90 text-teal-200 text-[9px] font-bold px-2 py-0.5 rounded-md border border-teal-400/25 backdrop-blur-sm">
                <FileText className="w-3 h-3" />
                Metin
              </div>
            </div>
          ) : (
            <div className="text-center text-xs text-slate-400 italic">
              Henüz akor veya söz eklenmemiş
            </div>
          )}
        </div>

        {/* Rehearsal Notes */}
        {song.notes && (
          <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-amber-400/[0.08] border border-amber-400/25 text-[11px] text-amber-200/95 line-clamp-1 italic">
            💡 {song.notes}
          </div>
        )}
      </div>

      {/* Card Footer Actions */}
      <div className="relative z-10 mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPlay();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-400/12 group-hover:bg-gradient-to-r group-hover:from-emerald-500 group-hover:to-teal-400 text-teal-200 group-hover:text-slate-950 border border-teal-400/30 group-hover:border-transparent text-xs font-black transition-all duration-300"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Sahne Modu</span>
        </button>

        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={onEdit}
            className="p-1.5 rounded-lg text-slate-300 hover:text-amber-300 hover:bg-white/10 transition-all"
            title="Düzenle"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-rose-500/15 transition-all"
            title="Sil"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
