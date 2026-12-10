import React, { useState, useEffect, useRef } from 'react';
import { X, Clipboard, Image as ImageIcon, FileText, Check } from 'lucide-react';

export default function SongEditorModal({
  isOpen,
  onClose,
  onSave,
  categories,
  initialSong = null,
  activeCategoryId = null,
}) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [contentMode, setContentMode] = useState('image'); // 'image' or 'text'
  const [content, setContent] = useState('');
  const [imageData, setImageData] = useState(null);
  const [key, setKey] = useState('');
  const [capo, setCapo] = useState('Yok');
  const [bpm, setBpm] = useState('');
  const [notes, setNotes] = useState('');
  const [pasteSuccess, setPasteSuccess] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (initialSong) {
      setTitle(initialSong.title || '');
      setArtist(initialSong.artist || '');
      setCategoryId(initialSong.categoryId || (categories[0]?.id || ''));
      setContent(initialSong.content || '');
      setImageData(initialSong.imageData || null);
      setKey(initialSong.key || '');
      setCapo(initialSong.capo || 'Yok');
      setBpm(initialSong.bpm || '');
      setNotes(initialSong.notes || '');
      setContentMode(initialSong.imageData ? 'image' : 'text');
    } else {
      setTitle('');
      setArtist('');
      setCategoryId(activeCategoryId || categories[0]?.id || '');
      setContent('');
      setImageData(null);
      setKey('');
      setCapo('Yok');
      setBpm('');
      setNotes('');
      setContentMode('image');
    }
    setPasteSuccess(false);
  }, [initialSong, isOpen, activeCategoryId, categories]);

  // Global paste handler when modal is active
  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          const reader = new FileReader();
          reader.onload = (event) => {
            setImageData(event.target.result);
            setContentMode('image');
            setPasteSuccess(true);
            setTimeout(() => setPasteSuccess(false), 3000);
          };
          reader.readAsDataURL(blob);
          e.preventDefault();
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImageData(event.target.result);
        setContentMode('image');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImageData(event.target.result);
        setContentMode('image');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSave({
      id: initialSong?.id || `song-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim().toUpperCase(),
      artist: artist.trim(),
      categoryId: categoryId || categories[0]?.id || null,
      type: imageData ? 'image' : 'text',
      content: content.trim(),
      imageData: imageData || null,
      imagePath: imageData ? initialSong?.imagePath || null : null,
      key: key.trim(),
      capo: capo.trim(),
      bpm: bpm.trim(),
      notes: notes.trim(),
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        paddingTop: 'calc(var(--safe-top) + 0.75rem)',
        paddingBottom: 'calc(var(--safe-bottom) + 0.75rem)',
      }}
      className="modal-backdrop-in fixed inset-0 z-50 flex items-start sm:items-center justify-center px-3 sm:px-6 bg-[#060c1a]/88 sm:bg-[#060c1a]/78 sm:backdrop-blur-md"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top) - var(--safe-bottom) - 1.5rem)' }}
        className="panel-enter relative w-full max-w-3xl glass-panel rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col my-auto"
      >
        <div className="animated-accent-strip h-1 w-full shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/[0.09] bg-[#0c1428]/80 shrink-0">
          <div className="min-w-0 pr-2">
            <h2 className="text-sm sm:text-lg font-black uppercase tracking-wider text-white flex items-center gap-2 truncate">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-300 shadow-[0_0_10px_#5eead4] shrink-0" />
              <span className="truncate">{initialSong ? 'Şarkıyı Düzenle' : 'DNC MUSIC • Repertuvara Şarkı Ekle'}</span>
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5 truncate">
              İster ekran görüntüsü yapıştırın (CTRL+V), ister söz ve akorları yazın
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Title & Artist */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                Şarkı Adı <span className="text-amber-400">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: ANKARA'NIN BAĞLARI VEYA ŞEMMAME"
                className="w-full bg-[#0a1224]/90 border border-white/12 rounded-xl px-4 py-2.5 text-base font-black text-white placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/20 uppercase tracking-wide transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Sanatçı / Yöre
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Örn: Musa Eroğlu"
                className="w-full bg-[#0a1224]/90 border border-white/12 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400/80 focus:ring-2 focus:ring-teal-400/20 transition-all"
              />
            </div>
          </div>

          {/* Category & Stage Badges (Key, Capo, BPM) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0a1224]/70 p-4 rounded-2xl border border-white/[0.08]">
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <label className="text-xs font-bold text-slate-300 uppercase">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-[#121e38] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-teal-400/80"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-300 uppercase">Ton (Key)</label>
              <input
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="Örn: Am, Dm"
                className="w-full bg-[#121e38] border border-white/12 rounded-xl px-3 py-2 text-xs font-bold text-amber-300 placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-300 uppercase">Capo</label>
              <input
                type="text"
                value={capo}
                onChange={(e) => setCapo(e.target.value)}
                placeholder="Yok veya 2"
                className="w-full bg-[#121e38] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-violet-300 placeholder-slate-500 focus:outline-none focus:border-violet-400 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-300 uppercase">BPM</label>
              <input
                type="text"
                value={bpm}
                onChange={(e) => setBpm(e.target.value)}
                placeholder="Örn: 128"
                className="w-full bg-[#121e38] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-sky-300 placeholder-slate-500 focus:outline-none focus:border-sky-400 font-mono"
              />
            </div>
          </div>

          {/* Mode Switch Tabs: Screenshot vs Text */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5 flex-wrap gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setContentMode('image')}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    contentMode === 'image'
                      ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black shadow-md shadow-amber-500/25'
                      : 'bg-white/[0.06] text-slate-300 hover:text-white border border-white/10'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Ekran Görüntüsü / Görsel
                  {imageData && <Check className="w-3.5 h-3.5 stroke-[3] ml-0.5 text-emerald-950" />}
                </button>

                <button
                  type="button"
                  onClick={() => setContentMode('text')}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    contentMode === 'text'
                      ? 'bg-gradient-to-r from-teal-400 to-sky-400 text-slate-950 font-black shadow-md shadow-teal-500/25'
                      : 'bg-white/[0.06] text-slate-300 hover:text-white border border-white/10'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Akor &amp; Söz Metni
                  {content.length > 0 && <Check className="w-3.5 h-3.5 stroke-[3] ml-0.5 text-emerald-950" />}
                </button>
              </div>

              {pasteSuccess && (
                <span className="tab-content-in flex items-center gap-1.5 text-xs text-teal-200 font-bold bg-teal-500/15 px-2.5 py-1 rounded-lg border border-teal-400/35">
                  <Check className="w-3.5 h-3.5" /> Ekran görüntüsü yapıştırıldı!
                </span>
              )}
            </div>

            {/* SCREENSHOT / IMAGE MODE */}
            {contentMode === 'image' && (
              <div key="image-mode" className="tab-content-in space-y-3">
                {imageData ? (
                  <div className="relative rounded-2xl border border-white/12 bg-[#0a1224]/85 p-3 max-h-80 overflow-y-auto flex flex-col items-center">
                    <img
                      src={imageData}
                      alt="Ekran Görüntüsü Önizleme"
                      className="max-h-72 object-contain rounded-xl shadow-md"
                    />
                    <div className="flex items-center gap-3 mt-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 transition-all"
                      >
                        Farklı Görsel Seç
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageData(null)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 border border-rose-400/35 transition-all"
                      >
                        Görseli Kaldır
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-white/18 hover:border-teal-400/70 rounded-2xl p-8 text-center bg-[#0a1224]/60 hover:bg-[#0e1a33]/80 transition-all cursor-pointer flex flex-col items-center justify-center gap-3 group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400/20 to-teal-400/20 border border-amber-300/30 text-amber-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Clipboard className="w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white group-hover:text-teal-200 transition-colors">
                        Siteden aldığın ekran görüntüsünü doğrudan buraya{' '}
                        <span className="underline decoration-amber-400 underline-offset-4">CTRL + V</span> ile yapıştır!
                      </h4>
                      <p className="text-xs text-slate-300 mt-1">
                        Veya bir görsel dosyasını buraya sürükle bırak ya da tıklayıp bilgisayarından seç
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-300 bg-white/[0.06] px-3 py-1 rounded-full border border-white/10">
                      PNG, JPG, WEBP desteklenir (İnternetsiz de kalıcıdır)
                    </span>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />
              </div>
            )}

            {/* TEXT MODE */}
            {contentMode === 'text' && (
              <div key="text-mode" className="tab-content-in space-y-2">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={`[Giriş]
Am   Dm   E   Am

[Sözler]
Am             Dm
Şarkının sözleri ve akorlarını buraya yapıştırın...`}
                  rows={10}
                  className="w-full bg-[#0a1224]/90 border border-white/12 rounded-xl p-4 text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400/80 focus:ring-2 focus:ring-teal-400/20 leading-relaxed transition-all"
                />
                <p className="text-[11px] text-slate-400 italic">
                  İpucu: Sabit genişlikli font (monospace) kullanıldığı için akorların sözlerin üstündeki hizası bozulmaz.
                </p>
              </div>
            )}
          </div>

          {/* Rehearsal / Stage Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <span>Prova &amp; Sahne Notları</span>
              <span className="text-[10px] text-slate-400 font-normal">(İsteğe bağlı)</span>
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Örn: Soloda distortion açılacak, nakaratta geri vokal 2. ses girer."
              className="w-full bg-[#0a1224]/90 border border-white/12 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/20 transition-all"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-white/10 transition-all"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 hover:brightness-110 text-slate-950 shadow-lg shadow-amber-500/25 hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              {initialSong ? 'Güncellemeyi Kaydet' : 'Repertuvara Ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
