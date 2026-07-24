const DEFAULT_SETTINGS = { autoCopy: true, notifications: true };

async function refreshGmailStatus() {
  const pip = document.getElementById("pip");
  const text = document.getElementById("status-text");
  const openBtn = document.getElementById("open-gmail");
  const tabs = await chrome.tabs.query({ url: "https://mail.google.com/*" });
  if (tabs.length) {
    pip.className = "pip ok";
    text.textContent = "Watching your Gmail tab";
    openBtn.hidden = true;
  } else {
    pip.className = "pip bad";
    text.textContent = "No Gmail tab open";
    openBtn.hidden = false;
  }
}

function renderCells(code) {
  const wrap = document.createElement("div");
  wrap.className = "cells";
  wrap.title = "Click to copy";
  for (const ch of code) {
    const cell = document.createElement("span");
    cell.className = "cell";
    cell.textContent = ch;
    wrap.appendChild(cell);
  }
  return wrap;
}

async function refreshLatest() {
  const area = document.getElementById("code-area");
  const label = document.getElementById("code-label");
  const hint = document.getElementById("code-hint");
  const latest = await chrome.runtime.sendMessage({ type: "get-latest" });
  area.textContent = "";
  hint.textContent = "";
  hint.className = "hint";
  if (!latest) {
    label.textContent = "Latest code";
    area.className = "empty";
    area.textContent = "Codes appear here for 2 minutes.";
    return;
  }
  label.textContent = "";
  label.append("Latest code — from ");
  const who = document.createElement("b");
  who.textContent = latest.senderName || latest.senderEmail || "email";
  label.appendChild(who);
  area.className = "";
  const cells = renderCells(latest.code);
  cells.addEventListener("click", async () => {
    await navigator.clipboard.writeText(latest.code);
    hint.className = "hint ok";
    hint.textContent = "Copied";
  });
  area.appendChild(cells);
  const age = Math.max(0, Math.round((Date.now() - latest.at) / 1000));
  hint.textContent = `Arrived ${age}s ago · click to copy`;
}

async function initToggles() {
  const stored = { ...DEFAULT_SETTINGS, ...(await chrome.storage.sync.get(DEFAULT_SETTINGS)) };
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    const box = document.getElementById(key);
    box.checked = stored[key];
    box.addEventListener("change", () =>
      chrome.storage.sync.set({ [key]: box.checked })
    );
  }
}

document.getElementById("open-gmail").addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ url: "https://mail.google.com/*" });
  if (tabs.length) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    await chrome.windows.update(tabs[0].windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url: "https://mail.google.com" });
  }
  window.close();
});

document.getElementById("open-demo").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: chrome.runtime.getURL("test/demo.html") });
});

document.getElementById("open-privacy").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({
    url: "https://github.com/tanikajangam/easy-mfa#privacy",
  });
});

refreshGmailStatus();
refreshLatest();
initToggles();
setInterval(refreshLatest, 5000);
