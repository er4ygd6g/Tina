const durations = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

const timerEl = document.querySelector("#timer");
const startButton = document.querySelector("#startButton");
const startLabel = document.querySelector("#startLabel");
const resetButton = document.querySelector("#resetButton");
const skipButton = document.querySelector("#skipButton");
const soundButton = document.querySelector("#soundButton");
const modeButtons = document.querySelectorAll(".mode");
const sessionCountEl = document.querySelector("#sessionCount");
const sessionLabelEl = document.querySelector("#sessionLabel");
const dotsEl = document.querySelector("#dots");
const modeLabel = document.querySelector("#modeLabel");

let mode = "focus";
let remaining = durations[mode];
let running = false;
let intervalId = null;
let audioContext = null;
let soundEnabled = false;
let sessions = Number(localStorage.getItem("still-sessions") || 0);

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function renderTimer() {
  timerEl.textContent = formatTime(remaining);
  document.title = `${formatTime(remaining)} — Still`;
}

function renderSessions() {
  sessionCountEl.textContent = sessions;
  sessionLabelEl.textContent = sessions === 1 ? "session" : "sessions";
  dotsEl.replaceChildren();

  for (let i = 0; i < 8; i += 1) {
    const dot = document.createElement("span");
    dot.className = `dot${i < sessions % 8 ? " complete" : ""}`;
    dotsEl.appendChild(dot);
  }
}

function stopTimer() {
  running = false;
  window.clearInterval(intervalId);
  intervalId = null;
  startLabel.textContent = "Start";
}

function playChime() {
  if (!soundEnabled) return;

  audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
  const now = audioContext.currentTime;

  [0, 0.18].forEach((offset, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = index ? 660 : 520;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.12, now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.7);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(now + offset);
    oscillator.stop(now + offset + 0.72);
  });
}

function completeTimer() {
  stopTimer();
  if (mode === "focus") {
    sessions += 1;
    localStorage.setItem("still-sessions", sessions);
    renderSessions();
  }
  playChime();
  remaining = durations[mode];
  renderTimer();
}

function setMode(nextMode) {
  mode = nextMode;
  stopTimer();
  remaining = durations[mode];
  modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
  modeLabel.textContent = `${mode === "focus" ? "Focus" : mode === "short" ? "Short break" : "Long break"} timer`;
  renderTimer();
}

startButton.addEventListener("click", () => {
  if (running) {
    stopTimer();
    return;
  }

  running = true;
  startLabel.textContent = "Pause";
  intervalId = window.setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      remaining = 0;
      renderTimer();
      completeTimer();
      return;
    }
    renderTimer();
  }, 1000);
});

resetButton.addEventListener("click", () => {
  stopTimer();
  remaining = durations[mode];
  renderTimer();
});

skipButton.addEventListener("click", () => {
  stopTimer();
  remaining = durations[mode];
  renderTimer();
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
  soundButton.setAttribute("aria-label", soundEnabled ? "Turn ambient sound off" : "Turn ambient sound on");
});

renderTimer();
renderSessions();
