import {
  QUICK_INGREDIENTS,
  CATEGORIES,
  store,
  getServings,
  evaluateRecipeMatch
} from './store.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatAmount(baseAmount, defaultServings, targetServings) {
  const scaled = (baseAmount * targetServings) / defaultServings;
  const rounded = Math.round(scaled * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
}

export function renderFridgeChips() {
  const container = document.getElementById('fridge-chips');
  container.innerHTML = QUICK_INGREDIENTS.map((item) => {
    const active = store.fridge.includes(item.key);
    return `
      <button type="button" data-fridge-key="${item.key}"
        class="px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
          active
            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
            : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
        }">
        ${active ? '✓ ' : '+ '}${item.label}
      </button>`;
  }).join('');

  // Custom added tags not in QUICK_INGREDIENTS
  const quickKeys = new Set(QUICK_INGREDIENTS.map((i) => i.key));
  const customTags = store.fridge.filter((k) => !quickKeys.has(k));
  const customBox = document.getElementById('custom-fridge-tags');
  if (customTags.length === 0) {
    customBox.innerHTML = '';
    customBox.classList.add('hidden');
  } else {
    customBox.classList.remove('hidden');
    customBox.innerHTML = customTags
      .map(
        (tag) => `
      <button type="button" data-fridge-key="${escapeHtml(tag)}"
        class="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100">
        ${escapeHtml(tag)} ×
      </button>`
      )
      .join('');
  }

  document.getElementById('fridge-count').textContent =
    store.fridge.length > 0 ? `Выбрано: ${store.fridge.length}` : 'Ничего не выбрано';
}

export function renderCategories() {
  const container = document.getElementById('recipe-categories');
  container.innerHTML = CATEGORIES.map((cat) => {
    const active = store.category === cat;
    return `
      <button type="button" data-category="${cat}"
        class="px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
          active
            ? 'bg-slate-900 text-white'
            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
        }">
        ${cat}
      </button>`;
  }).join('');
}

export function renderRecipes() {
  const grid = document.getElementById('recipes-grid');
  const q = store.searchText.trim().toLowerCase();

  let list = store.recipes
    .map((recipe) => ({
      recipe,
      match: evaluateRecipeMatch(recipe)
    }))
    .filter(({ recipe, match }) => {
      if (store.category !== 'Все' && recipe.category !== store.category) return false;
      if (store.strictMode && store.fridge.length > 0 && match.missing.length > 1) return false;
      if (q) {
        const hay = `${recipe.title} ${recipe.category} ${recipe.description} ${recipe.ingredients.map((i) => i.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  if (store.fridge.length > 0) {
    list.sort((a, b) => b.match.ratio - a.match.ratio || a.match.missing.length - b.match.missing.length);
  }

  document.getElementById('recipes-count').textContent = `Найдено рецептов: ${list.length}`;

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <p class="text-sm font-semibold text-slate-800">Подходящих рецептов пока нет</p>
        <p class="text-xs text-slate-500 mt-1">Попробуйте добавить ещё пару продуктов или отключить строгий режим.</p>
        <button type="button" id="reset-recipes-btn" class="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800">
          Сбросить фильтры
        </button>
      </div>`;
    return;
  }

  grid.innerHTML = list
    .map(({ recipe, match }) => {
      const servings = getServings(recipe);
      const hasFridge = store.fridge.length > 0;
      const badgeClass =
        match.missing.length === 0
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : match.matched > 0
          ? 'bg-amber-50 text-amber-700 border-amber-200'
          : 'bg-slate-100 text-slate-600 border-slate-200';

      return `
        <article class="recipe-card bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col shadow-xs">
          <div class="h-2.5" style="background-color: ${recipe.color};"></div>
          <div class="p-5 flex-1 flex flex-col justify-between gap-4">
            <div>
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">${escapeHtml(recipe.category)}</span>
                <span class="text-slate-400">${recipe.timeMinutes} мин • ${escapeHtml(recipe.difficulty)}</span>
              </div>

              <h3 class="font-bold text-base text-slate-900 mt-3 leading-snug">${escapeHtml(recipe.title)}</h3>
              <p class="text-xs text-slate-500 mt-1">${escapeHtml(recipe.description)}</p>

              ${
                hasFridge
                  ? `<div class="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${badgeClass}">
                      ${
                        match.missing.length === 0
                          ? 'Всё есть в холодильнике!'
                          : `Есть ${match.matched} из ${match.total} • докупить: ${match.missing.length}`
                      }
                    </div>`
                  : ''
              }
            </div>

            <div class="space-y-3 pt-3 border-t border-slate-100">
              <!-- Quick servings -->
              <div class="flex items-center justify-between text-xs">
                <span class="text-slate-500">Порций:</span>
                <div class="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
                  <button type="button" data-card-servings="${recipe.id}:-1" class="px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-200 rounded-l-lg">−</button>
                  <span class="px-2.5 font-bold text-slate-900">${servings}</span>
                  <button type="button" data-card-servings="${recipe.id}:1" class="px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-200 rounded-r-lg">+</button>
                </div>
              </div>

              <!-- Preview first 3 ingredients -->
              <ul class="text-xs text-slate-600 space-y-1">
                ${recipe.ingredients
                  .slice(0, 3)
                  .map(
                    (ing) => `
                  <li class="flex justify-between gap-2">
                    <span class="truncate">${escapeHtml(ing.name)}</span>
                    <span class="font-medium text-slate-900 shrink-0">${formatAmount(ing.amount, recipe.defaultServings, servings)} ${escapeHtml(ing.unit)}</span>
                  </li>`
                  )
                  .join('')}
                ${recipe.ingredients.length > 3 ? `<li class="text-[11px] text-slate-400">+ ещё ${recipe.ingredients.length - 3} ингр.</li>` : ''}
              </ul>

              <button type="button" data-open-recipe="${recipe.id}"
                class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors">
                Открыть рецепт
              </button>
            </div>
          </div>
        </article>`;
    })
    .join('');
}

export function renderRecipeModal() {
  const modal = document.getElementById('recipe-modal');
  const recipe = store.recipes.find((r) => r.id === store.activeRecipeId);
  if (!recipe) {
    modal.classList.add('hidden');
    return;
  }

  const servings = getServings(recipe);
  const match = evaluateRecipeMatch(recipe);

  document.getElementById('modal-recipe-category').textContent = `${recipe.category} • ${recipe.timeMinutes} мин`;
  document.getElementById('modal-recipe-title').textContent = recipe.title;
  document.getElementById('modal-recipe-desc').textContent = recipe.description;
  document.getElementById('modal-servings-val').textContent = `${servings} порц.`;

  const ingList = document.getElementById('modal-ingredients-list');
  ingList.innerHTML = recipe.ingredients
    .map((ing) => {
      const inFridge = store.fridge.some(
        (f) => ing.key.includes(f) || f.includes(ing.key) || ing.name.toLowerCase().includes(f)
      );
      const qty = formatAmount(ing.amount, recipe.defaultServings, servings);
      return `
        <li class="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0 text-sm">
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full ${inFridge ? 'bg-emerald-500' : 'bg-slate-300'}"></span>
            <span class="${inFridge ? 'text-slate-900 font-medium' : 'text-slate-600'}">${escapeHtml(ing.name)}</span>
            ${inFridge ? '<span class="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">есть</span>' : ''}
          </div>
          <span class="font-bold text-slate-900 shrink-0">${qty} ${escapeHtml(ing.unit)}</span>
        </li>`;
    })
    .join('');

  const missingNote = document.getElementById('modal-missing-note');
  if (store.fridge.length > 0 && match.missing.length > 0) {
    missingNote.classList.remove('hidden');
    missingNote.textContent = `Нужно докупить: ${match.missing.join(', ')}`;
  } else {
    missingNote.classList.add('hidden');
  }

  document.getElementById('modal-steps-list').innerHTML = recipe.steps
    .map(
      (step, idx) => `
      <li class="flex gap-3 text-sm text-slate-700 leading-relaxed">
        <span class="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
        <span>${escapeHtml(step)}</span>
      </li>`
    )
    .join('');

  modal.classList.remove('hidden');
}

export function showToast(msg) {
  const el = document.getElementById('recipe-toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 2200);
}
