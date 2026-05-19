// ========================================
// Reports & Analytics - Complete Code
// ========================================

// Global Variables
let revenueChart = null;
let ordersChart = null;
let paymentChart = null;
let orderTypeChart = null;

// Sample Report Data
let reportData = {
  revenue: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    data: [12500, 15600, 14200, 18900, 21400, 25800, 19300]
  },
  orders: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    data: [42, 56, 48, 67, 78, 89, 65]
  },
  payments: {
    labels: ['Cash', 'Card', 'Online'],
    data: [45, 35, 20]
  },
  orderTypes: {
    labels: ['Dine-In', 'Takeaway'],
    data: [65, 35]
  },
  topProducts: [
    { rank: 1, name: 'Chicken Fried Rice', sales: 145, revenue: 65250 },
    { rank: 2, name: 'Chicken Kottu', sales: 128, revenue: 51200 },
    { rank: 3, name: 'Chicken Rice', sales: 112, revenue: 39200 },
    { rank: 4, name: 'Seafood Fried Rice', sales: 89, revenue: 48950 },
    { rank: 5, name: 'Cheese Kottu', sales: 76, revenue: 38000 }
  ],
  categories: [
    { name: 'Rice & Curry', items: 234, revenue: 82400, percentage: 28 },
    { name: 'Fried Rice', items: 312, revenue: 140400, percentage: 38 },
    { name: 'Kottu', items: 204, revenue: 89200, percentage: 24 },
    { name: 'Beverages', items: 445, revenue: 66750, percentage: 10 }
  ],
  timeSlots: [
    { period: 'Breakfast (7AM - 11AM)', orders: 45, revenue: 18900, avg: 420 },
    { period: 'Lunch (11AM - 3PM)', orders: 128, revenue: 76800, avg: 600 },
    { period: 'Afternoon (3PM - 6PM)', orders: 34, revenue: 17000, avg: 500 },
    { period: 'Dinner (6PM - 11PM)', orders: 156, revenue: 124800, avg: 800 }
  ]
};

// ========================================
// INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', function() {
  console.log('Reports page loaded!');
  
  // Set default dates
  setDefaultDates();
  
  // Setup event listeners
  setupEventListeners();
  
  // Load report data
  loadReportData();
  
  // Initialize charts
  initializeCharts();
});

// ========================================
// SET DEFAULT DATES
// ========================================

function setDefaultDates() {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  
  document.getElementById('fromDate').value = firstDay.toISOString().split('T')[0];
  document.getElementById('toDate').value = today.toISOString().split('T')[0];
}

// ========================================
// LOAD REPORT DATA
// ========================================

function loadReportData() {
  // Update summary cards
  const totalRevenue = reportData.revenue.data.reduce((a, b) => a + b, 0);
  const totalOrders = reportData.orders.data.reduce((a, b) => a + b, 0);
  const avgOrder = totalRevenue / totalOrders;
  const totalItems = reportData.categories.reduce((sum, cat) => sum + cat.items, 0);
  
  document.getElementById('totalRevenue').textContent = `Rs. ${totalRevenue.toLocaleString()}`;
  document.getElementById('totalOrders').textContent = totalOrders;
  document.getElementById('averageOrder').textContent = `Rs. ${avgOrder.toFixed(2)}`;
  document.getElementById('totalItems').textContent = totalItems;
  
  // Load top products
  loadTopProducts();
  
  // Load category table
  loadCategoryTable();
  
  // Load time slots table
  loadTimeTable();
  
  console.log('Report data loaded');
}

// ========================================
// LOAD TOP PRODUCTS
// ========================================

function loadTopProducts() {
  const container = document.getElementById('topProductsList');
  container.innerHTML = '';
  
  reportData.topProducts.forEach(product => {
    const item = document.createElement('div');
    item.className = 'product-item';
    item.innerHTML = `
      <div class="product-rank">#${product.rank}</div>
      <div class="product-info">
        <div class="product-name">${product.name}</div>
        <div class="product-sales">${product.sales} orders</div>
      </div>
      <div class="product-revenue">Rs. ${product.revenue.toLocaleString()}</div>
    `;
    container.appendChild(item);
  });
}

// ========================================
// LOAD CATEGORY TABLE
// ========================================

function loadCategoryTable() {
  const tbody = document.getElementById('categoryTableBody');
  tbody.innerHTML = '';
  
  reportData.categories.forEach(category => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>${category.name}</strong></td>
      <td>${category.items}</td>
      <td>Rs. ${category.revenue.toLocaleString()}</td>
      <td>${category.percentage}%</td>
    `;
    tbody.appendChild(row);
  });
}

// ========================================
// LOAD TIME TABLE
// ========================================

function loadTimeTable() {
  const tbody = document.getElementById('timeTableBody');
  tbody.innerHTML = '';
  
  reportData.timeSlots.forEach(slot => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>${slot.period}</strong></td>
      <td>${slot.orders}</td>
      <td>Rs. ${slot.revenue.toLocaleString()}</td>
      <td>Rs. ${slot.avg.toLocaleString()}</td>
    `;
    tbody.appendChild(row);
  });
}

// ========================================
// INITIALIZE CHARTS
// ========================================

function initializeCharts() {
  createRevenueChart();
  createOrdersChart();
  createPaymentChart();
  createOrderTypeChart();
  console.log('Charts initialized');
}

// ========================================
// REVENUE CHART
// ========================================

function createRevenueChart() {
  const ctx = document.getElementById('revenueChart');
  if (!ctx) return;
  
  if (revenueChart) {
    revenueChart.destroy();
  }
  
  revenueChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: reportData.revenue.labels,
      datasets: [{
        label: 'Revenue (Rs.)',
        data: reportData.revenue.data,
        borderColor: '#667eea',
        backgroundColor: 'rgba(102, 126, 234, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: '#667eea',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointHoverRadius: 7
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return 'Revenue: Rs. ' + context.parsed.y.toLocaleString();
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return 'Rs. ' + value.toLocaleString();
            }
          }
        }
      }
    }
  });
}

// ========================================
// ORDERS CHART
// ========================================

function createOrdersChart() {
  const ctx = document.getElementById('ordersChart');
  if (!ctx) return;
  
  if (ordersChart) {
    ordersChart.destroy();
  }
  
  ordersChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: reportData.orders.labels,
      datasets: [{
        label: 'Orders',
        data: reportData.orders.data,
        backgroundColor: [
          'rgba(102, 126, 234, 0.8)',
          'rgba(118, 75, 162, 0.8)',
          'rgba(33, 150, 243, 0.8)',
          'rgba(76, 175, 80, 0.8)',
          'rgba(255, 152, 0, 0.8)',
          'rgba(233, 30, 99, 0.8)',
          'rgba(156, 39, 176, 0.8)'
        ],
        borderColor: [
          '#667eea',
          '#764ba2',
          '#2196f3',
          '#4caf50',
          '#ff9800',
          '#e91e63',
          '#9c27b0'
        ],
        borderWidth: 2,
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 20
          }
        }
      }
    }
  });
}

// ========================================
// PAYMENT METHODS CHART
// ========================================

function createPaymentChart() {
  const ctx = document.getElementById('paymentChart');
  if (!ctx) return;
  
  if (paymentChart) {
    paymentChart.destroy();
  }
  
  paymentChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: reportData.payments.labels,
      datasets: [{
        data: reportData.payments.data,
        backgroundColor: [
          'rgba(76, 175, 80, 0.8)',
          'rgba(33, 150, 243, 0.8)',
          'rgba(255, 152, 0, 0.8)'
        ],
        borderColor: [
          '#4caf50',
          '#2196f3',
          '#ff9800'
        ],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.label + ': ' + context.parsed + '%';
            }
          }
        }
      }
    }
  });
}

// ========================================
// ORDER TYPES CHART
// ========================================

function createOrderTypeChart() {
  const ctx = document.getElementById('orderTypeChart');
  if (!ctx) return;
  
  if (orderTypeChart) {
    orderTypeChart.destroy();
  }
  
  orderTypeChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: reportData.orderTypes.labels,
      datasets: [{
        data: reportData.orderTypes.data,
        backgroundColor: [
          'rgba(102, 126, 234, 0.8)',
          'rgba(255, 152, 0, 0.8)'
        ],
        borderColor: [
          '#667eea',
          '#ff9800'
        ],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.label + ': ' + context.parsed + '%';
            }
          }
        }
      }
    }
  });
}

// ========================================
// GENERATE REPORT
// ========================================

function generateReport() {
  const reportType = document.getElementById('reportType').value;
  const fromDate = document.getElementById('fromDate').value;
  const toDate = document.getElementById('toDate').value;
  
  console.log('Generating report:', reportType, fromDate, toDate);
  
  // In real app, fetch data from API based on dates
  // For now, just reload existing data
  loadReportData();
  
  // Update charts with animation
  if (revenueChart) revenueChart.update('active');
  if (ordersChart) ordersChart.update('active');
  if (paymentChart) paymentChart.update('active');
  if (orderTypeChart) orderTypeChart.update('active');
  
  alert('Report generated successfully! 📊');
}

// ========================================
// EXPORT FUNCTIONS
// ========================================

function exportToPDF() {
  alert('Exporting to PDF... 📄\n\nThis feature will generate a PDF report with all charts and tables.\n\nImplementation: Use jsPDF library in production.');
  console.log('Export to PDF clicked');
}

function exportToExcel() {
  alert('Exporting to Excel... 📊\n\nThis feature will generate an Excel file with all report data.\n\nImplementation: Use SheetJS library in production.');
  console.log('Export to Excel clicked');
}

function printReport() {
  window.print();
  console.log('Print report clicked');
}

// ========================================
// UPDATE CHART TYPE
// ========================================

function updateRevenueChartPeriod() {
  const period = document.getElementById('revenueChartPeriod').value;
  console.log('Revenue chart period changed to:', period);
  
  // In real app, fetch different data based on period
  // For demo, just update with animation
  if (revenueChart) {
    revenueChart.update('active');
  }
}

function updateOrdersChartType() {
  const chartType = document.getElementById('ordersChartType').value;
  console.log('Orders chart type changed to:', chartType);
  
  if (ordersChart) {
    ordersChart.destroy();
  }
  
  const ctx = document.getElementById('ordersChart');
  ordersChart = new Chart(ctx, {
    type: chartType,
    data: {
      labels: reportData.orders.labels,
      datasets: [{
        label: 'Orders',
        data: reportData.orders.data,
        backgroundColor: chartType === 'line' 
          ? 'rgba(102, 126, 234, 0.1)'
          : [
              'rgba(102, 126, 234, 0.8)',
              'rgba(118, 75, 162, 0.8)',
              'rgba(33, 150, 243, 0.8)',
              'rgba(76, 175, 80, 0.8)',
              'rgba(255, 152, 0, 0.8)',
              'rgba(233, 30, 99, 0.8)',
              'rgba(156, 39, 176, 0.8)'
            ],
        borderColor: chartType === 'line' ? '#667eea' : [
          '#667eea',
          '#764ba2',
          '#2196f3',
          '#4caf50',
          '#ff9800',
          '#e91e63',
          '#9c27b0'
        ],
        borderWidth: chartType === 'line' ? 3 : 2,
        fill: chartType === 'line',
        tension: chartType === 'line' ? 0.4 : 0,
        pointRadius: chartType === 'line' ? 5 : 0,
        borderRadius: chartType === 'bar' ? 8 : 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

// ========================================
// SETUP EVENT LISTENERS
// ========================================

function setupEventListeners() {
  console.log('Setting up event listeners...');
  
  // Report type change
  const reportType = document.getElementById('reportType');
  if (reportType) {
    reportType.addEventListener('change', function() {
      // Show/hide custom date inputs
      const customDates = this.value === 'custom';
      document.getElementById('fromDate').disabled = !customDates;
      document.getElementById('toDate').disabled = !customDates;
    });
  }
  
  // Generate report button
  const generateBtn = document.getElementById('generateReportBtn');
  if (generateBtn) {
    generateBtn.addEventListener('click', generateReport);
  }
  
  // Export buttons
  document.getElementById('printReportBtn').addEventListener('click', printReport);
  document.getElementById('exportPdfBtn').addEventListener('click', exportToPDF);
  document.getElementById('exportExcelBtn').addEventListener('click', exportToExcel);
  
  // Chart filters
  document.getElementById('revenueChartPeriod').addEventListener('change', updateRevenueChartPeriod);
  document.getElementById('ordersChartType').addEventListener('change', updateOrdersChartType);
  
  console.log('Event listeners setup complete');
}

// ========================================
// DEBUG
// ========================================
console.log('reports.js loaded successfully');