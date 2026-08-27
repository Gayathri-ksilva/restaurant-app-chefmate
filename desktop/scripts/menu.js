// ============================================================
//  menu.js  —  CHEFMATE POS | Menu Management
//  Location: scripts/menu.js
// ============================================================

let allProducts  = [];
let allCategories = [];
let editingProductId = null;
let removeExistingImage = false; // flag to tell server to clear image

document.addEventListener('DOMContentLoaded', async () => {

  // ─── Auth Check ─────────────────────────────────────────
  if (!localStorage.getItem('auth_token')) {
    window.location.href = 'index.html';
    return;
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

  // ─── Load Data ───────────────────────────────────────────
  await loadCategories();
  await loadProducts();

  // ─── Search & Filter ─────────────────────────────────────
  document.getElementById('searchInput').addEventListener('input', filterProducts);
  document.getElementById('categoryFilter').addEventListener('change', filterProducts);
  document.getElementById('statusFilter').addEventListener('change', filterProducts);

  // ─── Product Modal Buttons ───────────────────────────────
  document.getElementById('addProductBtn').addEventListener('click', () => openProductModal());
  document.getElementById('closeProductModal').addEventListener('click', closeProductModal);
  document.getElementById('cancelProductBtn').addEventListener('click', closeProductModal);
  document.getElementById('saveProductBtn').addEventListener('click', saveProduct);

  // ─── Image Upload ─────────────────────────────────────────
  document.getElementById('productImage').addEventListener('change', handleImageSelect);
  document.getElementById('removeImageBtn').addEventListener('click', clearImagePreview);

  // ─── Category Modal Buttons ──────────────────────────────
  document.getElementById('manageCategoriesBtn').addEventListener('click', openCategoryModal);
  document.getElementById('closeCategoryModal').addEventListener('click', closeCategoryModal);
  document.getElementById('closeCategoryBtn').addEventListener('click', closeCategoryModal);
  document.getElementById('addCategoryBtn').addEventListener('click', addCategory);

  // ─── Close Modal on Outside Click ────────────────────────
  document.getElementById('productModal').addEventListener('click', (e) => {
    if (e.target.id === 'productModal') closeProductModal();
  });
  document.getElementById('categoryModal').addEventListener('click', (e) => {
    if (e.target.id === 'categoryModal') closeCategoryModal();
  });

});


// ============================================================
//  IMAGE UPLOAD HELPERS
// ============================================================

function handleImageSelect(e) {
  const file = e.target.files[0];
  if (!file) return;

  // Validate size (2MB)
  if (file.size > 2 * 1024 * 1024) {
    showToast('Image size is more than 2MB.!', 'error');
    e.target.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    document.getElementById('imagePreview').src = ev.target.result;
    document.getElementById('imagePreviewContainer').style.display = 'block';
    document.getElementById('imageUploadLabel').style.display = 'none';
    removeExistingImage = false;
  };
  reader.readAsDataURL(file);
}

function clearImagePreview() {
  document.getElementById('productImage').value = '';
  document.getElementById('imagePreview').src = '';
  document.getElementById('imagePreviewContainer').style.display = 'none';
  document.getElementById('imageUploadLabel').style.display = 'flex';
  removeExistingImage = true; // tell server to wipe existing image
}

function setImagePreviewFromUrl(url) {
  if (!url) { clearImagePreview(); removeExistingImage = false; return; }
  document.getElementById('imagePreview').src = url;
  document.getElementById('imagePreviewContainer').style.display = 'block';
  document.getElementById('imageUploadLabel').style.display = 'none';
  removeExistingImage = false;
}


// ============================================================
//  CATEGORIES
// ============================================================

async function loadCategories() {
  try {
    const res  = await API.getCategories();
    allCategories = res.data || res;
    populateCategoryDropdowns();
    renderCategoriesList();
  } catch (error) {
    console.error('Categories load failed:', error);
  }
}

function populateCategoryDropdowns() {
  const filterSelect = document.getElementById('categoryFilter');
  filterSelect.innerHTML = '<option value="all">All Categories</option>';
  allCategories.forEach(cat => {
    filterSelect.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
  });

  const formSelect = document.getElementById('productCategory');
  formSelect.innerHTML = '<option value="">Select Category</option>';
  allCategories.forEach(cat => {
    formSelect.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
  });
}

function renderCategoriesList() {
  const list = document.getElementById('categoriesList');
  if (!list) return;

  if (allCategories.length === 0) {
    list.innerHTML = `<p style="color:#888;text-align:center;padding:20px;">Categories නැහැ</p>`;
    return;
  }

  list.innerHTML = allCategories.map(cat => `
    <div class="category-item" style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-bottom:1px solid #eee;">
      <span>${cat.name}</span>
      <button 
        onclick="deleteCategory(${cat.id})"
        style="background:#e74c3c;color:white;border:none;border-radius:4px;padding:4px 10px;cursor:pointer;">
        Delete
      </button>
    </div>
  `).join('');
}

async function addCategory() {
  const input = document.getElementById('newCategoryName');
  const name  = input.value.trim();
  if (!name) return;
  try {
    await API.createCategory({ name });
    input.value = '';
    await loadCategories();
    await loadProducts();
    showToast('Category added!', 'success');
  } catch (error) {
    showToast('Could not add category.', 'error');
  }
}

async function deleteCategory(id) {
  if (!confirm('Should I delete this category?')) return;
  try {
    await API.deleteCategory(id);
    await loadCategories();
    await loadProducts();
    showToast('Category deleted!', 'success');
  } catch (error) {
    showToast('Cannot deleted', 'error');
  }
}

function openCategoryModal() {
  document.getElementById('categoryModal').classList.add('active');
  renderCategoriesList();
}

function closeCategoryModal() {
  document.getElementById('categoryModal').classList.remove('active');
}


// ============================================================
//  PRODUCTS
// ============================================================

async function loadProducts() {
  const tbody = document.getElementById('productsTableBody');
  tbody.innerHTML = `
    <tr>
      <td colspan="8" style="text-align:center;padding:30px;color:#888;">
        Loading products...
      </td>
    </tr>`;

  try {
    const res   = await API.getProducts();
    allProducts = res.data || res;
    renderProducts(allProducts);
  } catch (error) {
    console.error('Products load failed:', error);
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center;padding:30px;color:#e74c3c;">
          Cannot loaded products
        </td>
      </tr>`;
  }
}

function renderProducts(products) {
  const tbody      = document.getElementById('productsTableBody');
  const emptyState = document.getElementById('emptyState');

  if (!products || products.length === 0) {
    tbody.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  tbody.innerHTML = products.map(product => {
    const catName    = allCategories.find(c => c.id === product.category_id)?.name || '—';
    const status     = product.available ? 'available' : 'unavailable';
    const statusLabel = product.available ? 'Available' : 'Out of Stock';

    // Image or emoji fallback — uniform 44×44
    const imageCell = product.image_url
      ? `<img src="${product.image_url}" alt="${product.name}" class="product-thumb">`
      : `<div class="product-icon-fallback">${product.icon || '🍽️'}</div>`;

    return `
      <tr>
        <td><input type="checkbox" class="product-checkbox" value="${product.id}"></td>
        <td>${imageCell}</td>
        <td><strong>${product.name}</strong></td>
        <td>${catName}</td>
        <td>Rs. ${Number(product.price).toLocaleString()}</td>
        <td><span class="status ${status}">${statusLabel}</span></td>
        <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
          ${product.description || '—'}
        </td>
        <td>
          <button class="btn btn-secondary btn-sm" onclick="openProductModal(${product.id})">
             Edit
          </button>
          <button class="btn btn-sm" style="background:#e74c3c;color:white;" onclick="deleteProduct(${product.id})">
             Delete
          </button>
        </td>
      </tr>`;
  }).join('');
}

function filterProducts() {
  const search   = document.getElementById('searchInput').value.toLowerCase();
  const category = document.getElementById('categoryFilter').value;
  const status   = document.getElementById('statusFilter').value;

  const filtered = allProducts.filter(p => {
    const matchSearch   = p.name.toLowerCase().includes(search);
    const matchCategory = category === 'all' || String(p.category_id) === String(category);
    const matchStatus   = status === 'all'
      || (status === 'available'   && p.available)
      || (status === 'unavailable' && !p.available);
    return matchSearch && matchCategory && matchStatus;
  });

  renderProducts(filtered);
}


// ─── Product Modal ───────────────────────────────────────

function openProductModal(productId = null) {
  editingProductId = productId;
  removeExistingImage = false;
  const modal = document.getElementById('productModal');
  const title = document.getElementById('modalTitle');

  // Clear form
  document.getElementById('productForm').reset();
  document.getElementById('productId').value = '';
  clearImagePreview();
  removeExistingImage = false; // reset after clearImagePreview sets it true

  if (productId) {
    title.textContent = 'Edit Product';
    const product = allProducts.find(p => p.id === productId);
    if (product) {
      document.getElementById('productId').value           = product.id;
      document.getElementById('productName').value         = product.name;
      document.getElementById('productCategory').value     = product.category_id;
      document.getElementById('productPrice').value        = product.price;
      document.getElementById('productDescription').value  = product.description || '';
      document.getElementById('productAvailable').checked  = product.available;

      // Show existing image if any
      if (product.image_url) {
        setImagePreviewFromUrl(product.image_url);
      }
    }
  } else {
    title.textContent = 'Add New Product';
    document.getElementById('productAvailable').checked = true;
  }

  modal.classList.add('active');
}

function closeProductModal() {
  document.getElementById('productModal').classList.remove('active');
  editingProductId = null;
}

async function saveProduct() {
  const name        = document.getElementById('productName').value.trim();
  const category_id = document.getElementById('productCategory').value;
  const price       = document.getElementById('productPrice').value;
  const description = document.getElementById('productDescription').value.trim();
  const available   = document.getElementById('productAvailable').checked;
  const imageFile   = document.getElementById('productImage').files[0];

  if (!name || !category_id || !price) {
    showToast('Name, Category and Price required!', 'error');
    return;
  }

  // Use FormData so we can send the image file
  const formData = new FormData();
  formData.append('name', name);
  formData.append('category_id', category_id);
  formData.append('price', price);
  formData.append('description', description);
  formData.append('available', available ? '1' : '0');
  if (imageFile) {
    formData.append('image', imageFile);
  }
  if (removeExistingImage) {
    formData.append('remove_image', '1');
  }

  const saveBtn = document.getElementById('saveProductBtn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  try {
    if (editingProductId) {
      // Laravel requires _method=PUT for FormData patch-throughs
      formData.append('_method', 'PUT');
      await API.updateProductForm(editingProductId, formData);
      showToast('Product updated!', 'success');
    } else {
      await API.createProductForm(formData);
      showToast('Product added!', 'success');
    }
    closeProductModal();
    await loadProducts();
  } catch (error) {
    showToast('Could not save. Please try again.', 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Product';
  }
}

async function deleteProduct(id) {
  if (!confirm('Do you want to delete this product?')) return;
  try {
    await API.deleteProduct(id);
    showToast('Product deleted!', 'success');
    await loadProducts();
  } catch (error) {
    showToast('Could not delete', 'error');
  }
}


// ============================================================
//  Toast Notification
// ============================================================
function showToast(message, type = 'success') {
  const existing = document.getElementById('toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 30px;
    right: 30px;
    padding: 12px 20px;
    border-radius: 8px;
    color: white;
    font-size: 14px;
    z-index: 9999;
    background: ${type === 'success' ? '#2ecc71' : '#e74c3c'};
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    animation: fadeIn 0.3s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
