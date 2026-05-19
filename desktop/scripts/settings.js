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

  // Password Modal
  document.getElementById('changePasswordBtn').addEventListener('click', openPasswordModal);
  document.getElementById('closePasswordModal').addEventListener('click', closePasswordModal);
  document.getElementById('cancelPasswordBtn').addEventListener('click', closePasswordModal);
  document.getElementById('savePasswordBtn').addEventListener('click', changePassword);
  document.getElementById('newPassword').addEventListener('input', updateStrengthMeter);
  document.getElementById('passwordModal').addEventListener('click', e => { if (e.target.id === 'passwordModal') closePasswordModal(); });

  // ─── Profile Tab ─────────────────────────────────────────
  loadProfile();
  document.getElementById('updateProfileBtn').addEventListener('click', updateProfile);

  // ─── Load Users ───────────────────────────────────────────
  await loadUsers();
});


// ============================================================
//  PROFILE
// ============================================================
function loadProfile() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  if (!user.name) return;

  document.getElementById('profileName').value   = user.name   || '';
  document.getElementById('profileEmail').value  = user.email  || '';
  document.getElementById('profileRole').value   = capitalize(user.role || '');
  document.getElementById('profileStatus').value = capitalize(user.status || 'active');
  document.getElementById('profileInitials').textContent =
    user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

async function updateProfile() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const phone = document.getElementById('profilePhone').value.trim();
  const btn   = document.getElementById('updateProfileBtn');
  btn.disabled = true; btn.textContent = 'Saving...';
  try {
    await API.updateUser(user.id, { name: user.name, phone });
    showToast('Profile updated!', 'success');
  } catch (e) {
    showToast(e.message || 'Update කරන්න බැරි වුණා', 'error');
  } finally {
    btn.disabled = false; btn.textContent = '💾 Update Profile';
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
    const roleBadge   = u.role === 'admin'
      ? '<span style="background:#e8f0fe;color:#667eea;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Admin</span>'
      : '<span style="background:#fef9e7;color:#d4ac0d;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Cashier</span>';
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
//  PASSWORD CHANGE
// ============================================================
function openPasswordModal() {
  document.getElementById('passwordForm').reset();
  document.getElementById('strengthBar').style.width = '0';
  document.getElementById('strengthText').textContent = 'Weak';
  document.getElementById('passwordModal').classList.add('active');
}

function closePasswordModal() {
  document.getElementById('passwordModal').classList.remove('active');
}

function updateStrengthMeter() {
  const pw  = document.getElementById('newPassword').value;
  const bar = document.getElementById('strengthBar');
  const txt = document.getElementById('strengthText');
  let score = 0;
  if (pw.length >= 6)  score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  const levels = [
    { w:'20%', color:'#e74c3c', label:'Weak' },
    { w:'40%', color:'#e67e22', label:'Fair' },
    { w:'60%', color:'#f1c40f', label:'Good' },
    { w:'80%', color:'#2ecc71', label:'Strong' },
    { w:'100%',color:'#27ae60', label:'Very Strong' },
  ];
  const lvl = levels[Math.min(score, 4)];
  bar.style.width      = lvl.w;
  bar.style.background = lvl.color;
  txt.textContent      = lvl.label;
  txt.style.color      = lvl.color;
}

async function changePassword() {
  const current = document.getElementById('currentPassword').value;
  const newPw   = document.getElementById('newPassword').value;
  const confirm = document.getElementById('confirmPassword').value;

  if (!current || !newPw || !confirm) { showToast('All fields required!', 'error'); return; }
  if (newPw !== confirm) { showToast('Passwords do not match!', 'error'); return; }
  if (newPw.length < 6) { showToast('Minimum 6 characters!', 'error'); return; }

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const btn  = document.getElementById('savePasswordBtn');
  btn.disabled = true; btn.textContent = 'Saving...';

  try {
    await API.updateUser(user.id, { password: newPw, current_password: current });
    showToast('Password changed!', 'success');
    closePasswordModal();
  } catch (e) {
    showToast(e.message || 'Password change කරන්න බැරි වුණා', 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Change Password';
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
