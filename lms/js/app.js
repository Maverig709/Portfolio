import {
  store,
  getActiveCourse,
  getActiveLesson,
  toggleLessonCompleted,
  persistStore
} from './store.js';

import {
  renderHeaderStats,
  renderCategories,
  renderCatalog,
  renderLessonView,
  renderPlayerVisual
} from './ui.js';

const CATEGORIES = ['Все', 'Разработка', 'Аналитика', 'Дизайн'];
let playerTimer = null;

async function loadCourses() {
  if (window.__EMBEDDED_COURSES__) {
    return window.__EMBEDDED_COURSES__;
  }
  const res = await fetch('./data/courses.json');
  if (!res.ok) throw new Error('Не удалось загрузить курсы');
  return res.json();
}

function stopPlayer() {
  store.player.playing = false;
  if (playerTimer) {
    clearInterval(playerTimer);
    playerTimer = null;
  }
}

function startPlayer() {
  stopPlayer();
  store.player.playing = true;
  playerTimer = setInterval(() => {
    const course = getActiveCourse();
    const lesson = getActiveLesson();
    if (!course || !lesson) {
      stopPlayer();
      return;
    }
    store.player.currentSec += store.player.speed * 4; // accelerated smooth demo playback
    if (store.player.currentSec >= lesson.seconds) {
      store.player.currentSec = lesson.seconds;
      stopPlayer();
      toggleLessonCompleted(course.id, lesson.id, true);
      renderHeaderStats();
      renderLessonView();
      return;
    }
    renderPlayerVisual();
  }, 500);
  renderPlayerVisual();
}

function openCourse(courseId) {
  const course = store.courses.find((c) => c.id === courseId);
  if (!course) return;
  stopPlayer();
  store.view = 'lesson';
  store.activeCourseId = course.id;
  store.activeLessonId = course.lessons[0]?.id || null;
  store.activeTab = 'lesson';
  store.player.currentSec = 0;
  store.quizDraftAnswers = {};
  renderLessonView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindEvents() {
  document.getElementById('nav-home').addEventListener('click', () => {
    stopPlayer();
    store.view = 'catalog';
    renderLessonView();
  });

  document.getElementById('back-catalog-btn').addEventListener('click', () => {
    stopPlayer();
    store.view = 'catalog';
    renderLessonView();
  });

  document.getElementById('lms-search').addEventListener('input', (e) => {
    store.search = e.target.value;
    renderCatalog();
  });

  document.getElementById('lms-categories').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    store.category = btn.dataset.category;
    renderCategories(CATEGORIES);
    renderCatalog();
  });

  document.getElementById('courses-grid').addEventListener('click', (e) => {
    const resetBtn = e.target.closest('#reset-lms-filters');
    if (resetBtn) {
      store.category = 'Все';
      store.search = '';
      document.getElementById('lms-search').value = '';
      renderCategories(CATEGORIES);
      renderCatalog();
      return;
    }

    const openBtn = e.target.closest('[data-open-course]');
    if (openBtn) {
      openCourse(openBtn.dataset.openCourse);
    }
  });

  // Tabs
  document.getElementById('tab-lesson-btn').addEventListener('click', () => {
    store.activeTab = 'lesson';
    renderLessonView();
  });

  document.getElementById('tab-quiz-btn').addEventListener('click', () => {
    stopPlayer();
    store.activeTab = 'quiz';
    renderLessonView();
  });

  // Sidebar lesson & quiz selection
  document.getElementById('lessons-sidebar').addEventListener('click', (e) => {
    const quizBtn = e.target.closest('#sidebar-open-quiz');
    if (quizBtn) {
      stopPlayer();
      store.activeTab = 'quiz';
      renderLessonView();
      return;
    }

    const lessonBtn = e.target.closest('[data-select-lesson]');
    if (lessonBtn) {
      stopPlayer();
      store.activeTab = 'lesson';
      store.activeLessonId = lessonBtn.dataset.selectLesson;
      store.player.currentSec = 0;
      renderLessonView();
    }
  });

  // Video Player Controls
  document.getElementById('player-play-btn').addEventListener('click', () => {
    if (store.player.playing) {
      stopPlayer();
      renderPlayerVisual();
    } else {
      const lesson = getActiveLesson();
      if (lesson && store.player.currentSec >= lesson.seconds) {
        store.player.currentSec = 0;
      }
      startPlayer();
    }
  });

  document.getElementById('player-timeline').addEventListener('click', (e) => {
    const lesson = getActiveLesson();
    if (!lesson) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    store.player.currentSec = Math.floor(ratio * lesson.seconds);
    renderPlayerVisual();
  });

  document.getElementById('player-speed-btn').addEventListener('click', () => {
    const speeds = [1, 1.25, 1.5, 2];
    const nextIdx = (speeds.indexOf(store.player.speed) + 1) % speeds.length;
    store.player.speed = speeds[nextIdx];
    renderPlayerVisual();
  });

  document.getElementById('player-caption-btn').addEventListener('click', () => {
    store.player.captions = !store.player.captions;
    renderPlayerVisual();
  });

  // Complete & Next lesson
  document.getElementById('toggle-complete-btn').addEventListener('click', () => {
    const course = getActiveCourse();
    const lesson = getActiveLesson();
    if (!course || !lesson) return;
    toggleLessonCompleted(course.id, lesson.id);
    renderHeaderStats();
    renderLessonView();
  });

  document.getElementById('next-lesson-btn').addEventListener('click', () => {
    const course = getActiveCourse();
    const lesson = getActiveLesson();
    if (!course || !lesson) return;
    stopPlayer();
    const idx = course.lessons.findIndex((l) => l.id === lesson.id);
    if (idx >= 0 && idx < course.lessons.length - 1) {
      store.activeLessonId = course.lessons[idx + 1].id;
      store.player.currentSec = 0;
    } else {
      store.activeTab = 'quiz';
    }
    renderLessonView();
  });

  // Quiz delegation
  document.getElementById('quiz-panel').addEventListener('change', (e) => {
    if (e.target.name && e.target.name.startsWith('q-')) {
      const qIdx = Number(e.target.name.slice(2));
      store.quizDraftAnswers[qIdx] = Number(e.target.value);
    }
  });

  document.getElementById('quiz-panel').addEventListener('click', (e) => {
    if (e.target.closest('#retake-quiz-btn')) {
      const course = getActiveCourse();
      if (!course) return;
      delete store.quizResults[course.id];
      store.quizDraftAnswers = {};
      persistStore();
      renderHeaderStats();
      renderLessonView();
    }
  });

  document.getElementById('quiz-panel').addEventListener('submit', (e) => {
    if (e.target.id !== 'quiz-form') return;
    e.preventDefault();
    const course = getActiveCourse();
    if (!course) return;

    const errBox = document.getElementById('quiz-error');
    const unanswered = course.quiz.some((_, idx) => store.quizDraftAnswers[idx] === undefined);
    if (unanswered) {
      errBox.textContent = 'Ответьте на все вопросы перед проверкой.';
      errBox.classList.remove('hidden');
      return;
    }

    let score = 0;
    course.quiz.forEach((q, idx) => {
      if (store.quizDraftAnswers[idx] === q.correctIndex) score += 1;
    });

    store.quizResults[course.id] = {
      score,
      total: course.quiz.length,
      answers: { ...store.quizDraftAnswers }
    };
    persistStore();
    renderHeaderStats();
    renderLessonView();
  });
}

async function init() {
  try {
    store.courses = await loadCourses();
  } catch (err) {
    console.error(err);
    store.courses = [];
  }

  renderHeaderStats();
  renderCategories(CATEGORIES);
  renderCatalog();
  bindEvents();
}

init();
