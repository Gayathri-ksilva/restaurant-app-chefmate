// ============================================================
//  manage-order.js  —  CHEFMATE | Manage Orders
//  Location: scripts/manage-order.js
// ============================================================

const PER_PAGE = 10;
let allOrders      = [];
let allProducts    = [];
let filteredOrders = [];
let currentPage    = 1;

// Edit state
let editOrderId   = null;
let editOrderData = null;
let editItems     = []; // { product_id, name, unit_price, quantity }
let editOrderType = 'dine-in';

// Pay state
let payOrderData  = null;

// ✅ System Settings — receipt header/footer/logo/currency
// backend eke default values save wela nathnam meva use wenawa (fallback)
let posSettings = {
  restaurant_name  : 'Lemonjo Restaurant',
  receipt_header   : 'CHEFMATE POS',
  receipt_footer   : 'Thank you for your visit!',
  print_logo       : true,
  currency_symbol  : 'Rs.',
};

async function loadPosSettings() {
  try {
    const res = await API.getSettings();
    Object.assign(posSettings, res.data);
  } catch (e) {
    console.error('Settings load failed, using defaults', e);
  }
}

// ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {

  if (!localStorage.getItem('auth_token')) { window.location.href = 'index.html'; return; }

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  document.getElementById('userNameDisplay').textContent = user.name || 'User';
  document.getElementById('userRoleDisplay').textContent = user.role || 'Staff';

  document.querySelector('.logout .nav-item')?.addEventListener('click', async (e) => {
    e.preventDefault();
    try { await API.logout(); } catch (_) {}
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
  });

  document.querySelector('.nav-item.has-submenu')?.addEventListener('click', () => {
    document.querySelector('.submenu')?.classList.toggle('open');
  });

  // Filters
  document.getElementById('searchInput').addEventListener('input', applyFilters);
  document.getElementById('statusFilter').addEventListener('change', applyFilters);
  document.getElementById('typeFilter').addEventListener('change', applyFilters);
  document.getElementById('dateFilter').addEventListener('change', applyFilters);
  document.getElementById('clearFilters').addEventListener('click', clearFilters);
  document.getElementById('refreshBtn').addEventListener('click', loadOrders);

  // Edit modal
  document.getElementById('closeEditModal').addEventListener('click', closeEditModal);
  document.getElementById('cancelEditBtn').addEventListener('click', closeEditModal);
  document.getElementById('addProductBtn').addEventListener('click', addProductToEdit);
  document.getElementById('confirmOrderBtn').addEventListener('click', confirmOrderChanges);
  document.getElementById('payOrderBtn').addEventListener('click', openPayModal);
  document.getElementById('editModal').addEventListener('click', e => { if (e.target.id === 'editModal') closeEditModal(); });

  // Pay modal
  document.getElementById('closePayModal').addEventListener('click', closePayModal);
  document.getElementById('cancelPayBtn').addEventListener('click', closePayModal);
  document.getElementById('cashInput').addEventListener('input', calcBalance);
  document.getElementById('printBillBtn').addEventListener('click', doPrintBill);
  document.getElementById('payModal').addEventListener('click', e => { if (e.target.id === 'payModal') closePayModal(); });

  await Promise.all([loadOrders(), loadProducts(), loadPosSettings()]);
});


// ============================================================
//  DATA LOAD
// ============================================================
async function loadOrders() {
  setTableState('loading');
  try {
    const res = await API.getOrders();
    allOrders = res.data || res;
    applyFilters();
  } catch { setTableState('error'); }
}

async function loadProducts() {
  try {
    const res   = await API.getProducts();
    allProducts = (res.data || res).filter(p => p.available);
    populateProductDropdown();
  } catch (e) { console.error('Products load failed', e); }
}

function populateProductDropdown() {
  const sel = document.getElementById('addProductSelect');
  sel.innerHTML = '<option value="">➕ Select product to add...</option>';
  allProducts.forEach(p => {
    sel.innerHTML += `<option value="${p.id}" data-price="${p.price}" data-name="${p.name}">
      ${p.icon || '🍽️'} ${p.name} — Rs.${Number(p.price).toLocaleString()}
    </option>`;
  });
}


// ============================================================
//  FILTER + TABLE RENDER
// ============================================================
function applyFilters() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const status = document.getElementById('statusFilter').value;
  const type   = document.getElementById('typeFilter').value;
  const date   = document.getElementById('dateFilter').value;

  filteredOrders = allOrders.filter(o => {
    const ms = !search || (o.order_number||'').toLowerCase().includes(search)
                        || (o.customer_name||'').toLowerCase().includes(search)
                        || (o.user?.name||'').toLowerCase().includes(search);
    return ms
      && (status === 'all' || o.status === status)
      && (type   === 'all' || o.order_type === type)
      && (!date  || (o.created_at||'').startsWith(date));
  });

  currentPage = 1;
  renderTable();
  renderPagination();
  document.getElementById('totalCount').textContent =
    `${filteredOrders.length} order${filteredOrders.length !== 1 ? 's' : ''} found`;
}

function clearFilters() {
  ['searchInput','dateFilter'].forEach(id => document.getElementById(id).value = '');
  ['statusFilter','typeFilter'].forEach(id => document.getElementById(id).value = 'all');
  applyFilters();
}

function renderTable() {
  const tbody = document.getElementById('ordersTableBody');
  if (!filteredOrders.length) {
    tbody.innerHTML = `<tr class="state-row"><td colspan="9">No Orders</td></tr>`;
    return;
  }
  const paged = filteredOrders.slice((currentPage-1)*PER_PAGE, currentPage*PER_PAGE);
  tbody.innerHTML = paged.map(o => {
    const items = Array.isArray(o.order_items)
      ? o.order_items.map(i => `<span class="item-tag">${i.product?.name||'Item'} x${i.quantity}</span>`).join('')
      : '<span class="item-tag">—</span>';
    const bc  = {pending:'badge-pending',completed:'badge-completed',cancelled:'badge-cancelled'}[o.status]||'badge-pending';
    const tbl = o.table ? `Table ${o.table.number}` : '<span style="color:#888">Takeaway</span>';
    const dt  = o.created_at ? new Date(o.created_at).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
    return `
      <tr>
        <td><strong>${o.order_number||'#'+o.id}</strong></td>
        <td>${o.user?.name||'—'}</td>
        <td>${o.customer_name||'<span style="color:#bbb">—</span>'}</td>
        <td>${tbl}</td>
        <td class="items-cell">${items}</td>
        <td><strong>Rs.${Number(o.total||0).toLocaleString()}</strong></td>
        <td><span class="badge ${bc}">${capitalize(o.status)}</span></td>
        <td style="white-space:nowrap;color:#666;font-size:12px">${dt}</td>
        <td style="text-align:center;white-space:nowrap">
          ${(()=>{
            const _u = JSON.parse(localStorage.getItem('user')||'{}');
            const _locked = o.status==='completed'||o.status==='cancelled';
            const editBtn = _locked
              ? `<button class="btn-icon btn-edit" disabled title="Cannot edit ${o.status} order" style="opacity:0.35;cursor:not-allowed"><i class="fa fa-pen"></i></button>`
              : `<button class="btn-icon btn-edit" onclick="openEditModal(${o.id})" title="Edit"><i class="fa fa-pen"></i></button>`;
            const printBtn = o.status === 'completed'
              ? `<button class="btn-icon" onclick="printReceiptDirect(${o.id})" title="Print Receipt" style="margin-left:6px;background:#e8f5e9;color:#27ae60;"><i class="fa fa-print"></i></button>`
              : '';
            const deleteBtn = _u.role==='cashier'
              ? ''
              : `<button class="btn-icon btn-delete" onclick="deleteOrder(${o.id})" title="Delete" style="margin-left:6px"><i class="fa fa-trash"></i></button>`;
            return editBtn + printBtn + deleteBtn;
          })()}
        </td>
      </tr>`;
  }).join('');
}

function setTableState(s) {
  const m = {loading:'Loading orders...',error:'Cannot Load Orders'};
  document.getElementById('ordersTableBody').innerHTML =
    `<tr class="state-row"><td colspan="9">${m[s]}</td></tr>`;
}

// ── Pagination ──
function renderPagination() {
  const total = Math.ceil(filteredOrders.length / PER_PAGE);
  const s = Math.min((currentPage-1)*PER_PAGE+1, filteredOrders.length);
  const e = Math.min(currentPage*PER_PAGE, filteredOrders.length);
  document.getElementById('paginationInfo').textContent =
    filteredOrders.length === 0 ? 'No orders found' : `Showing ${s}–${e} of ${filteredOrders.length} orders`;
  const btns = document.getElementById('paginationBtns');
  btns.innerHTML = '';
  if (total <= 1) return;
  const prev = mkBtn('‹ Prev', currentPage===1);
  prev.onclick = () => { currentPage--; renderTable(); renderPagination(); };
  btns.appendChild(prev);
  pageRange(currentPage, total).forEach(p => {
    if (p === '...') { const d=document.createElement('span'); d.textContent='…'; d.style='padding:0 4px;color:#888;align-self:center'; btns.appendChild(d); }
    else { const b=mkBtn(p,false,p===currentPage); b.onclick=()=>{ currentPage=p; renderTable(); renderPagination(); }; btns.appendChild(b); }
  });
  const next = mkBtn('Next ›', currentPage===total);
  next.onclick = () => { currentPage++; renderTable(); renderPagination(); };
  btns.appendChild(next);
}
function mkBtn(label, disabled=false, active=false) {
  const b = document.createElement('button');
  b.className = 'page-btn'+(active?' active':'');
  b.textContent = label; b.disabled = disabled; return b;
}
function pageRange(c, t) {
  if (t<=7) return Array.from({length:t},(_,i)=>i+1);
  if (c<=4) return [1,2,3,4,5,'...',t];
  if (c>=t-3) return [1,'...',t-4,t-3,t-2,t-1,t];
  return [1,'...',c-1,c,c+1,'...',t];
}


// ============================================================
//  EDIT MODAL OPEN
// ============================================================
async function openEditModal(orderId) {
  editOrderId = orderId;
  const order = allOrders.find(o => o.id === orderId);
  if (!order) return;

  // Block editing completed or cancelled orders
  if (order.status === 'completed' || order.status === 'cancelled') {
    showToast(`${capitalize(order.status)} orders edit කරන්න බැහැ`, 'error');
    return;
  }

  editOrderData = order;
  editOrderType = order.order_type;

  // Build editItems from order_items relation
  editItems = (order.order_items || []).map(i => ({
    product_id : i.product_id,
    name       : i.product?.name || 'Item',
    unit_price : parseFloat(i.unit_price),
    quantity   : i.quantity,
  }));

  // Fill info section
  document.getElementById('editOrderNumber').textContent = order.order_number || '#'+order.id;
  document.getElementById('editCustomerName').textContent = order.customer_name || '—';
  document.getElementById('editOrderType').textContent   = order.order_type === 'dine-in' ? '🪑 Dine-In' : '📦 Takeaway';
  document.getElementById('editTableLabel').textContent  = order.table ? `Table ${order.table.number}` : 'Takeaway';

  // Hide tax row for takeaway
  document.getElementById('sumTaxRow').style.display = order.order_type === 'dine-in' ? 'flex' : 'none';

  renderEditItems();

  // Hide "add product" row for ready orders
  const addRow = document.querySelector('.add-product-row');
  if (addRow) addRow.style.display = order.status === 'ready' ? 'none' : 'flex';

  document.getElementById('editModal').classList.add('active');
}

function closeEditModal() {
  document.getElementById('editModal').classList.remove('active');
  editOrderId = null; editOrderData = null; editItems = [];
}


// ============================================================
//  EDIT ITEMS RENDER
// ============================================================
function renderEditItems() {
  const list = document.getElementById('editItemsList');

  if (!editItems.length) {
    list.innerHTML = `<div style="padding:20px;text-align:center;color:#bbb;">Items නැහැ — Add products below</div>`;
    updateEditSummary();
    return;
  }

  const _isReady = editOrderData?.status === 'ready';

  list.innerHTML = editItems.map((item, idx) => `
    <div class="edit-item-row">
      <div class="edit-item-name">${item.name}</div>
      <div class="qty-ctrl">
        <button class="qty-minus" ${_isReady ? 'disabled style="opacity:0.35;cursor:not-allowed"' : `onclick="changeQty(${idx}, -1)"`}>−</button>
        <span class="qty-num">${item.quantity}</span>
        <button class="qty-plus"  ${_isReady ? 'disabled style="opacity:0.35;cursor:not-allowed"' : `onclick="changeQty(${idx}, +1)"`}>+</button>
      </div>
      <div class="edit-item-price">Rs.${Number(item.unit_price).toLocaleString()}</div>
      <div class="edit-item-total">Rs.${(item.unit_price * item.quantity).toLocaleString()}</div>
      <button class="btn-remove-item" ${_isReady ? 'disabled style="opacity:0.35;cursor:not-allowed"' : `onclick="removeItem(${idx})"`} title="Remove">✕</button>
    </div>`).join('');

  updateEditSummary();
}

function changeQty(idx, delta) {
  if (editOrderData?.status === 'ready') { showToast('Ready order quantity change කරන්න බැහැ', 'error'); return; }
  editItems[idx].quantity = Math.max(1, editItems[idx].quantity + delta);
  renderEditItems();
}

function removeItem(idx) {
  editItems.splice(idx, 1);
  renderEditItems();
}

function addProductToEdit() {
  // Block adding items when order is ready
  if (editOrderData?.status === 'ready') {
    showToast('Ready order එකට items add කරන්න බැහැ', 'error');
    return;
  }

  const sel = document.getElementById('addProductSelect');
  const qty = parseInt(document.getElementById('addProductQty').value) || 1;
  const opt = sel.options[sel.selectedIndex];
  if (!sel.value) { showToast('Product select කරන්න!', 'error'); return; }

  const productId = parseInt(sel.value);
  const price     = parseFloat(opt.dataset.price);
  const name      = opt.dataset.name;

  const existing = editItems.find(i => i.product_id === productId);
  if (existing) {
    existing.quantity += qty;
  } else {
    editItems.push({ product_id: productId, name, unit_price: price, quantity: qty });
  }

  sel.value = '';
  document.getElementById('addProductQty').value = 1;
  renderEditItems();
  showToast(`${name} added!`, 'success');
}

function updateEditSummary() {
  const subtotal = editItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const tax      = editOrderType === 'dine-in' ? subtotal * 0.05 : 0;
  const total    = subtotal + tax;
  document.getElementById('sumSubtotal').textContent = `Rs. ${subtotal.toFixed(2)}`;
  document.getElementById('sumTax').textContent      = `Rs. ${tax.toFixed(2)}`;
  document.getElementById('sumTotal').textContent    = `Rs. ${total.toFixed(2)}`;
}


// ============================================================
//  CONFIRM ORDER (save + kitchen token)
// ============================================================
async function confirmOrderChanges() {
  if (!editItems.length) { showToast('No Items', 'error'); return; }

  const btn = document.getElementById('confirmOrderBtn');
  btn.disabled = true; btn.textContent = 'Saving...';

  try {
    // Recalculate totals
    const subtotal       = editItems.reduce((s,i) => s + i.unit_price * i.quantity, 0);
    const service_charge = editOrderType === 'dine-in' ? subtotal * 0.05 : 0;
    const total          = subtotal + service_charge;

    // Save via API — update order with new items + totals
    await API.updateOrder(editOrderId, {
      status        : editOrderData.status,
      items         : editItems.map(i => ({
        product_id : i.product_id,
        quantity   : i.quantity,
        unit_price : i.unit_price,
      })),
      subtotal,
      service_charge,
      total,
    });

    showToast('Order updated!', 'success');

    // Print kitchen token
    printKitchenToken({
      order_number  : editOrderData.order_number,
      customer_name : editOrderData.customer_name,
      order_type    : editOrderType,
      table         : editOrderData.table,
    }, editItems);

    closeEditModal();
    await loadOrders();
  } catch (err) {
    showToast(err.message || 'Cannot Save', 'error');
  } finally {
    btn.disabled = false; btn.textContent = '🍳 Confirm Order';
  }
}


// ============================================================
//  PAY MODAL
// ============================================================
function openPayModal() {
  if (!editItems.length) { showToast('No Items!', 'error'); return; }

  const subtotal = editItems.reduce((s,i) => s + i.unit_price * i.quantity, 0);
  const tax      = editOrderType === 'dine-in' ? subtotal * 0.05 : 0;
  const total    = subtotal + tax;

  payOrderData = { subtotal, tax, total, order: editOrderData, items: [...editItems], orderType: editOrderType };

  document.getElementById('payOrderNumber').textContent = editOrderData.order_number || '#'+editOrderId;
  document.getElementById('payCustomer').textContent    = editOrderData.customer_name || '—';
  document.getElementById('paySubtotal').textContent    = `Rs. ${subtotal.toFixed(2)}`;
  document.getElementById('payTax').textContent         = `Rs. ${tax.toFixed(2)}`;
  document.getElementById('payTotal').textContent       = `Rs. ${total.toFixed(2)}`;
  document.getElementById('payTaxRow').style.display    = editOrderType === 'dine-in' ? 'flex' : 'none';
  document.getElementById('cashInput').value            = '';
  document.getElementById('balanceBox').style.display   = 'none';
  document.getElementById('printBillBtn').disabled      = true;

  document.getElementById('payModal').classList.add('active');
}

function closePayModal() {
  document.getElementById('payModal').classList.remove('active');
}

function calcBalance() {
  if (!payOrderData) return;
  const cash    = parseFloat(document.getElementById('cashInput').value) || 0;
  const balance = cash - payOrderData.total;
  const box     = document.getElementById('balanceBox');
  box.style.display = 'block';

  if (cash === 0) { box.style.display = 'none'; document.getElementById('printBillBtn').disabled = true; return; }

  if (balance >= 0) {
    box.className = 'balance-box positive';
    box.innerHTML = `✅ Balance: <strong>Rs. ${balance.toFixed(2)}</strong>`;
    document.getElementById('printBillBtn').disabled = false;
  } else {
    box.className = 'balance-box negative';
    box.innerHTML = `❌ Short by: <strong>Rs. ${Math.abs(balance).toFixed(2)}</strong>`;
    document.getElementById('printBillBtn').disabled = true;
  }
}

function doPrintBill() {
  if (!payOrderData) return;
  const cash    = parseFloat(document.getElementById('cashInput').value) || 0;
  const balance = cash - payOrderData.total;

  const now     = new Date();
  const timeStr = now.toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const order   = payOrderData.order;
  const tableInfo = order.table ? `Table ${order.table.number}` : 'Takeaway';

  const itemsHTML = payOrderData.items.map(i => `
    <tr>
      <td style="padding:6px 0;border-bottom:1px dashed #eee">${i.name}</td>
      <td style="text-align:center;padding:6px 4px;border-bottom:1px dashed #eee">${i.quantity}</td>
      <td style="text-align:right;padding:6px 0;border-bottom:1px dashed #eee">${posSettings.currency_symbol}${(i.unit_price*i.quantity).toLocaleString()}</td>
    </tr>`).join('');

  const win = window.open('','_blank','width=400,height=680');
  win.document.write(`<!DOCTYPE html><html><head><title>Bill</title>
  <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Courier New',monospace;padding:20px;font-size:13px}@media print{body{padding:0}}</style>
  </head><body>
    <div style="text-align:center;margin-bottom:16px">
      ${posSettings.print_logo ? `<div style="font-size:26px;margin-bottom:2px">🍽️</div>` : ''}
      <div style="font-size:22px;font-weight:bold;letter-spacing:2px">${posSettings.receipt_header}</div>
      <div style="color:#888;font-size:13px">${posSettings.restaurant_name}</div>
      <div style="color:#888;font-size:12px;margin-top:4px">${timeStr}</div>
    </div>
    <div style="border-top:2px dashed #333;border-bottom:2px dashed #333;padding:10px 0;margin-bottom:14px;font-size:13px">
      <div style="display:flex;justify-content:space-between"><span><b>Order #:</b></span><span>${order.order_number||'#'+order.id}</span></div>
      <div style="display:flex;justify-content:space-between;margin-top:4px"><span><b>Type:</b></span><span>${payOrderData.orderType==='dine-in'?'🪑 Dine-In':'📦 Takeaway'}</span></div>
      <div style="display:flex;justify-content:space-between;margin-top:4px"><span><b>${payOrderData.orderType==='dine-in'?'Table:':'Customer:'}</b></span><span>${payOrderData.orderType==='dine-in'?tableInfo:(order.customer_name||'—')}</span></div>
      ${payOrderData.orderType==='dine-in'&&order.customer_name?`<div style="display:flex;justify-content:space-between;margin-top:4px"><span><b>Customer:</b></span><span>${order.customer_name}</span></div>`:''}
    </div>
    <table style="width:100%;font-size:13px;border-collapse:collapse;margin-bottom:14px">
      <thead><tr style="border-bottom:2px solid #333"><th style="text-align:left;padding-bottom:6px">Item</th><th style="text-align:center;padding-bottom:6px">Qty</th><th style="text-align:right;padding-bottom:6px">Amount</th></tr></thead>
      <tbody>${itemsHTML}</tbody>
    </table>
    <div style="border-top:1px solid #ddd;padding-top:10px;font-size:13px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>Subtotal:</span><span>${posSettings.currency_symbol}${payOrderData.subtotal.toFixed(2)}</span></div>
      ${payOrderData.tax>0?`<div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>Service Charge:</span><span>${posSettings.currency_symbol}${payOrderData.tax.toFixed(2)}</span></div>`:''}
      <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:bold;border-top:2px solid #333;padding-top:8px;margin-top:4px"><span>TOTAL:</span><span>${posSettings.currency_symbol}${payOrderData.total.toFixed(2)}</span></div>
      <div style="display:flex;justify-content:space-between;margin-top:8px"><span>Cash Received:</span><span>${posSettings.currency_symbol}${cash.toFixed(2)}</span></div>
      <div style="display:flex;justify-content:space-between;margin-top:4px;font-weight:bold;color:#155724"><span>Balance:</span><span>${posSettings.currency_symbol}${balance.toFixed(2)}</span></div>
    </div>
    <div style="text-align:center;margin-top:20px;color:#888;font-size:12px;border-top:1px dashed #ccc;padding-top:12px">
      ${(posSettings.receipt_footer || '').replace(/\n/g, '<br>')}
    </div>
    <script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};<\/script>
  </body></html>`);
  win.document.close();

  // Mark order completed
  API.updateOrder(editOrderId, { status: 'completed' }).then(() => {
    closePayModal();
    closeEditModal();
    loadOrders();
  }).catch(() => {
    closePayModal();
    closeEditModal();
    loadOrders();
  });
}


// ============================================================
//  KITCHEN TOKEN
// ============================================================
function printKitchenToken(order, items) {
  const now     = new Date();
  const timeStr = now.toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const tableInfo = order.table ? `Table ${order.table.number}` : 'Takeaway';
  const itemsHTML = items.map(i => `
    <tr>
      <td style="padding:8px 4px;border-bottom:1px dashed #ccc;font-size:16px">${i.name}</td>
      <td style="text-align:center;padding:8px 4px;border-bottom:1px dashed #ccc;font-size:18px;font-weight:bold">x${i.quantity}</td>
    </tr>`).join('');

  const win = window.open('','_blank','width=350,height=520');
  win.document.write(`<!DOCTYPE html><html><head><title>Kitchen Token</title>
  <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Courier New',monospace;padding:16px;max-width:300px}@media print{body{padding:0}}</style>
  </head><body>
    <div style="text-align:center;border-bottom:3px solid #000;padding-bottom:10px;margin-bottom:12px">
      <div style="font-size:13px;letter-spacing:2px;color:#555">KITCHEN TOKEN</div>
      <div style="font-size:28px;font-weight:900;letter-spacing:3px">CHEFMATE</div>
      <div style="font-size:12px;color:#555">Lemonjo Restaurant</div>
    </div>
    <div style="border:2px solid #000;border-radius:6px;padding:10px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px"><span style="font-size:12px;color:#555">ORDER #</span><span style="font-size:16px;font-weight:bold">${order.order_number||'—'}</span></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:6px"><span style="font-size:12px;color:#555">CUSTOMER</span><span style="font-size:14px;font-weight:bold">${order.customer_name||'—'}</span></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:6px"><span style="font-size:12px;color:#555">TYPE</span><span style="font-size:14px;font-weight:bold">${order.order_type==='dine-in'?'🪑 '+tableInfo:'📦 Takeaway'}</span></div>
      <div style="display:flex;justify-content:space-between"><span style="font-size:12px;color:#555">TIME</span><span style="font-size:12px;font-weight:bold">${timeStr}</span></div>
    </div>
    <div style="font-size:12px;color:#555;margin-bottom:6px;letter-spacing:1px">── ITEMS ──────────────────────</div>
    <table style="width:100%;border-collapse:collapse"><tbody>${itemsHTML}</tbody></table>
    <div style="text-align:center;margin-top:16px;border-top:2px dashed #000;padding-top:10px;font-size:12px;color:#555">
      Total Items: ${items.reduce((s,i)=>s+i.quantity,0)}
    </div>
    <script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};<\/script>
  </body></html>`);
  win.document.close();
}



// ============================================================
//  PRINT RECEIPT DIRECT (completed orders — no pay modal)
// ============================================================
function printReceiptDirect(orderId) {
  const order = allOrders.find(o => o.id === orderId);
  if (!order) return;

  const items     = order.order_items || [];
  const subtotal  = parseFloat(order.subtotal  || 0);
  const tax       = parseFloat(order.service_charge || 0);
  const total     = parseFloat(order.total     || 0);
  const orderType = order.order_type;
  const tableInfo = order.table ? `Table ${order.table.number}` : 'Takeaway';

  const now     = new Date();
  const timeStr = now.toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});

  const itemsHTML = items.map(i => `
    <tr>
      <td style="padding:6px 0;border-bottom:1px dashed #eee">${i.product?.name || 'Item'}</td>
      <td style="text-align:center;padding:6px 4px;border-bottom:1px dashed #eee">${i.quantity}</td>
      <td style="text-align:right;padding:6px 0;border-bottom:1px dashed #eee">${posSettings.currency_symbol}${(parseFloat(i.unit_price)*i.quantity).toLocaleString()}</td>
    </tr>`).join('');

  const win = window.open('','_blank','width=400,height=640');
  win.document.write(`<!DOCTYPE html><html><head><title>Receipt</title>
  <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Courier New',monospace;padding:20px;font-size:13px}@media print{body{padding:0}}</style>
  </head><body>
    <div style="text-align:center;margin-bottom:16px">
      ${posSettings.print_logo ? `<div style="font-size:26px;margin-bottom:2px">🍽️</div>` : ''}
      <div style="font-size:22px;font-weight:bold;letter-spacing:2px">${posSettings.receipt_header}</div>
      <div style="color:#888;font-size:13px">${posSettings.restaurant_name}</div>
      <div style="color:#888;font-size:12px;margin-top:4px">${timeStr}</div>
      <div style="display:inline-block;margin-top:6px;padding:2px 10px;border:1px solid #27ae60;border-radius:20px;color:#27ae60;font-size:11px;font-weight:bold;">REPRINT</div>
    </div>
    <div style="border-top:2px dashed #333;border-bottom:2px dashed #333;padding:10px 0;margin-bottom:14px;font-size:13px">
      <div style="display:flex;justify-content:space-between"><span><b>Order #:</b></span><span>${order.order_number||'#'+order.id}</span></div>
      <div style="display:flex;justify-content:space-between;margin-top:4px"><span><b>Type:</b></span><span>${orderType==='dine-in'?'🪑 Dine-In':'📦 Takeaway'}</span></div>
      <div style="display:flex;justify-content:space-between;margin-top:4px"><span><b>${orderType==='dine-in'?'Table:':'Customer:'}</b></span><span>${orderType==='dine-in'?tableInfo:(order.customer_name||'—')}</span></div>
      ${orderType==='dine-in'&&order.customer_name?`<div style="display:flex;justify-content:space-between;margin-top:4px"><span><b>Customer:</b></span><span>${order.customer_name}</span></div>`:''}
    </div>
    <table style="width:100%;font-size:13px;border-collapse:collapse;margin-bottom:14px">
      <thead><tr style="border-bottom:2px solid #333"><th style="text-align:left;padding-bottom:6px">Item</th><th style="text-align:center;padding-bottom:6px">Qty</th><th style="text-align:right;padding-bottom:6px">Amount</th></tr></thead>
      <tbody>${itemsHTML}</tbody>
    </table>
    <div style="border-top:1px solid #ddd;padding-top:10px;font-size:13px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>Subtotal:</span><span>${posSettings.currency_symbol}${subtotal.toFixed(2)}</span></div>
      ${tax>0?`<div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>Service Charge:</span><span>${posSettings.currency_symbol}${tax.toFixed(2)}</span></div>`:''}
      <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:bold;border-top:2px solid #333;padding-top:8px;margin-top:4px"><span>TOTAL:</span><span>${posSettings.currency_symbol}${total.toFixed(2)}</span></div>
    </div>
    <div style="text-align:center;margin-top:20px;color:#888;font-size:12px;border-top:1px dashed #ccc;padding-top:12px">
      ${(posSettings.receipt_footer || '').replace(/\n/g, '<br>')}
    </div>
    <script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};<\/script>
  </body></html>`);
  win.document.close();
}

// ============================================================
//  DELETE ORDER
// ============================================================
async function deleteOrder(id) {
  // Cashiers are not allowed to delete orders
  const _user = JSON.parse(localStorage.getItem('user') || '{}');
  if (_user.role === 'cashier') {
    showToast('You do not have permission to delete orders.', 'error');
    return;
  }

  const o = allOrders.find(x => x.id===id);
  if (!confirm(`Order ${o?.order_number||'#'+id} Do you want to delete?`)) return;
  try {
    if (API.deleteOrder) { await API.deleteOrder(id); }
    else { await apiRequest(`/orders/${id}`, { method:'DELETE' }); }
    showToast('Order deleted!', 'success');
    await loadOrders();
  } catch (err) { showToast(err.message||'Cannot Delete', 'error'); }
}


// ============================================================
//  Helpers
// ============================================================
function capitalize(s) { return s ? s.charAt(0).toUpperCase()+s.slice(1) : ''; }

function showToast(message, type='success') {
  document.getElementById('toast')?.remove();
  const t = document.createElement('div');
  t.id = 'toast'; t.textContent = message;
  t.style.cssText = `position:fixed;bottom:30px;right:30px;padding:12px 20px;border-radius:8px;
    color:white;font-size:14px;z-index:99999;
    background:${type==='success'?'#2ecc71':'#e74c3c'};box-shadow:0 4px 12px rgba(0,0,0,.2)`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
