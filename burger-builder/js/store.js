export const CATEGORIES = ['Все', 'Котлеты', 'Сыры', 'Топпинги', 'Овощи', 'Соусы'];

export const store = {
  buns: [],
  ingredients: [],
  presets: [],
  activeCategory: 'Все',
  selectedBunId: 'bun-brioche',
  layers: ['sauce-cheese', 'veg-lettuce', 'patty-beef', 'cheese-cheddar', 'veg-tomato'],
  orders: [] // { id, name, bunName, layersCount, price, kcal }
};

export function getSelectedBun() {
  return store.buns.find((b) => b.id === store.selectedBunId) || store.buns[0] || null;
}

export function getIngredientById(id) {
  return store.ingredients.find((i) => i.id === id);
}

export function getIngredientCount(id) {
  return store.layers.filter((layerId) => layerId === id).length;
}

export function addLayer(id) {
  const ing = getIngredientById(id);
  if (!ing) return false;
  if (getIngredientCount(id) >= ing.maxQty) return false;
  store.layers.push(id);
  return true;
}

export function removeOneLayer(id) {
  const idx = store.layers.lastIndexOf(id);
  if (idx === -1) return false;
  store.layers.splice(idx, 1);
  return true;
}

export function removeLayerAt(index) {
  if (index < 0 || index >= store.layers.length) return;
  store.layers.splice(index, 1);
}

export function applyPreset(presetId) {
  const preset = store.presets.find((p) => p.id === presetId);
  if (!preset) return;
  store.selectedBunId = preset.bunId;
  store.layers = [...preset.layers];
}

export function calculateNutritionAndPrice() {
  const bun = getSelectedBun();
  let price = bun ? bun.price : 0;
  let kcal = bun ? bun.kcal : 0;
  let protein = bun ? bun.protein : 0;
  let fat = bun ? bun.fat : 0;
  let carbs = bun ? bun.carbs : 0;

  for (const id of store.layers) {
    const ing = getIngredientById(id);
    if (!ing) continue;
    price += ing.price;
    kcal += ing.kcal;
    protein += ing.protein;
    fat += ing.fat;
    carbs += ing.carbs;
  }

  return { price, kcal, protein, fat, carbs };
}
