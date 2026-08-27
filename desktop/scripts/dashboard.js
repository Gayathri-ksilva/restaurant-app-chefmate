

document.addEventListener('DOMContentLoaded', async () => {

  // ─── Logout button ───────────────────────────────────────
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      await AuthGuard.logout();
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
// ─────────────────────────────────────────────────────────
async function loadDailyReport() {
  try {
    const res  = await API.getDailyReport();
    const data = res.data;

    const salesEl   = document.querySelectorAll('.stat-value')[0];
    const ordersEl  = document.querySelectorAll('.stat-value')[1];
    const popularEl = document.querySelectorAll('.stat-value')[3];

    if (salesEl)   salesEl.textContent   = `Rs. ${Number(data.total_revenue || 0).toLocaleString()}`;
    if (ordersEl)  ordersEl.textContent  = data.total_orders || 0;
    if (popularEl) popularEl.textContent = data.popular_item || 'N/A';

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
// ─────────────────────────────────────────────────────────
async function loadRecentOrders() {
  const tbody = document.querySelector('.orders-table tbody');
  if (!tbody) return;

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

      const itemsText = Array.isArray(order.order_items)
        ? order.order_items.map(i => `${i.product?.name || 'Item'} x${i.quantity}`).join(', ')
        : '—';

      const time = order.created_at
        ? new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : '—';

      const statusClass = { pending: 'pending', completed: 'completed', cancelled: 'cancelled' }[order.status] || 'pending';
      const tableLabel  = order.table ? `Table ${order.table.number || order.table.id}` : 'Takeaway';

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
          Cannot Load the Orders
        </td>
      </tr>`;
  }
}


// ─── Util ─────────────────────────────────────────────────
function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
