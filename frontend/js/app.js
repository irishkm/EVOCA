const BASE_URL = "http://localhost:8000";
const API = BASE_URL + "/api/v1";

// ─── State ───
let currentPage = "profile";
let memoriesStore = [];

// ─── Navigation ───
function enterApp() {
  document.getElementById("landing-page").classList.remove("active");
  document.getElementById("app-shell").classList.remove("page");
  document.getElementById("app-shell").classList.add("active");
  navigate("profile");
}

function navigate(page) {
  currentPage = page;

  document.querySelectorAll(".nav-item").forEach(el =>
    el.classList.toggle("active", el.dataset.page === page)
  );
  document.querySelectorAll(".content-page").forEach(el =>
    el.classList.remove("active")
  );

  const target = document.getElementById("page-" + page);
  if (target) target.classList.add("active");

  if (page === "memories") loadMemories();
  if (page === "chatbot") initChat();
  if (page === "profile") loadProfilePreview();
  if (page === "relationships") loadRelationships();
  if (page === "routine") loadRoutines();
  if (page === "medications") loadMedications();
  if (page === "emergency") loadEmergencyContacts();
}

// ─── ADD TEXT MEMORY ───
async function saveMemory() {
  const title = document.getElementById("memory-title").value.trim();
  const desc = document.getElementById("memory-desc").value.trim();

  if (!title && !desc) { showToast("⚠️ Please enter a title or description"); return; }

  const content = title ? `${title}. ${desc}` : desc;

  showToast("⏳ Saving memory…");

  try {
    const res = await fetch(`${API}/add-memory?content=${encodeURIComponent(content)}`, {
      method: "POST"
    });
    const data = await res.json();
    if (data.id) {
      showToast("✅ Memory saved!");
      document.getElementById("memory-title").value = "";
      document.getElementById("memory-desc").value = "";
      document.getElementById("photo-input").value = "";
      document.getElementById("upload-preview").classList.add("hidden");
      document.getElementById("face-result").classList.add("hidden");
      setTimeout(() => navigate("memories"), 700);
    }
  } catch (e) {
    showToast("❌ Failed to save memory.");
  }
}

// ─── ADD IMAGE MEMORY ───
function triggerUpload() {
  document.getElementById("photo-input").click();
}

function handleUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const preview = document.getElementById("upload-preview");
    preview.innerHTML = `<img src="${e.target.result}" style="width:100%;border-radius:10px;max-height:260px;object-fit:cover">`;
    preview.classList.remove("hidden");

    const faceResult = document.getElementById("face-result");
    faceResult.innerHTML = "🔍 Image ready — click Save Memory to process with AI.";
    faceResult.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

async function saveMemoryWithImage() {
  const title = document.getElementById("memory-title").value.trim();
  const desc = document.getElementById("memory-desc").value.trim();
  const photo = document.getElementById("photo-input").files[0];

  if (photo) {
    showToast("⏳ Processing image with AI…");
    const form = new FormData();
    form.append("file", photo);
    if (title) form.append("title", title);
    if (desc) form.append("description", desc);
    try {
      const res = await fetch(`${API}/add-memory/image`, { method: "POST", body: form });
      const data = await res.json();
      if (data.id) {
        showToast(`✅ Memory saved!`);
        setTimeout(() => navigate("memories"), 700);
      }
    } catch (e) {
      showToast("❌ Failed to process image.");
    }
  } else {
    saveMemory();
  }
}

// ─── LOAD MEMORIES ───
async function loadMemories() {
  const grid = document.getElementById("memories-grid");
  if (!grid) return;

  grid.innerHTML = `<p style="color:#aaa;padding:20px">Loading memories…</p>`;

  try {
    const res = await fetch(`${API}/memories`);
    const data = await res.json();
    memoriesStore = data.memories || [];
    renderMemories(memoriesStore);
  } catch (e) {
    grid.innerHTML = `<p style="color:#aaa;padding:20px">Could not load memories.</p>`;
  }
}

const GRADIENTS = [
  "linear-gradient(135deg,#6a0572,#c062d4,#e8a87c)",
  "linear-gradient(135deg,#1a2a6c,#b21f1f,#fdbb2d)",
  "linear-gradient(135deg,#c9d6ff,#a18cd1,#667eea)",
  "linear-gradient(135deg,#a8edea,#fed6e3)",
  "linear-gradient(135deg,#f7971e,#ffd200)",
  "linear-gradient(135deg,#134e5e,#71b280)",
];
const EMOJIS = ["🌴", "🎓", "⛰️", "👨‍👩‍👧‍👦", "🏙️", "🎉", "💍", "🏕️", "🎨", "⭐"];

function renderMemories(list) {
  const grid = document.getElementById("memories-grid");
  if (!grid) return;

  if (!list.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:60px;color:#aaa">
        <div style="font-size:48px;margin-bottom:16px">🕐</div>
        <p style="font-size:18px;font-weight:600;margin-bottom:8px">No memories yet</p>
        <button class="btn-primary filled" style="margin-top:20px" onclick="navigate('add-memory')">+ Add Memory</button>
      </div>`;
    return;
  }

  grid.innerHTML = list.map((m, i) => `
    <div class="memory-card">
      <div class="memory-thumb" style="background:${GRADIENTS[i % GRADIENTS.length]}">
  ${m.image_url
      ? `<img src="${BASE_URL}${m.image_url}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`
      : `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:52px;opacity:.7">${EMOJIS[i % EMOJIS.length]}</div>`
    }
</div>
      <div class="memory-body">
        <h4>${escapeHtml(m.summary || m.content?.slice(0, 60) || "Memory")}</h4>
        <p>${escapeHtml(m.content?.slice(0, 120) || "")}${m.content?.length > 120 ? "…" : ""}</p>
        <p style="font-size:11px;color:#b0b0b0;margin-top:6px">${formatDate(m.created_at)}</p>
      </div>
      <div class="memory-actions">
        <button onclick="viewMemory(${m.id})">👁 VIEW</button>
        <button onclick="deleteMemory(${m.id})" style="color:#e74c3c">🗑 DELETE</button>
      </div>
    </div>
  `).join("");
}

function viewMemory(id) {
  const m = memoriesStore.find(x => x.id === id);
  if (!m) return;
  openModal(`
    <h2 style="margin-bottom:8px">${escapeHtml(m.summary || "Memory")}</h2>
    <p style="color:#999;font-size:13px;margin-bottom:16px">${formatDate(m.created_at)}</p>
    <p style="line-height:1.7">${escapeHtml(m.content)}</p>
    <button class="btn-primary filled" style="margin-top:20px" onclick="closeModal()">Close</button>
  `);
}

function filterMemories(query) {
  if (!query.trim()) { renderMemories(memoriesStore); return; }
  const q = query.toLowerCase();
  const filtered = memoriesStore.filter(m =>
    m.content?.toLowerCase().includes(q) || m.summary?.toLowerCase().includes(q)
  );
  renderMemories(filtered);
}

// ─── CHAT ───
let chatReady = false;

function initChat() {
  chatReady = true;
}

function handleChatKey(e) {
  if (e.key === "Enter") sendChat();
}

function sendSuggestion(text) {
  document.getElementById("chat-input").value = text;
  sendChat();
}

async function sendChat() {
  const input = document.getElementById("chat-input");
  const msg = input.value.trim();
  if (!msg) return;

  input.value = "";
  appendUserBubble(msg);
  appendTyping();

  document.getElementById("chat-suggestions").style.display = "none";

  try {
    const res = await fetch(`${API}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: msg })
    });
    const data = await res.json();
    removeTyping();
    appendBotBubble(data.answer || "I couldn't find an answer.");
  } catch (e) {
    removeTyping();
    appendBotBubble("⚠️ Could not reach the backend. Is the server running?");
  }
}

function appendUserBubble(text) {
  const msgs = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "chat-bubble user-bubble";
  div.innerHTML = `<div class="bubble-avatar" style="background:#222">U</div><div class="bubble-content">${escapeHtml(text)}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function appendBotBubble(text) {
  const msgs = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "chat-bubble bot-bubble";
  div.innerHTML = `<div class="bubble-avatar">ev</div><div class="bubble-content">${markdownToHtml(text)}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function appendTyping() {
  const msgs = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "chat-bubble bot-bubble";
  div.id = "typing-indicator";
  div.innerHTML = `<div class="bubble-avatar">ev</div><div class="bubble-content typing-indicator"><span></span><span></span><span></span></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function removeTyping() {
  const t = document.getElementById("typing-indicator");
  if (t) t.remove();
}

// ─── ADD MEMORY PAGE — wire Save button to image-aware save ───
document.addEventListener("DOMContentLoaded", () => {
  // Override save button to use image-aware version
  const saveBtn = document.querySelector(".form-actions .btn-primary");
  if (saveBtn) saveBtn.onclick = saveMemoryWithImage;

  // GET /memories endpoint — add it to backend
  document.getElementById("landing-page").classList.add("active");
});

// ─── VOICE (browser native) ───
let voiceRecording = false;
function toggleVoice() {
  const btn = document.getElementById("voice-btn");
  const status = document.getElementById("voice-status");
  voiceRecording = !voiceRecording;

  if (voiceRecording) {
    btn.textContent = "⏹ Stop Recording";
    btn.classList.add("recording");
    status.textContent = "🔴 Recording…";

    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      window._voiceRec = new SR();
      window._voiceRec.continuous = true;
      window._voiceRec.interimResults = true;
      window._voiceRec.onresult = (e) => {
        const transcript = Array.from(e.results).map(r => r[0].transcript).join(" ");
        const ta = document.getElementById("memory-desc");
        if (ta) ta.value = transcript;
      };
      window._voiceRec.start();
    }
  } else {
    btn.textContent = "🎙️ Record Voice Note";
    btn.classList.remove("recording");
    status.textContent = "✅ Done!";
    if (window._voiceRec) { window._voiceRec.stop(); window._voiceRec = null; }
    setTimeout(() => { status.textContent = ""; }, 2000);
  }
}

// ─── MODAL ───
function openModal(html) {
  document.getElementById("modal-content").innerHTML = html;
  document.getElementById("modal-overlay").classList.remove("hidden");
}
function closeModal() {
  document.getElementById("modal-overlay").classList.add("hidden");
}
function showMedicalModal() {
  openModal(`
    <h2>🏥 Medical Information</h2>
    <p style="margin-top:16px;color:#666">Medical records are stored securely. Update them via the backend API.</p>
    <button class="btn-primary filled" style="margin-top:20px" onclick="closeModal()">Close</button>
  `);
}
function showDemo() {
  openModal(`
    <h2>🎬 How EVOCA Works</h2>
    <div style="background:#f8f4ef;border-radius:10px;padding:20px;font-size:13px;line-height:2;margin-top:16px">
      📝 Text → <strong>Sentence Transformers</strong> → 384-dim embedding<br>
      🖼️ Image → <strong>BLIP</strong> → Caption → Embedding<br>
      🎤 Audio → <strong>Whisper</strong> → Transcript → Embedding<br>
      💾 All stored in <strong>FAISS + SQLite</strong><br>
      💬 Query → <strong>FAISS search</strong> → <strong>TinyLLaMA</strong> → Answer
    </div>
    <p style="font-size:12px;color:#999;margin-top:16px">100% local. No external APIs. Privacy-first.</p>
    <button class="btn-primary filled" style="margin-top:16px" onclick="closeModal()">Close</button>
  `);
}

// ─── TOAST ───
let _toastTimer;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  t.classList.add("show");
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    t.classList.remove("show");
    t.classList.add("hidden");
  }, 3500);
}

// ─── UTILITIES ───
function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric", month: "long", day: "numeric"
    });
  } catch { return dateStr; }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function escapeAttr(str) {
  return String(str || "").replace(/'/g, "\\'");
}

function markdownToHtml(text) {
  return String(text || "")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n• /g, "<br>• ")
    .replace(/\n\n/g, "<br><br>")
    .replace(/\n/g, "<br>");
}

async function deleteMemory(id) {
  if (!confirm("Delete this memory? This cannot be undone.")) return;
  try {
    const res = await fetch(`${API}/memories/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.message) {
      showToast("🗑 Memory deleted.");
      memoriesStore = memoriesStore.filter(m => m.id !== id);
      renderMemories(memoriesStore);
    }
  } catch (e) {
    showToast("❌ Failed to delete memory.");
  }
}

// ─── Load Profile preview section  ───
async function loadProfilePreview() {
  try {
    const res = await fetch(`${API}/memories`);
    const data = await res.json();
    const memories = (data.memories || []).slice(0, 3);
    const grid = document.getElementById("profile-memories-grid");
    const statEl = document.getElementById("stat-memories");
    if (statEl) statEl.textContent = data.memories?.length || 0;
    if (grid) {
      grid.innerHTML = memories.length ? memories.map((m, i) => `
        <div class="memory-card" onclick="navigate('memories')">
          <div class="memory-thumb" style="background:${GRADIENTS[i % GRADIENTS.length]}">
            ${m.image_url
          ? `<img src="${BASE_URL}${m.image_url}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`
          : `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:52px;opacity:.7">${EMOJIS[i % EMOJIS.length]}</div>`}
          </div>
          <div class="memory-body">
            <h4>${escapeHtml(m.summary || m.content?.slice(0, 60) || "Memory")}</h4>
            <p>${escapeHtml(m.content?.slice(0, 80) || "")}</p>
          </div>
        </div>
      `).join("") : `<p style="color:#aaa;padding:16px">No memories yet.</p>`;
    }
  } catch (e) { }

  try {
    const res = await fetch(`${API}/people`);
    const data = await res.json();
    const people = (data.people || []).slice(0, 5);
    const row = document.getElementById("profile-people-row");
    const statEl = document.getElementById("stat-people");
    if (statEl) statEl.textContent = data.people?.length || 0;
    if (row) {
      row.innerHTML = people.length ? people.map(p => {
        const initials = p.name?.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";
        return `
          <div class="person-chip" onclick="navigate('relationships')">
            ${p.photo_url
            ? `<img src="${BASE_URL}${p.photo_url}" style="width:36px;height:36px;border-radius:50%;object-fit:cover">`
            : `<div class="person-avatar">${initials}</div>`}
            <div><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.relationship || "")}</span></div>
          </div>`;
      }).join("") : `<p style="color:#aaa">No people added yet.</p>`;
    }
  } catch (e) { }
}

//  ─── Realtionship section  ───
let peopleStore = [];

async function loadRelationships() {
  const list = document.getElementById("relationships-list");
  if (!list) return;
  list.innerHTML = `<p style="color:#aaa;padding:20px">Loading...</p>`;
  try {
    const res = await fetch(`${API}/people`);
    const data = await res.json();
    peopleStore = data.people || [];
    renderRelationships(peopleStore);
  } catch (e) {
    list.innerHTML = `<p style="color:#aaa;padding:20px">Could not load people.</p>`;
  }
}

function renderRelationships(list) {
  const el = document.getElementById("relationships-list");
  if (!el) return;
  if (!list.length) {
    el.innerHTML = `
      <div style="text-align:center;padding:60px;color:#aaa">
        <div style="font-size:48px;margin-bottom:16px">👥</div>
        <p style="font-size:18px;font-weight:600;margin-bottom:8px">No people added yet</p>
        <button class="btn-primary filled" onclick="showAddPersonModal()">+ Add First Person</button>
      </div>`;
    return;
  }
  el.innerHTML = list.map(p => {
    const initials = p.name?.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";
    return `
      <div class="relationship-card">
        <div class="rel-header">
          <div class="rel-person">
            <div class="rel-avatar">
              ${p.photo_url
        ? `<img src="${BASE_URL}${p.photo_url}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`
        : initials}
            </div>
            <div>
              <h3>${escapeHtml(p.name)}</h3>
              <p>${escapeHtml(p.relationship || "")}</p>
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="edit-btn" onclick="uploadPersonPhoto(${p.id})" title="Add photo">📷</button>
            <button class="edit-btn" onclick="deletePerson(${p.id})" style="color:#e74c3c">🗑</button>
          </div>
        </div>
      </div>`;
  }).join("");
}

function showAddPersonModal() {
  openModal(`
    <h2>➕ Add Person</h2>
    <div class="modal-form">
      <div class="form-row">
        <label>Full Name *</label>
        <input type="text" id="new-name" placeholder="e.g. Riya Sharma" />
      </div>
      <div class="form-row">
        <label>Relationship *</label>
        <input type="text" id="new-relation" placeholder="e.g. Daughter, Best Friend, Doctor..." list="relation-suggestions" />
        <datalist id="relation-suggestions">
          <option value="Daughter">
          <option value="Son">
          <option value="Spouse / Partner">
          <option value="Sibling">
          <option value="Close Friend">
          <option value="Caregiver">
          <option value="Doctor">
          <option value="Neighbor">
          <option value="Mother">
          <option value="Father">
        </datalist>
      </div>
      <button class="btn-primary filled" onclick="addPerson()" style="margin-top:12px;width:100%">Save Person</button>
    </div>
  `);
}

async function addPerson() {
  const name = document.getElementById("new-name").value.trim();
  const relationship = document.getElementById("new-relation").value;
  if (!name) { showToast("⚠️ Name is required"); return; }
  try {
    const res = await fetch(`${API}/people?name=${encodeURIComponent(name)}&relationship=${encodeURIComponent(relationship)}`, { method: "POST" });
    const data = await res.json();
    if (data.id) {
      showToast(`✅ ${name} added!`);
      closeModal();
      loadRelationships();
    }
  } catch (e) {
    showToast("❌ Failed to add person.");
  }
}

async function deletePerson(id) {
  if (!confirm("Remove this person?")) return;
  try {
    const res = await fetch(`${API}/people/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.message) {
      showToast("🗑 Person removed.");
      loadRelationships();
    }
  } catch (e) {
    showToast("❌ Failed to delete.");
  }
}

function uploadPersonPhoto(personId) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    showToast("⏳ Uploading photo…");
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API}/people/${personId}/photo`, { method: "POST", body: form });
      const data = await res.json();
      if (data.photo_url) {
        showToast("✅ Photo uploaded!");
        loadRelationships();
      }
    } catch (e) {
      showToast("❌ Failed to upload photo.");
    }
  };
  input.click();
}

function toggleChatVoice() {
  showToast("🎙️ Voice input not supported in this browser.");
}

// ─── DAILY ROUTINES ───
async function loadRoutines() {
  try {
    const res = await fetch(`${API}/routines`);
    const data = await res.json();
    const routines = data.routines || [];
    ["morning", "afternoon", "evening", "night"].forEach(block => {
      const el = document.getElementById(`routine-${block}`);
      const items = routines.filter(r => r.time_block === block);
      if (el) {
        el.innerHTML = items.length ? items.map(r => `
          <div class="routine-item">
            <div><strong>${escapeHtml(r.title)}</strong>${r.time ? ` <span style="color:#b0b0b0;font-size:12px">${r.time}</span>` : ""}</div>
            ${r.description ? `<p style="font-size:12px;color:#888;margin-top:4px">${escapeHtml(r.description)}</p>` : ""}
            <button class="edit-btn" onclick="deleteRoutine(${r.id})" style="color:#e74c3c;position:absolute;top:8px;right:8px">🗑</button>
          </div>
        `).join("") : `<p style="color:#ccc;font-size:13px">No tasks yet</p>`;
      }
    });
  } catch (e) { showToast("❌ Could not load routines"); }
}

function showAddRoutineModal() {
  openModal(`
    <h2>📋 Add Routine Task</h2>
    <div class="modal-form">
      <div class="form-row"><label>Task *</label><input type="text" id="new-routine-title" placeholder="e.g. Take morning walk" /></div>
      <div class="form-row"><label>Time Block</label>
        <select id="new-routine-block" style="width:100%;padding:11px 14px;border:1.5px solid #e8e8e8;border-radius:8px;font-size:14px">
          <option value="morning">🌅 Morning</option><option value="afternoon">☀️ Afternoon</option>
          <option value="evening">🌇 Evening</option><option value="night">🌙 Night</option>
        </select></div>
      <div class="form-row"><label>Time (optional)</label><input type="time" id="new-routine-time" /></div>
      <div class="form-row"><label>Description (optional)</label><textarea id="new-routine-desc" rows="2" placeholder="Details..."></textarea></div>
      <button class="btn-primary filled" onclick="addRoutine()" style="margin-top:12px;width:100%">Save Task</button>
    </div>
  `);
}

async function addRoutine() {
  const title = document.getElementById("new-routine-title").value.trim();
  if (!title) { showToast("⚠️ Task title is required"); return; }
  const body = {
    title,
    time_block: document.getElementById("new-routine-block").value,
    time: document.getElementById("new-routine-time").value || null,
    description: document.getElementById("new-routine-desc").value.trim() || null
  };
  try {
    const res = await fetch(`${API}/routines`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (data.id) { showToast("✅ Task added!"); closeModal(); loadRoutines(); }
  } catch (e) { showToast("❌ Failed to add task"); }
}

async function deleteRoutine(id) {
  if (!confirm("Delete this task?")) return;
  try {
    await fetch(`${API}/routines/${id}`, { method: "DELETE" });
    showToast("🗑 Task deleted"); loadRoutines();
  } catch (e) { showToast("❌ Failed to delete"); }
}

// ─── MEDICATIONS ───
async function loadMedications() {
  const el = document.getElementById("meds-list");
  if (!el) return;
  try {
    const res = await fetch(`${API}/medications`);
    const data = await res.json();
    const meds = data.medications || [];
    if (!meds.length) {
      el.innerHTML = `<div style="text-align:center;padding:60px;color:#aaa"><div style="font-size:48px;margin-bottom:16px">💊</div><p style="font-size:18px;font-weight:600">No medications added</p><button class="btn-primary filled" style="margin-top:20px" onclick="showAddMedModal()">+ Add Medication</button></div>`;
      return;
    }
    el.innerHTML = meds.map(m => `
      <div class="med-card card" style="display:flex;align-items:center;gap:16px;margin-bottom:12px">
        <button onclick="toggleMedTaken(${m.id})" style="font-size:24px;background:none;border:none;cursor:pointer">${m.taken_today ? "✅" : "⬜"}</button>
        <div style="flex:1">
          <h4 style="font-size:16px;font-weight:700;${m.taken_today ? 'text-decoration:line-through;opacity:.5' : ''}">${escapeHtml(m.name)}</h4>
          <p style="font-size:13px;color:#888">${escapeHtml(m.dosage || "")} ${m.schedule ? "· " + escapeHtml(m.schedule) : ""}</p>
          ${m.notes ? `<p style="font-size:12px;color:#aaa;margin-top:4px">${escapeHtml(m.notes)}</p>` : ""}
        </div>
        <button class="edit-btn" onclick="deleteMed(${m.id})" style="color:#e74c3c">🗑</button>
      </div>
    `).join("");
  } catch (e) { el.innerHTML = `<p style="color:#aaa">Could not load medications.</p>`; }
}

function showAddMedModal() {
  openModal(`
    <h2>💊 Add Medication</h2>
    <div class="modal-form">
      <div class="form-row"><label>Name *</label><input type="text" id="new-med-name" placeholder="e.g. Donepezil" /></div>
      <div class="form-row"><label>Dosage</label><input type="text" id="new-med-dosage" placeholder="e.g. 10mg" /></div>
      <div class="form-row"><label>Schedule</label><input type="text" id="new-med-schedule" placeholder="e.g. Twice daily" /></div>
      <div class="form-row"><label>Notes</label><textarea id="new-med-notes" rows="2" placeholder="Any special instructions..."></textarea></div>
      <button class="btn-primary filled" onclick="addMed()" style="margin-top:12px;width:100%">Save Medication</button>
    </div>
  `);
}

async function addMed() {
  const name = document.getElementById("new-med-name").value.trim();
  if (!name) { showToast("⚠️ Name is required"); return; }
  const body = {
    name,
    dosage: document.getElementById("new-med-dosage").value.trim() || null,
    schedule: document.getElementById("new-med-schedule").value.trim() || null,
    notes: document.getElementById("new-med-notes").value.trim() || null
  };
  try {
    const res = await fetch(`${API}/medications`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (data.id) { showToast("✅ Medication added!"); closeModal(); loadMedications(); }
  } catch (e) { showToast("❌ Failed to add medication"); }
}

async function toggleMedTaken(id) {
  try {
    await fetch(`${API}/medications/${id}/taken`, { method: "PUT" });
    loadMedications();
  } catch (e) { showToast("❌ Failed to update"); }
}

async function deleteMed(id) {
  if (!confirm("Delete this medication?")) return;
  try {
    await fetch(`${API}/medications/${id}`, { method: "DELETE" });
    showToast("🗑 Medication deleted"); loadMedications();
  } catch (e) { showToast("❌ Failed to delete"); }
}

// ─── EMERGENCY CONTACTS ───
async function loadEmergencyContacts() {
  const el = document.getElementById("emergency-list");
  if (!el) return;
  try {
    const res = await fetch(`${API}/emergency-contacts`);
    const data = await res.json();
    const contacts = data.contacts || [];
    if (!contacts.length) {
      el.innerHTML = `<div style="text-align:center;padding:60px;color:#aaa"><div style="font-size:48px;margin-bottom:16px">🚨</div><p style="font-size:18px;font-weight:600">No emergency contacts</p><button class="btn-primary filled" style="margin-top:20px" onclick="showAddEmergencyModal()">+ Add Contact</button></div>`;
      return;
    }
    el.innerHTML = contacts.map(c => {
      const initials = c.name?.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";
      return `
        <div class="relationship-card" style="margin-bottom:12px">
          <div class="rel-header">
            <div class="rel-person">
              <div class="rel-avatar">${initials}</div>
              <div>
                <h3>${escapeHtml(c.name)}</h3>
                <p>${escapeHtml(c.relationship || "")}</p>
                ${c.phone ? `<p style="font-size:14px;margin-top:4px"><strong>📞 ${escapeHtml(c.phone)}</strong></p>` : ""}
              </div>
            </div>
            <div style="display:flex;gap:8px">
              ${c.phone ? `<a href="tel:${escapeAttr(c.phone)}" class="edit-btn" style="background:#e8f5e9;color:#2e7d32;text-decoration:none" title="Call">📞</a>` : ""}
              <button class="edit-btn" onclick="deleteEmergencyContact(${c.id})" style="color:#e74c3c">🗑</button>
            </div>
          </div>
        </div>`;
    }).join("");
  } catch (e) { el.innerHTML = `<p style="color:#aaa">Could not load contacts.</p>`; }
}

function showAddEmergencyModal() {
  openModal(`
    <h2>🚨 Add Emergency Contact</h2>
    <div class="modal-form">
      <div class="form-row"><label>Name *</label><input type="text" id="new-ec-name" placeholder="e.g. Dr. Sharma" /></div>
      <div class="form-row"><label>Relationship</label><input type="text" id="new-ec-rel" placeholder="e.g. Doctor, Caregiver" /></div>
      <div class="form-row"><label>Phone</label><input type="tel" id="new-ec-phone" placeholder="e.g. +91-9876543210" /></div>
      <button class="btn-primary filled" onclick="addEmergencyContact()" style="margin-top:12px;width:100%">Save Contact</button>
    </div>
  `);
}

async function addEmergencyContact() {
  const name = document.getElementById("new-ec-name").value.trim();
  if (!name) { showToast("⚠️ Name is required"); return; }
  const body = {
    name,
    relationship: document.getElementById("new-ec-rel").value.trim() || null,
    phone: document.getElementById("new-ec-phone").value.trim() || null
  };
  try {
    const res = await fetch(`${API}/emergency-contacts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (data.id) { showToast("✅ Contact added!"); closeModal(); loadEmergencyContacts(); }
  } catch (e) { showToast("❌ Failed to add contact"); }
}

async function deleteEmergencyContact(id) {
  if (!confirm("Remove this contact?")) return;
  try {
    await fetch(`${API}/emergency-contacts/${id}`, { method: "DELETE" });
    showToast("🗑 Contact removed"); loadEmergencyContacts();
  } catch (e) { showToast("❌ Failed to delete"); }
}
