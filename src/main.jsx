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

    const isCapAndroid = window.Capacitor?.getPlatform?.() === 'android';
    const isAndroidWebView = /Android/i.test(navigator.userAgent || '') && /wv\)/i.test(navigator.userAgent || '');

    if ((isCapAndroid || isAndroidWebView) && topPx < 10) {
      document.documentElement.style.setProperty('--safe-top', '36px');
    }
    if ((isCapAndroid || isAndroidWebView) && bottomPx < 4) {
      document.documentElement.style.setProperty('--safe-bottom', '16px');
    }
  } catch {
    // ignore
  }
}

applyMobileSafeAreaFallback();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Register PWA Service Worker on HTTPS (enables iOS/Android installability & offline shell fallback)
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  window.location.protocol === 'https:'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
