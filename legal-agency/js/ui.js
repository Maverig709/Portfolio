import { store, buildAssessment } from './store.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderQuiz() {
  const container = document.getElementById('quiz-container');
  const totalSteps = store.quizQuestions.length;

  if (store.quizStep >= totalSteps) {
    const assessment = buildAssessment();
    container.innerHTML = `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <span class="text-xs uppercase tracking-widest text-[#c8a46b] font-semibold">Предварительная оценка</span>
            <h3 class="font-editorial text-2xl sm:text-3xl text-white font-semibold mt-1">${escapeHtml(assessment.format)}</h3>
          </div>
          <div class="text-right">
            <div class="text-xs text-slate-400">Оценка перспектив</div>
            <div class="text-2xl font-bold text-[#e6d2b0]">~${assessment.chance}%</div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="rounded-xl bg-white/5 border border-white/10 p-3.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wider">Специалист</div>
            <div class="text-sm font-semibold text-white mt-1">${escapeHtml(assessment.specialist)}</div>
          </div>
          <div class="rounded-xl bg-white/5 border border-white/10 p-3.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wider">Ориентир по срокам</div>
            <div class="text-sm font-semibold text-white mt-1">${escapeHtml(assessment.timeline)}</div>
          </div>
          <div class="rounded-xl bg-white/5 border border-white/10 p-3.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wider">Стоимость старта</div>
            <div class="text-sm font-semibold text-[#e6d2b0] mt-1">${escapeHtml(assessment.price)}</div>
          </div>
        </div>

        <div class="space-y-2.5">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Рекомендуемый план действий</div>
          <ol class="space-y-2">
            ${assessment.steps
              .map(
                (st, idx) => `
              <li class="flex items-start gap-2.5 text-sm text-slate-200">
                <span class="w-5 h-5 rounded-full bg-[#c8a46b]/20 text-[#e6d2b0] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
                <span>${escapeHtml(st)}</span>
              </li>`
              )
              .join('')}
          </ol>
        </div>

        ${
          store.leadSubmitted
            ? `<div class="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-4 text-sm text-emerald-200">
                Заявка принята! Профильный юрист свяжется с вами в течение 20 минут и разберёт детали.
              </div>`
            : `<form id="quiz-lead-form" class="pt-4 border-t border-white/10 space-y-3" novalidate>
                <div class="text-xs font-semibold text-slate-300">Получить разбор ситуации по телефону (бесплатно, 15 минут):</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input id="lead-name" type="text" placeholder="Ваше имя" class="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#c8a46b]" required />
                  <input id="lead-phone" type="tel" placeholder="+7 (999) 000-00-00" class="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#c8a46b]" required />
                </div>
                <div id="lead-error" class="hidden text-xs text-rose-300"></div>
                <button type="submit" class="w-full py-3 rounded-xl bg-[#c8a46b] hover:bg-[#b89257] text-[#0b111e] font-bold text-sm transition-colors">
                  Записаться на разбор дела
                </button>
              </form>`
        }

        <div class="flex items-center justify-between gap-3 pt-1">
          <button type="button" id="quiz-restart-btn" class="text-xs text-slate-400 hover:text-white underline underline-offset-4">
            Пройти квиз заново
          </button>
          <span class="text-[11px] text-slate-500">Оценка носит предварительный характер</span>
        </div>
      </div>`;
    return;
  }

  const q = store.quizQuestions[store.quizStep];
  if (!q) return;

  const pct = Math.round(((store.quizStep + 1) / totalSteps) * 100);
  const currentVal = store.answers[q.id];

  container.innerHTML = `
    <div class="space-y-6">
      <div class="space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="uppercase tracking-widest text-[#c8a46b] font-semibold">Шаг ${q.step} из ${totalSteps}</span>
          <span class="text-slate-400">${pct}%</span>
        </div>
        <div class="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div class="h-full bg-[#c8a46b] transition-all duration-300" style="width: ${pct}%;"></div>
        </div>
      </div>

      <div>
        <h3 class="font-editorial text-2xl sm:text-3xl text-white font-semibold leading-snug">${escapeHtml(q.title)}</h3>
        <p class="text-sm text-slate-400 mt-1">${escapeHtml(q.subtitle)}</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${q.options
          .map((opt) => {
            const selected = currentVal === opt.value;
            return `
              <button type="button" data-quiz-answer="${q.id}:${opt.value}"
                class="quiz-option text-left p-4 rounded-xl border ${
                  selected
                    ? 'border-[#c8a46b] bg-[#c8a46b]/15'
                    : 'border-white/10 bg-white/[0.03]'
                }">
                <div class="font-semibold text-sm text-white">${escapeHtml(opt.label)}</div>
                <div class="text-xs text-slate-400 mt-1 leading-relaxed">${escapeHtml(opt.hint)}</div>
              </button>`;
          })
          .join('')}
      </div>

      <div class="flex items-center justify-between pt-2">
        <button type="button" id="quiz-prev-btn" ${store.quizStep === 0 ? 'disabled' : ''}
          class="px-4 py-2 rounded-xl text-xs font-medium border border-white/15 text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
          ← Назад
        </button>
        <span class="text-xs text-slate-500">Нажмите на вариант для перехода дальше</span>
      </div>
    </div>`;
}

export function renderCaseCategories() {
  const cats = ['Все', 'Бизнес и арбитраж', 'Недвижимость и сделки', 'Трудовые споры', 'Защита прав и финансы'];
  const container = document.getElementById('case-categories');
  container.innerHTML = cats
    .map((cat) => {
      const active = store.selectedCaseCategory === cat;
      return `
        <button type="button" data-case-cat="${cat}"
          class="px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
            active
              ? 'bg-[#0b111e] text-[#e6d2b0]'
              : 'bg-white border border-stone-200 text-slate-600 hover:border-[#c8a46b]'
          }">
          ${cat}
        </button>`;
    })
    .join('');
}

export function renderCases() {
  const container = document.getElementById('cases-grid');
  const filtered =
    store.selectedCaseCategory === 'Все'
      ? store.cases
      : store.cases.filter((c) => c.category === store.selectedCaseCategory);

  container.innerHTML = filtered
    .map(
      (c) => `
    <article class="case-card bg-white rounded-2xl border border-stone-200 p-6 flex flex-col justify-between gap-5">
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">${escapeHtml(c.number)} • ${escapeHtml(c.category)}</span>
          <span class="text-xs font-medium text-slate-500">${escapeHtml(c.duration)}</span>
        </div>
        <div class="inline-block px-3 py-1 rounded-lg bg-[#0b111e] text-[#e6d2b0] text-sm font-bold">
          ${escapeHtml(c.outcome)}
        </div>
        <h3 class="font-editorial text-2xl font-semibold text-slate-900 leading-snug">${escapeHtml(c.title)}</h3>
        <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(c.summary)}</p>
      </div>

      <div class="pt-4 border-t border-stone-100 flex items-center justify-between">
        <span class="text-xs font-medium text-emerald-700">Дело закрыто</span>
        <button type="button" data-open-case="${c.id}" class="text-xs font-bold text-[#0b111e] hover:text-[#9a7840] transition-colors">
          Подробнее о деле →
        </button>
      </div>
    </article>`
    )
    .join('');
}

export function renderReviews() {
  const container = document.getElementById('reviews-grid');
  container.innerHTML = store.reviews
    .map(
      (r) => `
    <article class="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col justify-between gap-4">
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-amber-500 text-sm tracking-wider">${'★'.repeat(r.rating)}</span>
          <span class="px-2.5 py-0.5 rounded-full bg-stone-100 text-slate-600 text-[11px] font-medium">${escapeHtml(r.caseTag)}</span>
        </div>
        <blockquote class="text-sm text-slate-700 leading-relaxed">«${escapeHtml(r.text)}»</blockquote>
      </div>
      <div class="pt-3 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
        <div>
          <div class="font-bold text-slate-900">${escapeHtml(r.author)}</div>
          <div class="text-slate-500">${escapeHtml(r.role)}</div>
        </div>
        <span class="text-slate-400 shrink-0">${escapeHtml(r.date)}</span>
      </div>
    </article>`
    )
    .join('');
}

export function renderCaseModal() {
  const modal = document.getElementById('case-modal');
  const item = store.cases.find((c) => c.id === store.activeCaseId);
  if (!item) {
    modal.classList.add('hidden');
    return;
  }

  document.getElementById('cm-meta').textContent = `${item.number} • ${item.category} • Срок: ${item.duration}`;
  document.getElementById('cm-outcome').textContent = item.outcome;
  document.getElementById('cm-title').textContent = item.title;
  document.getElementById('cm-summary').textContent = item.summary;
  document.getElementById('cm-strategy').textContent = item.strategy;
  document.getElementById('cm-result').textContent = item.result;
  modal.classList.remove('hidden');
}
