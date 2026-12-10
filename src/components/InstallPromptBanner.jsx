import React, { useEffect, useState } from 'react';
import { Share, PlusSquare, Download, X, Smartphone } from 'lucide-react';

const DISMISS_KEY = 'dnc_install_banner_dismissed_v1';

function isStandaloneMode() {
  if (typeof window === 'undefined') return true;
  if (window.Capacitor?.isNativePlatform?.()) return true;
  if (window.pywebview) return true;
  if (new URLSearchParams(window.location.search).get('desktop') === '1') return true;
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
  if (window.navigator?.standalone === true) return true;
  return false;
}

function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export default function InstallPromptBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (dismissed || isStandaloneMode()) return;

    // Only show install guide on web (not local desktop PyWebView on 127.0.0.1)
    if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
      return;
    }

    if (isIosDevice()) {
      setShowIosGuide(true);
      return;
    }

    const onBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  }, [dismissed]);

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosGuide(false);
    setDeferredPrompt(null);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      handleDismiss();
    } else {
      setDeferredPrompt(null);
    }
  };

  if (dismissed || (!showIosGuide && !deferredPrompt)) return null;

  return (
    <div className="panel-enter fixed bottom-20 sm:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-40 glass-panel-gold rounded-2xl p-3.5 shadow-2xl">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400/25 to-teal-400/25 border border-amber-300/35 text-amber-300 flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-black text-white uppercase tracking-wide">
              {showIosGuide ? "iPhone'una Uygulama Olarak Kur" : 'DNC MUSIC Uygulamasını Kur'}
            </h4>
            <button
              type="button"
              onClick={handleDismiss}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {showIosGuide ? (
            <p className="text-[11px] text-slate-200 mt-1 leading-relaxed">
              Safari altındaki{' '}
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/10 text-amber-300 font-bold align-middle">
                <Share className="w-3 h-3" /> Paylaş
              </span>{' '}
              simgesine dokun, ardından{' '}
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/10 text-teal-200 font-bold align-middle">
                <PlusSquare className="w-3 h-3" /> Ana Ekrana Ekle
              </span>{' '}
              seçeneğine tıkla!
            </p>
          ) : (
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleInstallClick}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 text-xs font-black shadow-md shadow-amber-500/25 active:scale-95 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ana Ekrana Kur</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="text-[11px] font-semibold text-slate-400 hover:text-white px-2 py-1"
              >
                Sonra
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
