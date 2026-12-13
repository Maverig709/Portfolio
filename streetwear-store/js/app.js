import {
  store,
  setProductColor,
  setProductSize,
  toggleFavorite,
  addToCart,
  updateCartQty,
  removeFromCart,
  clearCart,
  getCartTotals
} from './store.js';

import {
  renderHeaderCounts,
  renderCategories,
  renderMainView,
  renderCartDrawer,
  renderCheckoutPage,
  showToast
} from './ui.js';

const CATEGORIES = ['Все', 'Кроссовки', 'Толстовки', 'Верхняя одежда', 'Брюки', 'Аксессуары'];

async function loadProducts() {
  if (window.__EMBEDDED_PRODUCTS__) {
    return window.__EMBEDDED_PRODUCTS__;
  }
  const res = await fetch('./data/products.json');
  if (!res.ok) throw new Error('Не удалось загрузить каталог');
  return res.json();
}

function openCartDrawer() {
  renderCartDrawer();
  document.getElementById('cart-drawer').classList.remove('hidden');
}

function closeCartDrawer() {
  document.getElementById('cart-drawer').classList.add('hidden');
}

function bindEvents() {
  // Navigation
  document.getElementById('nav-catalog').addEventListener('click', () => {
    store.view = 'catalog';
    store.lastOrder = null;
    renderMainView();
  });

  document.getElementById('nav-favorites').addEventListener('click', () => {
    store.view = 'favorites';
    store.lastOrder = null;
    renderMainView();
  });

  document.getElementById('open-cart-btn').addEventListener('click', openCartDrawer);
  document.getElementById('close-cart-btn').addEventListener('click', closeCartDrawer);
  document.getElementById('cart-backdrop').addEventListener('click', closeCartDrawer);

  document.getElementById('go-checkout-btn').addEventListener('click', () => {
    closeCartDrawer();
    store.view = 'checkout';
    store.lastOrder = null;
    renderMainView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('back-to-catalog-btn').addEventListener('click', () => {
    store.view = 'catalog';
    store.lastOrder = null;
    renderMainView();
  });

  document.getElementById('order-done-catalog-btn').addEventListener('click', () => {
    store.view = 'catalog';
    store.lastOrder = null;
    renderMainView();
  });

  // Search, category, sort
  document.getElementById('search-input').addEventListener('input', (e) => {
    store.search = e.target.value;
    renderMainView();
  });

  document.getElementById('sort-select').addEventListener('change', (e) => {
    store.sort = e.target.value;
    renderMainView();
  });

  document.getElementById('category-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    store.category = btn.dataset.category;
    renderCategories(CATEGORIES);
    renderMainView();
  });

  // Product grid delegation
  document.getElementById('products-grid').addEventListener('click', (e) => {
    const resetBtn = e.target.closest('#empty-reset-btn');
    if (resetBtn) {
      store.view = 'catalog';
      store.category = 'Все';
      store.search = '';
      document.getElementById('search-input').value = '';
      renderCategories(CATEGORIES);
      renderMainView();
      return;
    }

    const favBtn = e.target.closest('[data-toggle-fav]');
    if (favBtn) {
      toggleFavorite(favBtn.dataset.toggleFav);
      renderHeaderCounts();
      renderMainView();
      return;
    }

    const colorBtn = e.target.closest('[data-select-color]');
    if (colorBtn) {
      const [id, idx] = colorBtn.dataset.selectColor.split(':');
      setProductColor(id, Number(idx));
      renderMainView();
      return;
    }

    const sizeBtn = e.target.closest('[data-select-size]');
    if (sizeBtn) {
      const [id, size] = sizeBtn.dataset.selectSize.split(':');
      setProductSize(id, size);
      renderMainView();
      return;
    }

    const addBtn = e.target.closest('[data-add-cart]');
    if (addBtn) {
      const added = addToCart(addBtn.dataset.addCart);
      if (added) {
        renderHeaderCounts();
        showToast(`Добавлено: ${added.product.title} (${added.size})`);
      }
    }
  });

  // Cart drawer delegation
  document.getElementById('cart-items').addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove-cart]');
    if (removeBtn) {
      removeFromCart(removeBtn.dataset.removeCart);
      renderHeaderCounts();
      renderCartDrawer();
      return;
    }

    const qtyBtn = e.target.closest('[data-qty-delta]');
    if (qtyBtn) {
      const lastColon = qtyBtn.dataset.qtyDelta.lastIndexOf(':');
      const key = qtyBtn.dataset.qtyDelta.slice(0, lastColon);
      const delta = Number(qtyBtn.dataset.qtyDelta.slice(lastColon + 1));
      updateCartQty(key, delta);
      renderHeaderCounts();
      renderCartDrawer();
    }
  });

  // Checkout form submit
  document.getElementById('checkout-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('checkout-error');
    errorBox.classList.add('hidden');

    if (store.cart.length === 0) {
      errorBox.textContent = 'Корзина пуста. Добавьте товары перед оформлением.';
      errorBox.classList.remove('hidden');
      return;
    }

    const name = document.getElementById('co-name').value.trim();
    const phone = document.getElementById('co-phone').value.trim();
    const address = document.getElementById('co-address').value.trim();
    const deliveryRadio = document.querySelector('input[name="co-delivery"]:checked');

    if (name.length < 2) {
      errorBox.textContent = 'Укажите имя и фамилию получателя.';
      errorBox.classList.remove('hidden');
      return;
    }
    if (phone.replace(/\D/g, '').length < 6) {
      errorBox.textContent = 'Введите корректный номер телефона.';
      errorBox.classList.remove('hidden');
      return;
    }
    if (address.length < 5) {
      errorBox.textContent = 'Укажите город и адрес доставки.';
      errorBox.classList.remove('hidden');
      return;
    }

    const { total } = getCartTotals();
    store.lastOrder = {
      number: 'SL-' + Math.floor(100000 + Math.random() * 900000),
      name,
      deliveryLabel: deliveryRadio ? deliveryRadio.value : 'Курьером',
      total
    };

    clearCart();
    renderHeaderCounts();
    renderCheckoutPage();
    e.target.reset();
  });
}

async function init() {
  try {
    store.products = await loadProducts();
  } catch (err) {
    console.error(err);
    store.products = [];
  }

  renderCategories(CATEGORIES);
  renderHeaderCounts();
  renderMainView();
  bindEvents();
}

init();
