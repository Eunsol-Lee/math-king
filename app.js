const TOTAL_QUIZ_QUESTIONS = 10;
const TOTAL_DRILL_QUESTIONS = 5;
const MAX_LEVEL = 5;
const STORAGE_KEY = "calc-king-eunwoo-progress-v1";

const state = {
  currentLevel: 1,
  mode: "start", // start | quiz | drill | result
  questions: [],
  index: 0,
  score: 0,
  selected: false,
  wrongTypes: [],
  evaluation: null,
  lastMode: "quiz"
};

const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");

const currentLevelLabel = document.getElementById("current-level-label");
const startQuizBtn = document.getElementById("start-quiz-btn");
const resetProgressBtn = document.getElementById("reset-progress-btn");
const modeLabel = document.getElementById("mode-label");
const progressLabel = document.getElementById("progress-label");
const questionText = document.getElementById("question-text");
const choicesEl = document.getElementById("choices");
const feedbackEl = document.getElementById("feedback");
const nextBtn = document.getElementById("next-btn");

const resultTitle = document.getElementById("result-title");
const resultScore = document.getElementById("result-score");
const resultMessage = document.getElementById("result-message");
const resultActions = document.getElementById("result-actions");

startQuizBtn.addEventListener("click", () => startQuiz("quiz"));
resetProgressBtn.addEventListener("click", resetProgress);
nextBtn.addEventListener("click", nextQuestion);

hydrateState();
renderStart();

function showScreen(name) {
  startScreen.classList.toggle("active", name === "start");
  quizScreen.classList.toggle("active", name === "quiz");
  resultScreen.classList.toggle("active", name === "result");
}

function renderStart() {
  state.mode = "start";
  currentLevelLabel.textContent = `현재 레벨: ${state.currentLevel}`;
  showScreen("start");
}

function startQuiz(mode) {
  state.mode = mode;
  state.lastMode = mode;
  state.index = 0;
  state.score = 0;
  state.selected = false;
  state.evaluation = null;

  if (mode === "quiz") {
    state.wrongTypes = [];
    state.questions = generateQuestionsByLevel(state.currentLevel, TOTAL_QUIZ_QUESTIONS);
    modeLabel.textContent = "모드: 레벨 퀴즈";
  } else {
    state.questions = generateDrillQuestions(state.wrongTypes, TOTAL_DRILL_QUESTIONS, state.currentLevel);
    modeLabel.textContent = "모드: 드릴";
  }

  showScreen("quiz");
  renderQuestion();
}

function renderQuestion() {
  state.selected = false;
  nextBtn.disabled = true;
  feedbackEl.textContent = "";
  feedbackEl.className = "feedback";

  const q = state.questions[state.index];
  const total = state.questions.length;

  progressLabel.textContent = `문제 ${state.index + 1} / ${total}`;
  questionText.textContent = `${q.a} + ${q.b} = ?`;

  choicesEl.innerHTML = "";
  q.options.forEach((option) => {
    const btn = document.createElement("button");
    btn.className = "btn choice-btn";
    btn.textContent = String(option);
    btn.addEventListener("click", () => onSelectAnswer(btn, option, q.answer));
    choicesEl.appendChild(btn);
  });
}

function onSelectAnswer(button, selectedAnswer, correctAnswer) {
  if (state.selected) return;

  state.selected = true;
  const isCorrect = selectedAnswer === correctAnswer;
  const allButtons = [...choicesEl.querySelectorAll("button")];

  allButtons.forEach((btn) => {
    btn.disabled = true;
    const value = Number(btn.textContent);
    if (value === correctAnswer) {
      btn.classList.add("correct");
    }
  });

  if (isCorrect) {
    state.score += 1;
    feedbackEl.textContent = "정답이에요! 아주 잘했어요!";
    feedbackEl.classList.add("good");
  } else {
    button.classList.add("wrong");
    feedbackEl.textContent = "괜찮아요! 다시 해볼까요?";
    feedbackEl.classList.add("bad");

    if (state.mode === "quiz") {
      const type = classifyQuestionType(state.questions[state.index]);
      state.wrongTypes.push(type);
    }
  }

  nextBtn.disabled = false;
}

function nextQuestion() {
  state.index += 1;
  if (state.index >= state.questions.length) {
    showResult();
    return;
  }
  renderQuestion();
}

function showResult() {
  state.mode = "result";
  showScreen("result");

  resultActions.innerHTML = "";

  if (state.lastMode === "quiz") {
    const total = TOTAL_QUIZ_QUESTIONS;
    resultTitle.textContent = "레벨 퀴즈 결과";
    resultScore.textContent = `${total}문제 중 ${state.score}문제 정답!`;

    const prevLevel = state.currentLevel;

    if (state.score >= 9) {
      state.evaluation = "promote";
      if (state.currentLevel < MAX_LEVEL) state.currentLevel += 1;
      persistState();

      if (state.currentLevel > prevLevel) {
        resultMessage.textContent = `훌륭해요! 레벨 ${state.currentLevel}(으)로 승급했어요.`;
      } else {
        resultMessage.textContent = "최고 레벨이에요! 계속 연습해요.";
      }

      addActionButton("다음 레벨 퀴즈 시작", "btn-primary", () => startQuiz("quiz"));
      addActionButton("처음 화면으로", "btn-secondary", renderStart);
    } else if (state.score >= 7) {
      state.evaluation = "keep";
      resultMessage.textContent = `좋아요! 레벨 ${state.currentLevel} 유지. 한 번 더 도전해요.`;

      addActionButton("같은 레벨 다시 풀기", "btn-primary", () => startQuiz("quiz"));
      addActionButton("드릴 5문제 하기", "btn-secondary", () => startQuiz("drill"));
      addActionButton("처음 화면으로", "btn-secondary", renderStart);
    } else {
      state.evaluation = "drill";
      resultMessage.textContent = "이번에는 드릴로 실력을 키워볼까요?";

      addActionButton("드릴 5문제 시작", "btn-primary", () => startQuiz("drill"));
      addActionButton("같은 레벨 다시 풀기", "btn-secondary", () => startQuiz("quiz"));
      addActionButton("처음 화면으로", "btn-secondary", renderStart);
    }
  } else {
    resultTitle.textContent = "드릴 결과";
    resultScore.textContent = `${TOTAL_DRILL_QUESTIONS}문제 중 ${state.score}문제 정답!`;

    if (state.score >= 4) {
      resultMessage.textContent = "아주 좋아요! 이제 레벨 퀴즈에 다시 도전해요.";
    } else {
      resultMessage.textContent = "괜찮아요. 드릴을 한 번 더 하면 더 좋아질 거예요.";
    }

    addActionButton("레벨 퀴즈 시작", "btn-primary", () => startQuiz("quiz"));
    addActionButton("드릴 다시 하기", "btn-secondary", () => startQuiz("drill"));
    addActionButton("처음 화면으로", "btn-secondary", renderStart);
  }
}

function hydrateState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const saved = JSON.parse(raw);
    if (Number.isInteger(saved.currentLevel) && saved.currentLevel >= 1 && saved.currentLevel <= MAX_LEVEL) {
      state.currentLevel = saved.currentLevel;
    }
  } catch (error) {
    // Ignore corrupted or unavailable storage and continue with defaults.
  }
}

function persistState() {
  try {
    const payload = { currentLevel: state.currentLevel };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (error) {
    // Ignore storage failures (private mode, quota issues).
  }
}

function resetProgress() {
  const confirmed = window.confirm("진행 상황을 초기화할까요? 현재 레벨이 1로 돌아가요.");
  if (!confirmed) return;

  state.currentLevel = 1;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    // Ignore storage failures.
  }
  renderStart();
}

function addActionButton(label, styleClass, onClick) {
  const btn = document.createElement("button");
  btn.className = `btn ${styleClass}`;
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  resultActions.appendChild(btn);
}

function generateQuestionsByLevel(level, count) {
  const result = [];
  for (let i = 0; i < count; i += 1) {
    const pair = generatePair(level);
    const answer = pair.a + pair.b;
    result.push({
      ...pair,
      answer,
      options: makeOptions(answer)
    });
  }
  return result;
}

function generateDrillQuestions(wrongTypes, count, level) {
  const result = [];
  const defaultType = levelToType(level);

  for (let i = 0; i < count; i += 1) {
    const type = wrongTypes[i % (wrongTypes.length || 1)] || defaultType;
    const pair = generatePairByType(type);
    const answer = pair.a + pair.b;

    result.push({
      ...pair,
      answer,
      options: makeOptions(answer)
    });
  }

  return result;
}

function generatePair(level) {
  switch (level) {
    case 1:
      return makeOneDigitUpTo10();
    case 2:
      return makeOneDigitUpTo20();
    case 3:
      return makeTwoAndOneDigit();
    case 4:
      return makeTwoAndTwoDigit();
    case 5:
      return makeThreeAndThreeDigit();
    default:
      return makeOneDigitUpTo10();
  }
}

function generatePairByType(type) {
  if (type === "one_digit_10") return makeOneDigitUpTo10();
  if (type === "one_digit_20") return makeOneDigitUpTo20();
  if (type === "two_plus_one") return makeTwoAndOneDigit();
  if (type === "two_plus_two") return makeTwoAndTwoDigit();
  if (type === "three_plus_three") return makeThreeAndThreeDigit();
  if (type === "carry") return makeCarryQuestion();
  return makeOneDigitUpTo20();
}

function classifyQuestionType(q) {
  const aDigits = digitCount(q.a);
  const bDigits = digitCount(q.b);

  if ((aDigits === 1 && bDigits === 1) && q.answer <= 10) return "one_digit_10";
  if (aDigits === 1 && bDigits === 1) return "one_digit_20";
  if ((aDigits === 2 && bDigits === 1) || (aDigits === 1 && bDigits === 2)) {
    if ((q.a % 10) + (q.b % 10) >= 10) return "carry";
    return "two_plus_one";
  }
  if (aDigits === 2 && bDigits === 2) {
    if ((q.a % 10) + (q.b % 10) >= 10) return "carry";
    return "two_plus_two";
  }
  if (aDigits === 3 && bDigits === 3) return "three_plus_three";

  if ((q.a % 10) + (q.b % 10) >= 10) return "carry";
  return "one_digit_20";
}

function levelToType(level) {
  if (level === 1) return "one_digit_10";
  if (level === 2) return "one_digit_20";
  if (level === 3) return "two_plus_one";
  if (level === 4) return "two_plus_two";
  return "three_plus_three";
}

function makeOneDigitUpTo10() {
  const a = randomInt(1, 9);
  const b = randomInt(1, 10 - a);
  return { a, b };
}

function makeOneDigitUpTo20() {
  return { a: randomInt(1, 9), b: randomInt(1, 9) };
}

function makeTwoAndOneDigit() {
  return { a: randomInt(10, 99), b: randomInt(1, 9) };
}

function makeTwoAndTwoDigit() {
  return { a: randomInt(10, 99), b: randomInt(10, 99) };
}

function makeThreeAndThreeDigit() {
  return { a: randomInt(100, 999), b: randomInt(100, 999) };
}

function makeCarryQuestion() {
  const aOnes = randomInt(5, 9);
  const bOnes = randomInt(10 - aOnes, 9);
  const aTens = randomInt(1, 8);
  const bTens = randomInt(1, 8);
  return { a: aTens * 10 + aOnes, b: bTens * 10 + bOnes };
}

function makeOptions(answer) {
  const options = new Set([answer]);

  while (options.size < 4) {
    const delta = randomInt(-12, 12);
    if (delta === 0) continue;
    const candidate = answer + delta;
    if (candidate < 0) continue;
    options.add(candidate);
  }

  return shuffle([...options]);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function digitCount(num) {
  return String(Math.abs(num)).length;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
