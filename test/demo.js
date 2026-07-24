// Demo page logic. This is an extension page, so the <all_urls> content
// script doesn't run here — it renders its own copy of the toast, fed by the
// same background pipeline (storage.session + runtime messages).
let shownAt = 0;
let currentCode = "";
let hideTimer = null;

const toast = document.getElementById("toast");
const cellsEl = document.getElementById("toast-cells");
const fromEl = document.getElementById("toast-from");
const statusEl = document.getElementById("toast-status");
const boxes = Array.from(document.querySelectorAll("#boxes input"));
const single = document.getElementById("single");
const verify = document.getElementById("verify");

function showToast(entry) {
  if (!entry || entry.at === shownAt) return;
  shownAt = entry.at;
  currentCode = entry.code;
  fromEl.textContent = entry.senderName || entry.senderEmail || "your email";
  cellsEl.textContent = "";
  [...entry.code].forEach((ch, i) => {
    const cell = document.createElement("span");
    cell.className = "cell";
    cell.textContent = ch;
    cell.style.animationDelay = `${80 + i * 55}ms`;
    cellsEl.appendChild(cell);
  });
  statusEl.className = "status";
  statusEl.textContent = entry.copied ? "Already on your clipboard — or:" : "";
  toast.classList.add("on");
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => toast.classList.remove("on"), 60000);
}

document.getElementById("toast-fill").addEventListener("click", () => {
  boxes.forEach((box, i) => (box.value = currentCode[i] ?? ""));
  single.value = currentCode;
  statusEl.className = "status ok";
  statusEl.textContent = "Filled";
  hideTimer = setTimeout(() => toast.classList.remove("on"), 1500);
});

document.getElementById("toast-copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(currentCode);
  statusEl.className = "status ok";
  statusEl.textContent = "Copied";
});

verify.addEventListener("click", () => {
  verify.classList.add("ok");
  verify.textContent = "Verified ✓";
  setTimeout(() => {
    verify.classList.remove("ok");
    verify.textContent = "Verify";
    boxes.forEach((b) => (b.value = ""));
    single.value = "";
  }, 1800);
});

// Typing flow between the six boxes, so the form feels real on camera.
boxes.forEach((box, i) => {
  box.addEventListener("input", () => {
    if (box.value && i < boxes.length - 1) boxes[i + 1].focus();
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Backspace" && !box.value && i > 0) boxes[i - 1].focus();
  });
  // A pasted code spreads across the boxes instead of being truncated to
  // its first digit by maxlength=1.
  box.addEventListener("paste", (e) => {
    const digits = (e.clipboardData?.getData("text") || "").replace(/\D/g, "");
    if (digits.length < 2) return;
    e.preventDefault();
    boxes.forEach((b, j) => (b.value = digits[j] ?? ""));
    boxes[Math.min(digits.length, boxes.length) - 1].focus();
  });
});

document.getElementById("simulate").addEventListener("click", () => {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  chrome.runtime.sendMessage({
    type: "code-found",
    code,
    senderName: "Acme Inc.",
    senderEmail: "no-reply@acme.example",
    subject: "Your verification code",
    via: "demo",
    at: Date.now(),
  });
});

// Two feeds for the toast: direct tab message (if delivered here) and the
// storage write, whichever lands first — deduped by the entry timestamp.
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "show-code") showToast(msg);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && changes.latest?.newValue) {
    showToast({ ...changes.latest.newValue, copied: true });
  }
});
