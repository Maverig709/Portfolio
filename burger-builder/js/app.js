import {
  store,
  addLayer,
  removeOneLayer,
  removeLayerAt,
  applyPreset,
  calculateNutritionAndPrice,
  getSelectedBun
} from './store.js';

import {
  renderPresets,
  renderBuns,
  renderCategories,
  renderIngredients,
  renderBurgerVisualAndTotals,
  renderOrdersBadge
} from './ui.js';

async function loadBurgerData() {
  if (window.__EMBEDDED_BURGER_DATA__) {
    return window.__EMBEDDED_BURGER_DATA__;
  }
  const res = await fetch('./data/ingredients.json');
  if (!res.ok) throw new Error('Не удалось загрузить ингредиенты');
  return res.json();
}

function showToast(msg) {
  const el = document.getElementById('builder-toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 2200);
}

function renderAll() {
  renderBuns();
  renderIngredients();
  renderBurgerVisualAndTotals();
  renderOrdersBadge();
}

function bindEvents() {
  document.getElementById('presets-row').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset-id]');
    if (!btn) return;
    applyPreset(btn.dataset.presetId);
    renderAll();
    showToast('Применён рецепт от шефа');
  });

  document.getElementById('buns-row').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bun-id]');
    if (!btn) return;
    store.selectedBunId = btn.dataset.bunId;
    renderAll();
  });

  document.getElementById('ing-categories').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ing-cat]');
    if (!btn) return;
    store.activeCategory = btn.dataset.ingCat;
    renderCategories();
    renderIngredients();
  });

  document.getElementById('ingredients-grid').addEventListener('click', (e) => {
    const incBtn = e.target.closest('[data-inc-ing]');
    if (incBtn) {
      addLayer(incBtn.dataset.incIng);
      renderAll();
      return;
    }

    const decBtn = e.target.closest('[data-dec-ing]');
    if (decBtn) {
      removeOneLayer(decBtn.dataset.decIng);
      renderAll();
    }
  });

  document.getElementById('active-layers-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-layer-idx]');
    if (!btn) return;
    removeLayerAt(Number(btn.dataset.removeLayerIdx));
    renderAll();
  });

  document.getElementById('clear-burger-btn').addEventListener('click', () => {
    store.layers = [];
    renderAll();
  });

  document.getElementById('order-burger-btn').addEventListener('click', () => {
    if (store.layers.length === 0) {
      showToast('Добавьте хотя бы один ингредиент в бургер');
      return;
    }
    const stats = calculateNutritionAndPrice();
    const bun = getSelectedBun();
    store.orders.unshift({
      id: 'BG-' + Math.floor(100 + Math.random() * 900),
      bunName: bun ? bun.name : 'Булочка',
      layersCount: store.layers.length,
      price: stats.price,
      kcal: stats.kcal
    });
    renderOrdersBadge();
    showToast(`Кастомный бургер (${stats.price} ₽) отправлен на кухню!`);
  });
}

async function init() {
  try {
    const data = await loadBurgerData();
    store.buns = data.buns || [];
    store.ingredients = data.ingredients || [];
    store.presets = data.presets || [];
  } catch (err) {
    console.error(err);
  }

  renderPresets();
  renderCategories();
  renderAll();
  bindEvents();
}

init();
