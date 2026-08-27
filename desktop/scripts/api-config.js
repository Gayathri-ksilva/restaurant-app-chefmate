// ========================================
// API Configuration
// ========================================

const API_CONFIG = {
  BASE_URL: 'http://127.0.0.1:8000/api',
  TIMEOUT: 10000,
};

// ========================================
// API Helper Functions
// ========================================

async function apiRequest(endpoint, options = {}) {
  const url   = `${API_CONFIG.BASE_URL}${endpoint}`;
  const token = localStorage.getItem('auth_token');

  const headers = {
    'Content-Type': 'application/json',
    'Accept'      : 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = { ...options, headers };

  try {
    const response = await fetch(url, config);
    const data     = await response.json();

    // 401 — Token expired → login redirect
    if (response.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.location.href = 'index.html';
      return null;
    }

    if (!response.ok) {
      // ✅ Proper error object with status + Laravel validation errors
      const err    = new Error(data.message || 'Request failed');
      err.status   = response.status;
      err.errors   = data.errors || {};
      err.response = data;
      throw err;
    }

    return data;

  } catch (error) {
    // Network error (Laravel off, no connection)
    if (!error.status) {
      const netErr    = new Error('Could not connect servers');
      netErr.status   = 0;
      netErr.errors   = {};
      throw netErr;
    }
    throw error;
  }
}

// ========================================
// API Methods
// ========================================
const API = {
  // Auth
  login: (email, password) => apiRequest('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  }),

  logout: () => apiRequest('/logout', { method: 'POST' }),

  getUser: () => apiRequest('/user'),

  // Categories
  getCategories: ()         => apiRequest('/categories'),
  createCategory: (data)    => apiRequest('/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id, data)=> apiRequest(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id)      => apiRequest(`/categories/${id}`, { method: 'DELETE' }),

  // Products
  getProducts: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(qs ? `/products?${qs}` : '/products');
  },
  createProduct: (data)     => apiRequest('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id, data) => apiRequest(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id)       => apiRequest(`/products/${id}`, { method: 'DELETE' }),

  // Products — FormData (image upload)
  createProductForm: (formData) => {
    const token = localStorage.getItem('auth_token');
    return fetch(`${API_CONFIG.BASE_URL}/products`, {
      method : 'POST',
      headers: {
        'Accept'       : 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
        // ⚠️ Content-Type set කරන්න එපා — browser multipart/form-data automatically set කරනවා
      },
      body: formData,
    }).then(res => res.json());
  },

  updateProductForm: (id, formData) => {
    const token = localStorage.getItem('auth_token');
    // formData එකේ _method=PUT append කරලා තියෙනවා (menu.js ඇතුළේ)
    return fetch(`${API_CONFIG.BASE_URL}/products/${id}`, {
      method : 'POST',
      headers: {
        'Accept'       : 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
      },
      body: formData,
    }).then(res => res.json());
  },

  // Tables
  getTables: ()                  => apiRequest('/tables'),
  createTable: (data)            => apiRequest('/tables', { method: 'POST', body: JSON.stringify(data) }),
  updateTable: (id, data)        => apiRequest(`/tables/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateTableStatus: (id, status)=> apiRequest(`/tables/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteTable: (id)              => apiRequest(`/tables/${id}`, { method: 'DELETE' }),

  // Orders
  getOrders: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(qs ? `/orders?${qs}` : '/orders');
  },
  createOrder: (data)      => apiRequest('/orders', { method: 'POST', body: JSON.stringify(data) }),
  updateOrder: (id, data)  => apiRequest(`/orders/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getOrderItems: (id)      => apiRequest(`/orders/${id}/items`),

  // Users
  getUsers: ()             => apiRequest('/users'),
  createUser: (data)       => apiRequest('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data)   => apiRequest(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser: (id)         => apiRequest(`/users/${id}`, { method: 'DELETE' }),

  // Reports
  getDailyReport: (date)   => {
    const endpoint = date ? `/reports/daily?date=${date}` : '/reports/daily';
    return apiRequest(endpoint);
  },
  getMonthlyReport: (month) => {
    const endpoint = month ? `/reports/monthly?month=${month}` : '/reports/monthly';
    return apiRequest(endpoint);
  },

  // System Settings
  getSettings: ()          => apiRequest('/settings'),
  updateSettings: (data)   => apiRequest('/settings', { method: 'PUT', body: JSON.stringify(data) }),
};

window.API = API;
console.log('✅ API Config loaded');
