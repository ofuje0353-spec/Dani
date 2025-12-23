const OPENAI_API_KEY = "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";

const accessCodes = ["AI123", "QUIZ999", "OPEN456"];

let questions = [];
let answers = [];
let index = 0;
let mode = "";
let timerInterval;
let timeLeft;

/* ACCESS */
function checkAccess() {
  if (accessCodes.includes(accessCode.value.trim())) {
    location.href = "quiz.html";
  } else {
    msg.textContent = "❌ Invalid access code";
  }
}

/* PROGRESS */
function showProgress(text) {
  progress.classList.remove("hidden");
  progress.textContent = text;
}

/* TIMER */
function startTimer(minutes) {
  if (!minutes) return;

  timeLeft = minutes * 60;
  timerBox.classList.remove("hidden");

  timerInterval = setInterval(() => {
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    timerBox.textContent = `⏱ ${m}:${s.toString().padStart(2,"0")}`;
    timeLeft--;

    if (timeLeft < 0) {
      clearInterval(timerInterval);
      finishQuiz();
    }
  }, 1000);
}

/* GENERATE QUIZ (OPTIMIZED) */
async function generateQuiz() {
  if (!pdfFile.files[0]) return alert("Upload PDF");

  showProgress("📄 Reading PDF (1/3)");

  const buffer = await pdfFile.files[0].arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

  let text = "";
  const MAX_PAGES = 3;
  for (let i = 1; i <= Math.min(pdf.numPages, MAX_PAGES); i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    content.items.forEach(x => text += x.str + " ");
  }

  showProgress("🤖 Generating Questions (2/3)");

  mode = qType.value;
  const count = Math.min(qCount.value, 10);

  const prompt = `
Generate ${count} questions.

STRICT:
- MCQ = A B C D + Answer
- Theory = paragraph + Answer
- DO NOT mix unless BOTH

TYPE: ${mode}

TEXT:
${text.split(" ").slice(0,1200).join(" ")}
`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }]
    })
  });

  const data = await res.json();
  questions = data.choices[0].message.content.split("\n\n");

  answers = [];
  index = 0;
  progress.classList.add("hidden");

  startTimer(parseInt(timerMinutes.value));
  showQuestion();
}

/* SHOW QUESTION */
function showQuestion() {
  if (index >= questions.length) return finishQuiz();

  const q = questions[index];
  quizArea.innerHTML = "";

  let html = `<div class="card"><pre>${q.replace(/Answer:.*/g,"")}</pre>`;

  if (mode !== "theory") {
    ["A","B","C","D"].forEach(l => {
      html += `<div class="option" onclick="selectOption(this,'${l}')">${l}</div>`;
    });
  } else {
    html += `<textarea id="theoryAns" placeholder="Type your answer..."></textarea>`;
  }

  html += `<button onclick="nextQuestion()">Next</button></div>`;
  quizArea.innerHTML = html;
}

function selectOption(el, val) {
  document.querySelectorAll(".option").forEach(o => o.classList.remove("selected"));
  el.classList.add("selected");
  el.dataset.val = val;
}

function nextQuestion() {
  if (mode !== "theory") {
    const sel = document.querySelector(".option.selected");
    if (!sel) return alert("Pick an answer");
    answers.push(sel.dataset.val);
  } else {
    answers.push(document.getElementById("theoryAns").value);
  }

  index++;
  showQuestion();
}

/* FINISH */
function finishQuiz() {
  clearInterval(timerInterval);
  localStorage.setItem("questions", JSON.stringify(questions));
  localStorage.setItem("answers", JSON.stringify(answers));
  location.href = "review.html";
}
