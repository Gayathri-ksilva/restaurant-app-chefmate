// ============================================================
//  waiter.js  —  CHEFMATE | Waiter Display
//  Location: scripts/waiter.js
// ============================================================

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
    document.getElementById('userName').textContent  = user.name || 'Waiter';
    document.getElementById('userBadge').textContent = 'Waiter';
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

  // ─── Refresh Button ──────────────────────────────────────
  document.getElementById('refreshBtn').addEventListener('click', loadOrders);

  // ─── Load + auto-refresh every 15s ───────────────────────
  await loadOrders();
  setInterval(loadOrders, 15000);
});


// ============================================================
//  LOAD ORDERS
// ============================================================
async function loadOrders() {
  try {
    const [readyRes, pendingRes] = await Promise.all([
      API.getOrders({ status: 'ready' }),
      API.getOrders({ status: 'pending' }),
    ]);

    const ready   = readyRes.data   || [];
    const pending = pendingRes.data || [];

    // Stats
    document.getElementById('readyCount').textContent   = ready.length;
    document.getElementById('pendingCount').textContent = pending.length;
    document.getElementById('totalCount').textContent   = ready.length + pending.length;

    renderOrders(ready, pending);

  } catch (err) {
    console.error('Waiter load error:', err);
    document.getElementById('ordersArea').innerHTML = `
      <div class="empty-state">
        <div class="icon">⚠️</div>
        <h3>Load කරන්න බැරි වුණා</h3>
        <p>Server connection check කරන්න</p>
      </div>`;
  }
}


// ============================================================
//  RENDER
// ============================================================
function renderOrders(readyOrders, pendingOrders) {
  const area = document.getElementById('ordersArea');

  if (readyOrders.length === 0 && pendingOrders.length === 0) {
    area.innerHTML = `
      <div class="empty-state">
        <div class="icon">🛎️</div>
        <h3>Active orders නෑ!</h3>
        <p>සියලු orders handle වෙලා. හොඳ වැඩ! 👏</p>
      </div>`;
    return;
  }

  // Ready → oldest first (serve longest-waiting first)
  const sortedReady = [...readyOrders].sort((a, b) =>
    new Date(a.created_at) - new Date(b.created_at)
  );

  // Pending → oldest first
  const sortedPending = [...pendingOrders].sort((a, b) =>
    new Date(a.created_at) - new Date(b.created_at)
  );

  const readySection = sortedReady.length > 0 ? `
    <div class="section-label">
      <i class="fa fa-bell" style="color:#4caf50;"></i>
      Ready to Serve (${sortedReady.length})
    </div>
    <div class="orders-grid">
      ${sortedReady.map(o => buildCard(o, 'ready')).join('')}
    </div>` : '';

  const pendingSection = sortedPending.length > 0 ? `
    <div class="section-label" style="margin-top:28px;">
      <i class="fa fa-clock" style="color:#f59e0b;"></i>
      Still Preparing (${sortedPending.length})
    </div>
    <div class="orders-grid">
      ${sortedPending.map(o => buildCard(o, 'pending')).join('')}
    </div>` : '';

  area.innerHTML = readySection + pendingSection;
}


// ============================================================
//  BUILD CARD
// ============================================================
function buildCard(order, cardType) {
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

  // Ready → "Mark Delivered" button | Pending → disabled info button
  const actionBtn = cardType === 'ready'
    ? `<button class="action-btn deliver" onclick="markDelivered(${order.id}, this)">
        <i class="fa fa-check"></i> Mark Delivered
       </button>`
    : `<button class="action-btn preparing" disabled>
        <i class="fa fa-fire-burner"></i> Kitchen preparing...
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
//  MARK DELIVERED → status: completed
// ============================================================
async function markDelivered(orderId, btn) {
  btn.disabled  = true;
  btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Updating...';

  try {
    await API.updateOrder(orderId, { status: 'ready' });

    const card = document.getElementById(`card-${orderId}`);
    if (card) {
      btn.innerHTML = '<i class="fa fa-check-double"></i> Delivered ✓';

      setTimeout(() => {
        card.style.transition = 'all 0.4s ease';
        card.style.opacity    = '0';
        card.style.transform  = 'scale(0.95)';
        setTimeout(() => {
          card.remove();
          updateStats();
        }, 400);
      }, 1200);
    }

    showToast('Order delivered! 🛎️', 'success');

  } catch (err) {
    btn.disabled  = false;
    btn.innerHTML = '<i class="fa fa-check"></i> Mark Delivered';
    showToast('Update කරන්න බැරි වුණා.', 'error');
  }
}


// ============================================================
//  UPDATE STATS after card remove
// ============================================================
function updateStats() {
  const readyCards   = document.querySelectorAll('.order-card.ready').length;
  const pendingCards = document.querySelectorAll('.order-card.pending').length;

  document.getElementById('readyCount').textContent = readyCards;
  document.getElementById('totalCount').textContent = readyCards + pendingCards;

  if (readyCards === 0 && pendingCards === 0) {
    document.getElementById('ordersArea').innerHTML = `
      <div class="empty-state">
        <div class="icon">🛎️</div>
        <h3>All Done!</h3>
        <p>No Active orders. Good job</p>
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
    background:${type === 'success' ? '#4caf50' : '#ef4444'};
    color:${type === 'success' ? 'white' : 'white'};
    box-shadow:0 4px 20px rgba(0,0,0,0.3);
    animation:fadeUp 0.3s ease;
  `;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
