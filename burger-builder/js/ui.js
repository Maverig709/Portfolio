import {
  CATEGORIES,
  store,
  getSelectedBun,
  getIngredientById,
  getIngredientCount,
  calculateNutritionAndPrice
} from './store.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLayerGraphic(visual) {
  switch (visual) {
    case 'patty-beef':
      return `<div class="w-56 sm:w-64 h-7 rounded-2xl bg-gradient-to-b from-[#6b341b] to-[#451a03] border-b-4 border-[#2e1002] shadow-md mx-auto"></div>`;
    case 'patty-chicken':
      return `<div class="w-56 sm:w-64 h-6 rounded-2xl bg-gradient-to-b from-[#eab308] to-[#ca8a04] border-b-4 border-[#a16207] shadow-md mx-auto"></div>`;
    case 'patty-veggie':
      return `<div class="w-54 sm:w-62 h-6 rounded-2xl bg-gradient-to-b from-[#78350f] to-[#4d2c16] border-b-4 border-[#365314] shadow-md mx-auto"></div>`;
    case 'cheese-cheddar':
      return `<div class="w-60 sm:w-68 h-2.5 bg-amber-400 rounded-sm shadow-xs mx-auto relative"><div class="absolute left-6 top-2 w-6 h-3 bg-amber-400 rounded-b-md"></div><div class="absolute right-8 top-2 w-5 h-2.5 bg-amber-400 rounded-b-md"></div></div>`;
    case 'cheese-dorblu':
      return `<div class="w-58 sm:w-66 h-2.5 bg-slate-100 rounded-sm border-b border-sky-700/40 shadow-xs mx-auto"></div>`;
    case 'bacon':
      return `<div class="w-56 sm:w-64 h-2.5 rounded-full bg-gradient-to-r from-rose-800 via-rose-500 to-rose-800 border-y border-amber-200/40 shadow-xs mx-auto"></div>`;
    case 'egg':
      return `<div class="w-52 sm:w-60 h-3 rounded-full bg-white shadow-xs mx-auto relative flex items-center justify-center"><div class="w-12 h-3.5 -mt-1.5 rounded-full bg-amber-400 border border-amber-500"></div></div>`;
    case 'tomato':
      return `<div class="flex justify-center gap-2 mx-auto"><div class="w-24 sm:w-28 h-2.5 rounded-md bg-red-600 border-b-2 border-red-800"></div><div class="w-24 sm:w-28 h-2.5 rounded-md bg-red-600 border-b-2 border-red-800"></div></div>`;
    case 'lettuce':
      return `<div class="w-60 sm:w-72 h-3 rounded-full bg-gradient-to-r from-lime-500 via-emerald-500 to-lime-500 shadow-xs mx-auto"></div>`;
    case 'pickles':
      return `<div class="flex justify-center gap-3 mx-auto"><div class="w-14 h-2 rounded-full bg-lime-700 border border-lime-400"></div><div class="w-14 h-2 rounded-full bg-lime-700 border border-lime-400"></div><div class="w-14 h-2 rounded-full bg-lime-700 border border-lime-400"></div></div>`;
    case 'jalapeno':
      return `<div class="flex justify-center gap-4 mx-auto"><div class="w-10 h-2 rounded-full bg-emerald-600 border border-lime-300"></div><div class="w-10 h-2 rounded-full bg-emerald-600 border border-lime-300"></div><div class="w-10 h-2 rounded-full bg-emerald-600 border border-lime-300"></div></div>`;
    case 'onion':
      return `<div class="w-52 sm:w-60 h-2 rounded-full bg-purple-900/90 border border-purple-400/50 mx-auto"></div>`;
    case 'sauce-bbq':
      return `<div class="w-52 sm:w-60 h-1.5 rounded-full bg-[#7c2d12] mx-auto"></div>`;
    case 'sauce-truffle':
      return `<div class="w-52 sm:w-60 h-1.5 rounded-full bg-[#e7e5e4] mx-auto"></div>`;
    case 'sauce-cheese':
      return `<div class="w-52 sm:w-60 h-1.5 rounded-full bg-yellow-400 mx-auto"></div>`;
    default:
      return `<div class="w-52 h-2 rounded bg-orange-400 mx-auto"></div>`;
  }
}

export function renderPresets() {
  const container = document.getElementById('presets-row');
  container.innerHTML = store.presets
    .map(
      (p) => `
    <button type="button" data-preset-id="${p.id}"
      class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-orange-500 hover:text-white text-stone-200 border border-white/10 transition-colors whitespace-nowrap">
      ${escapeHtml(p.name)}
    </button>`
    )
    .join('');
}

export function renderBuns() {
  const container = document.getElementById('buns-row');
  container.innerHTML = store.buns
    .map((bun) => {
      const active = bun.id === store.selectedBunId;
      return `
        <button type="button" data-bun-id="${bun.id}"
          class="flex-1 min-w-[140px] text-left p-3 rounded-xl border transition-all ${
            active
              ? 'border-orange-500 bg-orange-500/15 text-white'
              : 'border-white/10 bg-white/5 text-stone-300 hover:border-white/25'
          }">
          <div class="text-xs font-semibold">${escapeHtml(bun.name)}</div>
          <div class="text-[11px] text-stone-400 mt-1">${bun.price} ₽ • ${bun.kcal} ккал</div>
        </button>`;
    })
    .join('');
}

export function renderCategories() {
  const container = document.getElementById('ing-categories');
  container.innerHTML = CATEGORIES.map((cat) => {
    const active = store.activeCategory === cat;
    return `
      <button type="button" data-ing-cat="${cat}"
        class="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
          active
            ? 'bg-orange-500 text-white'
            : 'bg-white/5 border border-white/10 text-stone-300 hover:bg-white/10'
        }">
        ${cat}
      </button>`;
  }).join('');
}

export function renderIngredients() {
  const container = document.getElementById('ingredients-grid');
  const filtered =
    store.activeCategory === 'Все'
      ? store.ingredients
      : store.ingredients.filter((i) => i.category === store.activeCategory);

  container.innerHTML = filtered
    .map((ing) => {
      const count = getIngredientCount(ing.id);
      const atMax = count >= ing.maxQty;
      return `
        <div class="p-3.5 rounded-xl border ${count > 0 ? 'border-orange-500/60 bg-orange-500/10' : 'border-white/10 bg-white/[0.04]'} flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-sm font-semibold text-white truncate">${escapeHtml(ing.name)}</div>
            <div class="text-xs text-stone-400 mt-0.5">${ing.price} ₽ • ${ing.kcal} ккал</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" data-dec-ing="${ing.id}" ${count === 0 ? 'disabled' : ''}
              class="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-25 disabled:cursor-not-allowed text-white font-bold text-sm">−</button>
            <span class="w-5 text-center text-xs font-bold text-white">${count}</span>
            <button type="button" data-inc-ing="${ing.id}" ${atMax ? 'disabled' : ''}
              class="w-7 h-7 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold text-sm">+</button>
          </div>
        </div>`;
    })
    .join('');
}

export function renderBurgerVisualAndTotals() {
  const bun = getSelectedBun();
  const stackEl = document.getElementById('burger-visual-stack');
  const stats = calculateNutritionAndPrice();

  const topBunHtml = bun
    ? `<div class="w-56 sm:w-64 h-12 rounded-t-[44px] rounded-b-lg mx-auto shadow-lg relative overflow-hidden" style="background: linear-gradient(180deg, ${bun.topColor}, ${bun.bottomColor});">
        ${
          bun.seeds
            ? `<span class="absolute top-3 left-14 w-2 h-1 rounded-full bg-amber-100/80 rotate-12"></span>
               <span class="absolute top-5 left-28 w-2 h-1 rounded-full bg-amber-100/80 -rotate-12"></span>
               <span class="absolute top-3 right-16 w-2 h-1 rounded-full bg-amber-100/80 rotate-12"></span>
               <span class="absolute top-6 right-24 w-2 h-1 rounded-full bg-amber-100/80"></span>`
            : ''
        }
      </div>`
    : '';

  const bottomBunHtml = bun
    ? `<div class="w-56 sm:w-64 h-7 rounded-b-2xl rounded-t-md mx-auto shadow-lg" style="background: ${bun.bottomColor};"></div>`
    : '';

  // Top-down visual order: reverse layers so last added sits near top
  const middleHtml = [...store.layers]
    .reverse()
    .map((id) => {
      const ing = getIngredientById(id);
      if (!ing) return '';
      return `<div class="burger-layer-enter my-0.5">${renderLayerGraphic(ing.visual)}</div>`;
    })
    .join('');

  stackEl.innerHTML = `
    <div class="space-y-1 py-2">
      ${topBunHtml}
      ${middleHtml || '<div class="text-xs text-stone-400 py-4 text-center">Добавьте котлету, сыр и соусы →</div>'}
      ${bottomBunHtml}
    </div>`;

  // Live totals
  document.getElementById('total-price').textContent = `${stats.price.toLocaleString('ru-RU')} ₽`;
  document.getElementById('total-kcal').textContent = `${stats.kcal} ккал`;
  document.getElementById('macro-protein').textContent = `${stats.protein} г`;
  document.getElementById('macro-fat').textContent = `${stats.fat} г`;
  document.getElementById('macro-carbs').textContent = `${stats.carbs} г`;

  // Active layers pill list
  const listEl = document.getElementById('active-layers-list');
  if (store.layers.length === 0) {
    listEl.innerHTML = `<span class="text-xs text-stone-500">Начинка не выбрана</span>`;
  } else {
    listEl.innerHTML = store.layers
      .map((id, idx) => {
        const ing = getIngredientById(id);
        if (!ing) return '';
        return `
          <button type="button" data-remove-layer-idx="${idx}"
            class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/50 text-[11px] text-stone-200 transition-colors">
            ${escapeHtml(ing.name)} ×
          </button>`;
      })
      .join('');
  }
}

export function renderOrdersBadge() {
  const badge = document.getElementById('orders-badge');
  badge.textContent = store.orders.length;
  badge.classList.toggle('hidden', store.orders.length === 0);
  badge.classList.toggle('inline-flex', store.orders.length > 0);
}
