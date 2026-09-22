// ============================================================
//  orders.js  —  CHEFMATE POS | Add Order
//  Location: scripts/orders.js
// ============================================================

let allProducts  = [];
let allCategories = [];
let availableTables = [];
let cart = [];
let orderType = 'dine-in';

// ✅ System Settings — receipt header/footer/logo/currency
let posSettings = {
  restaurant_name  : 'Lemonjo Restaurant',
  receipt_header   : 'CHEFMATE POS',
  receipt_footer   : 'Thank you for your visit!',
  print_logo       : true,
  currency_symbol  : 'Rs.',
  tax_rate         : 0,
  service_charge   : 5,
};

async function loadPosSettings() {
  try {
    const res = await API.getSettings();
    Object.assign(posSettings, res.data);
  } catch (e) {
    console.error('Settings load failed, using defaults', e);
  }
}

// ✅ Settings eken sadaganna: Tax Rate + Service Charge ekata ekathu karala
// dine-in orders walata apply karanawa (takeaway walata charge ekak na).
function getChargeRate() {
  return (parseFloat(posSettings.tax_rate) || 0) + (parseFloat(posSettings.service_charge) || 0);
}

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

  // ─── Order Type Buttons ──────────────────────────────────
  document.querySelectorAll('.order-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.order-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      orderType = btn.dataset.type;
      toggleOrderTypeUI();
      renderCart(); // recalculate tax when order type changes
    });
  });

  // ─── Cart Buttons ─────────────────────────────────────────
  document.getElementById('clearCart').addEventListener('click', clearCart);
  document.getElementById('confirmOrder').addEventListener('click', confirmOrder);
  // Save Draft — disabled (not in use)
  const draftBtn = document.getElementById('saveDraft');
  draftBtn.disabled = true;
  draftBtn.title    = 'Save Draft is not available';
  draftBtn.style.cssText += 'opacity:0.4;cursor:not-allowed;pointer-events:none;';

  // ─── Load Data ───────────────────────────────────────────
  await Promise.all([
    loadCategories(),
    loadProducts(),
    loadAvailableTables(),
    loadPosSettings(),
  ]);

});


// ============================================================
//  ORDER TYPE UI
// ============================================================
function toggleOrderTypeUI() {
  const tableSection    = document.getElementById('tableSelection');
  const customerSection = document.getElementById('customerNameInput');

  // Customer name always visible for both order types
  customerSection.style.display = 'block';

  if (orderType === 'dine-in') {
    tableSection.style.display = 'block';
  } else {
    tableSection.style.display = 'none';
  }
}


// ============================================================
//  CATEGORIES
// ============================================================
async function loadCategories() {
  try {
    const res     = await API.getCategories();
    allCategories = res.data || res;

    const filterDiv = document.querySelector('.category-filter');
    filterDiv.innerHTML = `<button class="category-btn active" data-category="all">All Items</button>`;

    allCategories.forEach(cat => {
      filterDiv.innerHTML += `
        <button class="category-btn" data-category="${cat.id}">${cat.name}</button>`;
    });

    // Attach click events
    filterDiv.querySelectorAll('.category-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        filterDiv.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        filterProductsByCategory(btn.dataset.category);
      });
    });

  } catch (error) {
    console.error('Categories load failed:', error);
  }
}


// ============================================================
//  AVAILABLE TABLES
// ============================================================
async function loadAvailableTables() {
  try {
    const res   = await API.getTables();
    const tables = res.data || res;
    availableTables = tables.filter(t => t.status === 'available');

    const select = document.getElementById('tableSelect');
    select.innerHTML = '<option value="">Choose a table...</option>';
    availableTables.forEach(t => {
      select.innerHTML += `<option value="${t.id}">Table ${t.number} (${t.capacity} seats)</option>`;
    });

    if (availableTables.length === 0) {
      select.innerHTML = '<option value="">No available tables</option>';
    }

  } catch (error) {
    console.error('Tables load failed:', error);
  }
}


// ============================================================
//  PRODUCTS
// ============================================================
async function loadProducts() {
  const grid = document.getElementById('productsGrid');
  grid.innerHTML = `<p style="color:#888;padding:20px;">Loading products...</p>`;

  try {
    const res   = await API.getProducts();
    allProducts = (res.data || res).filter(p => p.available);
    renderProducts(allProducts);
  } catch (error) {
    grid.innerHTML = `<p style="color:#e74c3c;padding:20px;">Products load කරන්න බැරි වුණා</p>`;
  }
}

function renderProducts(products) {
  const grid = document.getElementById('productsGrid');

  if (!products || products.length === 0) {
    grid.innerHTML = `
      <div style="text-align:center;padding:40px;color:#888;width:100%;">
        <div style="font-size:40px;"></div>
        <p>No product</p>
      </div>`;
    return;
  }

  grid.innerHTML = products.map(p => {
    const imageHtml = p.image_url
      ? `<img src="${p.image_url}" alt="${p.name}"
              style="width:100%;height:90px;object-fit:cover;border-radius:8px;margin-bottom:6px;display:block;">`
      : `<div class="product-icon">${p.icon || '🍽️'}</div>`;

    return `
      <div class="product-card" onclick="addToCart(${p.id})">
        ${imageHtml}
        <div class="product-name">${p.name}</div>
        <div class="product-price">Rs. ${Number(p.price).toLocaleString()}</div>
      </div>
    `;
  }).join('');
}

function filterProductsByCategory(categoryId) {
  if (categoryId === 'all') {
    renderProducts(allProducts);
  } else {
    renderProducts(allProducts.filter(p => String(p.category_id) === String(categoryId)));
  }
}


// ============================================================
//  CART
// ============================================================
function addToCart(productId) {
  const product = allProducts.find(p => p.id === productId);
  if (!product) return;

  const existing = cart.find(item => item.product_id === productId);
  if (existing) {
    existing.quantity++;
  } else {
    cart.push({
      product_id : productId,
      name       : product.name,
      icon       : product.icon || '🍽️',
      image_url  : product.image_url || null,
      unit_price : parseFloat(product.price),
      quantity   : 1,
    });
  }

  renderCart();
}

function updateQty(productId, delta) {
  const item = cart.find(i => i.product_id === productId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter(i => i.product_id !== productId);
  }
  renderCart();
}

function clearCart() {
  cart = [];
  renderCart();
}

function renderCart() {
  const cartDiv = document.getElementById('cartItems');

  if (cart.length === 0) {
    cartDiv.innerHTML = `
      <div class="empty-cart">
        <p>🛒 Cart is empty</p>
        <p class="empty-cart-subtitle">Add items to start an order</p>
      </div>`;
    updateSummary(0, 0, 0);
    return;
  }

  cartDiv.innerHTML = cart.map(item => `
    <div class="cart-item">
      <span style="font-size:24px;">${item.icon}</span>
      <div class="cart-item-details">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${posSettings.currency_symbol} ${Number(item.unit_price).toLocaleString()}</div>
      </div>
      <div class="quantity-controls">
        <button class="quantity-btn" onclick="updateQty(${item.product_id}, -1)">−</button>
        <span class="quantity-value">${item.quantity}</span>
        <button class="quantity-btn" onclick="updateQty(${item.product_id}, 1)">+</button>
      </div>
      <div class="cart-item-total">${posSettings.currency_symbol} ${(item.unit_price * item.quantity).toLocaleString()}</div>
    </div>
  `).join('');

  // Calculate totals — charge (tax + service) only for dine-in, from Settings
  const subtotal = cart.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  const rate     = orderType === 'dine-in' ? getChargeRate() : 0;
  const tax      = subtotal * (rate / 100);
  const total    = subtotal + tax;
  updateSummary(subtotal, tax, total, rate);
}

function updateSummary(subtotal, tax, total, rate = 0) {
  document.getElementById('subtotal').textContent = `${posSettings.currency_symbol} ${subtotal.toFixed(2)}`;
  document.getElementById('tax').textContent      = `${posSettings.currency_symbol} ${tax.toFixed(2)}`;
  document.getElementById('total').textContent    = `${posSettings.currency_symbol} ${total.toFixed(2)}`;

  // Update tax label
  const taxRow = document.getElementById('tax').closest('.summary-row');
  if (taxRow) {
    const label = taxRow.querySelector('span:first-child');
    if (label) label.textContent = orderType === 'dine-in' ? `Tax + Service (${rate}%):` : 'Tax:';
  }
}


// ============================================================
//  CONFIRM ORDER
// ============================================================
async function confirmOrder() {
  if (cart.length === 0) {
    showToast('No items', 'error');
    return;
  }

  // Validate order type fields
  let table_id      = null;
  let customer_name = null;

  // Customer name required for both dine-in and takeaway
  customer_name = document.getElementById('customerName').value.trim();
  if (!customer_name) {
    showToast('Please enter coustomer name', 'error');
    return;
  }

  if (orderType === 'dine-in') {
    table_id = document.getElementById('tableSelect').value;
    if (!table_id) {
      showToast('Please select the table', 'error');
      return;
    }
  }

  const confirmBtn = document.getElementById('confirmOrder');
  confirmBtn.disabled    = true;
  confirmBtn.textContent = 'Placing Order...';

  const orderData = {
    order_type    : orderType,
    table_id      : table_id || null,
    customer_name : customer_name || null,
    items         : cart.map(i => ({
      product_id : i.product_id,
      quantity   : i.quantity,
      unit_price : i.unit_price,
    })),
  };

  try {
    const res = await API.createOrder(orderData);
    if (res.success) {
      showToast(`Order #${res.data.order_number} placed!`, 'success');
      showBill(res.data, cart, orderType);
      clearCart();
      await loadAvailableTables();
    }
  } catch (error) {
    // Laravel validation errors (422)
    if (error.errors && Object.keys(error.errors).length > 0) {
      const firstError = Object.values(error.errors)[0]?.[0];
      showToast(firstError, 'error');
    } else if (error.status === 0) {
      showToast('Please check the table', 'error');
    } else {
      showToast(error.message || 'can not plased the order', 'error');
    }
    console.error('Order error:', error);
  } finally {
    confirmBtn.disabled    = false;
    confirmBtn.textContent = 'Confirm Order';
  }
}


// ============================================================
//  BILL / RECEIPT
// ============================================================
function showBill(order, cartItems, type) {
  // Remove existing bill modal
  document.getElementById('billModal')?.remove();

  const subtotal = cartItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const rate     = type === 'dine-in' ? getChargeRate() : 0;
  const tax      = subtotal * (rate / 100);
  const total    = subtotal + tax;
  const now      = new Date();
  const timeStr  = now.toLocaleString('en-US', {
    year:'numeric', month:'short', day:'numeric',
    hour:'2-digit', minute:'2-digit'
  });

  const tableInfo = type === 'dine-in' && order.table
    ? `Table ${order.table.number}`
    : 'Takeaway';

  const itemsHTML = cartItems.map(i => `
    <tr>
      <td style="padding:6px 0;border-bottom:1px dashed #eee;">${i.name}</td>
      <td style="text-align:center;padding:6px 4px;border-bottom:1px dashed #eee;">${i.quantity}</td>
      <td style="text-align:right;padding:6px 0;border-bottom:1px dashed #eee;">
        ${posSettings.currency_symbol} ${(i.unit_price * i.quantity).toLocaleString()}
      </td>
    </tr>`).join('');

  const modal = document.createElement('div');
  modal.id    = 'billModal';
  modal.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.6);
    display:flex;align-items:center;justify-content:center;z-index:10000;`;

  modal.innerHTML = `
    <div style="background:white;border-radius:12px;padding:30px;
                width:380px;max-height:90vh;overflow-y:auto;
                box-shadow:0 20px 60px rgba(0,0,0,0.3);">

      <!-- Bill Content (printable) -->
      <div id="billContent">
        <div style="text-align:center;margin-bottom:16px;">
          ${posSettings.print_logo ? `<div style="font-size:26px;margin-bottom:2px;">🍽️</div>` : ''}
          <div style="font-size:22px;font-weight:bold;letter-spacing:2px;">${posSettings.receipt_header}</div>
          <div style="color:#888;font-size:13px;">${posSettings.restaurant_name}</div>
          <div style="color:#888;font-size:12px;margin-top:4px;">${timeStr}</div>
        </div>

        <div style="border-top:2px dashed #333;border-bottom:2px dashed #333;
                    padding:10px 0;margin-bottom:14px;font-size:13px;">
          <div style="display:flex;justify-content:space-between;">
            <span><b>Order #:</b></span>
            <span>${order.order_number}</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:4px;">
            <span><b>Type:</b></span>
            <span>${type === 'dine-in' ? '🪑 Dine-In' : '📦 Takeaway'}</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:4px;">
            <span><b>${type === 'dine-in' ? 'Table:' : 'Customer:'}</b></span>
            <span>${type === 'dine-in' ? tableInfo : (order.customer_name || '—')}</span>
          </div>
          ${type === 'dine-in' && order.customer_name ? `
          <div style="display:flex;justify-content:space-between;margin-top:4px;">
            <span><b>Customer:</b></span>
            <span>${order.customer_name}</span>
          </div>` : ''}
        </div>

        <table style="width:100%;font-size:13px;border-collapse:collapse;margin-bottom:14px;">
          <thead>
            <tr style="border-bottom:2px solid #333;">
              <th style="text-align:left;padding-bottom:6px;">Item</th>
              <th style="text-align:center;padding-bottom:6px;">Qty</th>
              <th style="text-align:right;padding-bottom:6px;">Amount</th>
            </tr>
          </thead>
          <tbody>${itemsHTML}</tbody>
        </table>

        <div style="border-top:1px solid #ddd;padding-top:10px;font-size:13px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span>Subtotal:</span>
            <span>${posSettings.currency_symbol} ${subtotal.toFixed(2)}</span>
          </div>
          ${tax > 0 ? `
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span>Tax + Service (${rate}%):</span>
            <span>${posSettings.currency_symbol} ${tax.toFixed(2)}</span>
          </div>` : ''}
          <div style="display:flex;justify-content:space-between;font-size:16px;
                      font-weight:bold;border-top:2px solid #333;padding-top:8px;margin-top:4px;">
            <span>TOTAL:</span>
            <span>${posSettings.currency_symbol} ${total.toFixed(2)}</span>
          </div>
        </div>

        <div style="text-align:center;margin-top:20px;color:#888;font-size:12px;
                    border-top:1px dashed #ccc;padding-top:12px;">
          ${(posSettings.receipt_footer || '').replace(/\n/g, '<br>')}
        </div>
      </div>

      <!-- Action Buttons (not printed) -->
      <div class="no-print" style="display:flex;gap:10px;margin-top:20px;">
        <button onclick="document.getElementById('billModal').remove()"
          style="flex:1;padding:12px;background:#e0e0e0;color:#333;
                 border:none;border-radius:8px;font-weight:bold;
                 cursor:pointer;font-size:14px;">
          ✕ Close
        </button>
      </div>
    </div>`;

  document.body.appendChild(modal);

  // Close on outside click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

function printBill() {
  const billContent = document.getElementById('billContent').innerHTML;
  const printWin    = window.open('', '_blank', 'width=400,height=600');
  printWin.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Bill - ${posSettings.receipt_header}</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: 'Courier New', monospace; padding: 20px; font-size: 13px; }
        @media print {
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      ${billContent}
      <script>
        window.onload = function() {
          window.print();
          window.onafterprint = function() { window.close(); };
        };
      <\/script>
    </body>
    </html>
  `);
  printWin.document.close();
}

// ============================================================
//  KITCHEN TOKEN (auto print)
// ============================================================
function printKitchenToken(order, cartItems) {
  const now     = new Date();
  const timeStr = now.toLocaleString('en-US', {
    year:'numeric', month:'short', day:'numeric',
    hour:'2-digit', minute:'2-digit', second:'2-digit'
  });

  const itemsHTML = cartItems.map(i => `
    <tr>
      <td style="padding:8px 4px;border-bottom:1px dashed #ccc;font-size:16px;">
        ${i.name}
      </td>
      <td style="text-align:center;padding:8px 4px;border-bottom:1px dashed #ccc;
                 font-size:18px;font-weight:bold;color:#000;">
        x${i.quantity}
      </td>
    </tr>`).join('');

  const tableInfo = order.table
    ? `Table ${order.table.number}`
    : 'Takeaway';

  const printWin = window.open('', '_blank', 'width=350,height=500');
  printWin.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Kitchen Token</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body {
          font-family: 'Courier New', monospace;
          padding: 16px;
          max-width: 300px;
        }
        @media print { body { padding: 0; } }
      </style>
    </head>
    <body>
      <div style="text-align:center;border-bottom:3px solid #000;padding-bottom:10px;margin-bottom:12px;">
        <div style="font-size:13px;letter-spacing:2px;color:#555;">KITCHEN TOKEN</div>
        <div style="font-size:28px;font-weight:900;letter-spacing:3px;">CHEFMATE</div>
        <div style="font-size:12px;color:#555;">Lemonjo Restaurant</div>
      </div>

      <div style="border:2px solid #000;border-radius:6px;padding:10px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <span style="font-size:12px;color:#555;">ORDER #</span>
          <span style="font-size:16px;font-weight:bold;">${order.order_number}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <span style="font-size:12px;color:#555;">CUSTOMER</span>
          <span style="font-size:14px;font-weight:bold;">${order.customer_name || '—'}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <span style="font-size:12px;color:#555;">TYPE</span>
          <span style="font-size:14px;font-weight:bold;">
            ${order.order_type === 'dine-in' ? '🪑 ' + tableInfo : '📦 Takeaway'}
          </span>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span style="font-size:12px;color:#555;">TIME</span>
          <span style="font-size:12px;font-weight:bold;">${timeStr}</span>
        </div>
      </div>

      <div style="font-size:12px;color:#555;margin-bottom:6px;letter-spacing:1px;">
        ── ITEMS ──────────────────────
      </div>

      <table style="width:100%;border-collapse:collapse;">
        <tbody>${itemsHTML}</tbody>
      </table>

      <div style="text-align:center;margin-top:16px;border-top:2px dashed #000;
                  padding-top:10px;font-size:12px;color:#555;">
        Total Items: ${cartItems.reduce((s,i) => s + i.quantity, 0)}
      </div>

      <script>
        window.onload = function() {
          window.print();
          window.onafterprint = function() { window.close(); };
        };
      <\/script>
    </body>
    </html>
  `);
  printWin.document.close();
}

// ============================================================
//  Toast
// ============================================================
function showToast(message, type = 'success') {
  document.getElementById('toast')?.remove();
  const colors = { success: '#2ecc71', error: '#e74c3c', info: '#3498db' };
  const toast  = document.createElement('div');
  toast.id     = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position:fixed;bottom:30px;right:30px;padding:12px 20px;
    border-radius:8px;color:white;font-size:14px;z-index:9999;
    background:${colors[type] || colors.success};
    box-shadow:0 4px 12px rgba(0,0,0,0.2);
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
