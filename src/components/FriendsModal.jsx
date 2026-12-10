import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Users,
  User,
  ChevronRight,
  Copy,
  Check,
  Play,
  Search,
  ArrowLeft,
  Lock,
  Unlock,
  Clock,
  Send,
  Bell,
  ShieldCheck,
  XCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  apiGetMusicians,
  apiGetAccessRequests,
  apiRequestRepertoireAccess,
  apiRespondAccessRequest,
  apiDeleteAccessRequest,
  apiGetFriendRepertoire,
  apiCopySong,
  apiSubscribeAccessChanges,
} from '../services/api';

function formatRequestTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function FriendsModal({
  isOpen,
  onClose,
  onLaunchStageWithFriendSong,
  onSongCopied,
  currentUserId,
  onPendingCountChange,
}) {
  const [activeTab, setActiveTab] = useState('musicians'); // 'musicians' | 'requests'
  const [musicians, setMusicians] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);

  const [selectedFriend, setSelectedFriend] = useState(null);
  const [friendData, setFriendData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [copySuccessId, setCopySuccessId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCatId, setSelectedCatId] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error' | 'info', text: string }
  const selectedFriendRef = useRef(null);
  const friendDataRef = useRef(null);

  useEffect(() => {
    selectedFriendRef.current = selectedFriend;
    friendDataRef.current = friendData;
  }, [selectedFriend, friendData]);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab('musicians');
      setSelectedFriend(null);
      setFriendData(null);
      setSelectedCatId(null);
      setSearchTerm('');
      setFeedback(null);
      loadAll();
    }
  }, [isOpen]);

  // Live Realtime updates while modal is open (auto-shows new requests & auto-unlocks approved repertoires!)
  useEffect(() => {
    if (!isOpen || !currentUserId) return;

    const unsubscribe = apiSubscribeAccessChanges(currentUserId, async () => {
      const res = await loadAll({ silent: true });
      const activeFriend = selectedFriendRef.current;
      if (!activeFriend || !res?.musicians) return;

      const fresh = res.musicians.find((m) => m.id === activeFriend.id);
      if (!fresh) return;

      const isSelf = fresh.id === currentUserId || fresh.accessStatus === 'self';
      if (!isSelf && !friendDataRef.current && fresh.accessStatus === 'approved') {
        await openApprovedRepertoire(fresh);
        showFeedback('success', `${fresh.name} isteğini kabul etti! Repertuvar otomatik açıldı.`);
      } else if (!isSelf && friendDataRef.current && fresh.accessStatus !== 'approved') {
        setFriendData(null);
        setSelectedFriend(fresh);
        showFeedback('info', `${fresh.name} repertuvar erişim iznini kaldırdı.`);
      } else {
        setSelectedFriend(fresh);
      }
    });

    return () => unsubscribe();
  }, [isOpen, currentUserId]);

  const loadAll = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [musicianList, reqData] = await Promise.all([
        apiGetMusicians(),
        apiGetAccessRequests(),
      ]);
      const nextMusicians = musicianList || [];
      setMusicians(nextMusicians);
      setIncomingRequests(reqData?.incoming || []);
      setOutgoingRequests(reqData?.outgoing || []);
      if (onPendingCountChange) {
        onPendingCountChange(reqData?.pendingCount || 0);
      }
      return { musicians: nextMusicians, reqData };
    } catch (err) {
      console.error(err);
      showFeedback('error', err.message || 'Bilgiler yüklenemedi.');
      return null;
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const openApprovedRepertoire = async (musician) => {
    setSelectedFriend(musician);
    setFriendData(null);
    setSelectedCatId(null);
    setSearchTerm('');
    setLoading(true);
    try {
      const data = await apiGetFriendRepertoire(musician.id);
      setFriendData(data);
    } catch (err) {
      if (err.status === 403) {
        const updatedFriend = {
          ...musician,
          accessStatus: err.accessStatus || 'none',
          accessRequestId: err.accessRequestId || null,
        };
        setSelectedFriend(updatedFriend);
        setFriendData(null);
        await loadAll({ silent: true });
        showFeedback('info', err.message || 'Bu repertuvara erişim izniniz bulunmuyor.');
      } else {
        showFeedback('error', err.message || 'Repertuvar yüklenemedi.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMusician = async (musician) => {
    setFeedback(null);
    const isSelf = musician.id === currentUserId || musician.accessStatus === 'self';
    if (isSelf || musician.accessStatus === 'approved') {
      await openApprovedRepertoire(musician);
    } else {
      // Privacy gate: do not fetch repertoire, show permission request view
      setSelectedFriend(musician);
      setFriendData(null);
      setSelectedCatId(null);
      setSearchTerm('');
    }
  };

  const handleRequestAccess = async (musician) => {
    setActionLoadingId(musician.id);
    setFeedback(null);
    try {
      const result = await apiRequestRepertoireAccess(musician.id);
      const updated = {
        ...musician,
        accessStatus: result.status,
        accessRequestId: result.id,
      };
      await loadAll({ silent: true });

      if (result.status === 'approved') {
        await openApprovedRepertoire(updated);
        showFeedback('success', `${musician.name} repertuvarına erişiminiz zaten açık.`);
      } else {
        if (selectedFriend?.id === musician.id) {
          setSelectedFriend(updated);
        }
        showFeedback(
          'success',
          `${musician.name} adlı müzisyene repertuvar erişim isteği gönderildi. Onayladığında açılacaktır.`
        );
      }
    } catch (err) {
      showFeedback('error', err.message || 'İzin isteği gönderilemedi.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRefreshSelectedStatus = async () => {
    if (!selectedFriend) return;
    setActionLoadingId(selectedFriend.id);
    setFeedback(null);
    try {
      const res = await loadAll({ silent: true });
      const fresh = res?.musicians?.find((m) => m.id === selectedFriend.id);
      if (fresh) {
        setSelectedFriend(fresh);
        if (fresh.accessStatus === 'approved') {
          await openApprovedRepertoire(fresh);
          showFeedback('success', `${fresh.name} isteğinizi kabul etti! Repertuvar açıldı.`);
        } else if (fresh.accessStatus === 'rejected') {
          showFeedback('error', `${fresh.name} erişim isteğinizi reddetti.`);
        } else if (fresh.accessStatus === 'pending') {
          showFeedback('info', 'İstek hâlâ onay bekliyor.');
        } else {
          showFeedback('info', 'Erişim izni bulunmuyor. Yeni istek gönderebilirsiniz.');
        }
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRespondRequest = async (reqItem, action) => {
    setActionLoadingId(reqItem.id);
    setFeedback(null);
    try {
      await apiRespondAccessRequest(reqItem.id, action);
      await loadAll({ silent: true });
      if (action === 'approve') {
        showFeedback(
          'success',
          `${reqItem.requester?.name || 'Müzisyen'} artık repertuvarına erişebilir.`
        );
      } else {
        showFeedback(
          'info',
          `${reqItem.requester?.name || 'Müzisyen'} adlı müzisyenin erişim isteği reddedildi.`
        );
      }
    } catch (err) {
      showFeedback('error', err.message || 'İstek güncellenemedi.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteAccess = async (requestId, messageText) => {
    setActionLoadingId(requestId);
    setFeedback(null);
    try {
      await apiDeleteAccessRequest(requestId);
      const res = await loadAll({ silent: true });
      if (selectedFriend && selectedFriend.accessRequestId === requestId) {
        const fresh = res?.musicians?.find((m) => m.id === selectedFriend.id);
        setSelectedFriend(
          fresh || { ...selectedFriend, accessStatus: 'none', accessRequestId: null }
        );
        setFriendData(null);
      }
      if (messageText) showFeedback('info', messageText);
    } catch (err) {
      showFeedback('error', err.message || 'İşlem başarısız oldu.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCopy = async (songId) => {
    try {
      const copied = await apiCopySong(songId);
      setCopySuccessId(songId);
      setTimeout(() => setCopySuccessId(null), 2500);
      if (onSongCopied) onSongCopied(copied);
    } catch (err) {
      if (err.status === 403 && selectedFriend) {
        setFriendData(null);
        const res = await loadAll({ silent: true });
        const fresh = res?.musicians?.find((m) => m.id === selectedFriend.id);
        setSelectedFriend(
          fresh || { ...selectedFriend, accessStatus: 'none', accessRequestId: null }
        );
      }
      showFeedback('error', 'Şarkı kopyalanamadı: ' + err.message);
    }
  };

  if (!isOpen) return null;

  const pendingIncoming = incomingRequests.filter((r) => r.status === 'pending');
  const approvedIncoming = incomingRequests.filter((r) => r.status === 'approved');

  // Filter friend's songs
  const filteredSongs =
    friendData?.songs?.filter((s) => {
      const matchesCat = !selectedCatId || s.categoryId === selectedCatId;
      const matchesSearch =
        !searchTerm.trim() ||
        s.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.artist?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCat && matchesSearch;
    }) || [];

  const renderStatusBadge = (musician) => {
    const isSelf = musician.id === currentUserId || musician.accessStatus === 'self';
    if (isSelf) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-400/15 text-amber-200 border border-amber-400/35">
          Kendi Listen
        </span>
      );
    }
    if (musician.accessStatus === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-teal-400/15 text-teal-200 border border-teal-400/35">
          <Unlock className="w-3 h-3" />
          Erişim Açık
        </span>
      );
    }
    if (musician.accessStatus === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-400/15 text-amber-200 border border-amber-400/35">
          <Clock className="w-3 h-3" />
          Onay Bekliyor
        </span>
      );
    }
    if (musician.accessStatus === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-rose-500/15 text-rose-200 border border-rose-400/35">
          <XCircle className="w-3 h-3" />
          Reddedildi
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white/[0.06] text-slate-200 border border-white/15">
        <Lock className="w-3 h-3 text-amber-300" />
        İzin Gerekli
      </span>
    );
  };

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
        className="panel-enter relative w-full max-w-2xl glass-panel rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col my-auto"
      >
        <div className="animated-accent-strip h-1 w-full shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.09] bg-[#0c1428]/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {selectedFriend ? (
              <button
                onClick={() => {
                  setSelectedFriend(null);
                  setFriendData(null);
                  setFeedback(null);
                }}
                className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors mr-0.5 shrink-0"
                title="Geri Dön"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400/20 to-teal-400/20 border border-amber-300/30 text-amber-300 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black uppercase text-white tracking-wide truncate">
                {selectedFriend
                  ? friendData
                    ? `${selectedFriend.name} Repertuvarı`
                    : `${selectedFriend.name}`
                  : 'Müzisyen Arkadaşlarım'}
              </h2>
              <p className="text-[10px] text-slate-300 truncate">
                {selectedFriend
                  ? `@${selectedFriend.username} • ${selectedFriend.instrument || 'Müzisyen'}`
                  : 'Repertuvarlara erişmek için izin iste, onaylandığında şarkıları incele ve listene al'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Tabs (Only when browsing list / requests) */}
        {!selectedFriend && (
          <div className="px-5 pt-3 pb-2.5 border-b border-white/[0.08] bg-[#0a1224]/55 shrink-0">
            <div className="flex bg-[#091121] p-1 rounded-2xl border border-white/[0.09] gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('musicians');
                  setFeedback(null);
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all duration-300 ${
                  activeTab === 'musicians'
                    ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 font-black shadow-md shadow-amber-500/25'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Müzisyenler ({musicians.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('requests');
                  setFeedback(null);
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all duration-300 ${
                  activeTab === 'requests'
                    ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-sky-400 text-slate-950 font-black shadow-md shadow-teal-500/25'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>İzin İstekleri</span>
                {pendingIncoming.length > 0 && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-black flex items-center justify-center ${
                      activeTab === 'requests'
                        ? 'bg-slate-950 text-teal-300'
                        : 'bg-rose-500 text-white animate-pulse'
                    }`}
                  >
                    {pendingIncoming.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* Feedback Banner */}
          {feedback && (
            <div
              className={`tab-content-in px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-950/60 border-teal-400/45 text-teal-200'
                  : feedback.type === 'error'
                  ? 'bg-rose-950/60 border-rose-500/45 text-rose-200'
                  : 'bg-amber-950/50 border-amber-400/40 text-amber-200'
              }`}
            >
              <span>{feedback.text}</span>
              <button
                onClick={() => setFeedback(null)}
                className="text-current opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loading && (
            <div className="py-12 text-center text-xs text-slate-300 font-bold flex items-center justify-center gap-2">
              <div className="w-5 h-5 border-2 border-amber-400 border-t-teal-300 rounded-full animate-spin" />
              <span>Yükleniyor...</span>
            </div>
          )}

          {/* VIEW 1A: LIST OF MUSICIANS */}
          {!loading && !selectedFriend && activeTab === 'musicians' && (
            <div key="tab-musicians" className="tab-content-in space-y-3">
              {/* Alert Banner for Pending Incoming Requests */}
              {pendingIncoming.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-400/18 via-rose-400/12 to-teal-400/15 border border-amber-400/45 hover:border-amber-300 transition-all hover:-translate-y-0.5 flex items-center justify-between gap-3 text-left shadow-lg shadow-amber-500/10"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4 animate-pulse" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-amber-200">
                        {pendingIncoming.length} yeni repertuvar erişim isteğin var!
                      </div>
                      <div className="text-[11px] text-slate-200 truncate">
                        İstekleri onaylamak veya reddetmek için tıkla
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
                </button>
              )}

              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Kayıtlı Müzisyenler ({musicians.length})
                </p>
                <button
                  type="button"
                  onClick={() => loadAll()}
                  className="flex items-center gap-1 text-[11px] font-semibold text-slate-300 hover:text-teal-300 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Yenile</span>
                </button>
              </div>

              {musicians.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs italic">
                  Henüz başka müzisyen bulunamadı.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {musicians.map((m, idx) => {
                    const isSelf = m.id === currentUserId || m.accessStatus === 'self';
                    const isApproved = m.accessStatus === 'approved';
                    return (
                      <div
                        key={m.id}
                        style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
                        onClick={() => handleSelectMusician(m)}
                        className={`card-reveal p-4 rounded-2xl border transition-all duration-300 cursor-pointer flex flex-col justify-between gap-3 hover:-translate-y-1 ${
                          isSelf
                            ? 'bg-[#0b1326]/70 border-white/10 hover:border-white/25'
                            : isApproved
                            ? 'bg-[#0c1a2e]/85 hover:bg-[#10223b] border-teal-400/35 hover:border-teal-300/70 shadow-md shadow-teal-500/10 group'
                            : 'bg-[#0d172d]/80 hover:bg-[#13213e] border-white/10 hover:border-amber-400/50 group'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors font-black ${
                                isApproved
                                  ? 'bg-teal-400/15 text-teal-300 border border-teal-400/30'
                                  : 'bg-white/[0.07] group-hover:bg-amber-400/20 text-slate-200 group-hover:text-amber-300 border border-white/10'
                              }`}
                            >
                              <User className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-black text-white group-hover:text-amber-300 uppercase transition-colors flex items-center gap-1.5 min-w-0">
                                <span className="truncate">{m.name}</span>
                                {isSelf && (
                                  <span className="shrink-0 text-[9px] bg-amber-400/15 text-amber-200 px-1.5 py-0.5 rounded font-bold lowercase">
                                    sen
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-300/85 truncate mt-0.5">
                                {m.instrument || 'Müzisyen'}
                              </div>
                            </div>
                          </div>

                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
                          {renderStatusBadge(m)}
                          <span className="text-[10px] font-bold text-sky-200 bg-sky-400/10 px-2 py-0.5 rounded-lg border border-sky-400/20 font-mono">
                            {m.songCount} Parça
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* VIEW 1B: ACCESS REQUESTS MANAGEMENT TAB */}
          {!loading && !selectedFriend && activeTab === 'requests' && (
            <div key="tab-requests" className="tab-content-in space-y-6">
              {/* 1. Pending Incoming Requests */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  <span>Gelen Erişim İstekleri ({pendingIncoming.length})</span>
                </h3>

                {pendingIncoming.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-[#0a1224]/60 border border-white/[0.08] text-xs text-slate-400 text-center">
                    Şu anda onay bekleyen bir erişim isteğin yok.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {pendingIncoming.map((req) => {
                      const busy = actionLoadingId === req.id;
                      return (
                        <div
                          key={req.id}
                          className="p-4 rounded-2xl bg-[#0c162d]/90 border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md shadow-amber-500/10"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-amber-400/18 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                              <User className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-black text-white uppercase truncate">
                                {req.requester?.name}
                              </div>
                              <div className="text-[11px] text-slate-300 truncate">
                                @{req.requester?.username} • {req.requester?.instrument || 'Müzisyen'}
                              </div>
                              <div className="text-[10px] text-amber-300/90 mt-0.5">
                                Repertuvarına erişim izni istiyor • {formatRequestTime(req.updatedAt)}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRespondRequest(req, 'approve')}
                              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-110 text-slate-950 text-xs font-black shadow-md shadow-teal-500/25 active:scale-95 transition-all disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>Kabul Et</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRespondRequest(req, 'reject')}
                              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 text-rose-200 border border-rose-500/45 text-xs font-bold active:scale-95 transition-all disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reddet</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Granted Access (Users who can currently view MY repertoire) */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Repertuvarıma Erişimi Olanlar ({approvedIncoming.length})</span>
                </h3>

                {approvedIncoming.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-[#0a1224]/60 border border-white/[0.08] text-xs text-slate-400 text-center">
                    Henüz kimseye repertuvar erişim izni vermedin.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {approvedIncoming.map((req) => {
                      const busy = actionLoadingId === req.id;
                      return (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-2xl bg-[#0c162d]/80 border border-white/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white uppercase truncate">
                              {req.requester?.name}
                            </div>
                            <div className="text-[11px] text-slate-300 truncate">
                              @{req.requester?.username} • {req.requester?.instrument || 'Müzisyen'}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleDeleteAccess(
                                req.id,
                                `${req.requester?.name || 'Müzisyen'} adlı müzisyenin erişim izni kaldırıldı.`
                              )
                            }
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-rose-950/75 text-slate-200 hover:text-rose-200 border border-white/12 hover:border-rose-400/45 text-[11px] font-bold transition-all shrink-0 disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Erişimi Kaldır</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Outgoing Requests (Requests I sent to others) */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" />
                  <span>Gönderdiğim İstekler ({outgoingRequests.length})</span>
                </h3>

                {outgoingRequests.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-[#0a1224]/60 border border-white/[0.08] text-xs text-slate-400 text-center">
                    Henüz başka bir müzisyene erişim isteği göndermedin.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {outgoingRequests.map((req) => {
                      const busy = actionLoadingId === req.id || actionLoadingId === req.ownerId;
                      const ownerMusician = musicians.find((m) => m.id === req.ownerId) || {
                        id: req.ownerId,
                        name: req.owner?.name,
                        username: req.owner?.username,
                        instrument: req.owner?.instrument,
                        accessStatus: req.status,
                        accessRequestId: req.id,
                      };

                      return (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-2xl bg-[#0c162d]/80 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-black text-white uppercase truncate">
                                {req.owner?.name}
                              </span>
                              {req.status === 'approved' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-400/15 text-teal-200 border border-teal-400/35">
                                  Onaylandı
                                </span>
                              )}
                              {req.status === 'pending' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-400/15 text-amber-200 border border-amber-400/35">
                                  Onay Bekliyor
                                </span>
                              )}
                              {req.status === 'rejected' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-200 border border-rose-400/35">
                                  Reddedildi
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-300 truncate mt-0.5">
                              @{req.owner?.username} • {formatRequestTime(req.updatedAt)}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            {req.status === 'approved' && (
                              <button
                                type="button"
                                onClick={() => openApprovedRepertoire(ownerMusician)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-110 text-slate-950 text-[11px] font-black transition-all"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                                <span>Repertuvarı Aç</span>
                              </button>
                            )}
                            {req.status === 'pending' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleDeleteAccess(req.id, 'Gönderilen erişim isteği iptal edildi.')
                                }
                                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/12 text-[11px] font-bold transition-all disabled:opacity-50"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>İptal Et</span>
                              </button>
                            )}
                            {req.status === 'rejected' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleRequestAccess(ownerMusician)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 text-slate-950 text-[11px] font-black transition-all disabled:opacity-50"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Tekrar İste</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 2A: PRIVACY ACCESS GATE (When not approved) */}
          {!loading && selectedFriend && !friendData && (
            <div
              key={`gate-${selectedFriend.id}-${selectedFriend.accessStatus}`}
              className="tab-content-in py-8 px-4 flex flex-col items-center justify-center text-center"
            >
              <div
                className={`w-18 h-18 rounded-3xl flex items-center justify-center mb-4 border shadow-lg ${
                  selectedFriend.accessStatus === 'pending'
                    ? 'bg-amber-400/15 text-amber-300 border-amber-400/40 shadow-amber-500/15'
                    : selectedFriend.accessStatus === 'rejected'
                    ? 'bg-rose-500/15 text-rose-300 border-rose-400/40 shadow-rose-500/15'
                    : 'bg-gradient-to-tr from-amber-400/18 to-teal-400/18 text-amber-300 border-amber-300/35 shadow-amber-500/15'
                }`}
              >
                {selectedFriend.accessStatus === 'pending' ? (
                  <Clock className="w-8 h-8" />
                ) : selectedFriend.accessStatus === 'rejected' ? (
                  <XCircle className="w-8 h-8" />
                ) : (
                  <Lock className="w-8 h-8" />
                )}
              </div>

              <h3 className="text-base font-black text-white uppercase tracking-wide">
                {selectedFriend.accessStatus === 'pending'
                  ? 'Erişim İsteği Gönderildi'
                  : selectedFriend.accessStatus === 'rejected'
                  ? 'Erişim İsteği Reddedildi'
                  : 'Repertuvar Gizli'}
              </h3>

              <p className="text-xs text-slate-300 max-w-sm mt-2 leading-relaxed">
                {selectedFriend.accessStatus === 'pending' ? (
                  <>
                    <span className="text-white font-bold">{selectedFriend.name}</span> adlı müzisyene
                    izin isteğin iletildi. İsteğini kabul ettiğinde repertuvarı otomatik olarak
                    açılacaktır.
                  </>
                ) : selectedFriend.accessStatus === 'rejected' ? (
                  <>
                    <span className="text-white font-bold">{selectedFriend.name}</span> önceki erişim
                    isteğini reddetti. Dilersen yeniden izin isteği gönderebilirsin.
                  </>
                ) : (
                  <>
                    Gizlilik gereği{' '}
                    <span className="text-white font-bold">{selectedFriend.name}</span> adlı
                    müzisyenin repertuvarı kilitlidir. Şarkılarını görmek ve listene almak için izin
                    isteği göndermelisin.
                  </>
                )}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                {selectedFriend.accessStatus === 'pending' ? (
                  <>
                    <button
                      type="button"
                      disabled={actionLoadingId === selectedFriend.id}
                      onClick={handleRefreshSelectedStatus}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 hover:brightness-110 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/25 hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${
                          actionLoadingId === selectedFriend.id ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Onay Durumunu Kontrol Et</span>
                    </button>

                    {selectedFriend.accessRequestId && (
                      <button
                        type="button"
                        disabled={actionLoadingId === selectedFriend.accessRequestId}
                        onClick={() =>
                          handleDeleteAccess(
                            selectedFriend.accessRequestId,
                            'Erişim isteği iptal edildi.'
                          )
                        }
                        className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-slate-200 text-xs font-bold border border-white/15 active:scale-95 transition-all disabled:opacity-50"
                      >
                        <X className="w-4 h-4" />
                        <span>İsteği İptal Et</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={actionLoadingId === selectedFriend.id}
                    onClick={() => handleRequestAccess(selectedFriend)}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 hover:brightness-110 text-slate-950 text-xs font-black uppercase tracking-wider shadow-[0_10px_28px_rgba(245,158,11,0.35)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {actionLoadingId === selectedFriend.id
                        ? 'Gönderiliyor...'
                        : selectedFriend.accessStatus === 'rejected'
                        ? 'Tekrar Repertuvara Eriş İzni İste'
                        : 'Repertuvara Eriş (İzin Gönder)'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* VIEW 2B: SELECTED FRIEND'S APPROVED REPERTOIRE */}
          {!loading && selectedFriend && friendData && (
            <div key={`rep-${selectedFriend.id}`} className="tab-content-in space-y-4">
              {/* Filter & Search Bar in Friend's Songs */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-teal-300" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`${selectedFriend.name} şarkılarında ara...`}
                    className="w-full bg-[#0a1224]/90 border border-white/12 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-400/80 focus:ring-2 focus:ring-teal-400/20 transition-all"
                  />
                </div>

                {/* Categories */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    onClick={() => setSelectedCatId(null)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                      selectedCatId === null
                        ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black'
                        : 'bg-white/[0.06] text-slate-300 hover:text-white border border-white/10'
                    }`}
                  >
                    Tümü ({friendData.songs.length})
                  </button>
                  {friendData.categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCatId(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                        selectedCatId === c.id
                          ? 'bg-gradient-to-r from-teal-400 to-sky-400 text-slate-950 font-black'
                          : 'bg-white/[0.06] text-slate-300 hover:text-white border border-white/10'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Friend's Song List */}
              {filteredSongs.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs italic">
                  Bu aramaya uygun şarkı bulunamadı.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredSongs.map((song, idx) => {
                    const cat = friendData.categories.find((c) => c.id === song.categoryId);
                    const isCopied = copySuccessId === song.id;

                    return (
                      <div
                        key={song.id}
                        style={{ animationDelay: `${Math.min(idx * 40, 280)}ms` }}
                        className="card-reveal p-3.5 rounded-2xl bg-[#0c162d]/85 border border-white/10 hover:border-teal-400/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            {cat && (
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-md text-white uppercase"
                                style={{ backgroundColor: cat.color || '#f59e0b' }}
                              >
                                {cat.name}
                              </span>
                            )}
                            {song.key && (
                              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-200 border border-amber-400/35 font-mono">
                                Ton: {song.key}
                              </span>
                            )}
                            {song.bpm && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-400/15 text-sky-200 border border-sky-400/35 font-mono">
                                {song.bpm} BPM
                              </span>
                            )}
                          </div>

                          <h4 className="text-sm font-black text-white uppercase tracking-wide truncate">
                            {song.title}
                          </h4>
                          {song.artist && (
                            <p className="text-[11px] text-slate-300 uppercase mt-0.5 truncate">
                              {song.artist}
                            </p>
                          )}
                        </div>

                        {/* Actions: Stage & Copy */}
                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            onClick={() => {
                              onLaunchStageWithFriendSong(
                                song,
                                friendData.songs,
                                friendData.categories
                              );
                              onClose();
                            }}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-400/15 text-teal-200 hover:bg-teal-400 hover:text-slate-950 border border-teal-400/35 text-xs font-black transition-all active:scale-95"
                            title="Bu şarkıyla sahne görünümünü aç"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Sahne</span>
                          </button>

                          <button
                            onClick={() => handleCopy(song.id)}
                            disabled={isCopied}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all active:scale-95 ${
                              isCopied
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 text-slate-950 shadow-md shadow-amber-500/25'
                            }`}
                            title="Bu şarkıyı kendi repertuvarına kopyala"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{isCopied ? 'Kopyalandı!' : 'Listeme Al'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
