const state = {
  category: 'all',
  difficulty: 'easy',
  questions: [],
  current: 0,
  score: 0,
  correct: 0,
  wrong: 0,
  timeTaken: [],
  timerInterval: null,
  timeLeft: 0,
  answered: false,
};

const TIMER_SECONDS = { easy: 20, medium: 15, hard: 10 };
const QUESTIONS_PER_GAME = 10;

function el(id) { return document.getElementById(id); }

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  el(id).classList.add('active');
}

// ── CATEGORY / DIFFICULTY SELECTION ──
document.querySelectorAll('.cat-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.category = btn.dataset.cat;
  });
});

document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.difficulty = btn.dataset.diff;
  });
});

el('start-btn').addEventListener('click', startGame);
el('play-again-btn').addEventListener('click', startGame);
el('menu-btn').addEventListener('click', () => showScreen('start-screen'));

// ── GAME LOGIC ──
function startGame() {
  let pool = ALL_QUESTIONS.filter(q => {
    const catOk = state.category === 'all' || q.cat === state.category;
    const diffOk = q.diff === state.difficulty;
    return catOk && diffOk;
  });

  if (pool.length < 4) {
    pool = ALL_QUESTIONS.filter(q => state.category === 'all' || q.cat === state.category);
  }

  state.questions = shuffle(pool).slice(0, QUESTIONS_PER_GAME);
  state.current = 0;
  state.score = 0;
  state.correct = 0;
  state.wrong = 0;
  state.timeTaken = [];

  el('total-questions').textContent = state.questions.length;
  showScreen('game-screen');
  showQuestion();
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function showQuestion() {
  const q = state.questions[state.current];
  state.answered = false;

  el('feedback').classList.add('hidden');
  el('question-num').textContent = state.current + 1;

  const pct = (state.current / state.questions.length) * 100;
  el('progress-bar').style.width = pct + '%';

  const catLabels = { flags: '🚩 Flagg', capitals: '🏛️ Hovedsteder', continents: '🗺️ Kontinenter' };
  el('question-category').textContent = catLabels[q.cat] || '';

  const display = el('question-display');
  if (q.displayType === 'flag') {
    display.textContent = q.display;
    display.className = 'question-display';
  } else {
    display.textContent = q.display;
    display.className = 'question-display';
  }

  el('question-text').textContent = q.question;

  const answers = el('answers');
  answers.innerHTML = '';
  const opts = shuffle(q.options);
  opts.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'answer-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => selectAnswer(btn, opt, q));
    answers.appendChild(btn);
  });

  startTimer();
}

function startTimer() {
  clearInterval(state.timerInterval);
  state.timeLeft = TIMER_SECONDS[state.difficulty] || 15;
  updateTimerUI();

  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    updateTimerUI();
    if (state.timeLeft <= 0) {
      clearInterval(state.timerInterval);
      if (!state.answered) timeOut();
    }
  }, 1000);
}

function updateTimerUI() {
  el('timer').textContent = state.timeLeft;
  const box = el('timer').parentElement;
  box.classList.toggle('urgent', state.timeLeft <= 5);
}

function selectAnswer(btn, chosen, q) {
  if (state.answered) return;
  state.answered = true;
  clearInterval(state.timerInterval);

  const timeTaken = (TIMER_SECONDS[state.difficulty] || 15) - state.timeLeft;
  state.timeTaken.push(timeTaken);

  const correct = chosen === q.answer;

  document.querySelectorAll('.answer-btn').forEach(b => {
    b.disabled = true;
    if (b.textContent === q.answer) b.classList.add('correct');
  });

  if (!correct) {
    btn.classList.add('wrong');
    state.wrong++;
  } else {
    const bonus = Math.max(1, Math.round(10 + state.timeLeft * 2));
    state.score += bonus;
    state.correct++;
    el('score').textContent = state.score;
  }

  showFeedback(correct, q);
  setTimeout(nextQuestion, 1800);
}

function timeOut() {
  state.answered = true;
  state.wrong++;
  const q = state.questions[state.current];
  state.timeTaken.push(TIMER_SECONDS[state.difficulty] || 15);

  document.querySelectorAll('.answer-btn').forEach(b => {
    b.disabled = true;
    if (b.textContent === q.answer) b.classList.add('correct');
  });

  showFeedback(false, q, true);
  setTimeout(nextQuestion, 1800);
}

function showFeedback(correct, q, timeout = false) {
  const fb = el('feedback');
  fb.classList.remove('hidden');

  if (timeout) {
    el('feedback-icon').textContent = '⏰';
    el('feedback-text').textContent = `Tiden gikk ut! Svaret var: ${q.answer}`;
  } else if (correct) {
    el('feedback-icon').textContent = ['🎉', '🔥', '💥', '⭐', '👏'][Math.floor(Math.random() * 5)];
    el('feedback-text').textContent = 'Riktig!';
  } else {
    el('feedback-icon').textContent = ['😬', '💀', '😵', '🙈'][Math.floor(Math.random() * 4)];
    el('feedback-text').textContent = `Feil! Riktig svar: ${q.answer}`;
  }

  el('feedback-fact').textContent = q.fact ? `💡 ${q.fact}` : '';
}

function nextQuestion() {
  state.current++;
  if (state.current >= state.questions.length) {
    endGame();
  } else {
    showQuestion();
  }
}

function endGame() {
  el('progress-bar').style.width = '100%';

  const total = state.questions.length;
  const pct = Math.round((state.correct / total) * 100);
  const avgTime = state.timeTaken.length
    ? Math.round(state.timeTaken.reduce((a, b) => a + b, 0) / state.timeTaken.length)
    : 0;

  el('final-score').textContent = state.correct;
  el('final-total').textContent = total;
  el('stat-correct').textContent = state.correct;
  el('stat-wrong').textContent = state.wrong;
  el('stat-time').textContent = avgTime + 's';

  let emoji, msg;
  if (pct === 100)      { emoji = '🏆'; msg = 'Perfekt! Du er en geo-legende!'; }
  else if (pct >= 80)   { emoji = '🌟'; msg = 'Imponerende! Du kan geografi!'; }
  else if (pct >= 60)   { emoji = '😎'; msg = 'Bra jobba! Ganske flink!'; }
  else if (pct >= 40)   { emoji = '📚'; msg = 'Ikke verst! Øv litt mer!'; }
  else                  { emoji = '🌍'; msg = 'Verden er stor – prøv igjen!'; }

  el('result-emoji').textContent = emoji;
  el('result-message').textContent = msg;

  showScreen('result-screen');
}
