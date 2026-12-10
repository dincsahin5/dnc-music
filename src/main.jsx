import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// Ensure safe-area-inset-top/bottom are ALWAYS respected on Android 15/16 edge-to-edge WebViews
// even on OEM devices where CSS env(safe-area-inset-top) returns 0px
function applyMobileSafeAreaFallback() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;padding-top:env(safe-area-inset-top, 0px);padding-bottom:env(safe-area-inset-bottom, 0px);visibility:hidden;pointer-events:none;';
    document.body.appendChild(probe);
    const cs = window.getComputedStyle(probe);
    const topPx = parseFloat(cs.paddingTop) || 0;
    const bottomPx = parseFloat(cs.paddingBottom) || 0;
    document.body.removeChild(probe);

    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    const isCapAndroid = window.Capacitor?.getPlatform?.() === 'android';
    const isAndroidWebView = isAndroid && /; wv\)/i.test(ua);
    const isAndroidStandalone =
      isAndroid && window.matchMedia?.('(display-mode: standalone)').matches;

    if ((isCapAndroid || isAndroidWebView || isAndroidStandalone) && topPx < 14) {
      document.documentElement.style.setProperty('--safe-top', '44px');
    }
    if ((isCapAndroid || isAndroidWebView || isAndroidStandalone) && bottomPx < 16) {
      document.documentElement.style.setProperty('--safe-bottom', '44px');
    }
  } catch {
    // ignore
  }
}

applyMobileSafeAreaFallback();
window.addEventListener('DOMContentLoaded', applyMobileSafeAreaFallback);
requestAnimationFrame(applyMobileSafeAreaFallback);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Register PWA Service Worker with updateViaCache: 'none' so updates apply immediately
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  window.location.protocol === 'https:'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        window.addEventListener('focus', () => reg.update().catch(() => {}));
      })
      .catch(() => {});
  });
}
