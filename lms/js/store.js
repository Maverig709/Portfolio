const STORAGE_KEY = 'skillflow_lms_v1';

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

const saved = readStorage();

export const store = {
  courses: [],
  view: 'catalog', // 'catalog' | 'lesson'
  category: 'Все',
  search: '',
  activeCourseId: null,
  activeLessonId: null,
  activeTab: 'lesson', // 'lesson' | 'quiz'
  completedLessons: saved?.completedLessons || {}, // { [courseId]: [lessonId] }
  quizResults: saved?.quizResults || {}, // { [courseId]: { score, total, answers: {} } }
  quizDraftAnswers: {}, // { [questionIndex]: optionIndex }
  player: {
    playing: false,
    currentSec: 0,
    speed: 1,
    captions: true
  }
};

export function persistStore() {
  writeStorage({
    completedLessons: store.completedLessons,
    quizResults: store.quizResults
  });
}

export function getCourse(courseId) {
  return store.courses.find((c) => c.id === courseId);
}

export function getActiveCourse() {
  return getCourse(store.activeCourseId) || store.courses[0] || null;
}

export function getActiveLesson() {
  const course = getActiveCourse();
  if (!course) return null;
  return course.lessons.find((l) => l.id === store.activeLessonId) || course.lessons[0] || null;
}

export function isLessonCompleted(courseId, lessonId) {
  const list = store.completedLessons[courseId] || [];
  return list.includes(lessonId);
}

export function toggleLessonCompleted(courseId, lessonId, forceComplete = null) {
  if (!store.completedLessons[courseId]) {
    store.completedLessons[courseId] = [];
  }
  const list = store.completedLessons[courseId];
  const exists = list.includes(lessonId);
  if (forceComplete === true && !exists) {
    list.push(lessonId);
  } else if (forceComplete === null) {
    if (exists) {
      store.completedLessons[courseId] = list.filter((id) => id !== lessonId);
    } else {
      list.push(lessonId);
    }
  }
  persistStore();
}

export function getCourseProgress(course) {
  const doneCount = (store.completedLessons[course.id] || []).length;
  const totalLessons = course.lessons.length;
  const quizPassed = Boolean(store.quizResults[course.id]);
  const totalSteps = totalLessons + 1; // lessons + final quiz
  const completedSteps = doneCount + (quizPassed ? 1 : 0);
  const percent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
  return {
    doneLessons: doneCount,
    totalLessons,
    quizPassed,
    percent
  };
}

export function getOverallStats() {
  let completedLessons = 0;
  let totalLessons = 0;
  let passedQuizzes = 0;
  for (const c of store.courses) {
    const p = getCourseProgress(c);
    completedLessons += p.doneLessons;
    totalLessons += p.totalLessons;
    if (p.quizPassed) passedQuizzes += 1;
  }
  return {
    completedLessons,
    totalLessons,
    passedQuizzes,
    totalCourses: store.courses.length
  };
}
