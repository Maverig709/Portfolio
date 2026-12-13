import {
  store,
  getActiveCourse,
  getActiveLesson,
  isLessonCompleted,
  getCourseProgress,
  getOverallStats
} from './store.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatTime(totalSec) {
  const sec = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function renderHeaderStats() {
  const stats = getOverallStats();
  const el = document.getElementById('header-stats');
  el.textContent = `Уроков: ${stats.completedLessons}/${stats.totalLessons} • Тестов: ${stats.passedQuizzes}/${stats.totalCourses}`;
}

export function renderCategories(categories) {
  const container = document.getElementById('lms-categories');
  container.innerHTML = categories
    .map((cat) => {
      const active = store.category === cat;
      return `
        <button type="button" data-category="${cat}"
          class="px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
            active
              ? 'bg-indigo-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
          }">
          ${cat}
        </button>`;
    })
    .join('');
}

export function renderCatalog() {
  const grid = document.getElementById('courses-grid');
  const q = store.search.trim().toLowerCase();
  const filtered = store.courses.filter((c) => {
    const matchCat = store.category === 'Все' || c.category === store.category;
    const matchQ = !q || `${c.title} ${c.category} ${c.author} ${c.description}`.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <p class="text-sm font-semibold text-slate-800">Курсы по вашему запросу не найдены</p>
        <button type="button" id="reset-lms-filters" class="mt-3 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
          Сбросить фильтры
        </button>
      </div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((course) => {
      const prog = getCourseProgress(course);
      const quizInfo = store.quizResults[course.id];
      return `
        <article class="course-card bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col shadow-xs">
          <div class="h-3" style="background-color: ${course.color};"></div>
          <div class="p-5 flex-1 flex flex-col justify-between gap-4">
            <div>
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">${escapeHtml(course.category)}</span>
                <span class="text-slate-400">${escapeHtml(course.level)} • ${escapeHtml(course.duration)}</span>
              </div>
              <h3 class="font-bold text-lg text-slate-900 mt-3 leading-snug">${escapeHtml(course.title)}</h3>
              <p class="text-xs text-slate-500 mt-1.5 leading-relaxed">${escapeHtml(course.description)}</p>
              <p class="text-xs text-slate-400 mt-2">Автор: <span class="text-slate-600 font-medium">${escapeHtml(course.author)}</span></p>
            </div>

            <div class="space-y-3 pt-3 border-t border-slate-100">
              <!-- Progress -->
              <div>
                <div class="flex items-center justify-between text-xs mb-1.5">
                  <span class="text-slate-500">Прогресс: ${prog.doneLessons}/${prog.totalLessons} уроков${quizInfo ? ' + тест' : ''}</span>
                  <span class="font-bold text-slate-900">${prog.percent}%</span>
                </div>
                <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div class="progress-fill h-full rounded-full bg-indigo-600" style="width: ${prog.percent}%;"></div>
                </div>
              </div>

              <button type="button" data-open-course="${course.id}"
                class="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors">
                ${prog.percent > 0 ? 'Продолжить обучение' : 'Начать курс'}
              </button>
            </div>
          </div>
        </article>`;
    })
    .join('');
}

export function renderPlayerVisual() {
  const course = getActiveCourse();
  const lesson = getActiveLesson();
  if (!course || !lesson) return;

  const totalSec = lesson.seconds || 600;
  const current = Math.min(store.player.currentSec, totalSec);
  const pct = totalSec > 0 ? (current / totalSec) * 100 : 0;

  const slideIndex = Math.min(
    lesson.slides.length - 1,
    Math.floor((current / totalSec) * lesson.slides.length)
  );

  document.getElementById('player-lesson-title').textContent = lesson.title;
  document.getElementById('player-slide-text').textContent = lesson.slides[slideIndex] || lesson.title;
  document.getElementById('player-time').textContent = `${formatTime(current)} / ${formatTime(totalSec)}`;
  document.getElementById('player-progress-bar').style.width = `${pct}%`;

  const playBtn = document.getElementById('player-play-btn');
  playBtn.textContent = store.player.playing ? 'Пауза' : 'Смотреть';

  const statusDot = document.getElementById('player-status-dot');
  statusDot.classList.toggle('playing-indicator', store.player.playing);
  statusDot.classList.toggle('bg-emerald-400', store.player.playing);
  statusDot.classList.toggle('bg-slate-500', !store.player.playing);

  const captionBox = document.getElementById('player-caption-box');
  captionBox.classList.toggle('hidden', !store.player.captions);
  captionBox.textContent = lesson.notes;

  document.getElementById('player-speed-btn').textContent = `${store.player.speed}x`;
  document.getElementById('player-caption-btn').textContent = store.player.captions ? 'Субтитры: Вкл' : 'Субтитры: Выкл';
}

function renderQuizPanel(course) {
  const container = document.getElementById('quiz-panel');
  const savedResult = store.quizResults[course.id];

  if (savedResult) {
    const passed = savedResult.score >= Math.ceil(savedResult.total * 0.6);
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span class="inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${passed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">
              ${passed ? 'Тест сдан' : 'Можно улучшить'}
            </span>
            <h3 class="text-xl font-bold text-slate-900 mt-2">Результат: ${savedResult.score} из ${savedResult.total}</h3>
          </div>
          <button type="button" id="retake-quiz-btn" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Пройти заново
          </button>
        </div>

        <div class="space-y-4">
          ${course.quiz
            .map((q, idx) => {
              const userAns = savedResult.answers[idx];
              const isCorrect = userAns === q.correctIndex;
              return `
                <div class="p-4 rounded-xl border ${isCorrect ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'} space-y-1.5">
                  <div class="text-sm font-semibold text-slate-900">${idx + 1}. ${escapeHtml(q.question)}</div>
                  <div class="text-xs text-slate-600">Ваш ответ: <strong>${escapeHtml(q.options[userAns] ?? '—')}</strong></div>
                  ${!isCorrect ? `<div class="text-xs text-emerald-700">Верно: <strong>${escapeHtml(q.options[q.correctIndex])}</strong></div>` : ''}
                  <p class="text-xs text-slate-500 pt-1">${escapeHtml(q.explanation)}</p>
                </div>`;
            })
            .join('')}
        </div>
      </div>`;
    return;
  }

  container.innerHTML = `
    <form id="quiz-form" class="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
      <div>
        <h3 class="text-lg font-bold text-slate-900">Итоговый тест по курсу</h3>
        <p class="text-xs text-slate-500 mt-1">Ответьте на все вопросы, чтобы засчитать прохождение теста в прогресс курса.</p>
      </div>

      <div class="space-y-5">
        ${course.quiz
          .map(
            (q, qIdx) => `
          <div class="space-y-2.5">
            <div class="text-sm font-semibold text-slate-900">${qIdx + 1}. ${escapeHtml(q.question)}</div>
            <div class="space-y-2">
              ${q.options
                .map((opt, oIdx) => {
                  const checked = store.quizDraftAnswers[qIdx] === oIdx;
                  return `
                    <label class="flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      checked ? 'border-indigo-600 bg-indigo-50/50' : 'border-slate-200 hover:bg-slate-50'
                    }">
                      <input type="radio" name="q-${qIdx}" value="${oIdx}" ${checked ? 'checked' : ''} class="accent-indigo-600" />
                      <span class="text-sm text-slate-700">${escapeHtml(opt)}</span>
                    </label>`;
                })
                .join('')}
            </div>
          </div>`
          )
          .join('')}
      </div>

      <div id="quiz-error" class="hidden rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2.5"></div>

      <button type="submit" class="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors">
        Проверить ответы
      </button>
    </form>`;
}

export function renderLessonView() {
  const catalogEl = document.getElementById('catalog-view');
  const lessonEl = document.getElementById('lesson-view');

  if (store.view === 'catalog') {
    lessonEl.classList.add('hidden');
    catalogEl.classList.remove('hidden');
    renderCatalog();
    return;
  }

  catalogEl.classList.add('hidden');
  lessonEl.classList.remove('hidden');

  const course = getActiveCourse();
  const lesson = getActiveLesson();
  if (!course || !lesson) return;

  const prog = getCourseProgress(course);

  document.getElementById('course-breadcrumb-title').textContent = course.title;
  document.getElementById('course-progress-text').textContent = `${prog.percent}% (${prog.doneLessons}/${prog.totalLessons} уроков)`;
  document.getElementById('course-progress-bar').style.width = `${prog.percent}%`;

  // Tabs
  const tabLessonBtn = document.getElementById('tab-lesson-btn');
  const tabQuizBtn = document.getElementById('tab-quiz-btn');
  tabLessonBtn.className = `px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
    store.activeTab === 'lesson' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
  }`;
  tabQuizBtn.className = `px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
    store.activeTab === 'quiz' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
  }`;

  const lessonPanel = document.getElementById('lesson-panel');
  const quizPanel = document.getElementById('quiz-panel');

  if (store.activeTab === 'quiz') {
    lessonPanel.classList.add('hidden');
    quizPanel.classList.remove('hidden');
    renderQuizPanel(course);
  } else {
    quizPanel.classList.add('hidden');
    lessonPanel.classList.remove('hidden');
    renderPlayerVisual();

    document.getElementById('lesson-heading').textContent = lesson.title;
    document.getElementById('lesson-summary').textContent = lesson.summary;
    document.getElementById('lesson-notes').textContent = lesson.notes;

    const done = isLessonCompleted(course.id, lesson.id);
    const completeBtn = document.getElementById('toggle-complete-btn');
    completeBtn.textContent = done ? '✓ Урок пройден' : 'Отметить как пройденный';
    completeBtn.className = `px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
      done
        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
        : 'bg-indigo-600 text-white hover:bg-indigo-700'
    }`;
  }

  // Sidebar lessons list
  const sidebar = document.getElementById('lessons-sidebar');
  sidebar.innerHTML =
    course.lessons
      .map((l, idx) => {
        const active = store.activeTab === 'lesson' && l.id === lesson.id;
        const completed = isLessonCompleted(course.id, l.id);
        return `
          <button type="button" data-select-lesson="${l.id}"
            class="w-full text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${
              active ? 'border-indigo-600 bg-indigo-50/70' : 'border-slate-200 bg-white hover:bg-slate-50'
            }">
            <span class="w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
              completed ? 'bg-emerald-500 text-white' : active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
            }">
              ${completed ? '✓' : idx + 1}
            </span>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-semibold text-slate-900 leading-snug">${escapeHtml(l.title)}</div>
              <div class="text-[11px] text-slate-400 mt-1">${escapeHtml(l.duration)}</div>
            </div>
          </button>`;
      })
      .join('') +
    `
      <button type="button" id="sidebar-open-quiz"
        class="w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
          store.activeTab === 'quiz' ? 'border-indigo-600 bg-indigo-50/70' : 'border-slate-200 bg-white hover:bg-slate-50'
        }">
        <span class="text-xs font-semibold text-slate-900">Итоговый тест (${course.quiz.length} вопр.)</span>
        <span class="text-[11px] font-semibold ${store.quizResults[course.id] ? 'text-emerald-600' : 'text-indigo-600'}">
          ${store.quizResults[course.id] ? 'Сдан' : 'Открыть'}
        </span>
      </button>`;
}
