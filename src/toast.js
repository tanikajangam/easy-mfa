// Runs on every page except Gmail. Renders the code toast in a shadow root
// (page styles can't touch it) and fills OTP inputs on click.
(() => {
  if (window.top !== window) return;

  const HIDE_AFTER_MS = 60 * 1000;
  const CODE_ACTIVE_MS = 2 * 60 * 1000;
  let host = null;
  let shadow = null;
  let hideTimer = null;
  let activeCode = null;
  let activeUntil = 0;

  try {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg?.type === "show-code") show(msg);
    });
  } catch {
    return; // extension reloaded under us
  }

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .toast {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 2147483647;
      background: linear-gradient(180deg, #1A2233 0%, #0B0F19 100%);
      color: #E8ECF4;
      border: 1px solid rgba(255, 201, 77, 0.28);
      border-radius: 16px;
      padding: 14px 16px 12px;
      width: 296px;
      box-shadow: 0 12px 40px rgba(4, 8, 16, 0.55), 0 2px 8px rgba(4, 8, 16, 0.4);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.4;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 180ms ease-out, transform 180ms ease-out;
    }
    .toast.on { opacity: 1; transform: translateY(0); }
    .head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
    .dot { width: 7px; height: 7px; border-radius: 50%; background: #FFC94D; flex: none;
           box-shadow: 0 0 8px rgba(255, 201, 77, 0.8); }
    .from { color: #8A94A6; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .from b { color: #E8ECF4; font-weight: 600; }
    .close { margin-left: auto; background: none; border: none; color: #8A94A6;
             font-size: 16px; line-height: 1; cursor: pointer; padding: 2px 4px; flex: none; }
    .close:hover, .close:focus-visible { color: #E8ECF4; }
    .cells { display: flex; gap: 5px; justify-content: center; margin-bottom: 12px; }
    .cell {
      min-width: 30px; height: 40px; padding: 0 4px;
      display: flex; align-items: center; justify-content: center;
      background: rgba(255, 201, 77, 0.07);
      border: 1px solid rgba(255, 201, 77, 0.35);
      border-radius: 8px;
      font-family: ui-monospace, "SF Mono", Menlo, monospace;
      font-size: 20px; font-weight: 600; color: #FFC94D;
      opacity: 0; animation: pop 200ms ease-out forwards;
    }
    @keyframes pop {
      from { opacity: 0; transform: scale(0.85); }
      to { opacity: 1; transform: scale(1); }
    }
    .row { display: flex; gap: 8px; align-items: center; }
    .btn {
      flex: 1; border: none; border-radius: 9px; padding: 8px 0;
      font: 600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      cursor: pointer; transition: filter 120ms ease;
    }
    .btn:hover, .btn:focus-visible { filter: brightness(1.12); }
    .btn:focus-visible { outline: 2px solid #FFC94D; outline-offset: 1px; }
    .fill { background: #FFC94D; color: #101623; }
    .copy { background: rgba(232, 236, 244, 0.1); color: #E8ECF4;
            border: 1px solid rgba(232, 236, 244, 0.18); }
    .status { text-align: center; color: #8A94A6; font-size: 11px; margin-top: 8px; min-height: 14px; }
    .status.ok { color: #4ADE80; }
    @media (prefers-reduced-motion: reduce) {
      .toast { transition: none; }
      .cell { animation: none; opacity: 1; }
    }
  `;

  function ensureHost() {
    if (host && host.isConnected) return;
    host = document.createElement("div");
    host.setAttribute("data-easymfa", "");
    shadow = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = CSS;
    shadow.appendChild(style);
    (document.body || document.documentElement).appendChild(host);
  }

  function hide() {
    clearTimeout(hideTimer);
    const toast = shadow?.querySelector(".toast");
    if (!toast) return;
    toast.classList.remove("on");
    setTimeout(() => toast.remove(), 200);
  }

  function show({ code, senderName, senderEmail, copied }) {
    activeCode = code;
    activeUntil = Date.now() + CODE_ACTIVE_MS;
    ensureHost();
    shadow.querySelector(".toast")?.remove();
    clearTimeout(hideTimer);

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");

    const head = document.createElement("div");
    head.className = "head";
    const dot = document.createElement("span");
    dot.className = "dot";
    const from = document.createElement("span");
    from.className = "from";
    from.append("Code from ");
    const who = document.createElement("b");
    who.textContent = senderName || senderEmail || "your email";
    from.appendChild(who);
    const close = document.createElement("button");
    close.className = "close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Dismiss");
    close.addEventListener("click", hide);
    head.append(dot, from, close);

    const cells = document.createElement("div");
    cells.className = "cells";
    for (let i = 0; i < code.length; i++) {
      const cell = document.createElement("span");
      cell.className = "cell";
      cell.textContent = code[i];
      cell.style.animationDelay = `${80 + i * 55}ms`;
      cells.appendChild(cell);
    }

    const row = document.createElement("div");
    row.className = "row";
    const fillBtn = document.createElement("button");
    fillBtn.className = "btn fill";
    fillBtn.textContent = "Fill";
    const copyBtn = document.createElement("button");
    copyBtn.className = "btn copy";
    copyBtn.textContent = "Copy";
    row.append(fillBtn, copyBtn);

    const status = document.createElement("div");
    status.className = "status";
    if (copied) status.textContent = "Already on your clipboard — or:";

    fillBtn.addEventListener("click", () => {
      const result = fill(code);
      status.classList.add("ok");
      if (result) {
        status.textContent = "Filled";
        hideTimer = setTimeout(hide, 1200);
      } else {
        navigator.clipboard?.writeText(code).catch(() => {});
        status.classList.remove("ok");
        status.textContent = "No code field found — copied, press ⌘V";
      }
    });
    copyBtn.addEventListener("click", () => {
      navigator.clipboard?.writeText(code).then(
        () => {
          status.classList.add("ok");
          status.textContent = "Copied";
        },
        () => {
          status.textContent = "Copy blocked on this page";
        }
      );
    });

    toast.append(head, cells, row, status);
    shadow.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("on"));
    hideTimer = setTimeout(hide, HIDE_AFTER_MS);
  }

  function visible(el) {
    return (
      el.offsetParent !== null &&
      !el.disabled &&
      !el.readOnly &&
      el.getClientRects().length > 0
    );
  }

  function setValue(el, value) {
    const proto = Object.getPrototypeOf(el);
    const setter =
      Object.getOwnPropertyDescriptor(proto, "value")?.set ||
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function findTarget() {
    // 1. Split single-character boxes (4–8 of them).
    const singles = Array.from(
      document.querySelectorAll('input[maxlength="1"]')
    ).filter(visible);
    if (singles.length >= 4 && singles.length <= 8)
      return { kind: "split", els: singles };

    // 2. Explicitly marked OTP input.
    const explicit = Array.from(
      document.querySelectorAll('input[autocomplete="one-time-code"]')
    ).filter(visible);
    if (explicit.length) return { kind: "single", el: explicit[0] };

    // 3. Whatever the user has focused.
    const active = document.activeElement;
    if (
      active?.tagName === "INPUT" &&
      ["text", "tel", "number", "password", ""].includes(active.type || "") &&
      visible(active)
    )
      return { kind: "single", el: active };

    // 4. An input whose name/id/labeling smells like a code field.
    const smells = /code|otp|token|verif|2fa|mfa|passcode|pin/i;
    const candidate = Array.from(document.querySelectorAll("input"))
      .filter(visible)
      .find((el) =>
        smells.test(
          [
            el.name,
            el.id,
            el.getAttribute("placeholder"),
            el.getAttribute("aria-label"),
            el.getAttribute("autocomplete"),
          ].join(" ")
        )
      );
    if (candidate) return { kind: "single", el: candidate };
    return null;
  }

  function fill(code) {
    const target = findTarget();
    if (!target) return false;
    if (target.kind === "split") {
      target.els.forEach((el, i) => setValue(el, code[i] ?? ""));
      const lastIndex = Math.min(code.length, target.els.length) - 1;
      target.els[lastIndex]?.focus();
    } else {
      target.el.focus();
      setValue(target.el, code);
    }
    return true;
  }

  // Pasting a code into split single-digit boxes normally truncates it to the
  // first digit (maxlength=1). While one of our codes is active, intercept
  // that exact paste and spread the digits across the boxes instead. Gated on
  // the pasted text matching the active code, so ordinary pastes are never
  // touched.
  document.addEventListener(
    "paste",
    (e) => {
      if (!activeCode || Date.now() > activeUntil) return;
      const target = e.target;
      if (!(target instanceof HTMLInputElement) || target.maxLength !== 1)
        return;
      const digits = (e.clipboardData?.getData("text") || "").replace(
        /\D/g,
        ""
      );
      if (digits !== activeCode) return;
      const singles = Array.from(
        document.querySelectorAll('input[maxlength="1"]')
      ).filter(visible);
      if (singles.length < 4 || singles.length > 8 || !singles.includes(target))
        return;
      e.preventDefault();
      e.stopPropagation();
      singles.forEach((el, i) => setValue(el, digits[i] ?? ""));
      singles[Math.min(digits.length, singles.length) - 1]?.focus();
    },
    true
  );
})();
