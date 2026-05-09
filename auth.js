const AUTH_SESSION_KEY = "securityDashboardSessionV1";

async function authLoadUsers() {
  try {
    const res = await fetch("/api/auth?action=list-users");
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

async function authEnsureSeedAdmin() {
  try {
    await fetch("/api/auth?action=seed", { method: "POST" });
  } catch {
    // seed failed silently
  }
}

function authGetSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.username !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

function authSetSession(session) {
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

function authClearSession() {
  localStorage.removeItem(AUTH_SESSION_KEY);
}

async function authLogin(username, password) {
  try {
    const res = await fetch("/api/auth?action=login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!data.ok) return { ok: false, error: data.error || "Login failed." };
    authSetSession(data.session);
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error. Please try again." };
  }
}

function authRequireLoginOrRedirect() {
  const session = authGetSession();
  if (!session) {
    window.location.href = "login.html";
    return null;
  }
  return session;
}

function authLogoutToLogin() {
  authClearSession();
  window.location.href = "login.html";
}

async function authAddUser({ username, password, role }) {
  try {
    const res = await fetch("/api/auth?action=add-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, role }),
    });
    return await res.json();
  } catch {
    return { ok: false, error: "Network error." };
  }
}

async function authDeleteUser(username) {
  const session = authGetSession();
  try {
    const res = await fetch("/api/auth?action=delete-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, currentUser: session?.username }),
    });
    return await res.json();
  } catch {
    return { ok: false, error: "Network error." };
  }
}

async function authChangePassword(username, newPassword) {
  try {
    const res = await fetch("/api/auth?action=change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, newPassword }),
    });
    return await res.json();
  } catch {
    return { ok: false, error: "Network error." };
  }
}
