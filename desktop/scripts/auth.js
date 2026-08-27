

(function () {

  // ─── 1. Page → required roles mapping ───────────────────
  
  const PAGE_ROLES = {
    'dashboard.html'    : ['admin', 'cashier', 'kitchen_staff', 'waiter'],
    'orders.html'       : ['admin', 'cashier'],
    'manage-order.html' : ['admin', 'cashier'],
    'tables.html'       : ['admin', 'cashier', 'waiter'],
    'menu.html'         : ['admin'],
    'settings.html'     : ['admin'],
    'kitchen.html'      : ['admin', 'kitchen_staff'],
    'waiter.html'       : ['admin', 'waiter'],
    'reports.html'      : ['admin'],
  };

  // ─── 2. Sidebar nav-item → allowed roles mapping ────────
  const NAV_ROLES = {
    'nav-dashboard' : ['admin', 'cashier', 'kitchen_staff', 'waiter'],
    'nav-users'     : ['admin'],
    'nav-tables'    : ['admin', 'cashier', 'waiter'],
    'nav-menu'      : ['admin'],
    'nav-orders'    : ['admin', 'cashier'],
    'nav-kitchen'   : ['admin', 'kitchen_staff'],
    'nav-waiter'    : ['admin', 'waiter'],
    'nav-reports'   : ['admin'],
  };

  // ─── 3. Role redirect — access denied වුනාම යන page ─────
  //  Role එකේ default (home) page එකට redirect කරනවා
  const ROLE_HOME = {
    'admin'         : 'dashboard.html',
    'cashier'       : 'dashboard.html',
    'kitchen_staff' : 'kitchen.html',
    'waiter'        : 'waiter.html',
  };

  // ─── 4. Current page name ────────────────────────────────
  function currentPage() {
    const parts = window.location.pathname.split('/');
    return parts[parts.length - 1] || 'dashboard.html';
  }

  // ─── 5. Main guard — runs immediately ───────────────────
  function runGuard() {
    const token   = localStorage.getItem('auth_token');
    const userStr = localStorage.getItem('user');

    // Token නැත්නම් login page එකට
    if (!token || !userStr) {
      if (currentPage() !== 'index.html') {
        window.location.href = 'index.html';
      }
      return;
    }

    let user;
    try { user = JSON.parse(userStr); }
    catch (_) {
      localStorage.clear();
      window.location.href = 'index.html';
      return;
    }

    const role    = user.role;
    const page    = currentPage();
    const allowed = PAGE_ROLES[page];

    // Page mapping නැත්නම් allow (404 etc.)
    if (!allowed) return;

    // Role allowed නැත්නම් → role home page එකට
    if (!allowed.includes(role)) {
      const home = ROLE_HOME[role] || 'dashboard.html';
      window.location.href = home;
      return;
    }

    // ─── DOM ready වුනාම sidebar + user info apply ────────
    document.addEventListener('DOMContentLoaded', () => {
      applyNavPermissions(role);
      applyUserInfo(user);
    });
  }

  // ─── 6. Sidebar nav items hide/show ─────────────────────
  function applyNavPermissions(role) {
    document.querySelectorAll('[data-nav]').forEach(el => {
      const nav     = el.getAttribute('data-nav');
      const allowed = NAV_ROLES[nav] || [];
      if (!allowed.includes(role)) {
        el.style.display = 'none';
      }
    });
  }

  // ─── 7. Header user name + badge update ─────────────────
  function applyUserInfo(user) {
    const nameEl  = document.querySelector('.user-info span:first-child');
    const badgeEl = document.querySelector('.user-info .badge');

    const roleLabels = {
      'admin'         : 'Admin',
      'cashier'       : 'Cashier',
      'kitchen_staff' : 'Kitchen Staff',
      'waiter'        : 'Waiter',
    };

    if (nameEl)  nameEl.textContent  = user.name || 'User';
    if (badgeEl) badgeEl.textContent = roleLabels[user.role] || user.role;
  }

  // ─── 8. Logout helper (global) ───────────────────────────
  window.AuthGuard = {
    logout: async function () {
      try {
        if (typeof API !== 'undefined' && API.logout) {
          await API.logout();
        }
      } catch (_) {}
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.location.href = 'index.html';
    },

    getUser: function () {
      try { return JSON.parse(localStorage.getItem('user')); }
      catch (_) { return null; }
    },

    getRole: function () {
      const u = window.AuthGuard.getUser();
      return u ? u.role : null;
    },

    // Manual check — JS inside page use කරන්න
    hasAccess: function (navKey) {
      const role    = window.AuthGuard.getRole();
      const allowed = NAV_ROLES[navKey] || [];
      return allowed.includes(role);
    },
  };

  // ─── Run immediately ─────────────────────────────────────
  runGuard();

})();
