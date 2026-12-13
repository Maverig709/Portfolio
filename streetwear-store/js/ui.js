import {
  store,
  getSelectedOption,
  isFavorite,
  getCartCount,
  getCartTotals
} from './store.js';

export function formatPrice(num) {
  return num.toLocaleString('ru-RU') + ' ₽';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderProductSvg(type, hex, accent) {
  switch (type) {
    case 'sneaker-low':
      return `
        <svg viewBox="0 0 240 140" class="w-44 h-28 drop-shadow-sm" fill="none">
          <path d="M28 95 C28 72, 52 54, 80 54 L106 38 L138 64 C162 72, 198 76, 212 88 C218 93, 216 104, 206 106 L34 106 C28 106, 28 101, 28 95 Z" fill="${hex}" />
          <path d="M30 102 L212 102 C214 108, 210 115, 200 115 L36 115 C28 115, 27 108, 30 102 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" />
          <path d="M84 56 L108 76 L132 70" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="155" cy="86" r="4" fill="${accent}" />
        </svg>`;
    case 'sneaker-high':
      return `
        <svg viewBox="0 0 240 140" class="w-44 h-28 drop-shadow-sm" fill="none">
          <path d="M40 100 L48 32 L92 30 L114 60 C145 70, 192 75, 208 88 C214 93, 212 104, 202 104 L40 104 Z" fill="${hex}" />
          <path d="M38 102 L208 102 C210 110, 206 116, 196 116 L42 116 C36 116, 35 109, 38 102 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" />
          <path d="M54 52 L88 52 M56 64 L92 64" stroke="${accent}" stroke-width="4" stroke-linecap="round" />
          <path d="M112 72 L145 88" stroke="${accent}" stroke-width="5" stroke-linecap="round" />
        </svg>`;
    case 'hoodie':
      return `
        <svg viewBox="0 0 240 140" class="w-40 h-28 drop-shadow-sm" fill="none">
          <path d="M88 26 C95 16, 145 16, 152 26 L160 40 L195 56 L184 96 L166 90 L166 124 L74 124 L74 90 L56 96 L45 56 L80 40 Z" fill="${hex}" />
          <path d="M94 28 C108 38, 132 38, 146 28" stroke="${accent}" stroke-width="3" stroke-linecap="round" />
          <path d="M92 88 L148 88 L152 110 L88 110 Z" fill="${accent}" fill-opacity="0.25" stroke="${accent}" stroke-width="2" />
        </svg>`;
    case 'jacket':
      return `
        <svg viewBox="0 0 240 140" class="w-40 h-28 drop-shadow-sm" fill="none">
          <path d="M92 22 L148 22 L156 38 L196 54 L188 96 L166 90 L166 124 L74 124 L74 90 L52 96 L44 54 L84 38 Z" fill="${hex}" />
          <line x1="120" y1="22" x2="120" y2="124" stroke="${accent}" stroke-width="3" />
          <rect x="86" y="72" width="22" height="24" rx="3" stroke="${accent}" stroke-width="2" />
          <rect x="132" y="72" width="22" height="24" rx="3" stroke="${accent}" stroke-width="2" />
        </svg>`;
    case 'pants':
      return `
        <svg viewBox="0 0 240 140" class="w-40 h-28 drop-shadow-sm" fill="none">
          <path d="M82 20 L158 20 L166 124 L132 124 L120 62 L108 124 L74 124 Z" fill="${hex}" />
          <rect x="76" y="64" width="16" height="24" rx="2" fill="${accent}" fill-opacity="0.35" stroke="${accent}" stroke-width="2" />
          <rect x="148" y="64" width="16" height="24" rx="2" fill="${accent}" fill-opacity="0.35" stroke="${accent}" stroke-width="2" />
        </svg>`;
    default:
      return `
        <svg viewBox="0 0 240 140" class="w-40 h-28 drop-shadow-sm" fill="none">
          <path d="M62 84 C62 48, 92 34, 120 34 C148 34, 178 48, 178 84 L198 94 C172 102, 134 100, 120 96 L62 96 Z" fill="${hex}" />
          <path d="M120 34 L120 84" stroke="${accent}" stroke-width="2.5" stroke-dasharray="4 4" />
          <circle cx="120" cy="33" r="4" fill="${accent}" />
        </svg>`;
  }
}

export function renderHeaderCounts() {
  const favBadge = document.getElementById('fav-count-badge');
  const cartBadge = document.getElementById('cart-count-badge');
  const favCount = store.favorites.length;
  const cartCount = getCartCount();

  favBadge.textContent = favCount;
  favBadge.classList.toggle('hidden', favCount === 0);
  favBadge.classList.toggle('inline-flex', favCount > 0);

  cartBadge.textContent = cartCount;
  cartBadge.classList.toggle('hidden', cartCount === 0);
  cartBadge.classList.toggle('inline-flex', cartCount > 0);
}

export function renderCategories(categories) {
  const container = document.getElementById('category-tabs');
  container.innerHTML = categories
    .map((cat) => {
      const active = store.category === cat;
      return `
        <button type="button" data-category="${cat}"
          class="px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
            active
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
          }">
          ${cat}
        </button>
      `;
    })
    .join('');
}

function getFilteredProducts(onlyFavorites = false) {
  const q = store.search.trim().toLowerCase();
  let list = store.products.filter((p) => {
    if (onlyFavorites && !isFavorite(p.id)) return false;
    if (!onlyFavorites && store.category !== 'Все' && p.category !== store.category) return false;
    if (q) {
      const hay = `${p.brand} ${p.title} ${p.category} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (store.sort === 'price-asc') {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (store.sort === 'price-desc') {
    list = [...list].sort((a, b) => b.price - a.price);
  }
  return list;
}

function renderProductCard(product) {
  const opt = getSelectedOption(product);
  const activeColor = product.colors[opt.colorIndex] || product.colors[0];
  const fav = isFavorite(product.id);

  return `
    <article class="product-card bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col shadow-xs">
      <!-- Visual -->
      <div class="relative bg-slate-100/80 h-48 flex items-center justify-center p-4">
        ${product.badge ? `<span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold tracking-wide">${escapeHtml(product.badge)}</span>` : ''}
        <button type="button" data-toggle-fav="${product.id}" aria-label="В избранное"
          class="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-slate-200 flex items-center justify-center transition-colors ${fav ? 'text-rose-500' : 'text-slate-400 hover:text-slate-700'}">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
        ${renderProductSvg(product.type, activeColor.hex, activeColor.accent)}
      </div>

      <!-- Body -->
      <div class="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">${escapeHtml(product.brand)}</span>
            <span class="text-[11px] text-slate-400">${escapeHtml(product.category)}</span>
          </div>
          <h3 class="font-semibold text-sm text-slate-900 mt-1 leading-snug">${escapeHtml(product.title)}</h3>
          <p class="text-xs text-slate-500 mt-1 line-clamp-2">${escapeHtml(product.description)}</p>
        </div>

        <div class="space-y-3 pt-1">
          <!-- Colors -->
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500">Цвет: <strong class="text-slate-800 font-medium">${escapeHtml(activeColor.name)}</strong></span>
            <div class="flex items-center gap-2">
              ${product.colors
                .map(
                  (c, idx) => `
                  <button type="button" data-select-color="${product.id}:${idx}" aria-label="${escapeHtml(c.name)}" aria-pressed="${idx === opt.colorIndex}"
                    class="swatch-btn w-5 h-5 rounded-full border border-slate-300" style="background-color: ${c.hex};">
                  </button>`
                )
                .join('')}
            </div>
          </div>

          <!-- Sizes -->
          <div>
            <div class="flex flex-wrap gap-1.5">
              ${product.sizes
                .map((sz) => {
                  const active = sz === opt.size;
                  return `
                    <button type="button" data-select-size="${product.id}:${sz}"
                      class="px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }">
                      ${escapeHtml(sz)}
                    </button>`;
                })
                .join('')}
            </div>
          </div>

          <!-- Price & Add -->
          <div class="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div>
              <span class="font-bold text-base text-slate-900">${formatPrice(product.price)}</span>
              ${product.oldPrice ? `<span class="block text-xs text-slate-400 line-through">${formatPrice(product.oldPrice)}</span>` : ''}
            </div>
            <button type="button" data-add-cart="${product.id}"
              class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors">
              В корзину
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

export function renderMainView() {
  const catalogSection = document.getElementById('catalog-view');
  const checkoutSection = document.getElementById('checkout-view');
  const viewTitle = document.getElementById('view-title');
  const viewSubtitle = document.getElementById('view-subtitle');
  const grid = document.getElementById('products-grid');
  const filterBar = document.getElementById('catalog-filters');

  if (store.view === 'checkout') {
    catalogSection.classList.add('hidden');
    checkoutSection.classList.remove('hidden');
    renderCheckoutPage();
    return;
  }

  checkoutSection.classList.add('hidden');
  catalogSection.classList.remove('hidden');

  const isFavView = store.view === 'favorites';
  filterBar.classList.toggle('hidden', isFavView);

  if (isFavView) {
    viewTitle.textContent = 'Избранное';
    viewSubtitle.textContent = 'Сохранённые модели, которые вы отметили сердечком.';
  } else {
    viewTitle.textContent = 'Каталог дропа';
    viewSubtitle.textContent = 'Выберите цвет и размер прямо в карточке товара.';
  }

  const items = getFilteredProducts(isFavView);
  if (items.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center">
        <p class="text-base font-semibold text-slate-800">
          ${isFavView ? 'В избранном пока пусто' : 'Ничего не найдено'}
        </p>
        <p class="text-sm text-slate-500 mt-1">
          ${isFavView ? 'Нажмите на сердечко на любой модели в каталоге.' : 'Попробуйте изменить поисковый запрос или выбрать другую категорию.'}
        </p>
        <button type="button" id="empty-reset-btn" class="mt-4 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors">
          ${isFavView ? 'Перейти в каталог' : 'Сбросить фильтры'}
        </button>
      </div>
    `;
    return;
  }

  grid.innerHTML = items.map(renderProductCard).join('');
}

export function renderCartDrawer() {
  const container = document.getElementById('cart-items');
  const footer = document.getElementById('cart-footer');
  const { subtotal, delivery, total } = getCartTotals();

  if (store.cart.length === 0) {
    container.innerHTML = `
      <div class="py-16 text-center space-y-2">
        <p class="text-sm font-semibold text-slate-800">Корзина пуста</p>
        <p class="text-xs text-slate-500">Добавьте кроссовки или одежду из каталога.</p>
      </div>
    `;
    footer.classList.add('hidden');
    return;
  }

  footer.classList.remove('hidden');
  container.innerHTML = store.cart
    .map((item) => {
      const product = store.products.find((p) => p.id === item.productId);
      if (!product) return '';
      return `
        <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="text-xs font-semibold text-slate-400 uppercase">${escapeHtml(product.brand)}</div>
            <div class="text-sm font-semibold text-slate-900 truncate">${escapeHtml(product.title)}</div>
            <div class="flex items-center gap-2 mt-1 text-xs text-slate-600">
              <span class="inline-block w-3 h-3 rounded-full border border-slate-300" style="background-color:${item.colorHex}"></span>
              <span>${escapeHtml(item.colorName)}</span>
              <span>•</span>
              <span>Размер: <strong>${escapeHtml(item.size)}</strong></span>
            </div>
            <div class="text-sm font-bold text-slate-900 mt-1.5">${formatPrice(product.price * item.qty)}</div>
          </div>
          <div class="flex flex-col items-end gap-2 shrink-0">
            <button type="button" data-remove-cart="${escapeHtml(item.key)}" class="text-xs text-slate-400 hover:text-rose-600">Удалить</button>
            <div class="inline-flex items-center border border-slate-300 rounded-lg bg-white">
              <button type="button" data-qty-delta="${escapeHtml(item.key)}:-1" class="px-2.5 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100">−</button>
              <span class="px-2 text-xs font-semibold text-slate-900">${item.qty}</span>
              <button type="button" data-qty-delta="${escapeHtml(item.key)}:1" class="px-2.5 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100">+</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  document.getElementById('cart-subtotal').textContent = formatPrice(subtotal);
  document.getElementById('cart-delivery').textContent = delivery === 0 ? 'Бесплатно' : formatPrice(delivery);
  document.getElementById('cart-total').textContent = formatPrice(total);
}

export function renderCheckoutPage() {
  const itemsBox = document.getElementById('checkout-summary-items');
  const { subtotal, delivery, total } = getCartTotals();

  if (store.lastOrder) {
    document.getElementById('checkout-form-wrap').classList.add('hidden');
    document.getElementById('order-success-wrap').classList.remove('hidden');
    document.getElementById('order-success-number').textContent = store.lastOrder.number;
    document.getElementById('order-success-meta').textContent =
      `${store.lastOrder.name} • ${store.lastOrder.deliveryLabel} • Итого: ${formatPrice(store.lastOrder.total)}`;
    return;
  }

  document.getElementById('checkout-form-wrap').classList.remove('hidden');
  document.getElementById('order-success-wrap').classList.add('hidden');

  if (store.cart.length === 0) {
    itemsBox.innerHTML = `<p class="text-sm text-slate-500">Корзина пуста. Вернитесь в каталог, чтобы добавить товары.</p>`;
  } else {
    itemsBox.innerHTML = store.cart
      .map((item) => {
        const product = store.products.find((p) => p.id === item.productId);
        if (!product) return '';
        return `
          <div class="flex justify-between gap-3 text-sm">
            <div>
              <div class="font-medium text-slate-900">${escapeHtml(product.title)} × ${item.qty}</div>
              <div class="text-xs text-slate-500">${escapeHtml(item.colorName)}, размер ${escapeHtml(item.size)}</div>
            </div>
            <div class="font-semibold text-slate-900 shrink-0">${formatPrice(product.price * item.qty)}</div>
          </div>
        `;
      })
      .join('');
  }

  document.getElementById('checkout-subtotal').textContent = formatPrice(subtotal);
  document.getElementById('checkout-delivery').textContent = delivery === 0 ? 'Бесплатно' : formatPrice(delivery);
  document.getElementById('checkout-total').textContent = formatPrice(total);
}

export function showToast(text) {
  const toast = document.getElementById('toast');
  toast.textContent = text;
  toast.classList.remove('hidden');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2400);
}
