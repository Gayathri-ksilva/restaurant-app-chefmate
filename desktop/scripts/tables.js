// ============================================================
//  tables.js  —  CHEFMATE POS | Tables Management
//  Location: scripts/tables.js
// ============================================================

let allTables = [];

document.addEventListener('DOMContentLoaded', async () => {

  // ─── Auth Check ─────────────────────────────────────────
  if (!localStorage.getItem('auth_token')) {
    window.location.href = 'index.html';
    return;
  }

  // ─── Logout ──────────────────────────────────────────────
  document.querySelector('.logout .nav-item')?.addEventListener('click', async (e) => {
    e.preventDefault();
    try { await API.logout(); } catch (_) {}
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
  });

  // ─── Submenu Toggle ──────────────────────────────────────
  document.querySelector('.nav-item.has-submenu')?.addEventListener('click', () => {
    document.querySelector('.submenu')?.classList.toggle('open');
  });

  // ─── Buttons ─────────────────────────────────────────────
  document.getElementById('refreshBtn').addEventListener('click', loadTables);
  document.getElementById('addTableBtn').addEventListener('click', () => openEditModal());

  // ─── Edit Modal ──────────────────────────────────────────
  document.getElementById('closeEditModal').addEventListener('click', closeEditModal);
  document.getElementById('cancelTableBtn').addEventListener('click', closeEditModal);
  document.getElementById('saveTableBtn').addEventListener('click', saveTable);
  document.getElementById('editTableModal').addEventListener('click', (e) => {
    if (e.target.id === 'editTableModal') closeEditModal();
  });

  // ─── Details Modal ───────────────────────────────────────
  document.getElementById('closeTableModal').addEventListener('click', closeTableModal);
  document.getElementById('tableModal').addEventListener('click', (e) => {
    if (e.target.id === 'tableModal') closeTableModal();
  });

  // ─── Reservation Modal ───────────────────────────────────
  document.getElementById('closeReservationModal').addEventListener('click', closeReservationModal);
  document.getElementById('cancelReservationBtn').addEventListener('click', closeReservationModal);
  document.getElementById('saveReservationBtn').addEventListener('click', saveReservation);
  document.getElementById('reservationModal').addEventListener('click', (e) => {
    if (e.target.id === 'reservationModal') closeReservationModal();
  });

  // ─── Load Tables ─────────────────────────────────────────
  await loadTables();
});


// ============================================================
//  LOAD TABLES
// ============================================================
async function loadTables() {
  const grid = document.getElementById('tablesGrid');
  grid.innerHTML = `<p style="color:#888;padding:20px;">Loading tables...</p>`;

  try {
    const res  = await API.getTables();
    allTables  = res.data || res;
    updateSummaryCards();
    renderTablesGrid();
  } catch (error) {
    console.error('Tables load failed:', error);
    grid.innerHTML = `<p style="color:#e74c3c;padding:20px;">Tables load කරන්න බැරි වුණා</p>`;
  }
}

function updateSummaryCards() {
  const total    = allTables.length;
  const available = allTables.filter(t => t.status === 'available').length;
  const occupied  = allTables.filter(t => t.status === 'occupied').length;
  const reserved  = allTables.filter(t => t.status === 'reserved').length;

  document.getElementById('totalTables').textContent     = total;
  document.getElementById('availableTables').textContent = available;
  document.getElementById('occupiedTables').textContent  = occupied;
  document.getElementById('reservedTables').textContent  = reserved;
}

function renderTablesGrid() {
  const grid = document.getElementById('tablesGrid');

  if (!allTables || allTables.length === 0) {
    grid.innerHTML = `
      <div style="text-align:center;padding:40px;color:#888;width:100%;">
        <div style="font-size:48px;">🪑</div>
        <p>Tables නැහැ. Add Table කරන්න!</p>
      </div>`;
    return;
  }

  grid.innerHTML = allTables.map(table => {
    const statusEmoji = { available: '✅', occupied: '⏳', reserved: '📅' }[table.status] || '🪑';
    return `
      <div class="table-card status-${table.status}" onclick="openTableModal(${table.id})">
        <div class="table-number">Table ${table.number}</div>
        <div class="table-status-icon">${statusEmoji}</div>
        <div class="table-capacity">👥 ${table.capacity} seats</div>
        ${table.location ? `<div class="table-location">📍 ${table.location}</div>` : ''}
        <div class="table-status-badge ${table.status}">${capitalize(table.status)}</div>
      </div>`;
  }).join('');
}


// ============================================================
//  TABLE DETAILS MODAL
// ============================================================
function openTableModal(tableId) {
  const table = allTables.find(t => t.id === tableId);
  if (!table) return;

  document.getElementById('modalTitle').textContent = `Table ${table.number}`;

  const statusEmoji = { available: '✅', occupied: '⏳', reserved: '📅' }[table.status] || '🪑';

  document.getElementById('tableModalBody').innerHTML = `
    <div style="text-align:center;padding:10px 0 20px;">
      <div style="font-size:48px;">${statusEmoji}</div>
      <div style="font-size:22px;font-weight:bold;margin:8px 0;">Table ${table.number}</div>
      <span class="status ${table.status}">${capitalize(table.status)}</span>
    </div>
    <div style="display:flex;gap:20px;justify-content:center;flex-wrap:wrap;">
      <div style="text-align:center;">
        <div style="color:#888;font-size:12px;">CAPACITY</div>
        <div style="font-size:20px;font-weight:bold;">👥 ${table.capacity}</div>
      </div>
      ${table.location ? `
      <div style="text-align:center;">
        <div style="color:#888;font-size:12px;">LOCATION</div>
        <div style="font-size:16px;font-weight:bold;">📍 ${table.location}</div>
      </div>` : ''}
    </div>`;

  // Action buttons based on status
  const footer = document.getElementById('tableModalFooter');
  footer.innerHTML = '';

  if (table.status === 'available') {
    footer.innerHTML += `
      <button class="btn btn-primary" onclick="quickStatusUpdate(${table.id}, 'occupied'); closeTableModal();">
        Mark Occupied
      </button>
      <button class="btn btn-secondary" onclick="closeTableModal(); openReservationModal(${table.id});">
        📅 Reserve
      </button>`;
  } else if (table.status === 'occupied' || table.status === 'reserved') {
    footer.innerHTML += `
      <button class="btn btn-primary" onclick="quickStatusUpdate(${table.id}, 'available'); closeTableModal();">
        ✅ Mark Available
      </button>`;
  }

  footer.innerHTML += `
    <button class="btn btn-secondary" onclick="closeTableModal(); openEditModal(${table.id});">
      ✏️ Edit
    </button>
    <button class="btn" style="background:#e74c3c;color:white;" onclick="closeTableModal(); deleteTable(${table.id});">
      🗑️ Delete
    </button>`;

  document.getElementById('tableModal').classList.add('active');
}

function closeTableModal() {
  document.getElementById('tableModal').classList.remove('active');
}

async function quickStatusUpdate(tableId, status) {
  try {
    await API.updateTableStatus(tableId, status);
    showToast(`Table ${status} කරලා update වුණා!`, 'success');
    await loadTables();
  } catch (error) {
    showToast('Status update කරන්න බැරි වුණා', 'error');
  }
}


// ============================================================
//  ADD / EDIT TABLE MODAL
// ============================================================
function openEditModal(tableId = null) {
  document.getElementById('tableForm').reset();
  document.getElementById('tableId').value = '';

  if (tableId) {
    const table = allTables.find(t => t.id === tableId);
    if (table) {
      document.getElementById('editModalTitle').textContent = `Edit Table ${table.number}`;
      document.getElementById('tableId').value       = table.id;
      document.getElementById('tableNumber').value   = table.number;
      document.getElementById('tableCapacity').value = table.capacity;
      document.getElementById('tableLocation').value = table.location || '';
    }
  } else {
    document.getElementById('editModalTitle').textContent = 'Add New Table';
  }

  document.getElementById('editTableModal').classList.add('active');
}

function closeEditModal() {
  document.getElementById('editTableModal').classList.remove('active');
}

async function saveTable() {
  const id       = document.getElementById('tableId').value;
  const number   = document.getElementById('tableNumber').value.trim();
  const capacity = document.getElementById('tableCapacity').value;
  const location = document.getElementById('tableLocation').value.trim();

  if (!number || !capacity) {
    showToast('Table Number සහ Capacity required!', 'error');
    return;
  }

  const data    = { number, capacity: parseInt(capacity), location };
  const saveBtn = document.getElementById('saveTableBtn');
  saveBtn.disabled    = true;
  saveBtn.textContent = 'Saving...';

  try {
    if (id) {
      await API.updateTable(id, data);
      showToast('Table updated!', 'success');
    } else {
      await API.createTable(data);
      showToast('Table added!', 'success');
    }
    closeEditModal();
    await loadTables();
  } catch (error) {
    showToast('Save කරන්න බැරි වුණා', 'error');
  } finally {
    saveBtn.disabled    = false;
    saveBtn.textContent = 'Save Table';
  }
}

async function deleteTable(id) {
  if (!confirm('මේ table delete කරන්නද?')) return;
  try {
    await API.deleteTable(id);
    showToast('Table deleted!', 'success');
    await loadTables();
  } catch (error) {
    showToast('Delete කරන්න බැරි වුණා', 'error');
  }
}


// ============================================================
//  RESERVATION MODAL  (status → reserved + note)
// ============================================================
function openReservationModal(tableId) {
  document.getElementById('reservationForm').reset();
  document.getElementById('reservationTableId').value = tableId;

  // Default date = today
  document.getElementById('reservationDate').value =
    new Date().toISOString().split('T')[0];

  document.getElementById('reservationModal').classList.add('active');
}

function closeReservationModal() {
  document.getElementById('reservationModal').classList.remove('active');
}

async function saveReservation() {
  const tableId = document.getElementById('reservationTableId').value;
  const name    = document.getElementById('customerName').value.trim();
  const phone   = document.getElementById('customerPhone').value.trim();
  const date    = document.getElementById('reservationDate').value;
  const time    = document.getElementById('reservationTime').value;
  const guests  = document.getElementById('guestCount').value;

  if (!name || !phone || !date || !time || !guests) {
    showToast('සියලු required fields fill කරන්න!', 'error');
    return;
  }

  const saveBtn = document.getElementById('saveReservationBtn');
  saveBtn.disabled    = true;
  saveBtn.textContent = 'Saving...';

  try {
    // Table status → reserved
    await API.updateTableStatus(tableId, 'reserved');
    showToast(`Table reserved for ${name}!`, 'success');
    closeReservationModal();
    await loadTables();
  } catch (error) {
    showToast('Reservation save කරන්න බැරි වුණා', 'error');
  } finally {
    saveBtn.disabled    = false;
    saveBtn.textContent = 'Confirm Reservation';
  }
}


// ============================================================
//  Toast
// ============================================================
function showToast(message, type = 'success') {
  document.getElementById('toast')?.remove();
  const toast = document.createElement('div');
  toast.id = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position:fixed;bottom:30px;right:30px;padding:12px 20px;
    border-radius:8px;color:white;font-size:14px;z-index:9999;
    background:${type === 'success' ? '#2ecc71' : '#e74c3c'};
    box-shadow:0 4px 12px rgba(0,0,0,0.2);
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
