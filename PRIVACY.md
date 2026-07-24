# EasyMFA Privacy Policy

*Effective July 24, 2026*

EasyMFA is built so that there is nothing to trust us with.

- **No data leaves your device.** EasyMFA has no server, no analytics, no
  telemetry, and makes no network requests other than your browser's own
  authenticated request to Gmail's message feed (`mail.google.com`), which
  goes directly from your browser to Google exactly as if you refreshed your
  inbox.
- **No account access.** EasyMFA does not use the Gmail API and never asks
  for OAuth permission to your Google account. It only reads the Gmail tab
  you already have open in your browser.
- **What it reads:** sender, subject, and preview snippet of newly arrived
  mail in your open Gmail tab — solely to detect verification codes.
- **What it stores:** your on/off settings (Chrome sync storage) and the most
  recent detected code, kept in session storage for at most 2 minutes, never
  written to disk beyond that, and cleared when the browser closes.
- **Clipboard:** if auto-copy is enabled (default), the detected code — and
  only the code — is written to your clipboard. Nothing is ever read from
  your clipboard.
- **No sale or sharing of data.** There is no data to sell or share.

The complete source code is available for inspection in this repository.

Questions: open an issue on the repository.
