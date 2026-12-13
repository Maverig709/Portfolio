const STORAGE_KEY = 'streetline_store_v1';

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

const saved = readStorage();

export const store = {
  products: [],
  category: 'Все',
  search: '',
  sort: 'popular',
  view: 'catalog', // 'catalog' | 'favorites' | 'checkout'
  selectedOptions: {}, // { [productId]: { colorIndex: 0, size: '41' } }
  cart: saved?.cart || [], // [{ key, productId, colorName, colorHex, size, qty }]
  favorites: saved?.favorites || [], // [productId]
  lastOrder: null
};

export function persistStore() {
  writeStorage({
    cart: store.cart,
    favorites: store.favorites
  });
}

export function getSelectedOption(product) {
  if (!store.selectedOptions[product.id]) {
    store.selectedOptions[product.id] = {
      colorIndex: 0,
      size: product.sizes[0]
    };
  }
  return store.selectedOptions[product.id];
}

export function setProductColor(productId, colorIndex) {
  const product = store.products.find((p) => p.id === productId);
  if (!product) return;
  const opt = getSelectedOption(product);
  opt.colorIndex = colorIndex;
}

export function setProductSize(productId, size) {
  const product = store.products.find((p) => p.id === productId);
  if (!product) return;
  const opt = getSelectedOption(product);
  opt.size = size;
}

export function toggleFavorite(productId) {
  const idx = store.favorites.indexOf(productId);
  if (idx >= 0) {
    store.favorites.splice(idx, 1);
  } else {
    store.favorites.push(productId);
  }
  persistStore();
}

export function isFavorite(productId) {
  return store.favorites.includes(productId);
}

export function addToCart(productId) {
  const product = store.products.find((p) => p.id === productId);
  if (!product) return null;
  const opt = getSelectedOption(product);
  const color = product.colors[opt.colorIndex] || product.colors[0];
  const key = `${product.id}__${color.name}__${opt.size}`;

  const existing = store.cart.find((item) => item.key === key);
  if (existing) {
    existing.qty += 1;
  } else {
    store.cart.push({
      key,
      productId: product.id,
      colorName: color.name,
      colorHex: color.hex,
      size: opt.size,
      qty: 1
    });
  }
  persistStore();
  return { product, color, size: opt.size };
}

export function updateCartQty(key, delta) {
  const idx = store.cart.findIndex((item) => item.key === key);
  if (idx === -1) return;
  store.cart[idx].qty += delta;
  if (store.cart[idx].qty <= 0) {
    store.cart.splice(idx, 1);
  }
  persistStore();
}

export function removeFromCart(key) {
  store.cart = store.cart.filter((item) => item.key !== key);
  persistStore();
}

export function clearCart() {
  store.cart = [];
  persistStore();
}

export function getCartCount() {
  return store.cart.reduce((sum, item) => sum + item.qty, 0);
}

export function getCartTotals() {
  let subtotal = 0;
  for (const item of store.cart) {
    const product = store.products.find((p) => p.id === item.productId);
    if (product) {
      subtotal += product.price * item.qty;
    }
  }
  const delivery = subtotal === 0 || subtotal >= 15000 ? 0 : 490;
  return {
    subtotal,
    delivery,
    total: subtotal + delivery
  };
}
