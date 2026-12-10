import React, { useState } from 'react';
import { Lock, User, Disc, Sparkles } from 'lucide-react';
import { apiLogin, apiRegister } from '../services/api';

export default function AuthModal({ isOpen, onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [instrument, setInstrument] = useState('Bağlama / Solist');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        if (!username.trim() || !password.trim() || !name.trim()) {
          throw new Error('Lütfen tüm zorunlu alanları doldurun.');
        }
        const data = await apiRegister({
          username,
          password,
          name,
          instrument,
        });
        onLoginSuccess(data.user);
      } else {
        if (!username.trim() || !password.trim()) {
          throw new Error('Kullanıcı adı ve şifrenizi girin.');
        }
        const data = await apiLogin(username, password);
        onLoginSuccess(data.user);
      }
    } catch (err) {
      setError(err.message || 'İşlem başarısız oldu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070d1c]/80 backdrop-blur-2xl overflow-y-auto">
      {/* Uplifting Ambient Aurora Orbs behind Auth Card */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="aurora-orb-1 absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-amber-400/18 blur-[110px]" />
        <div className="aurora-orb-2 absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-teal-400/18 blur-[110px]" />
        <div className="aurora-orb-3 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-sky-400/10 blur-[120px]" />
      </div>

      <div className="panel-enter relative w-full max-w-md glass-panel rounded-3xl overflow-hidden">
        {/* Animated Luminous Top Strip */}
        <div className="animated-accent-strip h-1 w-full" />

        <div className="relative p-6 sm:p-8">
          {/* Soft Inner Glow */}
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-56 h-40 bg-gradient-to-b from-amber-400/20 via-teal-400/10 to-transparent rounded-full blur-3xl pointer-events-none" />

          {/* Brand Header */}
          <div className="text-center mb-6 relative">
            <div className="relative w-18 h-18 mx-auto mb-4 flex items-center justify-center">
              <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-amber-400/35 via-teal-400/25 to-sky-400/30 blur-xl" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 via-amber-300 to-teal-300 p-[2px] shadow-[0_0_32px_rgba(251,191,36,0.38)]">
                <div className="w-full h-full rounded-[14px] bg-gradient-to-br from-[#17233f] via-[#0f182e] to-[#13293a] flex items-center justify-center">
                  <Disc className="w-8 h-8 text-amber-300 stroke-[2.2] animate-spin-slow" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-white via-amber-100 to-teal-100 bg-clip-text text-transparent">
                DNC
              </span>
              <span className="text-base font-extrabold tracking-[0.26em] bg-gradient-to-r from-amber-300 to-teal-300 bg-clip-text text-transparent uppercase">
                MUSIC
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.09] mt-1">
              <Sparkles className="w-3 h-3 text-teal-300" />
              <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">
                Sahne &amp; Repertuvar Sistemi
              </p>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="flex bg-[#0a1122]/85 p-1 rounded-2xl mb-6 border border-white/[0.09] relative shadow-inner">
            <button
              type="button"
              onClick={() => {
                setIsRegister(false);
                setError('');
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all duration-300 ${
                !isRegister
                  ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-[0_6px_20px_rgba(245,158,11,0.35)] font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegister(true);
                setError('');
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all duration-300 ${
                isRegister
                  ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-sky-400 text-slate-950 shadow-[0_6px_20px_rgba(45,212,191,0.35)] font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Yeni Müzisyen Kaydı
            </button>
          </div>

          {error && (
            <div className="tab-content-in mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 font-semibold text-center">
              ⚠️ {error}
            </div>
          )}

          {/* Animated Form */}
          <form
            key={isRegister ? 'register-form' : 'login-form'}
            onSubmit={handleSubmit}
            className="tab-content-in space-y-3.5 relative"
          >
            {isRegister && (
              <>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Ad Soyad / Sahne Adı
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn: Hasan Yılmaz"
                    className="w-full bg-[#0a1224]/90 border border-slate-700/70 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-400/80 focus:ring-2 focus:ring-teal-400/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Enstrüman / Rol
                  </label>
                  <select
                    value={instrument}
                    onChange={(e) => setInstrument(e.target.value)}
                    className="w-full bg-[#0a1224]/90 border border-slate-700/70 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white focus:outline-none focus:border-teal-400/80 focus:ring-2 focus:ring-teal-400/20 transition-all"
                  >
                    <option value="Bağlama / Solist">Bağlama &amp; Solist</option>
                    <option value="Klavye / Piyanist">Klavye &amp; Piyanist</option>
                    <option value="Davul / Ritim">Davul / Ritim / Perküsyon</option>
                    <option value="Klarnet / Zurna">Klarnet &amp; Zurna</option>
                    <option value="Gitar & Bas">Gitar &amp; Bas</option>
                    <option value="Solist">Solist</option>
                    <option value="Diğer">Diğer Müzisyen</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Kullanıcı Adı
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Kullanıcı adınız"
                  className="w-full bg-[#0a1224]/90 border border-slate-700/70 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/20 lowercase transition-all"
                />
              </div>
              {isRegister && (
                <p className="text-[10px] text-slate-400 mt-1">
                  En az 3 karakter; yalnızca küçük harf (a-z), rakam ve . _ - kullanın.
                </p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Şifre
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={isRegister ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? 'En az 6 karakter' : '••••••'}
                  className="w-full bg-[#0a1224]/90 border border-slate-700/70 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/20 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 rounded-xl font-black text-xs uppercase tracking-wider active:scale-[0.98] hover:-translate-y-0.5 transition-all mt-2 disabled:opacity-60 ${
                isRegister
                  ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-sky-400 text-slate-950 shadow-[0_10px_28px_rgba(45,212,191,0.35)] hover:brightness-110'
                  : 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-[0_10px_28px_rgba(245,158,11,0.35)] hover:brightness-110'
              }`}
            >
              {loading ? 'Bağlanıyor...' : isRegister ? 'Hesap Oluştur ve Başla' : 'Sisteme Giriş Yap'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
