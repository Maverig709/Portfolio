import { store, resetQuiz } from './store.js';
import {
  renderQuiz,
  renderCaseCategories,
  renderCases,
  renderReviews,
  renderCaseModal
} from './ui.js';

async function loadLegalData() {
  if (window.__EMBEDDED_LEGAL_DATA__) {
    return window.__EMBEDDED_LEGAL_DATA__;
  }
  const res = await fetch('./data/legal_data.json');
  if (!res.ok) throw new Error('Не удалось загрузить данные');
  return res.json();
}

function bindEvents() {
  const quizContainer = document.getElementById('quiz-container');

  quizContainer.addEventListener('click', (e) => {
    const optBtn = e.target.closest('[data-quiz-answer]');
    if (optBtn) {
      const [qId, val] = optBtn.dataset.quizAnswer.split(':');
      store.answers[qId] = val;
      store.quizStep += 1;
      renderQuiz();
      return;
    }

    if (e.target.closest('#quiz-prev-btn')) {
      if (store.quizStep > 0) {
        store.quizStep -= 1;
        renderQuiz();
      }
      return;
    }

    if (e.target.closest('#quiz-restart-btn')) {
      resetQuiz();
      renderQuiz();
    }
  });

  quizContainer.addEventListener('submit', (e) => {
    if (e.target.id !== 'quiz-lead-form') return;
    e.preventDefault();
    const errEl = document.getElementById('lead-error');
    const name = document.getElementById('lead-name').value.trim();
    const phone = document.getElementById('lead-phone').value.trim();

    if (name.length < 2) {
      errEl.textContent = 'Введите ваше имя.';
      errEl.classList.remove('hidden');
      return;
    }
    if (phone.replace(/\D/g, '').length < 6) {
      errEl.textContent = 'Введите корректный номер телефона.';
      errEl.classList.remove('hidden');
      return;
    }

    store.leadSubmitted = true;
    renderQuiz();
  });

  document.getElementById('case-categories').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-case-cat]');
    if (!btn) return;
    store.selectedCaseCategory = btn.dataset.caseCat;
    renderCaseCategories();
    renderCases();
  });

  document.getElementById('cases-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-case]');
    if (!btn) return;
    store.activeCaseId = btn.dataset.openCase;
    renderCaseModal();
  });

  document.getElementById('close-case-modal').addEventListener('click', () => {
    store.activeCaseId = null;
    renderCaseModal();
  });

  document.getElementById('case-modal').addEventListener('click', (e) => {
    if (e.target.id === 'case-modal') {
      store.activeCaseId = null;
      renderCaseModal();
    }
  });
}

async function init() {
  try {
    const data = await loadLegalData();
    store.quizQuestions = data.quizQuestions || [];
    store.cases = data.cases || [];
    store.reviews = data.reviews || [];
  } catch (err) {
    console.error(err);
  }

  renderQuiz();
  renderCaseCategories();
  renderCases();
  renderReviews();
  bindEvents();
}

init();
