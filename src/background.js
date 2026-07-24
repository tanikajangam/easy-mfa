// Service worker: receives detected codes from the Gmail watcher, dedupes,
// auto-copies via the offscreen document, and hands the code to whichever
// surface can show it (toast in the active tab, or a system notification).
const EXPIRY_MS = 2 * 60 * 1000;
const DEFAULT_SETTINGS = { autoCopy: true, notifications: true };

let lastKey = "";
let lastAt = 0;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "code-found") {
    handleCode(msg);
  } else if (msg?.type === "get-latest") {
    getLatest().then(sendResponse);
    return true;
  }
});

async function getSettings() {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...stored };
}

async function getLatest() {
  const { latest } = await chrome.storage.session.get("latest");
  if (!latest || Date.now() - latest.at > EXPIRY_MS) return null;
  return latest;
}

async function handleCode(msg) {
  const key = `${msg.code}|${msg.senderEmail}`;
  const now = Date.now();
  if (key === lastKey && now - lastAt < EXPIRY_MS) return; // dom+feed dedupe
  lastKey = key;
  lastAt = now;

  const entry = {
    code: String(msg.code),
    senderName: msg.senderName || "",
    senderEmail: msg.senderEmail || "",
    subject: msg.subject || "",
    at: now,
  };
  await chrome.storage.session.set({ latest: entry });

  const settings = await getSettings();
  if (settings.autoCopy) copyViaOffscreen(entry.code);

  chrome.action.setBadgeBackgroundColor({ color: "#FFC94D" });
  chrome.action.setBadgeTextColor?.({ color: "#101623" });
  chrome.action.setBadgeText({ text: "1" });
  chrome.alarms.create("easymfa-expire", { when: now + EXPIRY_MS });

  let delivered = false;
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });
    if (tab?.id != null) {
      await chrome.tabs.sendMessage(tab.id, {
        type: "show-code",
        ...entry,
        copied: settings.autoCopy,
      });
      delivered = true;
    }
  } catch {
    // No toast listener in that tab (Gmail itself, chrome:// pages, PDFs…).
  }

  if (!delivered && settings.notifications) {
    chrome.notifications.create(`easymfa-${now}`, {
      type: "basic",
      iconUrl: "/icons/icon128.png",
      title: `Code from ${entry.senderName || entry.senderEmail || "email"}`,
      message: settings.autoCopy
        ? `${entry.code} — copied to your clipboard`
        : entry.code,
      priority: 2,
    });
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== "easymfa-expire") return;
  const { latest } = await chrome.storage.session.get("latest");
  if (latest && Date.now() - latest.at >= EXPIRY_MS) {
    await chrome.storage.session.remove("latest");
    chrome.action.setBadgeText({ text: "" });
  }
});

async function copyViaOffscreen(text) {
  try {
    const hasDoc = await chrome.offscreen.hasDocument();
    if (!hasDoc) {
      await chrome.offscreen.createDocument({
        url: "src/offscreen.html",
        reasons: ["CLIPBOARD"],
        justification:
          "Copy a just-arrived verification code to the clipboard so the user can paste it immediately.",
      });
    }
    await chrome.runtime.sendMessage({
      type: "offscreen-copy",
      target: "offscreen",
      text,
    });
  } catch (e) {
    console.warn("EasyMFA: clipboard copy failed", e);
  }
}

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") {
    chrome.tabs.create({ url: chrome.runtime.getURL("test/demo.html") });
  }
});
