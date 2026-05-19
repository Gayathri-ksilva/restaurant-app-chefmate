// ============================================================
//  dashboard.js  —  CHEFMATE POS | Dashboard Script
//  Location: scripts/dashboard.js
// ============================================================

document.addEventListener('DOMContentLoaded', async () => {

  // ─── Auth Check ─────────────────────────────────────────
  const token = localStorage.getItem('auth_token');
  if (!token) {
    window.location.href = 'index.html';
    return;
  }

  // ─── User Info Load ──────────────────────────────────────
  const userStr = localStorage.getItem('user');
  if (userStr) {
    const user = JSON.parse(userStr);
    const nameEl  = document.querySelector('.user-info span:first-child');
    const badgeEl = document.querySelector('.user-info .badge');
    if (nameEl)  nameEl.textContent  = user.name || 'User';
    if (badgeEl) badgeEl.textContent = user.role || 'Staff';
  }

  // ─── Logout ──────────────────────────────────────────────
  const logoutLink = document.querySelector('.logout .nav-item');
  if (logoutLink) {
    logoutLink.addEventListener('click', async (e) => {
      e.preventDefault();
      try { await API.logout(); } catch (_) {}
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.location.href = 'index.html';
    });
  }

  // ─── Submenu Toggle ──────────────────────────────────────
  const submenuToggle = document.querySelector('.nav-item.has-submenu');
  if (submenuToggle) {
    submenuToggle.addEventListener('click', () => {
      document.querySelector('.submenu')?.classList.toggle('open');
    });
  }

  // ─── Load All Data ───────────────────────────────────────
  await Promise.allSettled([
    loadDailyReport(),
    loadTables(),
    loadRecentOrders(),
  ]);

});


// ─────────────────────────────────────────────────────────
//  Daily Report
//  Response: { data: { total_revenue, total_orders,
//              completed_orders, pending_orders,
//              cancelled_orders, average_order_value,
//              popular_item } }
// ─────────────────────────────────────────────────────────
async function loadDailyReport() {
  try {
    const res  = await API.getDailyReport();
    const data = res.data;

    // Today's Sales  →  total_revenue
    const salesEl = document.querySelectorAll('.stat-value')[0];
    if (salesEl) {
      salesEl.textContent = `Rs. ${Number(data.total_revenue || 0).toLocaleString()}`;
    }

    // Total Orders  →  total_orders
    const ordersEl = document.querySelectorAll('.stat-value')[1];
    if (ordersEl) {
      ordersEl.textContent = data.total_orders || 0;
    }

    // Popular Item  →  popular_item
    const popularEl = document.querySelectorAll('.stat-value')[3];
    if (popularEl) {
      popularEl.textContent = data.popular_item || 'N/A';
    }

  } catch (error) {
    console.error('Daily report load failed:', error);
  }
}


// ─────────────────────────────────────────────────────────
//  Tables  →  Occupied / Total
// ─────────────────────────────────────────────────────────
async function loadTables() {
  try {
    const res    = await API.getTables();
    const tables = res.data || res;

    if (!Array.isArray(tables)) return;

    const total     = tables.length;
    const occupied  = tables.filter(t => t.status === 'occupied').length;
    const available = total - occupied;

    const tableValueEl  = document.querySelectorAll('.stat-value')[2];
    const tableChangeEl = document.querySelector('.stat-change');

    if (tableValueEl)  tableValueEl.textContent  = `${occupied}/${total}`;
    if (tableChangeEl) tableChangeEl.textContent = `${available} tables available`;

  } catch (error) {
    console.error('Tables load failed:', error);
  }
}


// ─────────────────────────────────────────────────────────
//  Recent Orders
//  Response: { data: [ { id, order_number, table,
//              order_items, total, status, created_at } ] }
// ─────────────────────────────────────────────────────────
async function loadRecentOrders() {
  const tbody = document.querySelector('.orders-table tbody');
  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="6" style="text-align:center;padding:20px;color:#888;">
        Loading orders...
      </td>
    </tr>`;

  try {
    const res    = await API.getOrders();
    const orders = res.data || res;

    if (!Array.isArray(orders) || orders.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center;padding:20px;color:#888;">
            Currently No Orders 
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = orders.slice(0, 10).map(order => {

      // Items text  →  order_items relation
      const itemsText = Array.isArray(order.order_items)
        ? order.order_items.map(i => `${i.product?.name || 'Item'} x${i.quantity}`).join(', ')
        : '—';

      // Time
      const time = order.created_at
        ? new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : '—';

      // Status CSS class
      const statusClass = {
        pending  : 'pending',
        completed: 'completed',
        cancelled: 'cancelled',
      }[order.status] || 'pending';

      // Table label
      const tableLabel = order.table
        ? `Table ${order.table.number || order.table.id}`
        : 'Takeaway';

      return `
        <tr>
          <td>${order.order_number || '#' + order.id}</td>
          <td>${tableLabel}</td>
          <td>${itemsText}</td>
          <td>Rs. ${Number(order.total || 0).toLocaleString()}</td>
          <td><span class="status ${statusClass}">${capitalize(order.status)}</span></td>
          <td>${time}</td>
        </tr>`;
    }).join('');

  } catch (error) {
    console.error('Orders load failed:', error);
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:20px;color:#e74c3c;">
          Orders load කරන්න බැරි වුණා
        </td>
      </tr>`;
  }
}


// ─── Util ─────────────────────────────────────────────────
function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
