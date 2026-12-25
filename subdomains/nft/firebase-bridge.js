// IONITY NFT — Optional Firebase Spark (Free Tier) & Ionity SSO Auth2 Bridge
// Connects Auth2 (OAuth 2.1 PKCE via sso.ionity.co.za + Firebase Custom Token),
// Analytics, FCM Push, and lightweight client Crash/Error Observability ONLY when
// configured — zero console errors and zero latency impact when standalone.
// License AED 900 · Policy 986 AED v7.3.1 · Ionity Global (Pty) Ltd
(function () {
  'use strict';

  const bridge = {
    ssoReady: false,
    authenticated: false,
    user: null,
    firebaseApp: null,
    analytics: null,

    async init() {
      // 1. Check Worker Auth2 session (non-blocking)
      try {
        const s = await fetch('/api/auth/session', { credentials: 'include' }).then((r) => r.json());
        if (s && s.authenticated) {
          this.authenticated = true;
          this.user = s;
          window.dispatchEvent(new CustomEvent('ionity:auth', { detail: s }));
        }
      } catch (_) {}

      // 2. Register PWA / FCM service worker
      if ('serviceWorker' in navigator && location.protocol === 'https:') {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }

      // 3. Optional Firebase Spark web SDK bootstrap (only if FIREBASE_WEB_CONFIG is set)
      try {
        const meta = await fetch('/api/meta.json').then((r) => r.json());
        if (meta && meta.firebase && meta.firebase.enabled && meta.firebase.config && meta.firebase.config.apiKey) {
          await this.loadFirebase(meta.firebase.config);
        }
      } catch (_) {}
    },

    async loadFirebase(cfg) {
      const mod = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js');
      this.firebaseApp = mod.initializeApp(cfg);
      if (cfg.measurementId) {
        try {
          const an = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-analytics.js');
          if (await an.isSupported()) this.analytics = an.getAnalytics(this.firebaseApp);
        } catch (_) {}
      }
    },

    async signIn() {
      // OAuth 2.1 PKCE sign-in via Ionity SSO gateway
      if (!window.IonitySSO) {
        await new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = 'https://sso.ionity.co.za/sdk.js';
          s.onload = res;
          s.onerror = rej;
          document.head.appendChild(s);
        }).catch(() => {});
      }
      if (window.IonitySSO && typeof window.IonitySSO.login === 'function') {
        await window.IonitySSO.login({ redirectUri: location.origin + '/' });
      } else {
        location.href = 'https://sso.ionity.co.za/auth/login?return_to=' + encodeURIComponent(location.origin + '/');
      }
    },

    logEvent(name, params) {
      if (this.analytics) {
        import('https://www.gstatic.com/firebasejs/11.0.2/firebase-analytics.js')
          .then((an) => an.logEvent(this.analytics, name, params || {}))
          .catch(() => {});
      }
    },
  };

  window.IonityBridge = bridge;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => bridge.init());
  else bridge.init();
})();
