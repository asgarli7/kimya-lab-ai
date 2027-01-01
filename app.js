import { loadLocalMistakes, saveLocalMistake, clearLocalMistakes } from "./firebase.js";

let topics = [];
let activeTopic = null;
let masteredIds = new Set();
let mistakes = loadLocalMistakes();

const REACTIONS = {
  "acid+base": { type: "Neytrallaşma", color: "#38bdf8", h: "75%", obs: "İstilik ayrılır; duz və su əmələ gəlir.", eq: "Turşu + Əsas → Duz + H₂O" },
  "carb+acid": { type: "Qaz ayrılması", color: "#facc15", h: "85%", obs: "Qabarcıqlar (CO₂) müşahidə olunur.", eq: "Karbonat + Turşu → Duz + H₂O + CO₂↑" },
  "sand+water": { type: "Heterogen qarışıq", color: "#a16207", h: "65%", obs: "Qum çökür; kimyəvi reaksiya getmir.", eq: "Qum + Su → Qarışıq (süzmə ilə ayrılır)" },
  "acid+ind": { type: "İndikator sınağı", color: "#ef4444", h: "60%", obs: "Turş mühitdə indikator rəngini dəyişir.", eq: "Mühit: Turş" }
};

async function init() {
  const res = await fetch("./data/chemistry.json");
  topics = await res.json();
  activeTopic = topics[0];
  bindEvents();
  renderTopics();
  renderLesson();
  renderMistakes();
  addBotMessage(`Salam! **${activeTopic.title}** mövzusunu seçdin. İzah, variantlı test və ya açıq sual yaza bilərsən.`);
}

function bindEvents() {
  document.getElementById("gradeFilter").addEventListener("change", renderTopics);
  document.getElementById("themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("light");
  });
  document.getElementById("heatRange").addEventListener("input", (e) => {
    document.getElementById("heatVal").textContent = `${e.target.value}°C`;
  });
  document.getElementById("runSimBtn").addEventListener("click", runSimulation);
  document.getElementById("clearMistakes").addEventListener("click", () => {
    clearLocalMistakes();
    mistakes = [];
    renderMistakes();
  });
  document.getElementById("chatForm").addEventListener("submit", onChatSubmit);
}

function renderTopics() {
  const filter = document.getElementById("gradeFilter").value;
  const list = document.getElementById("topicList");
  list.innerHTML = "";

  const filtered = topics.filter(t => filter === "all" || String(t.grade).startsWith(filter));
  filtered.forEach(t => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `topic-btn ${activeTopic && activeTopic.id === t.id ? "active" : ""}`;
    btn.innerHTML = `<strong>${t.section}</strong><small>${t.grade} · ${t.part}</small>`;
    btn.onclick = () => {
      activeTopic = t;
      renderTopics();
      renderLesson();
      addBotMessage(`Mövzu dəyişdi: **${t.title}**. Açıq sual: *${t.open_question}*`);
    };
    list.appendChild(btn);
  });

  const pct = topics.length ? Math.round((masteredIds.size / topics.length) * 100) : 0;
  document.getElementById("masteryBadge").textContent = `Ustalığı: ${pct}%`;
}

function renderLesson() {
  const t = activeTopic;
  if (!t) return;
  const card = document.getElementById("lessonCard");
  card.innerHTML = `
    <div class="panel-head">
      <span class="pill">${t.grade} · ${t.part}</span>
      <span class="pill">${t.section}</span>
    </div>
    <h2 style="margin:10px 0 6px;">${t.title}</h2>
    <p style="margin:0 0 10px;">${t.summary}</p>
    <p class="mono" style="margin:0 0 10px;">Açar sözlər: ${t.key_terms.join(", ")}</p>
    <div style="border-top:1px solid var(--border);padding-top:10px;">
      <strong>Variantlı sual:</strong> ${t.mcq.question}
      <div class="mcq-opts" id="mcqOpts"></div>
      <div id="mcqFeedback" style="margin-top:8px;font-size:13px;"></div>
    </div>
    <p style="margin:10px 0 0;font-size:13px;"><strong>Açıq sual:</strong> ${t.open_question}</p>
  `;

  const optsWrap = document.getElementById("mcqOpts");
  t.mcq.options.forEach((opt, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mcq-opt";
    b.textContent = `${["A", "B", "C", "D"][idx]}) ${opt}`;
    b.onclick = () => {
      const fb = document.getElementById("mcqFeedback");
      if (idx === t.mcq.answer_index) {
        b.classList.add("ok");
        fb.textContent = `Doğrudur! ${t.mcq.explanation}`;
        masteredIds.add(t.id);
        renderTopics();
      } else {
        b.classList.add("bad");
        fb.textContent = `Səhvdir. ${t.mcq.explanation}`;
        mistakes = saveLocalMistake({ topic: t.title, question: t.mcq.question, answer: opt });
        renderMistakes();
      }
    };
    optsWrap.appendChild(b);
  });
}

function runSimulation() {
  const a = document.getElementById("chemA").value;
  const b = document.getElementById("chemB").value;
  const heat = Number(document.getElementById("heatRange").value);
  const rx = REACTIONS[`${a}+${b}`] || REACTIONS[`${b}+${a}`] || {
    type: "Qeyri-standart cütlük",
    color: "#94a3b8",
    h: "55%",
    obs: "Bu kombinasiya üçün baza ssenarisi yoxdur; AI-Müəllimdən soruş.",
    eq: "—"
  };

  const liq = document.getElementById("liquid");
  liq.style.background = rx.color;
  liq.style.height = rx.h;
  liq.textContent = rx.type.split(" ")[0];

  document.getElementById("simType").textContent = `${rx.type} (${heat}°C)`;
  document.getElementById("simObs").textContent = rx.obs;
  document.getElementById("simEq").textContent = rx.eq;
}

function renderMistakes() {
  const ul = document.getElementById("mistakesList");
  ul.innerHTML = "";
  if (!mistakes.length) {
    ul.innerHTML = "<li>Hələ səhv qeyd olunmayıb.</li>";
    return;
  }
  mistakes.slice(0, 6).forEach(m => {
    const li = document.createElement("li");
    li.textContent = `${m.topic}: ${m.answer}`;
    ul.appendChild(li);
  });
}

function addUserMessage(text) {
  const div = document.createElement("div");
  div.className = "msg user";
  div.textContent = text;
  document.getElementById("chatMessages").appendChild(div);
  div.scrollTop = div.scrollHeight;
}

function addBotMessage(text) {
  const div = document.createElement("div");
  div.className = "msg bot";
  div.innerHTML = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\*(.*?)\*/g, "<em>$1</em>");
  const wrap = document.getElementById("chatMessages");
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
}

async function onChatSubmit(e) {
  e.preventDefault();
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  addUserMessage(text);

  const mode = document.getElementById("modeSelect").value;
  try {
    const res = await fetch("/api/tutor-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: activeTopic, mode, message: text })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.reply) {
        addBotMessage(data.reply);
        return;
      }
    }
  } catch {
    // Fallback aşağıda işləyir
  }

  if (mode === "mcq" && activeTopic) {
    addBotMessage(`**Test:** ${activeTopic.mcq.question} — Variantlar: ${activeTopic.mcq.options.join(" | ")}`);
  } else if (mode === "open" && activeTopic) {
    addBotMessage(`Cavabın qeyd olundu: *"${text}"*. Yoxlama üçün əsas açar sözlər: **${activeTopic.key_terms.join(", ")}**.`);
  } else {
    addBotMessage(`**${activeTopic.title}:** ${activeTopic.summary}`);
  }
}

init();
