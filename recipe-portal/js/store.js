export const QUICK_INGREDIENTS = [
  { key: 'яйца', label: 'Яйца' },
  { key: 'курица', label: 'Курица' },
  { key: 'сыр', label: 'Сыр' },
  { key: 'томаты', label: 'Томаты' },
  { key: 'сливки', label: 'Сливки' },
  { key: 'картофель', label: 'Картофель' },
  { key: 'лук', label: 'Лук' },
  { key: 'чеснок', label: 'Чеснок' },
  { key: 'спагетти', label: 'Спагетти' },
  { key: 'рис', label: 'Рис' },
  { key: 'молоко', label: 'Молоко' },
  { key: 'мука', label: 'Мука' },
  { key: 'творог', label: 'Творог' },
  { key: 'авокадо', label: 'Авокадо' },
  { key: 'огурец', label: 'Огурец' }
];

export const CATEGORIES = ['Все', 'Завтраки', 'Паста', 'Основные блюда', 'Супы', 'Салаты и боулы'];

export const store = {
  recipes: [],
  fridge: ['яйца', 'сыр', 'томаты'], // starter selection so smart search is immediately visible
  searchText: '',
  category: 'Все',
  strictMode: false, // false: sort by match %, true: max 1 missing ingredient
  activeRecipeId: null,
  servingsMap: {} // { [recipeId]: number }
};

export function getServings(recipe) {
  return store.servingsMap[recipe.id] || recipe.defaultServings;
}

export function setServings(recipeId, nextVal) {
  const clamped = Math.max(1, Math.min(12, nextVal));
  store.servingsMap[recipeId] = clamped;
}

export function toggleFridgeIngredient(key) {
  const norm = key.trim().toLowerCase();
  if (!norm) return;
  const idx = store.fridge.indexOf(norm);
  if (idx >= 0) {
    store.fridge.splice(idx, 1);
  } else {
    store.fridge.push(norm);
  }
}

export function addFridgeIngredient(key) {
  const norm = key.trim().toLowerCase();
  if (!norm) return;
  if (!store.fridge.includes(norm)) {
    store.fridge.push(norm);
  }
}

export function clearFridge() {
  store.fridge = [];
}

export function evaluateRecipeMatch(recipe) {
  const total = recipe.ingredients.length;
  let matched = 0;
  const missing = [];

  for (const ing of recipe.ingredients) {
    const inFridge = store.fridge.some(
      (f) => ing.key.includes(f) || f.includes(ing.key) || ing.name.toLowerCase().includes(f)
    );
    if (inFridge) {
      matched += 1;
    } else {
      missing.push(ing.name);
    }
  }

  const ratio = total > 0 ? Math.round((matched / total) * 100) : 0;
  return {
    matched,
    total,
    missing,
    ratio
  };
}
