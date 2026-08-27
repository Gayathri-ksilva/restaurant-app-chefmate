// ============================================================
//  app.js  —  CHEFMATE POS | Login Page Script
//  Location: scripts/app.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

 
  if (localStorage.getItem('auth_token')) {
    window.location.href = 'dashboard.html';
    return;
  }

  const loginForm     = document.getElementById('loginForm');
  const emailInput    = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const loginBtn      = loginForm.querySelector('.btn-login');

  // ─── Form Submit ───────────────────────────────────────
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email    = emailInput.value.trim();
    const password = passwordInput.value.trim();

    if (!email || !password) {
      showError('Enter email and password');
      return;
    }

    setLoading(true);
    clearError();

    try {
      const response = await API.login(email, password);

      // AuthController: { success: true, token: '...', user: {...} }
      if (response && response.success && response.token) {
        localStorage.setItem('auth_token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        localStorage.setItem('user_role', response.user.role);
        window.location.href = 'dashboard.html';
      } else {
        showError(response.message || 'Login failed. Please try again');
      }

    } catch (error) {
      // 422 — Wrong credentials (ValidationException)
      if (error.status === 422) {
        showError('Incorrect email or password');

      // 403 — Account inactive
      } else if (error.status === 403) {
        showError('Please contact admin');

      // 401 — Unauthorized
      } else if (error.status === 401) {
        showError('Incorrect email or password');

      // Server / Network error
      } else {
        showError('Could not connect to the server. Check if Laravel is running!');
      }
    } finally {
      setLoading(false);
    }
  });

  // ─── Helpers ───────────────────────────────────────────

  function setLoading(isLoading) {
    loginBtn.disabled    = isLoading;
    loginBtn.textContent = isLoading ? 'Logging in...' : 'Login';
  }

  function showError(message) {
    clearError();
    const errorDiv       = document.createElement('div');
    errorDiv.id          = 'login-error';
    errorDiv.style.cssText = `
      color: #e74c3c;
      background: #fdecea;
      border: 1px solid #e74c3c;
      border-radius: 6px;
      padding: 10px 14px;
      margin-top: 12px;
      font-size: 14px;
      text-align: center;
    `;
    errorDiv.textContent = message;
    loginForm.appendChild(errorDiv);
  }

  function clearError() {
    const existing = document.getElementById('login-error');
    if (existing) existing.remove();
  }

});
