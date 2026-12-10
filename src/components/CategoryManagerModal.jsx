import React, { useState } from 'react';
import { X, Plus, Trash2, Edit2, Check, Tag } from 'lucide-react';

const PRESET_COLORS = [
  '#f43f5e', // rose
  '#f59e0b', // amber
  '#14b8a6', // teal
  '#38bdf8', // sky
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#10b981', // emerald
  '#84cc16', // lime
];

export default function CategoryManagerModal({
  isOpen,
  onClose,
  categories,
  onSaveCategory,
  onDeleteCategory,
  songs,
}) {
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(PRESET_COLORS[1]);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  if (!isOpen) return null;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    onSaveCategory({
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: newCatName.trim(),
      color: newCatColor,
    });

    setNewCatName('');
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditColor(cat.color || PRESET_COLORS[1]);
  };

  const handleUpdate = (catId) => {
    if (!editName.trim()) return;

    onSaveCategory({
      id: catId,
      name: editName.trim(),
      color: editColor,
    });

    setEditingId(null);
  };

  return (
    <div
      style={{
        paddingTop: 'calc(var(--safe-top) + 0.75rem)',
        paddingBottom: 'calc(var(--safe-bottom) + 0.75rem)',
      }}
      className="modal-backdrop-in fixed inset-0 z-50 flex items-start sm:items-center justify-center px-3 sm:px-4 bg-[#060c1a]/88 sm:bg-[#060c1a]/78 sm:backdrop-blur-md"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top) - var(--safe-bottom) - 1.5rem)' }}
        className="panel-enter relative w-full max-w-xl glass-panel rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col my-auto"
      >
        <div className="animated-accent-strip h-1 w-full shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-white/[0.09] bg-[#0c1428]/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-400/15 border border-sky-400/30 text-sky-300 flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
            <h2 className="text-base font-black uppercase tracking-wide text-white">
              Kategorileri Yönet
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Add New Category Form */}
          <form
            onSubmit={handleCreate}
            className="p-4 rounded-2xl bg-[#0a1224]/75 border border-white/[0.09] space-y-3"
          >
            <h3 className="text-xs font-bold text-teal-200 uppercase tracking-wider">
              Yeni Kategori Oluştur
            </h3>

            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Örn: Akustik Bar, 2000ler Türkçe Pop..."
                  className="flex-1 bg-[#0f1932] border border-white/12 rounded-xl px-4 py-2.5 text-xs font-semibold text-white placeholder-slate-400 focus:outline-none focus:border-teal-400/80 focus:ring-2 focus:ring-teal-400/20 transition-all"
                />

                <button
                  type="submit"
                  disabled={!newCatName.trim()}
                  className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 hover:brightness-110 text-slate-950 font-black text-xs shadow-md shadow-amber-500/25 active:scale-95 transition-all disabled:opacity-40 shrink-0"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Ekle</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0f1932]/85 border border-white/10 rounded-xl">
                <span className="text-[11px] font-semibold text-slate-300">Kategori Rengi</span>
                <div className="flex items-center gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewCatColor(c)}
                      style={{
                        backgroundColor: c,
                        boxShadow: newCatColor === c ? `0 0 12px ${c}` : undefined,
                      }}
                      className={`w-5 h-5 rounded-full transition-transform ${
                        newCatColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </form>

          {/* List Existing Categories */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Mevcut Kategoriler ({categories.length})
            </h3>

            {categories.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">
                Henüz hiç kategori oluşturulmadı.
              </p>
            ) : (
              <div className="space-y-2">
                {categories.map((cat) => {
                  const songCount = songs.filter((s) => s.categoryId === cat.id).length;
                  const isEditing = editingId === cat.id;

                  if (isEditing) {
                    return (
                      <div
                        key={cat.id}
                        className="tab-content-in flex items-center gap-2 p-3 rounded-xl bg-[#0a1224] border border-amber-400/50"
                      >
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 bg-[#121e38] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        />
                        <div className="flex items-center gap-1">
                          {PRESET_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setEditColor(c)}
                              style={{ backgroundColor: c }}
                              className={`w-4 h-4 rounded-full transition-transform ${
                                editColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-55 hover:opacity-100'
                              }`}
                            />
                          ))}
                        </div>
                        <button
                          onClick={() => handleUpdate(cat.id)}
                          className="p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
                          title="Kaydet"
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg bg-white/10 text-slate-300 hover:text-white transition-colors"
                          title="İptal"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#0b1326]/80 border border-white/[0.08] hover:border-white/20 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: cat.color || '#f59e0b',
                            boxShadow: `0 0 10px ${cat.color || '#f59e0b'}`,
                          }}
                        />
                        <span className="text-xs font-bold text-white tracking-wide">
                          {cat.name}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-300 bg-white/[0.06] px-2 py-0.5 rounded-md border border-white/10 font-mono">
                          {songCount} şarkı
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEdit(cat)}
                          className="p-1.5 text-slate-300 hover:text-amber-300 hover:bg-white/10 rounded-lg transition-colors"
                          title="Düzenle"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (
                              window.confirm(
                                `"${cat.name}" kategorisini silmek istediğine emin misin? (İçindeki şarkılar silinir)`
                              )
                            ) {
                              onDeleteCategory(cat.id);
                            }
                          }}
                          className="p-1.5 text-slate-300 hover:text-rose-300 hover:bg-rose-500/15 rounded-lg transition-colors"
                          title="Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/[0.08] bg-[#0c1428]/70 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-white transition-all"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
}
