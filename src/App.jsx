import React, { useState, useEffect, useMemo } from 'react';
import Navbar from './components/Navbar';
import CategoryBar from './components/CategoryBar';
import SongCard from './components/SongCard';
import SongEditorModal from './components/SongEditorModal';
import StageModeView from './components/StageModeView';
import CategoryManagerModal from './components/CategoryManagerModal';
import MobileBottomNav from './components/MobileBottomNav';
import AuthModal from './components/AuthModal';
import FriendsModal from './components/FriendsModal';
import AmbientBackdrop from './components/AmbientBackdrop';
import CinematicIntro from './components/CinematicIntro';
import InstallPromptBanner from './components/InstallPromptBanner';
import {
  apiGetCategories,
  apiSaveCategory,
  apiDeleteCategory,
  apiGetSongs,
  apiSaveSong,
  apiDeleteSong,
  apiGetMe,
  apiLogout,
  apiGetAccessRequests,
  apiSubscribeAccessChanges,
} from './services/api';
import {
  Plus,
  Music2,
  Download,
  Upload,
  Filter,
  UserCircle,
  LogOut,
  Sparkles,
  Layers,
  Bell,
} from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('musician_active_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [songs, setSongs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Cinematic intro splash state
  const [showIntro, setShowIntro] = useState(true);
  const [introWelcomeName, setIntroWelcomeName] = useState(null);

  // Modals state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingSong, setEditingSong] = useState(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isFriendsModalOpen, setIsFriendsModalOpen] = useState(false);
  const [pendingAccessCount, setPendingAccessCount] = useState(0);

  // Stage mode state
  const [isStageModeOpen, setIsStageModeOpen] = useState(false);
  const [stageSongIndex, setStageSongIndex] = useState(0);
  const [stageCustomPlaylist, setStageCustomPlaylist] = useState(null); // for playing friend's songs
  const [stageCustomCategories, setStageCustomCategories] = useState(null);

  // Initial user check via Supabase Auth session
  useEffect(() => {
    async function init() {
      try {
        const verified = await apiGetMe();
        if (verified) {
          setCurrentUser(verified);
          setIsAuthModalOpen(false);
          await loadUserData();
        } else {
          setCurrentUser(null);
          localStorage.removeItem('musician_active_user');
          setIsAuthModalOpen(true);
        }
      } catch (err) {
        console.warn('Session verification failed:', err);
        setCurrentUser(null);
        setIsAuthModalOpen(true);
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, []);

  const refreshPendingAccessCount = async () => {
    try {
      const data = await apiGetAccessRequests();
      setPendingAccessCount(data?.pendingCount || 0);
    } catch {
      // Silently ignore background refresh failures
    }
  };

  useEffect(() => {
    if (!currentUser?.id) {
      setPendingAccessCount(0);
      return;
    }

    refreshPendingAccessCount();
    const unsubscribe = apiSubscribeAccessChanges(currentUser.id, () => {
      refreshPendingAccessCount();
    });
    const interval = setInterval(refreshPendingAccessCount, 30000);
    const onFocus = () => refreshPendingAccessCount();
    window.addEventListener('focus', onFocus);

    return () => {
      unsubscribe();
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [currentUser?.id]);

  const loadUserData = async () => {
    setIsLoading(true);
    try {
      const [cats, sngs] = await Promise.all([apiGetCategories(), apiGetSongs()]);
      setCategories(cats || []);
      setSongs(sngs || []);
      setSelectedCategoryId(null);
      refreshPendingAccessCount();
    } catch (err) {
      console.error('Failed to load user data from server:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSuccess = async (user) => {
    setCurrentUser(user);
    setIsAuthModalOpen(false);
    setIntroWelcomeName(user?.name || user?.username || null);
    setShowIntro(true);
    await loadUserData();
  };

  const handleLogout = async () => {
    await apiLogout();
    setCurrentUser(null);
    setSongs([]);
    setCategories([]);
    setPendingAccessCount(0);
    setIsProfileModalOpen(false);
    setIsAuthModalOpen(true);
  };

  // Filtered songs
  const filteredSongs = useMemo(() => {
    let result = songs;

    if (selectedCategoryId) {
      result = result.filter((s) => s.categoryId === selectedCategoryId);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      result = result.filter((s) => {
        return (
          s.title?.toLowerCase().includes(q) ||
          s.artist?.toLowerCase().includes(q) ||
          s.key?.toLowerCase().includes(q) ||
          s.bpm?.toLowerCase().includes(q) ||
          s.notes?.toLowerCase().includes(q) ||
          s.content?.toLowerCase().includes(q)
        );
      });
    }

    return result;
  }, [songs, selectedCategoryId, searchTerm]);

  // Song operations
  const handleSaveSong = async (songData) => {
    try {
      const saved = await apiSaveSong(songData);
      setSongs((prev) => {
        const idx = prev.findIndex((s) => s.id === saved.id);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = saved;
          return updated;
        }
        return [saved, ...prev];
      });
    } catch (err) {
      alert('Şarkı kaydedilirken bir hata oluştu: ' + err.message);
    }
  };

  const handleDeleteSong = async (id) => {
    if (window.confirm('Bu şarkıyı repertuvardan silmek istediğine emin misin?')) {
      try {
        await apiDeleteSong(id);
        setSongs((prev) => prev.filter((s) => s.id !== id));
      } catch (err) {
        alert('Şarkı silinirken hata oluştu: ' + err.message);
      }
    }
  };

  const handleEditSong = (song) => {
    setEditingSong(song);
    setIsEditorOpen(true);
  };

  const handleOpenAddModal = () => {
    setEditingSong(null);
    setIsEditorOpen(true);
  };

  // Category operations
  const handleSaveCategory = async (categoryData) => {
    try {
      const saved = await apiSaveCategory(categoryData);
      setCategories((prev) => {
        const idx = prev.findIndex((c) => c.id === saved.id);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = saved;
          return updated;
        }
        return [...prev, saved];
      });
    } catch (err) {
      alert('Kategori kaydedilemedi: ' + err.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await apiDeleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setSongs((prev) => prev.filter((s) => s.categoryId !== id));
      if (selectedCategoryId === id) {
        setSelectedCategoryId(null);
      }
    } catch (err) {
      alert('Kategori silinemedi: ' + err.message);
    }
  };

  // Stage mode triggers
  const handleStartStageFromSong = (song) => {
    const idx = filteredSongs.findIndex((s) => s.id === song.id);
    setStageCustomPlaylist(null);
    setStageCustomCategories(null);
    setStageSongIndex(idx !== -1 ? idx : 0);
    setIsStageModeOpen(true);
  };

  const handleStartStageGeneral = () => {
    if (filteredSongs.length > 0) {
      setStageCustomPlaylist(null);
      setStageCustomCategories(null);
      setStageSongIndex(0);
      setIsStageModeOpen(true);
    }
  };

  const handleLaunchStageWithFriendSong = (song, friendSongs, friendCategories) => {
    const idx = friendSongs.findIndex((s) => s.id === song.id);
    setStageCustomPlaylist(friendSongs);
    setStageCustomCategories(friendCategories);
    setStageSongIndex(idx !== -1 ? idx : 0);
    setIsStageModeOpen(true);
  };

  const handleSongCopied = (copiedSong) => {
    setSongs((prev) => [copiedSong, ...prev]);
  };

  // Export / Backup
  const handleExportBackup = () => {
    const data = {
      user: currentUser ? { username: currentUser.username, name: currentUser.name } : null,
      categories,
      songs,
      exportDate: new Date().toISOString(),
      version: '3.0-cloud',
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentUser?.username || 'repertuvar'}-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import Backup
  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target.result);
        const catIdMap = new Map();
        if (data.categories && Array.isArray(data.categories)) {
          for (const cat of data.categories) {
            const existingMatch = categories.find(
              (c) => c.name.toLowerCase() === (cat.name || '').trim().toLowerCase()
            );
            if (existingMatch) {
              catIdMap.set(cat.id, existingMatch.id);
            } else {
              const savedCat = await apiSaveCategory({
                name: cat.name,
                color: cat.color,
              });
              catIdMap.set(cat.id, savedCat.id);
            }
          }
        }
        if (data.songs && Array.isArray(data.songs)) {
          for (const song of data.songs) {
            await apiSaveSong({
              ...song,
              id: undefined,
              categoryId: catIdMap.get(song.categoryId) || categories[0]?.id || null,
            });
          }
        }
        await loadUserData();
        alert('Repertuvar başarıyla içe aktarıldı ve buluta senkronize edildi!');
      } catch (err) {
        alert('Dosya okunurken bir hata oluştu: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  if (isLoading && !currentUser) {
    return (
      <div className="min-h-screen bg-[#0b1120] bg-stage-mesh flex flex-col items-center justify-center text-white gap-4">
        <div className="w-12 h-12 border-4 border-amber-400 border-t-teal-300 rounded-full animate-spin shadow-[0_0_24px_rgba(251,191,36,0.3)]" />
        <p className="text-sm font-bold text-slate-300 tracking-wide">Sunucuya bağlanıyor...</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0b1120] bg-stage-mesh text-slate-100 flex flex-col selection:bg-amber-400 selection:text-slate-950">
      {/* Animated Floating Aurora Orbs */}
      <AmbientBackdrop />

      {/* Cinematic Opening / Welcome Reveal */}
      {showIntro && (
        <CinematicIntro
          welcomeName={introWelcomeName}
          onComplete={() => {
            setShowIntro(false);
            setIntroWelcomeName(null);
          }}
        />
      )}

      {/* Navbar */}
      <Navbar
        currentUser={currentUser}
        onLogout={handleLogout}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onOpenAddModal={handleOpenAddModal}
        onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
        onOpenFriendsModal={() => setIsFriendsModalOpen(true)}
        onStartStageMode={handleStartStageGeneral}
        songCount={songs.length}
        pendingAccessCount={pendingAccessCount}
      />

      {/* Category Filter Horizontal Pills */}
      <CategoryBar
        categories={categories}
        selectedCategory={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
        onQuickAddCategory={() => setIsCategoryModalOpen(true)}
        songs={songs}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 sm:pb-10">
        {/* Uplifting Studio Hero Welcome Panel */}
        {currentUser && !searchTerm && (
          <section className="card-reveal relative mb-6 rounded-3xl glass-panel-gold overflow-hidden p-4 sm:p-6">
            <div className="animated-accent-strip absolute top-0 left-0 right-0 h-[2px] opacity-75" />
            <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-teal-400/18 blur-3xl pointer-events-none" />
            <div className="absolute -left-10 -bottom-14 w-56 h-56 rounded-full bg-amber-400/16 blur-3xl pointer-events-none" />

            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-400/15 border border-teal-300/30 text-[10px] font-black uppercase tracking-widest text-teal-200">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Stüdyo &amp; Sahne Hazır</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight truncate">
                  Hoş geldin,{' '}
                  <span className="bg-gradient-to-r from-amber-300 via-amber-200 to-teal-300 bg-clip-text text-transparent">
                    {currentUser.name}
                  </span>
                </h1>
                <p className="text-xs text-slate-300/90">
                  {currentUser.instrument || 'Müzisyen'} • Repertuvarın senkronize ve sahneye çıkmaya hazır.
                </p>
              </div>

              {/* Studio Stat Pills */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#0c152a]/70 border border-white/12 backdrop-blur-md">
                  <Music2 className="w-4 h-4 text-amber-300" />
                  <div>
                    <div className="text-sm font-black text-white leading-none font-mono">{songs.length}</div>
                    <div className="text-[10px] font-semibold text-slate-400 mt-0.5">Şarkı</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#0c152a]/70 border border-white/12 backdrop-blur-md">
                  <Layers className="w-4 h-4 text-sky-300" />
                  <div>
                    <div className="text-sm font-black text-white leading-none font-mono">{categories.length}</div>
                    <div className="text-[10px] font-semibold text-slate-400 mt-0.5">Kategori</div>
                  </div>
                </div>

                {pendingAccessCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsFriendsModalOpen(true)}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-rose-500/20 to-amber-500/20 hover:from-rose-500/30 hover:to-amber-500/30 border border-rose-400/45 text-rose-200 transition-all hover:-translate-y-0.5 active:scale-95"
                  >
                    <Bell className="w-4 h-4 text-rose-300 animate-pulse" />
                    <div className="text-left">
                      <div className="text-xs font-black text-white leading-none">
                        {pendingAccessCount} Yeni İstek
                      </div>
                      <div className="text-[10px] text-rose-200/90 mt-0.5">İncele</div>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Info header & Backup Controls */}
        <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-teal-300" />
              {selectedCategoryId
                ? `${categories.find((c) => c.id === selectedCategoryId)?.name || 'Kategori'}`
                : `${currentUser?.name ? `${currentUser.name} Repertuvarı` : 'Tüm Şarkılar'}`}
              <span className="text-[11px] font-bold text-amber-300 font-mono">
                ({filteredSongs.length})
              </span>
            </h2>
            {searchTerm && (
              <span className="text-[11px] text-teal-200 font-semibold bg-teal-400/15 px-2.5 py-0.5 rounded-lg border border-teal-400/30 truncate max-w-[160px]">
                &quot;{searchTerm}&quot;
              </span>
            )}
          </div>

          {/* Backup / Export Buttons (Desktop) */}
          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={handleExportBackup}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] text-[11px] font-semibold text-slate-300 hover:text-white border border-white/10 transition-all hover:-translate-y-0.5"
              title="Repertuvarını yedekle"
            >
              <Download className="w-3.5 h-3.5 text-sky-300" />
              <span>Yedek İndir</span>
            </button>

            <label
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] text-[11px] font-semibold text-slate-300 hover:text-white border border-white/10 transition-all hover:-translate-y-0.5 cursor-pointer"
              title="Yedek dosyasından şarkı yükle"
            >
              <Upload className="w-3.5 h-3.5 text-teal-300" />
              <span>Yedek Yükle</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Songs Grid */}
        {filteredSongs.length > 0 ? (
          <div
            key={`${selectedCategoryId || 'all'}-${searchTerm ? 'search' : 'browse'}`}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {filteredSongs.map((song, idx) => {
              const cat = categories.find((c) => c.id === song.categoryId);
              return (
                <SongCard
                  key={song.id}
                  song={song}
                  category={cat}
                  index={idx}
                  onPlay={() => handleStartStageFromSong(song)}
                  onEdit={() => handleEditSong(song)}
                  onDelete={() => handleDeleteSong(song.id)}
                />
              );
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="panel-enter flex flex-col items-center justify-center py-16 px-4 text-center border-2 border-dashed border-white/15 rounded-3xl glass-card">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400/20 to-teal-400/20 border border-amber-300/30 text-amber-300 flex items-center justify-center mb-4 shadow-[0_0_24px_rgba(251,191,36,0.18)]">
              <Music2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-black text-white uppercase tracking-wide">
              {searchTerm ? 'Şarkı Bulunamadı' : 'Bu Kategoride Henüz Şarkın Yok'}
            </h3>
            <p className="text-xs text-slate-300 max-w-xs mt-1.5 mb-5 leading-relaxed">
              İnternetten aldığın akor ekran görüntüsünü yapıştır veya hemen sözlerini yazarak kendi repertuvarına ekle.
            </p>
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 hover:brightness-110 text-slate-950 text-xs font-black shadow-[0_8px_24px_rgba(245,158,11,0.35)] hover:-translate-y-0.5 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Hemen Şarkı Ekle</span>
            </button>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Navigation */}
      <MobileBottomNav
        onOpenAddModal={handleOpenAddModal}
        onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
        onOpenFriendsModal={() => setIsFriendsModalOpen(true)}
        onStartStageMode={handleStartStageGeneral}
        onResetCategoryFilter={() => setSelectedCategoryId(null)}
        selectedCategory={selectedCategoryId}
        songCount={songs.length}
        pendingAccessCount={pendingAccessCount}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        currentUser={currentUser}
      />

      {/* Modals */}
      <AuthModal isOpen={isAuthModalOpen} onLoginSuccess={handleLoginSuccess} />

      <SongEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        onSave={handleSaveSong}
        categories={categories}
        initialSong={editingSong}
        activeCategoryId={selectedCategoryId}
      />

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        onSaveCategory={handleSaveCategory}
        onDeleteCategory={handleDeleteCategory}
        songs={songs}
      />

      {/* Mobile User Profile & Switcher Modal */}
      {isProfileModalOpen && (
        <div className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060c1a]/80 backdrop-blur-xl sm:hidden">
          <div className="panel-enter glass-panel rounded-3xl overflow-hidden w-full max-w-xs text-center">
            <div className="animated-accent-strip h-1 w-full" />
            <div className="p-6 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400/20 to-teal-400/20 border border-amber-300/30 text-amber-300 flex items-center justify-center mx-auto">
                <UserCircle className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-black uppercase text-white">
                  {currentUser?.name || 'Müzisyen'}
                </h3>
                <p className="text-xs text-teal-300 font-semibold mt-0.5">
                  @{currentUser?.username} • {currentUser?.instrument}
                </p>
                <p className="text-[11px] text-slate-300 mt-1">
                  Kayıtlı Şarkı: <span className="font-bold text-white">{songs.length}</span>
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <button
                  onClick={handleExportBackup}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <Download className="w-4 h-4 text-sky-300" />
                  <span>Repertuvarı Yedekle (İndir)</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-950/60 text-rose-200 border border-rose-500/35 font-black text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Çıkış Yap / Hesap Değiştir</span>
                </button>
              </div>

              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="text-xs text-slate-400 hover:text-white pt-1 block mx-auto"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      <FriendsModal
        isOpen={isFriendsModalOpen}
        onClose={() => {
          setIsFriendsModalOpen(false);
          refreshPendingAccessCount();
        }}
        onLaunchStageWithFriendSong={handleLaunchStageWithFriendSong}
        onSongCopied={handleSongCopied}
        currentUserId={currentUser?.id}
        onPendingCountChange={setPendingAccessCount}
      />

      {/* Stage Live Mode View */}
      {isStageModeOpen && (
        <StageModeView
          songs={stageCustomPlaylist || filteredSongs}
          currentSongIndex={stageSongIndex}
          onSelectSongIndex={setStageSongIndex}
          onClose={() => {
            setIsStageModeOpen(false);
            setStageCustomPlaylist(null);
            setStageCustomCategories(null);
          }}
          categories={stageCustomCategories || categories}
        />
      )}

      {/* iOS / Android Web Install Guide Banner */}
      <InstallPromptBanner />
    </div>
  );
}
