const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const goToDashboardBtn = document.getElementById("goToDashboardBtn");
const adminLoginBtn = document.getElementById("adminLoginBtn");
const resetDefaultsBtn = document.getElementById("resetDefaultsBtn");

let loginMode = "user";

function showLoginError(message) {
  if (!loginError) return;
  loginError.textContent = message || "Login failed.";
  loginError.style.display = "block";
}

function clearLoginError() {
  if (!loginError) return;
  loginError.textContent = "";
  loginError.style.display = "none";
}

authEnsureSeedAdmin();

const session = authGetSession();
if (session) {
  window.location.href = session.role === "admin" ? "admin.html" : "index.html";
}

if (goToDashboardBtn) {
  goToDashboardBtn.addEventListener("click", () => {
    const sessionNow = authGetSession();
    window.location.href = sessionNow && sessionNow.role === "admin" ? "admin.html" : "index.html";
  });
}

if (adminLoginBtn) {
  adminLoginBtn.addEventListener("click", () => {
    loginMode = "admin";
    if (loginForm) {
      loginForm.requestSubmit();
    }
  });
}

if (resetDefaultsBtn) {
  resetDefaultsBtn.style.display = "none";
}

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearLoginError();

    const formData = new FormData(loginForm);
    const username = String(formData.get("username") || "").trim();
    const password = String(formData.get("password") || "");

    const result = await authLogin(username, password);
    if (!result.ok) {
      showLoginError(result.error || "Invalid username or password.");
      return;
    }

    const nextSession = authGetSession();
    if (!nextSession) {
      showLoginError("Login failed.");
      return;
    }

    if (loginMode === "admin") {
      loginMode = "user";
      if (nextSession.role !== "admin") {
        authClearSession();
        showLoginError("This account is not admin.");
        return;
      }
      window.location.href = "admin.html";
      return;
    }

    window.location.href = nextSession.role === "admin" ? "admin.html" : "index.html";
  });
}
