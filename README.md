# EasyMFA

**Email verification codes, right where you type.** EasyMFA watches your open
Gmail tab and, the moment a verification code arrives, copies it to your
clipboard and offers it on whatever site you're looking at — one click to
fill. No more alt-tabbing to Gmail, memorizing six digits, and tabbing back.

Your phone already does this for SMS codes. EasyMFA does it for email codes,
on desktop, in any Chromium browser.

## Install (from source)

1. Clone or download this folder.
2. Open `chrome://extensions`, turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick this folder.
4. A demo page opens. Keep a **Gmail tab open** (pin it), then email yourself
   `Your verification code is 482910` from your phone or a second account.
5. Within a few seconds: system-wide clipboard has the code, and a toast
   appears on the page you're viewing with a **Fill** button.

## How it works

```
Gmail tab (content script)          Service worker              Any other tab
─────────────────────────           ──────────────              ─────────────
watches the inbox DOM      ──────►  dedupes, stores      ────►  toast with the
+ polls Gmail's own atom            for 2 min, copies           code — click
feed (same-origin, cookie           via offscreen doc,          Fill / Copy
auth — no OAuth, no API             sets badge
key, no server)
```

- **Detection** is a scored regex over subject + snippet: trigger words
  ("verification", "one-time", "OTP", …), promo/transactional rejection
  ("20% off", "order #", "tracking number"), and proximity scoring for 4–8
  digit runs. No AI in the hot path; end-to-end latency is a few seconds.
- **Fill** understands single inputs, `autocomplete="one-time-code"` fields,
  and split single-digit boxes (each digit dispatched with React-safe events).
- **Paste rescue:** split boxes normally truncate a pasted code to its first
  digit (`maxlength=1`). While a detected code is active, pasting it into a
  split box spreads the digits across the boxes instead. Only pastes that
  exactly match the active code are intercepted.

## Privacy & security model

- **No server. No account access. No OAuth.** EasyMFA never asks for Gmail
  API permission — it reads the Gmail tab *you already have open*, in your
  browser, and nothing leaves your machine.
- **Codes are never auto-filled without a click.** If a phishing page could
  silently receive your real code, that would defeat the point of MFA. The
  toast names the sender; *you* decide to fill. (Auto-copy to clipboard is on
  by default and can be turned off in the popup.)
- **Codes expire.** The stored code lives in `storage.session` (cleared when
  the browser closes) and is wiped after 2 minutes either way.
- **Email content is never rendered as HTML.** Sender names and subjects are
  inserted with `textContent` only.

## Limitations (v0.1)

- A **Gmail tab must be open** somewhere. Pin it and forget it.
- Gmail only (Outlook/Proton on the roadmap). Numeric codes only — magic-link
  emails aren't surfaced yet.
- Top-level frames only; OTP forms inside iframes won't be found by Fill.
- If Chrome has deeply throttled a long-hidden Gmail tab, worst-case detection
  can take up to a minute; typically it's 2–5 seconds.

## Development

```sh
node test/extract.test.js   # extractor test suite
python3 tools/make_icons.py # regenerate icons
```

The demo page (`test/demo.html`, opened on install or from the popup) has a
**Simulate an incoming code** button that exercises the full
background→clipboard→toast pipeline without sending a real email.

## Roadmap

- Magic-link emails (surface a "Open sign-in link" button)
- Outlook / Proton web support
- Iframe-hosted OTP forms
- Firefox port
- Optional background mode via Gmail API OAuth (removes the open-tab
  requirement — behind Google's restricted-scope verification)
