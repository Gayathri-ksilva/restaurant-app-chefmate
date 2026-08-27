// ============================================================
//  settings.js  —  CHEFMATE POS | Settings & User Management
//  Location: scripts/settings.js
// ============================================================

let allUsers      = [];
let editingUserId = null;

document.addEventListener('DOMContentLoaded', async () => {

  // ─── Auth Check ─────────────────────────────────────────
  if (!localStorage.getItem('auth_token')) { window.location.href = 'index.html'; return; }

  // ─── Logout ──────────────────────────────────────────────
  document.querySelector('.logout .nav-item')?.addEventListener('click', async (e) => {
    e.preventDefault();
    try { await API.logout(); } catch (_) {}
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
  });

  // ─── Submenu ─────────────────────────────────────────────
  document.querySelector('.nav-item.has-submenu')?.addEventListener('click', () => {
    document.querySelector('.submenu')?.classList.toggle('open');
  });

  // ─── Tabs ────────────────────────────────────────────────
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`${btn.dataset.tab}-tab`).classList.add('active');
    });
  });

  // ─── User Management ─────────────────────────────────────
  document.getElementById('refreshBtn').addEventListener('click', loadUsers);
  document.getElementById('addUserBtn').addEventListener('click', () => openUserModal());
  document.getElementById('searchInput').addEventListener('input', filterUsers);
  document.getElementById('roleFilter').addEventListener('change', filterUsers);
  document.getElementById('statusFilter').addEventListener('change', filterUsers);

  // User Modal
  document.getElementById('closeUserModal').addEventListener('click', closeUserModal);
  document.getElementById('cancelUserBtn').addEventListener('click', closeUserModal);
  document.getElementById('saveUserBtn').addEventListener('click', saveUser);
  document.getElementById('userModal').addEventListener('click', e => { if (e.target.id === 'userModal') closeUserModal(); });

  // ─── System Settings ──────────────────────────────────────
  document.getElementById('saveRestaurantBtn').addEventListener('click', () => saveSettings('restaurant', {
    restaurant_name:    document.getElementById('restaurantName').value.trim(),
    restaurant_address: document.getElementById('restaurantAddress').value.trim(),
    restaurant_phone:   document.getElementById('restaurantPhone').value.trim(),
  }));

  document.getElementById('saveTaxBtn').addEventListener('click', () => saveSettings('tax', {
    tax_rate:        parseFloat(document.getElementById('taxRate').value) || 0,
    service_charge:  parseFloat(document.getElementById('serviceCharge').value) || 0,
    currency_symbol: document.getElementById('currencySymbol').value.trim(),
  }));

  document.getElementById('saveReceiptBtn').addEventListener('click', () => saveSettings('receipt', {
    receipt_header: document.getElementById('receiptHeader').value.trim(),
    receipt_footer: document.getElementById('receiptFooter').value.trim(),
    print_logo:     document.getElementById('printLogo').checked,
  }));

  document.getElementById('saveNotificationsBtn').addEventListener('click', () => saveSettings('notifications', {
    notify_low_stock:    document.getElementById('notifyLowStock').checked,
    notify_new_orders:   document.getElementById('notifyNewOrders').checked,
    notify_reservations: document.getElementById('notifyReservations').checked,
  }));

  // ─── Load Users + Settings ─────────────────────────────────
  await Promise.allSettled([loadUsers(), loadSettings()]);
});


// ============================================================
//  SYSTEM SETTINGS
// ============================================================
async function loadSettings() {
  try {
    const res = await API.getSettings();
    const s   = res.data;

    document.getElementById('restaurantName').value    = s.restaurant_name    || '';
    document.getElementById('restaurantAddress').value = s.restaurant_address || '';
    document.getElementById('restaurantPhone').value   = s.restaurant_phone   || '';

    document.getElementById('taxRate').value        = s.tax_rate        ?? 0;
    document.getElementById('serviceCharge').value   = s.service_charge ?? 0;
    document.getElementById('currencySymbol').value  = s.currency_symbol || 'Rs.';

    document.getElementById('receiptHeader').value = s.receipt_header || '';
    document.getElementById('receiptFooter').value = s.receipt_footer || '';
    document.getElementById('printLogo').checked   = !!s.print_logo;

    document.getElementById('notifyLowStock').checked     = !!s.notify_low_stock;
    document.getElementById('notifyNewOrders').checked    = !!s.notify_new_orders;
    document.getElementById('notifyReservations').checked = !!s.notify_reservations;

  } catch (e) {
    showToast(e.message || 'Settings load කරන්න බැරි වුණා', 'error');
  }
}

async function saveSettings(section, payload) {
  const btnIds = {
    restaurant:    'saveRestaurantBtn',
    tax:           'saveTaxBtn',
    receipt:       'saveReceiptBtn',
    notifications: 'saveNotificationsBtn',
  };
  const btn = document.getElementById(btnIds[section]);
  const originalText = btn.textContent;
  btn.disabled = true; btn.textContent = 'Saving...';

  try {
    await API.updateSettings(payload);
    showToast('Settings saved!', 'success');
  } catch (e) {
    showToast(e.message || 'Save කරන්න බැරි වුණා', 'error');
  } finally {
    btn.disabled = false; btn.textContent = originalText;
  }
}


// ============================================================
//  LOAD USERS
// ============================================================
async function loadUsers() {
  const tbody = document.getElementById('usersTableBody');
  tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:30px;color:#888">Loading users...</td></tr>`;
  try {
    const res = await API.getUsers();
    allUsers  = res.data || res;
    updateSummaryCards();
    filterUsers();
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:30px;color:#e74c3c">Users load කරන්න බැරි වුණා</td></tr>`;
  }
}

function updateSummaryCards() {
  document.getElementById('totalUsers').textContent   = allUsers.length;
  document.getElementById('activeUsers').textContent  = allUsers.filter(u => u.status === 'active').length;
  document.getElementById('adminUsers').textContent   = allUsers.filter(u => u.role === 'admin').length;
  document.getElementById('cashierUsers').textContent = allUsers.filter(u => u.role === 'cashier').length;
  const kitchenEl = document.getElementById('kitchenUsers');
  const waiterEl  = document.getElementById('waiterUsers');
  if (kitchenEl) kitchenEl.textContent = allUsers.filter(u => u.role === 'kitchen_staff').length;
  if (waiterEl)  waiterEl.textContent  = allUsers.filter(u => u.role === 'waiter').length;
}

function filterUsers() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const role   = document.getElementById('roleFilter').value;
  const status = document.getElementById('statusFilter').value;

  const filtered = allUsers.filter(u => {
    const ms = !search || (u.name||'').toLowerCase().includes(search) || (u.email||'').toLowerCase().includes(search);
    return ms && (role==='all'||u.role===role) && (status==='all'||u.status===status);
  });

  renderUsers(filtered);
}

function renderUsers(users) {
  const tbody      = document.getElementById('usersTableBody');
  const emptyState = document.getElementById('emptyState');

  if (!users.length) {
    tbody.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }
  emptyState.style.display = 'none';

  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

  tbody.innerHTML = users.map(u => {
    const roleBadgeMap = {
      admin         : '<span style="background:#e8f0fe;color:#667eea;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Admin</span>',
      cashier       : '<span style="background:#fef9e7;color:#d4ac0d;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Cashier</span>',
      kitchen_staff : '<span style="background:#e8f8f2;color:#1abc9c;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Kitchen Staff</span>',
      waiter        : '<span style="background:#fde8f8;color:#9b59b6;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Waiter</span>',
    };
    const roleBadge = roleBadgeMap[u.role]
      || `<span style="background:#eee;color:#666;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">${u.role}</span>`;
    const statusBadge = u.status === 'active'
      ? '<span style="background:#d4edda;color:#155724;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Active</span>'
      : '<span style="background:#f8d7da;color:#721c24;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Inactive</span>';
    const created = u.created_at
      ? new Date(u.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';
    const lastLogin = u.last_login_at
      ? new Date(u.last_login_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';
    const isMe = u.id === currentUser.id;

    return `
      <tr>
        <td><input type="checkbox" class="user-checkbox" value="${u.id}" ${isMe?'disabled':''}></td>
        <td>
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#667eea,#764ba2);
                        display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:14px;flex-shrink:0">
              ${(u.name||'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <div style="font-weight:600">${u.name} ${isMe?'<span style="font-size:11px;color:#667eea">(You)</span>':''}</div>
            </div>
          </div>
        </td>
        <td style="color:#666">${u.email}</td>
        <td>${roleBadge}</td>
        <td>${statusBadge}</td>
        <td style="color:#888;font-size:13px">${lastLogin}</td>
        <td style="color:#888;font-size:13px">${created}</td>
        <td>
          <button class="btn btn-secondary" style="padding:5px 12px;font-size:13px;margin-right:6px"
            onclick="openUserModal(${u.id})">✏️ Edit</button>
          ${!isMe ? `<button class="btn" style="padding:5px 12px;font-size:13px;background:#fde8e8;color:#e74c3c;border:none;border-radius:8px;cursor:pointer"
            onclick="deleteUser(${u.id})">🗑️ Delete</button>` : ''}
        </td>
      </tr>`;
  }).join('');
}


// ============================================================
//  USER MODAL
// ============================================================
function openUserModal(userId = null) {
  editingUserId = userId;
  document.getElementById('userForm').reset();
  document.getElementById('userId').value = '';

  const passwordGroup = document.getElementById('passwordGroup');
  const modalTitle    = document.getElementById('userModalTitle');

  if (userId) {
    const u = allUsers.find(x => x.id === userId);
    if (u) {
      modalTitle.textContent                    = `Edit User — ${u.name}`;
      document.getElementById('userId').value   = u.id;
      document.getElementById('userName').value = u.name;
      document.getElementById('userEmail').value= u.email;
      document.getElementById('userRole').value = u.role;
      document.getElementById('userStatus').value = u.status;
      // Password optional on edit
      passwordGroup.querySelector('label').textContent = 'New Password (leave blank to keep current)';
      document.getElementById('userPassword').required = false;
    }
  } else {
    modalTitle.textContent = 'Add New User';
    passwordGroup.querySelector('label').textContent = 'Password *';
    document.getElementById('userPassword').required = true;
  }

  document.getElementById('userModal').classList.add('active');
}

function closeUserModal() {
  document.getElementById('userModal').classList.remove('active');
  editingUserId = null;
}

async function saveUser() {
  const id       = document.getElementById('userId').value;
  const name     = document.getElementById('userName').value.trim();
  const email    = document.getElementById('userEmail').value.trim();
  const role     = document.getElementById('userRole').value;
  const status   = document.getElementById('userStatus').value;
  const password = document.getElementById('userPassword').value;
  const phone    = document.getElementById('userPhone').value.trim();

  if (!name || !email || !role) { showToast('Name, Email සහ Role required!', 'error'); return; }
  if (!id && !password)          { showToast('Password required!', 'error'); return; }
  if (password && password.length < 6) { showToast('Password minimum 6 characters!', 'error'); return; }

  const data = { name, email, role, status, phone };
  if (password) data.password = password;

  const btn = document.getElementById('saveUserBtn');
  btn.disabled = true; btn.textContent = 'Saving...';

  try {
    if (id) {
      await API.updateUser(id, data);
      showToast('User updated!', 'success');
    } else {
      await API.createUser(data);
      showToast('User added!', 'success');
    }
    closeUserModal();
    await loadUsers();
  } catch (e) {
    if (e.errors) {
      const first = Object.values(e.errors)[0]?.[0];
      showToast(first || 'Save කරන්න බැරි වුණා', 'error');
    } else {
      showToast(e.message || 'Save කරන්න බැරි වුණා', 'error');
    }
  } finally {
    btn.disabled = false; btn.textContent = 'Save User';
  }
}

async function deleteUser(id) {
  const u = allUsers.find(x => x.id === id);
  if (!confirm(`${u?.name || 'User'} delete කරන්නද?`)) return;
  try {
    await API.deleteUser(id);
    showToast('User deleted!', 'success');
    await loadUsers();
  } catch (e) {
    showToast(e.message || 'Delete කරන්න බැරි වුණා', 'error');
  }
}


// ============================================================
//  Toast + Helpers
// ============================================================
function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

function showToast(message, type = 'success') {
  document.getElementById('toast')?.remove();
  const t = document.createElement('div');
  t.id = 'toast'; t.textContent = message;
  t.style.cssText = `position:fixed;bottom:30px;right:30px;padding:12px 20px;
    border-radius:8px;color:white;font-size:14px;z-index:9999;
    background:${type==='success'?'#2ecc71':'#e74c3c'};box-shadow:0 4px 12px rgba(0,0,0,.2)`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
