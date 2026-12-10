import React from 'react';
import { Plus, Sparkles } from 'lucide-react';

export default function CategoryBar({
  categories,
  selectedCategory,
  onSelectCategory,
  onQuickAddCategory,
  songs,
}) {
  const getCategoryCount = (catId) => {
    if (!catId) return songs.length;
    return songs.filter((s) => s.categoryId === catId).length;
  };

  return (
    <div className="relative z-20 w-full py-2.5 sm:py-3 border-b border-white/[0.08] bg-[#0e172e]/95 sm:bg-[#0e172e]/75 sm:backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 flex-nowrap py-0.5">
          {/* All Songs Button */}
          <button
            onClick={() => onSelectCategory(null)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap hover:-translate-y-0.5 active:scale-95 ${
              selectedCategory === null
                ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-[0_6px_20px_rgba(245,158,11,0.35)] font-black'
                : 'bg-white/[0.06] text-slate-200 hover:bg-white/[0.11] border border-white/[0.1]'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${selectedCategory === null ? 'text-slate-950' : 'text-amber-300'}`} />
            <span>Tüm Repertuvar</span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold ${
                selectedCategory === null ? 'bg-black/20 text-slate-950' : 'bg-white/10 text-slate-300'
              }`}
            >
              {songs.length}
            </span>
          </button>

          {/* User Categories */}
          {categories.map((cat) => {
            const count = getCategoryCount(cat.id);
            const isSelected = selectedCategory === cat.id;
            const accent = cat.color || '#f59e0b';

            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap border hover:-translate-y-0.5 active:scale-95 ${
                  isSelected
                    ? 'border-white/25 text-white font-black'
                    : 'bg-[#131e38]/75 text-slate-200 hover:bg-[#1a2848]/90 border-white/[0.1] hover:border-white/25'
                }`}
                style={{
                  backgroundColor: isSelected ? accent : undefined,
                  boxShadow: isSelected ? `0 8px 24px ${accent}55` : undefined,
                }}
              >
                {!isSelected && (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: accent,
                      boxShadow: `0 0 10px ${accent}`,
                    }}
                  />
                )}
                <span>{cat.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold ${
                    isSelected ? 'bg-black/25 text-white' : 'bg-white/[0.08] text-slate-300'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {/* Quick Add Category */}
          <button
            onClick={onQuickAddCategory}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/[0.04] hover:bg-teal-400/15 text-slate-300 hover:text-teal-200 border border-dashed border-white/20 hover:border-teal-400/50 transition-all hover:-translate-y-0.5 whitespace-nowrap"
            title="Kategori Ekle"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Kategori</span>
          </button>
        </div>
      </div>
    </div>
  );
}
