/*!
 * Ionity SSO Drop-In Client SDK v3.0.0 — Global RS256 OIDC 1.0 + PKCE + Firebase Federation + SLO
 * https://sso.ionity.co.za/sdk.js
 *
 * Works seamlessly across:
 *   1. *.ionity.co.za (zero-redirect encrypted cookie session + instant Firebase Custom Token minting)
 *   2. Cross-domain apps (taxpilot.co.za, ionity.today, ionity.digital, ionity.fun, *.web.app)
 *      via OIDC 1.0 + PKCE (S256) authorization code exchange, RS256 JWTs, live introspection & RP-Initiated Single Logout.
 */
(function (global) {
  const PORTAL = "https://sso.ionity.co.za";
  const STORAGE_KEY = "ionity_sso_session_v3";
  const PKCE_KEY = "ionity_sso_pkce_v3";

  function base64UrlEncode(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function randomString(byteLen) {
    const arr = new Uint8Array(byteLen || 32);
    global.crypto.getRandomValues(arr);
    return base64UrlEncode(arr);
  }

  async function sha256Base64Url(str) {
    const digest = await global.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return base64UrlEncode(new Uint8Array(digest));
  }

  function isSameCookieDomain() {
    const host = (global.location?.hostname || "").toLowerCase();
    return host === "ionity.co.za" || host.endsWith(".ionity.co.za");
  }

  function readStoredBundle() {
    try {
      const raw = global.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const now = Math.floor(Date.now() / 1000);
      if (parsed?.exp && parsed.exp < now) {
        global.sessionStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function writeStoredBundle(bundle) {
    try {
      global.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
    } catch {}
  }

  function clearStoredBundle() {
    try {
      global.sessionStorage.removeItem(STORAGE_KEY);
      global.sessionStorage.removeItem("ionity_sso_user_v2");
      global.sessionStorage.removeItem(PKCE_KEY);
    } catch {}
  }

  const IonitySSO = {
    version: "3.0.0",
    portalUrl: PORTAL,

    /**
     * Resolves active Ionity SSO session:
     *  1. Automatically exchanges `?code=ion_oidc_...` or `?sso_code=...` (with PKCE verifier if stored)
     *  2. Checks `.ionity.co.za` encrypted cookie directly when running on `*.ionity.co.za`
     *  3. Validates cached OIDC `access_token` via `/oauth/introspect` on cross-domain origins
     */
    async getSession(options) {
      const opts = options || {};

      // 1. Automatic OAuth 2.1 / OIDC Authorization Code Exchange
      try {
        const url = new URL(global.location.href);
        const ssoCode = url.searchParams.get("sso_code");
        const oidcCode = url.searchParams.get("code");
        const code =
          ssoCode || (oidcCode && oidcCode.startsWith("ion_") ? oidcCode : null);

        if (code) {
          let pkce = null;
          try {
            pkce = JSON.parse(global.sessionStorage.getItem(PKCE_KEY) || "null");
          } catch {}

          const returnedState = url.searchParams.get("state");
          if (pkce?.state && returnedState && pkce.state !== returnedState) {
            clearStoredBundle();
            throw new Error("oidc_state_mismatch");
          }

          const cleanRedirectUri = pkce?.redirectUri || (() => {
            const c = new URL(global.location.href);
            c.searchParams.delete("code");
            c.searchParams.delete("sso_code");
            c.searchParams.delete("state");
            c.searchParams.delete("iss");
            return c.toString();
          })();

          const tokenPayload = {
            grant_type: "authorization_code",
            code,
            client_id: opts.clientId || pkce?.clientId || global.location.hostname,
          };
          if (pkce?.verifier) tokenPayload.code_verifier = pkce.verifier;
          if (pkce?.redirectUri) tokenPayload.redirect_uri = cleanRedirectUri;
          if (opts.firebaseProjectId || pkce?.firebaseProjectId) {
            tokenPayload.firebase_project = opts.firebaseProjectId || pkce.firebaseProjectId;
          }

          // Strip single-use auth params from address bar cleanly
          url.searchParams.delete("sso_code");
          if (oidcCode && oidcCode.startsWith("ion_")) {
            url.searchParams.delete("code");
            url.searchParams.delete("state");
            url.searchParams.delete("iss");
          }
          global.history.replaceState({}, "", url.toString());
          try {
            global.sessionStorage.removeItem(PKCE_KEY);
          } catch {}

          const exRes = await fetch(`${PORTAL}/oauth/token`, {
            method: "POST",
            credentials: isSameCookieDomain() ? "include" : "omit",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(tokenPayload),
          });

          if (exRes.ok) {
            const data = await exRes.json();
            if (data.authenticated && data.user) {
              const bundle = {
                authenticated: true,
                user: data.user,
                idToken: data.id_token || null,
                accessToken: data.access_token || null,
                firebaseCustomToken: data.firebase_custom_token || null,
                firebaseProjectId: data.firebase_project_id || null,
                exp: data.user.exp || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
              };
              writeStoredBundle(bundle);
              return bundle;
            }
          }
        }
      } catch {}

      // 2. Direct `.ionity.co.za` Same-Site Cookie Check (avoids wasted cross-domain SameSite=Lax calls)
      if (isSameCookieDomain()) {
        try {
          const res = await fetch(`${PORTAL}/api/session`, {
            method: "GET",
            credentials: "include",
          });
          if (res.ok) {
            const data = await res.json();
            if (data.authenticated && data.user) {
              const cached = readStoredBundle();
              return {
                ...data,
                idToken: cached?.idToken || null,
                accessToken: cached?.accessToken || null,
              };
            }
          } else if (res.status === 401) {
            clearStoredBundle();
            return { authenticated: false, user: null };
          }
        } catch {}
      }

      // 3. Cross-domain OIDC JWT session (with live revocation check on /oauth/introspect)
      const cached = readStoredBundle();
      if (cached?.authenticated && cached.user) {
        if (cached.accessToken && opts.verifyActive !== false) {
          try {
            const introRes = await fetch(`${PORTAL}/oauth/introspect`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token: cached.accessToken }),
            });
            if (introRes.ok) {
              const intro = await introRes.json();
              if (!intro.active) {
                clearStoredBundle();
                return { authenticated: false, user: null };
              }
            }
          } catch {}
        }
        return cached;
      }

      return { authenticated: false, user: null };
    },

    /**
     * Initiates standard OIDC 1.0 + PKCE (S256) login flow across any Ionity domain.
     */
    async login(returnToOrOptions) {
      const opts =
        typeof returnToOrOptions === "string"
          ? { redirectUri: returnToOrOptions }
          : returnToOrOptions || {};
      const redirectUri = opts.redirectUri || global.location.href;
      const clientId = opts.clientId || global.location.hostname.toLowerCase();
      const tenant = opts.tenant || "public";
      const verifier = randomString(32);
      const challenge = await sha256Base64Url(verifier);
      const state = randomString(18);
      const nonce = randomString(18);

      try {
        global.sessionStorage.setItem(
          PKCE_KEY,
          JSON.stringify({
            verifier,
            state,
            nonce,
            redirectUri,
            clientId,
            firebaseProjectId: opts.firebaseProjectId || null,
          }),
        );
      } catch {}

      const authUrl = new URL(`${PORTAL}/oauth/authorize`);
      authUrl.searchParams.set("client_id", clientId);
      authUrl.searchParams.set("redirect_uri", redirectUri);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set(
        "scope",
        opts.firebaseProjectId ? "openid email profile ionity:firebase" : "openid email profile",
      );
      authUrl.searchParams.set("state", state);
      authUrl.searchParams.set("nonce", nonce);
      authUrl.searchParams.set("code_challenge", challenge);
      authUrl.searchParams.set("code_challenge_method", "S256");
      authUrl.searchParams.set("tenant", tenant);
      if (opts.firebaseProjectId) {
        authUrl.searchParams.set("firebase_project", opts.firebaseProjectId);
      }
      if (opts.loginHint) {
        authUrl.searchParams.set("login_hint", opts.loginHint);
      }
      global.location.href = authUrl.toString();
    },

    /**
     * Mints a Firebase Auth Custom Token (`signInWithCustomToken`) for any registered Ionity Firebase project
     * using either the `.ionity.co.za` session cookie (zero redirects!) or cross-domain OIDC Bearer token.
     */
    async getFirebaseCustomToken(projectId) {
      const cached = readStoredBundle();
      if (cached?.firebaseCustomToken && cached.firebaseProjectId === projectId) {
        const tok = cached.firebaseCustomToken;
        cached.firebaseCustomToken = null;
        writeStoredBundle(cached);
        return { ok: true, customToken: tok, user: cached.user };
      }

      const headers = { "Content-Type": "application/json" };
      if (cached?.accessToken) {
        headers.Authorization = `Bearer ${cached.accessToken}`;
      }

      try {
        const res = await fetch(`${PORTAL}/api/firebase/custom-token`, {
          method: "POST",
          credentials: isSameCookieDomain() ? "include" : "omit",
          headers,
          body: JSON.stringify({ projectId }),
        });
        if (!res.ok) return { ok: false, status: res.status };
        return await res.json();
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    },

    /**
     * Convenience helper: silently federates an active Ionity SSO session straight into Firebase Auth!
     */
    async signInToFirebase(firebaseAuth, signInWithCustomTokenFn, projectId) {
      // First consume any returning `?code=ion_oidc_...`
      await IonitySSO.getSession({ firebaseProjectId: projectId, verifyActive: false });
      const minted = await IonitySSO.getFirebaseCustomToken(projectId);
      if (!minted?.ok || !minted.customToken) {
        return { signedIn: false, reason: minted?.error || "no_active_sso_session" };
      }
      const cred = await signInWithCustomTokenFn(firebaseAuth, minted.customToken);
      return { signedIn: true, credential: cred, user: minted.user };
    },

    async requireAuth(returnTo) {
      const session = await IonitySSO.getSession();
      if (!session.authenticated) {
        await IonitySSO.login(returnTo);
        return null;
      }
      return session.user;
    },

    /**
     * True RP-Initiated Global Single Logout:
     * Revokes the D1 + Firestore SSO session, clears `.ionity.co.za` cookies, and returns to `postLogoutRedirectUri`.
     */
    async logout(postLogoutRedirectUri) {
      const cached = readStoredBundle();
      clearStoredBundle();
      if (cached?.accessToken && !isSameCookieDomain()) {
        try {
          await fetch(`${PORTAL}/oauth/revoke`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: cached.accessToken }),
          });
        } catch {}
      }
      const target = postLogoutRedirectUri || global.location.origin + "/";
      global.location.href = `${PORTAL}/auth/logout?post_logout_redirect_uri=${encodeURIComponent(target)}`;
    },
  };

  global.IonitySSO = IonitySSO;
})(typeof window !== "undefined" ? window : globalThis);
