

document.addEventListener('DOMContentLoaded', async () => {

  // ─── Auth Check ─────────────────────────────────────────
  if (!localStorage.getItem('auth_token')) {
    window.location.href = 'index.html';
    return;
  }

  // ─── User Info ───────────────────────────────────────────
  const userStr = localStorage.getItem('user');
  if (userStr) {
    const user = JSON.parse(userStr);
    document.getElementById('userName').textContent  = user.name || 'Kitchen Staff';
    document.getElementById('userBadge').textContent = 'Kitchen Staff';
  }

  // ─── Logout ──────────────────────────────────────────────
  document.getElementById('logoutBtn')?.addEventListener('click', async (e) => {
    e.preventDefault();
    try { await API.logout(); } catch (_) {}
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    localStorage.removeItem('user_role');
    window.location.href = 'index.html';
  });

  // ─── Refresh ─────────────────────────────────────────────
  document.getElementById('refreshBtn').addEventListener('click', loadOrders);

  // ─── Load + auto-refresh every 30s ───────────────────────
  await loadOrders();
  setInterval(loadOrders, 30000);
});


// ============================================================
//  LOAD ORDERS
// ============================================================
async function loadOrders() {
  try {
    const [pendingRes, readyRes, completedRes] = await Promise.all([
      API.getOrders({ status: 'pending' }),
      API.getOrders({ status: 'ready' }),
      API.getOrders({ status: 'completed' }),
    ]);

    const pending   = pendingRes.data   || [];
    const ready     = readyRes.data     || [];
    const completed = completedRes.data || [];

    // Today's paid (completed) only
    const today = new Date().toDateString();
    const todayCompleted = completed.filter(o =>
      new Date(o.created_at).toDateString() === today
    );

    // Stats — pending count includes "ready" (awaiting cashier payment)
    document.getElementById('pendingCount').textContent = pending.length;
    document.getElementById('readyCount').textContent   = todayCompleted.length;
    document.getElementById('todayCount').textContent   = pending.length + ready.length + todayCompleted.length;

    renderOrders(pending, ready);

  } catch (err) {
    console.error('Kitchen load error:', err);
    document.getElementById('ordersArea').innerHTML = `
      <div class="empty-state">
        <div class="icon">⚠️</div>
        <h3>Cannot Load</h3>
        <p>Please chech the server connection.</p>
      </div>`;
  }
}


// ============================================================
//  RENDER
// ============================================================
function renderOrders(orders, readyOrders = []) {
  const area = document.getElementById('ordersArea');

  if ((!orders || orders.length === 0) && (!readyOrders || readyOrders.length === 0)) {
    area.innerHTML = `
      <div class="empty-state">
        <div class="icon">🍳</div>
        <h3>No Pendding Orders</h3>
        <p>Good Job!!!!!</p>
      </div>`;
    return;
  }

  // Oldest first (FIFO)
  const sorted = [...orders].sort((a, b) =>
    new Date(a.created_at) - new Date(b.created_at)
  );

  const sortedReady = [...readyOrders].sort((a, b) =>
    new Date(a.created_at) - new Date(b.created_at)
  );

  const pendingSection = sorted.length > 0 ? `
    <div class="section-label">
      <i class="fa fa-clock" style="color:#f59e0b;"></i>
      Pending Orders (${sorted.length})
    </div>
    <div class="orders-grid">
      ${sorted.map(o => buildCard(o, 'pending')).join('')}
    </div>` : '';

  const readySection = sortedReady.length > 0 ? `
    <div class="section-label" style="margin-top:28px;">
      <i class="fa fa-bell" style="color:#4caf50;"></i>
      Ready — Awaiting Payment (${sortedReady.length})
    </div>
    <div class="orders-grid">
      ${sortedReady.map(o => buildCard(o, 'ready')).join('')}
    </div>` : '';

  area.innerHTML = pendingSection + readySection;
}


// ============================================================
//  BUILD CARD
// ============================================================
function buildCard(order, cardType = 'pending') {
  const items = order.order_items || [];

  const time = order.created_at
    ? new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    : '—';

  const waitMins = order.created_at
    ? Math.floor((Date.now() - new Date(order.created_at)) / 60000)
    : 0;

  const timerClass = waitMins < 10 ? 'ok' : waitMins < 20 ? 'warn' : 'urgent';
  const timerText  = waitMins < 1 ? 'Just now' : `${waitMins}m ago`;

  const tableTag = order.table
    ? `<span class="tag table"><i class="fa fa-chair"></i> Table ${order.table.number}</span>`
    : `<span class="tag takeaway"><i class="fa fa-bag-shopping"></i> Takeaway</span>`;

  const typeTag = order.order_type === 'dine-in'
    ? `<span class="tag dinein">Dine In</span>`
    : `<span class="tag takeaway">Takeaway</span>`;

  const itemRows = items.length > 0
    ? items.map(i => `
        <div class="item-row">
          <span class="item-icon">${i.product?.icon || '🍽️'}</span>
          <span class="item-name">${i.product?.name || 'Item'}</span>
          <span class="item-qty">×${i.quantity}</span>
        </div>`).join('')
    : `<div class="item-row"><span class="item-name" style="color:#666;">Items නෑ</span></div>`;

  const actionBtn = cardType === 'ready'
    ? `<button class="action-btn done" disabled>
        <i class="fa fa-bell"></i> Ready — Awaiting Payment
       </button>`
    : `<button class="action-btn mark-ready" onclick="markReady(${order.id}, this)">
        <i class="fa fa-check"></i> Mark as Ready
       </button>`;

  return `
    <div class="order-card ${cardType}" id="card-${order.id}">
      <div class="card-top">
        <span class="order-num">${order.order_number || '#' + order.id}</span>
        <div class="tags">${tableTag}${typeTag}</div>
      </div>

      <div class="items-list">${itemRows}</div>

      <div class="card-foot">
        <span class="order-time"><i class="fa fa-clock"></i> ${time}</span>
        <span class="wait-timer ${timerClass}">${timerText}</span>
      </div>

      ${actionBtn}
    </div>`;
}


// ============================================================
//  MARK READY → status: completed
// ============================================================
async function markReady(orderId, btn) {
  btn.disabled  = true;
  btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Updating...';

  try {
    await API.updateOrder(orderId, { status: 'ready' });

    const card = document.getElementById(`card-${orderId}`);
    if (card) {
      card.classList.replace('pending', 'completing');
      btn.className = 'action-btn done';
      btn.innerHTML = '<i class="fa fa-check-double"></i> Order Ready ✓';

      setTimeout(() => {
        card.style.transition = 'all 0.4s ease';
        card.style.opacity    = '0';
        card.style.transform  = 'scale(0.95)';
        setTimeout(() => { card.remove(); refreshStats(); }, 400);
      }, 1500);
    }

    showToast('Order ready! 🍳', 'success');

  } catch (err) {
    btn.disabled  = false;
    btn.innerHTML = '<i class="fa fa-check"></i> Mark as Ready';
    showToast('Cannot Update', 'error');
  }
}


// ============================================================
//  REFRESH STATS after card remove
// ============================================================
function refreshStats() {
  const remaining = document.querySelectorAll('.order-card.pending').length;
  document.getElementById('pendingCount').textContent = remaining;

  if (remaining === 0) {
    document.getElementById('ordersArea').innerHTML = `
      <div class="empty-state">
        <div class="icon">🍳</div>
        <h3>All Done!</h3>
        <p>No Pendding Orders, Good jobs!!!</p>
      </div>`;
  }
}


// ============================================================
//  Toast
// ============================================================
function showToast(msg, type = 'success') {
  document.getElementById('_toast')?.remove();
  const t = document.createElement('div');
  t.id = '_toast';
  t.textContent = msg;
  t.style.cssText = `
    position:fixed;bottom:28px;right:28px;padding:12px 20px;
    border-radius:10px;color:#1a1a1a;font-size:14px;font-weight:600;
    z-index:9999;font-family:'Segoe UI',sans-serif;
    background:${type === 'success' ? '#f4d430' : '#ef4444'};
    box-shadow:0 4px 20px rgba(0,0,0,0.5);
    animation:fadeUp 0.3s ease;
  `;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
