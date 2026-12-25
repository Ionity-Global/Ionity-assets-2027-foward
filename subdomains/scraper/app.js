// IONITY Scraper site — theme toggle + Google sign-in UI.
// The Worker is stateless: nothing about your account is stored on our side.
(function () {
  var AUTH_KEY = "ionity-scraper-auth-local";

  var themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") || (window.matchMedia && window.matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
      var next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("ionity-scraper-site-theme", next); } catch (e) {}
    });
    try {
      var saved = localStorage.getItem("ionity-scraper-site-theme");
      if (saved === "dark" || saved === "light") document.documentElement.setAttribute("data-theme", saved);
    } catch (e) {}
  }

  var authBtn = document.getElementById("authBtn");
  var authLabel = document.getElementById("authLabel");
  function getLocal() {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY) || "null"); } catch (e) { return null; }
  }
  function setLocal(v) {
    try { if (v) localStorage.setItem(AUTH_KEY, JSON.stringify(v)); else localStorage.removeItem(AUTH_KEY); } catch (e) {}
  }
  function renderAuth(user) {
    if (!authLabel) return;
    if (user) { authLabel.textContent = user.email || "Signed in"; authBtn.title = "Signed in with Google — click to sign out"; }
    else { authLabel.textContent = "Login with Google"; authBtn.title = "Sign in with Google"; }
  }

  if (authBtn) {
    authBtn.addEventListener("click", function () {
      if (getLocal()) { setLocal(null); renderAuth(null); return; }
      window.location.href = "/auth/google";
    });
  }

  // The callback page simply renders the signed-in email; it is not stored anywhere but this browser.
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get("email")) {
      setLocal({ email: params.get("email") });
      history.replaceState({}, "", "/");
    }
  } catch (e) {}
  renderAuth(getLocal());
})();
