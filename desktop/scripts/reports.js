// ============================================================
//  CHEFMATE – Reports & Analytics  |  FINAL API-connected
//  Place at: scripts/reports.js
// ============================================================

// ── Electron + nodeIntegration fix: re-assign XLSX from require ──
if (typeof window !== 'undefined' && typeof window.require === 'function') {
  try {
    const _XLSX = window.require('xlsx');
    if (_XLSX && _XLSX.utils) window.XLSX = _XLSX;
  } catch(e) { /* browser fallback — CDN XLSX is used */ }
}

let revenueChart   = null;
let ordersChart    = null;
let orderTypeChart = null;
let _lastReportData = null;

// ── Auth & API helpers (uses your existing api-config.js) ───
function getToken() {
  return localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token') || '';
}
function authHeaders() {
  return {
    'Content-Type':  'application/json',
    'Accept':        'application/json',
    'Authorization': `Bearer ${getToken()}`,
  };
}
// Uses window.API_BASE_URL from your api-config.js
function apiBase() {
  return (typeof window.API_BASE_URL !== 'undefined') ? window.API_BASE_URL : 'http://localhost:8000/api';
}

// ── Init ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setDefaultDates();
  setupEventListeners();
  generateReport();
});

// ── Date helpers ────────────────────────────────────────────
function setDefaultDates() {
  const today    = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  document.getElementById('fromDate').value = toDateStr(firstDay);
  document.getElementById('toDate').value   = toDateStr(today);
}
function toDateStr(d) { return d.toISOString().split('T')[0]; }

function resolveDateRange() {
  const type  = document.getElementById('reportType').value;
  const today = new Date();
  switch (type) {
    case 'today':     return { from: toDateStr(today), to: toDateStr(today) };
    case 'yesterday': { const y = new Date(today); y.setDate(y.getDate()-1); return { from: toDateStr(y), to: toDateStr(y) }; }
    case 'week':      { const m = new Date(today); m.setDate(today.getDate()-today.getDay()+1); return { from: toDateStr(m), to: toDateStr(today) }; }
    case 'month':     { const f = new Date(today.getFullYear(), today.getMonth(), 1); return { from: toDateStr(f), to: toDateStr(today) }; }
    case 'custom':    return { from: document.getElementById('fromDate').value, to: document.getElementById('toDate').value };
    default:          return { from: toDateStr(today), to: toDateStr(today) };
  }
}

// ── Main fetch ───────────────────────────────────────────────
async function generateReport() {
  const { from, to } = resolveDateRange();
  if (!from || !to) { alert('Please select a valid date range.'); return; }

  setLoading(true);
  try {
    const res = await fetch(`${apiBase()}/reports/summary?from_date=${from}&to_date=${to}`, { headers: authHeaders() });

    if (res.status === 401) { window.location.href = 'index.html'; return; }
    if (res.status === 403) throw new Error('Access denied. Admin role required.');
    if (!res.ok)            throw new Error(`Server error: ${res.status}`);

    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'API error');

    _lastReportData = json.data;
    renderAll(json.data);

  } catch (err) {
    console.error('Report error:', err);
    alert(`❌ ${err.message}`);
  } finally {
    setLoading(false);
  }
}

// ── Render all ───────────────────────────────────────────────
function renderAll(data) {
  renderSummaryCards(data.summary);
  renderRevenueChart(data.revenue_trend);
  renderOrdersChart(data.revenue_trend);
  renderOrderTypeChart(data.order_types);
  renderTopProducts(data.top_products);
  renderCategoryTable(data.sales_by_category);
  renderTimeTable(data.sales_by_time);
  renderMetrics(data.metrics, data.summary);
}

// ── Summary cards ────────────────────────────────────────────
function renderSummaryCards(s) {
  setText('totalRevenue',  `Rs. ${fmt(s.total_revenue)}`);
  setText('totalOrders',   s.total_orders);
  setText('averageOrder',  `Rs. ${fmt(s.avg_order_value)}`);
  setText('totalItems',    s.total_items_sold);
  setText('revenueChange', `${s.status_breakdown.completed} completed orders`);
  setText('ordersChange',  `${s.status_breakdown.cancelled} cancelled`);
  setText('avgChange',     '--');
  setText('itemsChange',   `across ${s.status_breakdown.completed} completed orders`);
}

// ── Revenue chart ────────────────────────────────────────────
function renderRevenueChart(trend) {
  const ctx = document.getElementById('revenueChart'); if (!ctx) return;
  if (revenueChart) revenueChart.destroy();
  revenueChart = new Chart(ctx, {
    type: 'line',
    data: { labels: trend.labels, datasets: [{ label: 'Revenue (Rs.)', data: trend.data,
      borderColor:'#667eea', backgroundColor:'rgba(102,126,234,0.1)', borderWidth:3,
      fill:true, tension:0.4, pointRadius:5, pointBackgroundColor:'#667eea',
      pointBorderColor:'#fff', pointBorderWidth:2, pointHoverRadius:7 }] },
    options: { responsive:true, maintainAspectRatio:false,
      plugins: { legend:{display:true,position:'top'}, tooltip:{callbacks:{label:c=>`Revenue: Rs. ${fmt(c.parsed.y)}`}} },
      scales: { y:{beginAtZero:true, ticks:{callback:v=>`Rs. ${fmt(v)}`}} } }
  });
}

// ── Orders chart ─────────────────────────────────────────────
function renderOrdersChart(trend) {
  const ctx = document.getElementById('ordersChart'); if (!ctx) return;
  if (ordersChart) ordersChart.destroy();
  const chartType = document.getElementById('ordersChartType')?.value || 'bar';
  const colors = (trend.labels||[]).map((_,i) => PALETTE[i%PALETTE.length]);
  ordersChart = new Chart(ctx, {
    type: chartType,
    data: { labels: trend.labels, datasets: [{ label:'Orders', data: trend.orders,
      backgroundColor: chartType==='line' ? 'rgba(102,126,234,0.1)' : colors.map(c=>c+'cc'),
      borderColor:     chartType==='line' ? '#667eea' : colors,
      borderWidth: chartType==='line'?3:2, fill:chartType==='line',
      tension:chartType==='line'?0.4:0, pointRadius:chartType==='line'?5:0,
      borderRadius:chartType==='bar'?8:0 }] },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{legend:{display:false}}, scales:{y:{beginAtZero:true}} }
  });
}

// ── Order type chart ─────────────────────────────────────────
function renderOrderTypeChart(types) {
  const ctx = document.getElementById('orderTypeChart'); if (!ctx) return;
  if (orderTypeChart) orderTypeChart.destroy();
  orderTypeChart = new Chart(ctx, {
    type: 'pie',
    data: { labels: types.labels, datasets: [{ data: types.data,
      backgroundColor:['rgba(102,126,234,0.8)','rgba(255,152,0,0.8)'],
      borderColor:['#667eea','#ff9800'], borderWidth:2 }] },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{position:'bottom'}, tooltip:{callbacks:{label:c=>{
        const total=c.dataset.data.reduce((a,b)=>a+b,0);
        return `${c.label}: ${c.parsed} (${total>0?((c.parsed/total)*100).toFixed(1):0}%)`;
      }}}} }
  });
}

// ── Top products ─────────────────────────────────────────────
function renderTopProducts(products) {
  const el = document.getElementById('topProductsList'); if (!el) return;
  if (!products?.length) { el.innerHTML='<p style="text-align:center;color:#888;padding:20px">No data</p>'; return; }
  el.innerHTML = products.map(p=>`
    <div class="product-item">
      <div class="product-rank">#${p.rank}</div>
      <div class="product-info">
        <div class="product-name">${p.name}</div>
        <div class="product-sales">${p.sales} orders</div>
      </div>
      <div class="product-revenue">Rs. ${fmt(p.revenue)}</div>
    </div>`).join('');
}

// ── Category table ────────────────────────────────────────────
function renderCategoryTable(cats) {
  const tbody = document.getElementById('categoryTableBody'); if (!tbody) return;
  if (!cats?.length) { tbody.innerHTML='<tr><td colspan="4" style="text-align:center;color:#888">No data</td></tr>'; return; }
  tbody.innerHTML = cats.map(c=>`<tr>
    <td><strong>${c.name}</strong></td>
    <td>${c.items}</td>
    <td>Rs. ${fmt(c.revenue)}</td>
    <td>${c.percentage}%</td></tr>`).join('');
}

// ── Time table ────────────────────────────────────────────────
function renderTimeTable(slots) {
  const tbody = document.getElementById('timeTableBody'); if (!tbody) return;
  if (!slots?.length) { tbody.innerHTML='<tr><td colspan="4" style="text-align:center;color:#888">No data</td></tr>'; return; }
  tbody.innerHTML = slots.map(s=>`<tr>
    <td><strong>${s.period}</strong></td>
    <td>${s.orders}</td>
    <td>Rs. ${fmt(s.revenue)}</td>
    <td>Rs. ${fmt(s.avg)}</td></tr>`).join('');
}

// ── Metrics ───────────────────────────────────────────────────
function renderMetrics(metrics, summary) {
  setText('peakHour',   metrics.peak_hour   || 'N/A');
  setText('popularDay', metrics.popular_day || 'N/A');
  setText('avgItems',   metrics.avg_items ? `${metrics.avg_items} items` : 'N/A');
  setText('satisfaction', '— (not tracked)');
  setText('repeatRate',   '— (not tracked)');
  setText('serviceTime',  '— (not tracked)');
}

// ── Export Excel (SheetJS) ────────────────────────────────────
async function exportToExcel() {
  if (!_lastReportData) { alert('Please generate a report first.'); return; }
  if (typeof XLSX === 'undefined') { alert('SheetJS not loaded.'); return; }

  const { from, to } = resolveDateRange();

  // Fetch all orders for second sheet
  let allOrders = [];
  try {
    const res  = await fetch(`${apiBase()}/reports/all-orders?from_date=${from}&to_date=${to}`, { headers: authHeaders() });
    const json = await res.json();
    if (json.success) allOrders = json.data;
  } catch(e) { console.warn('Could not fetch all orders:', e); }

  const d = _lastReportData, s = d.summary;
  const WB = XLSX.utils.book_new();

  // ── Sheet 1: Sales Summary ────────────────────────────────
  const rows = [];
  rows.push(["CHEFMATE – Sales Summary Report"]);
  rows.push([`Period: ${from}  to  ${to}`]);
  rows.push([]);
  rows.push(["ORDER SUMMARY"]);
  rows.push(["#", "Description", "Value"]);

  const dineIn    = d.order_types?.data?.[0] ?? s.dine_in_orders  ?? 0;
  const takeaway  = d.order_types?.data?.[1] ?? s.takeaway_orders ?? 0;
  const svcCharge = s.total_service_charges ?? 0;
  const subtotal  = s.subtotal_sum ?? (s.total_revenue - svcCharge);

  [
    ["Total Orders",                  s.total_orders],
    ["Dine-In Orders",                dineIn],
    ["Takeaway Orders",               takeaway],
    ["Total Amount (incl. service)",  s.total_revenue],
    ["Total Amount (excl. service)",  subtotal],
    ["Total Service Charges",         svcCharge],
  ].forEach(([label, val], i) => rows.push([i+1, label, val]));

  rows.push([]);
  rows.push([]);
  rows.push(["ITEM SALES DETAIL"]);
  rows.push(["#", "Item Name", "Sale Quantity", "Unit Price (Rs.)", "Amount (Rs.)"]);

  const items = d.top_products ?? [];
  items.forEach((item, i) => {
    const unitPrice = item.sales > 0 ? item.revenue / item.sales : 0;
    rows.push([i+1, item.name, item.sales, parseFloat(unitPrice.toFixed(2)), parseFloat(item.revenue.toFixed(2))]);
  });

  const totalQty = items.reduce((a,b)=>a+b.sales, 0);
  const totalAmt = items.reduce((a,b)=>a+b.revenue, 0);
  rows.push(["", "TOTAL", totalQty, "", parseFloat(totalAmt.toFixed(2))]);
  rows.push([]);
  rows.push(["CHEFMATE POS System  |  Report auto-generated"]);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"]   = [{wch:5},{wch:36},{wch:18},{wch:18},{wch:20}];
  ws["!merges"] = [
    {s:{r:0,c:0},e:{r:0,c:4}},
    {s:{r:1,c:0},e:{r:1,c:4}},
  ];
  XLSX.utils.book_append_sheet(WB, ws, "Sales Summary");

  // ── Sheet 2: All Orders ───────────────────────────────────
  const orderRows = [];
  orderRows.push(["CHEFMATE – All Orders"]);
  orderRows.push([`Period: ${from}  to  ${to}`]);
  orderRows.push([]);
  orderRows.push([
    "Order ID", "Date & Time", "Type", "Status",
    "Items (Name x Qty)", "Subtotal (Rs.)", "Service Charge (Rs.)", "Total (Rs.)"
  ]);

  allOrders.forEach(order => {
    const itemsStr = (order.items || [])
      .map(it => `${it.name} x${it.quantity}`)
      .join(', ');
    orderRows.push([
      order.order_id,
      order.order_date,
      order.order_type,
      order.status,
      itemsStr,
      parseFloat((order.subtotal   || 0).toFixed(2)),
      parseFloat((order.service_charge || 0).toFixed(2)),
      parseFloat((order.total      || 0).toFixed(2)),
    ]);
  });

  orderRows.push([]);
  const grandTotal = allOrders.reduce((a,b) => a + (b.total || 0), 0);
  const grandSvc   = allOrders.reduce((a,b) => a + (b.service_charge || 0), 0);
  orderRows.push(["", "", "", "TOTAL", "", "", parseFloat(grandSvc.toFixed(2)), parseFloat(grandTotal.toFixed(2))]);

  const ws2 = XLSX.utils.aoa_to_sheet(orderRows);
  ws2["!cols"] = [{wch:10},{wch:20},{wch:10},{wch:12},{wch:50},{wch:16},{wch:20},{wch:14}];
  ws2["!merges"] = [
    {s:{r:0,c:0},e:{r:0,c:7}},
    {s:{r:1,c:0},e:{r:1,c:7}},
  ];
  XLSX.utils.book_append_sheet(WB, ws2, "All Orders");

  const filename = `chefmate-sales-summary-${from}-to-${to}.xlsx`;
  const wbout   = XLSX.write(WB, { bookType: 'xlsx', type: 'array' });

  // ── Electron: use ipcRenderer → main process file-save dialog ──
  const isElectron = typeof window !== 'undefined' &&
                     typeof window.require === 'function' &&
                     (() => { try { window.require('electron'); return true; } catch(e) { return false; } })();

  if (isElectron) {
    try {
      const { ipcRenderer } = window.require('electron');
      const result = await ipcRenderer.invoke('save-excel', {
        buffer:   Array.from(new Uint8Array(wbout)),
        filename: filename,
      });
      if (result.success) {
        alert(`✅ Excel file saved:\n${result.filePath}`);
      } else if (result.error) {
        alert(`❌ Save failed: ${result.error}`);
      }
      // result.success === false && !result.error means user cancelled — do nothing
    } catch (err) {
      alert(`❌ IPC error: ${err.message}`);
    }
    return;
  }

  // ── Browser fallback (Edge, Chrome, etc.) ──────────────────
  const blob = new Blob([wbout], { type: 'application/octet-stream' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
}

function exportToPDF() { alert('PDF export: Install barryvdh/laravel-dompdf in Laravel backend.'); }
function printReport()  { window.print(); }

// ── Event Listeners ───────────────────────────────────────────
function setupEventListeners() {
  document.getElementById('reportType')?.addEventListener('change', function() {
    const custom = this.value==='custom';
    document.getElementById('fromDate').disabled = !custom;
    document.getElementById('toDate').disabled   = !custom;
  });
  document.getElementById('generateReportBtn')?.addEventListener('click', generateReport);
  document.getElementById('printReportBtn')?.addEventListener('click', printReport);
  document.getElementById('exportPdfBtn')?.addEventListener('click', exportToPDF);
  document.getElementById('exportExcelBtn')?.addEventListener('click', exportToExcel);
  document.getElementById('revenueChartPeriod')?.addEventListener('change', generateReport);
  document.getElementById('ordersChartType')?.addEventListener('change', () => { if(_lastReportData) renderOrdersChart(_lastReportData.revenue_trend); });
}

// ── Utilities ─────────────────────────────────────────────────
const PALETTE = ['#667eea','#764ba2','#2196f3','#4caf50','#ff9800','#e91e63','#9c27b0'];
function fmt(n)       { return Number(n||0).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function setText(id,v) { const el=document.getElementById(id); if(el) el.textContent=v; }
function setLoading(on) {
  const btn=document.getElementById('generateReportBtn');
  if(btn){ btn.disabled=on; btn.textContent=on?'⏳ Loading…':'Generate Report'; }
}

console.log('reports.js (FINAL) loaded ✓');
