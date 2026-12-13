export const store = {
  quizQuestions: [],
  cases: [],
  reviews: [],
  quizStep: 0, // 0..3, or 4 = result
  answers: {}, // { category, stage, amount, docs }
  leadSubmitted: false,
  selectedCaseCategory: 'Все',
  activeCaseId: null
};

export function resetQuiz() {
  store.quizStep = 0;
  store.answers = {};
  store.leadSubmitted = false;
}

export function buildAssessment() {
  const { category, stage, amount, docs } = store.answers;

  let baseScore = 72;
  if (docs === 'full') baseScore += 15;
  if (docs === 'partial') baseScore += 5;
  if (docs === 'none') baseScore -= 12;
  if (stage === 'preventive') baseScore += 8;
  if (stage === 'court') baseScore -= 5;
  const chance = Math.max(45, Math.min(94, baseScore));

  const categoryLabels = {
    business: 'Арбитражный юрист',
    realestate: 'Юрист по недвижимости',
    labor: 'Специалист по трудовому праву',
    consumer: 'Юрист по защите прав и финансам'
  };

  let format = 'Правовой аудит и дорожная карта';
  let timeline = '3–7 рабочих дней';
  let price = 'от 15 000 ₽';
  let steps = [
    'Проведём экспресс-аудит имеющихся договоров и переписки.',
    'Зафиксируем риски и подготовим безопасный вариант документа.',
    'Сопроводим переговоры или подписание сделки.'
  ];

  if (stage === 'pretrial') {
    format = 'Досудебное урегулирование и претензия';
    timeline = '2–5 недель';
    price = amount === 'large' ? 'от 35 000 ₽' : 'от 20 000 ₽';
    steps = [
      'Соберём доказательную базу и рассчитаем неустойку / проценты.',
      'Направим жёсткую мотивированную претензию с расчётом судебных издержек оппонента.',
      'Проведём переговоры для возврата средств без суда.'
    ];
  } else if (stage === 'court') {
    format = 'Судебное представительство под ключ';
    timeline = '2–4 месяца';
    price = amount === 'large' ? 'от 60 000 ₽' : 'от 40 000 ₽';
    steps = [
      'Проанализируем материалы дела и подготовим иск / отзыв в суд.',
      'Заявим ходатайства об истребовании недостающих документов и обеспечительных мерах.',
      'Представим ваши интересы на заседаниях до получения исполнительного листа.'
    ];
  }

  return {
    chance,
    specialist: categoryLabels[category] || 'Ведущий юрист',
    format,
    timeline,
    price,
    steps
  };
}
