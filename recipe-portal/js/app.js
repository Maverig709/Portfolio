import {
  CATEGORIES,
  store,
  getServings,
  setServings,
  toggleFridgeIngredient,
  addFridgeIngredient,
  clearFridge
} from './store.js';

import {
  formatAmount,
  renderFridgeChips,
  renderCategories,
  renderRecipes,
  renderRecipeModal,
  showToast
} from './ui.js';

async function loadRecipes() {
  if (window.__EMBEDDED_RECIPES__) {
    return window.__EMBEDDED_RECIPES__;
  }
  const res = await fetch('./data/recipes.json');
  if (!res.ok) throw new Error('Не удалось загрузить рецепты');
  return res.json();
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    // ignore
  }
  document.body.removeChild(ta);
}

function bindEvents() {
  // Fridge quick chips & custom tags
  document.getElementById('fridge-section').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-fridge-key]');
    if (chip) {
      toggleFridgeIngredient(chip.dataset.fridgeKey);
      renderFridgeChips();
      renderRecipes();
      return;
    }

    if (e.target.closest('#clear-fridge-btn')) {
      clearFridge();
      renderFridgeChips();
      renderRecipes();
    }
  });

  document.getElementById('add-ingredient-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('custom-ingredient-input');
    const val = input.value.trim();
    if (!val) return;
    addFridgeIngredient(val);
    input.value = '';
    renderFridgeChips();
    renderRecipes();
  });

  document.getElementById('strict-mode-toggle').addEventListener('change', (e) => {
    store.strictMode = e.target.checked;
    renderRecipes();
  });

  document.getElementById('recipe-search').addEventListener('input', (e) => {
    store.searchText = e.target.value;
    renderRecipes();
  });

  document.getElementById('recipe-categories').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    store.category = btn.dataset.category;
    renderCategories();
    renderRecipes();
  });

  // Recipe cards delegation
  document.getElementById('recipes-grid').addEventListener('click', (e) => {
    if (e.target.closest('#reset-recipes-btn')) {
      store.category = 'Все';
      store.searchText = '';
      store.strictMode = false;
      document.getElementById('recipe-search').value = '';
      document.getElementById('strict-mode-toggle').checked = false;
      renderCategories();
      renderRecipes();
      return;
    }

    const srvBtn = e.target.closest('[data-card-servings]');
    if (srvBtn) {
      const [id, delta] = srvBtn.dataset.cardServings.split(':');
      const recipe = store.recipes.find((r) => r.id === id);
      if (!recipe) return;
      setServings(id, getServings(recipe) + Number(delta));
      renderRecipes();
      return;
    }

    const openBtn = e.target.closest('[data-open-recipe]');
    if (openBtn) {
      store.activeRecipeId = openBtn.dataset.openRecipe;
      renderRecipeModal();
    }
  });

  // Modal controls
  document.getElementById('close-recipe-modal').addEventListener('click', () => {
    store.activeRecipeId = null;
    renderRecipeModal();
  });

  document.getElementById('recipe-modal').addEventListener('click', (e) => {
    if (e.target.id === 'recipe-modal') {
      store.activeRecipeId = null;
      renderRecipeModal();
    }
  });

  document.getElementById('modal-servings-dec').addEventListener('click', () => {
    const recipe = store.recipes.find((r) => r.id === store.activeRecipeId);
    if (!recipe) return;
    setServings(recipe.id, getServings(recipe) - 1);
    renderRecipeModal();
    renderRecipes();
  });

  document.getElementById('modal-servings-inc').addEventListener('click', () => {
    const recipe = store.recipes.find((r) => r.id === store.activeRecipeId);
    if (!recipe) return;
    setServings(recipe.id, getServings(recipe) + 1);
    renderRecipeModal();
    renderRecipes();
  });

  document.getElementById('copy-ingredients-btn').addEventListener('click', () => {
    const recipe = store.recipes.find((r) => r.id === store.activeRecipeId);
    if (!recipe) return;
    const servings = getServings(recipe);
    const lines = recipe.ingredients.map(
      (i) => `• ${i.name}: ${formatAmount(i.amount, recipe.defaultServings, servings)} ${i.unit}`
    );
    copyText(`${recipe.title} (${servings} порц.):\n${lines.join('\n')}`);
    showToast('Список ингредиентов скопирован');
  });
}

async function init() {
  try {
    store.recipes = await loadRecipes();
  } catch (err) {
    console.error(err);
    store.recipes = [];
  }

  renderFridgeChips();
  renderCategories();
  renderRecipes();
  bindEvents();
}

init();
