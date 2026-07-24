# EasyMFA — launch week playbook

Goal: maximum installs of a free tool in 7 days. The product's demo *is* the
marketing — everything below funnels people to a 20-second clip of a code
appearing out of thin air.

## Day 0 (today): unblock the two slow queues

1. **Submit to the Chrome Web Store immediately.** Review of a new dev
   account + an `<all_urls>` extension commonly takes 2–7 days — it is the
   critical path for non-technical users, so it goes first. $5 one-time dev
   fee. Listing copy and permission justifications are below.
2. **Push the repo to GitHub** (public, MIT license). Until the store listing
   is live, "Load unpacked from GitHub" is the install path for the dev crowd
   — which is exactly who you're marketing to first anyway.
3. **Record the demo video** using `test/demo.html` (that page was designed
   as the film set):
   - 9:16 vertical for TikTok/Reels/Shorts, 16:9 for YouTube/X.
   - Script (~20s): split screen. Left: the old way — code arrives, alt-tab
     to Gmail, squint, whisper "4-8-2-9-1-0", tab back, type it, get one
     digit wrong. Right: the new way — code arrives, toast pops, click Fill,
     done. End card: "EasyMFA. Free. 100% local. Link in bio."
   - Film the real thing: email yourself from your phone on camera. The
     authenticity reads.

## Day 1–2: developer beachhead

- **Show HN** (best Tue–Thu, ~8–10am ET). Devs can install from source today,
  and HN is where "no OAuth, no server, read the code" wins. Draft below.
- **r/chrome_extensions, r/webdev** — same angle, link the repo.
- First **build-in-public post** on X: this is project 1 of your 30-day
  OpenClaw series; say so. The series is a story people follow; each project
  markets the next.

## Day 3–4: productivity audience

- **r/productivity, r/gmail, r/macapps** (macapps allows web tools that
  serve Mac users; lead with the Gmail-in-browser gap that Apple Mail users
  don't have).
- TikTok/Reels/Shorts push of the vertical clip. Caption angle: "Your phone
  autofills texted codes. Why doesn't your laptop do it for email? Now it
  does."

## Day 5: Product Hunt

- Launch once the store listing is approved (a PH audience won't
  load-unpacked). Tagline: **"Email verification codes, right where you
  type."** First comment: the honest story — what it does, what it doesn't
  (no server, no account access), and the 30-days-of-projects context.

## Day 6–7: harvest and compound

- Reply to every comment everywhere; ship the most-requested small fix and
  announce it in-thread ("you asked, it's live") — the update bump re-ranks
  you on PH and reddit.
- Retro post on X: installs, what worked, what flopped. That post is also
  the trailer for project #2.

## Evergreen

- Landing page can wait; the store listing + GitHub README carry the week.
  If traction appears, a one-pager targeting "gmail verification code
  autofill" (weak SEO competition) is the next asset.

---

## Chrome Web Store listing copy

**Name:** EasyMFA — email codes, right where you type

**Summary (132 chars max):**
Verification codes from your Gmail, auto-copied and one click to fill on any
site. No account access. 100% local.

**Description:**
Your phone autofills verification codes that arrive by text. But when the
code goes to your email, you're stuck: open Gmail, find the mail, memorize
six digits, switch back, type them before they expire.

EasyMFA fixes that. Keep a Gmail tab open, and when a verification code
arrives, EasyMFA:

• Copies it to your clipboard instantly
• Shows a small toast on whatever site you're on — with the code and the
  sender's name
• Fills the code field with one click — including split six-box inputs

Privacy is the whole design:
• No server, no analytics — nothing ever leaves your browser
• No Gmail/OAuth account access — it reads the Gmail tab you already have
  open, locally
• Codes are held for 2 minutes, then wiped
• Never auto-fills without your click, so a phishing page can't silently
  steal a code
• Open source

Requires a mail.google.com tab to be open (pin it). Gmail only for now;
Outlook support is planned.

**Category:** Productivity → Workflow & Planning
**Permission justifications (the review form asks for each):**
- *Host permission mail.google.com* — read newly arrived message sender/
  subject/snippet in the user's own open Gmail session to detect verification
  codes, entirely locally.
- *Content script on all sites* — display the code toast and fill the OTP
  input on whatever site the user is signing in to; runs no logic until a
  code arrives.
- *clipboardWrite + offscreen* — copy the detected code to the clipboard.
- *storage* — user settings and the current code (2-minute session storage).
- *notifications* — fallback alert when the active page can't show the toast.
- *alarms* — expire the stored code.
- **Single purpose statement:** detect verification codes arriving in the
  user's open Gmail tab and offer them for one-click entry on the active site.

---

## Show HN draft

**Title:** Show HN: EasyMFA – email verification codes, auto-copied, no
Gmail OAuth

**Body:**
Your phone suggests SMS codes right in the keyboard, but email codes make you
alt-tab to Gmail, memorize six digits, and tab back. Apple fixed this in
Safari if you use Apple Mail — but not for the (large) population using Gmail
in a browser.

EasyMFA is a Chrome extension that watches the Gmail tab you already have
open. When a verification code arrives it's on your clipboard within a couple
of seconds, with a toast on your current tab to fill it in one click.

Design decisions I'd love feedback on:

1. No OAuth / Gmail API. Google's restricted-scope verification (CASA) caps
   unverified apps at 100 users, so instead the extension reads the open
   Gmail tab locally — DOM observer plus Gmail's ancient-but-alive
   authenticated atom feed for mail that lands in a category tab. Nothing
   leaves the browser; there is no server.
2. It never auto-fills without a click. Auto-fill would let a phishing page
   silently receive a code triggered by an attacker. Copy-to-clipboard is the
   default; fill is always a deliberate click on a toast that names the
   sender.
3. Detection is a scored regex (trigger words, promo rejection, proximity),
   not an LLM — the whole point is latency.

Limitations: Gmail tab must stay open, numeric codes only, no iframes yet.
Roadmap in the README. MIT licensed.

This is project 1 of 30 days of shipping small tools — feedback on the idea's
ceiling is as welcome as bug reports.

---

## Product Hunt

- **Name:** EasyMFA
- **Tagline:** Email verification codes, right where you type
- **First comment:** what/why (2 sentences), the privacy design (no server,
  no account access, click-to-fill only), the honest limitation (Gmail tab
  open), the ask (try it on your next login, tell me where detection missed).

## X thread skeleton (launch day)

1. Video. "Your phone autofills texted codes. Your laptop just watches you
   suffer with emailed ones. I built the missing piece — free, open source."
2. The friction math: ~15–30s and a context switch per emailed code, several
   times a week, forever.
3. How it works diagram + "nothing leaves your browser."
4. The security choice (why it never auto-fills) — quote-tweet bait for
   security folks.
5. Project 1/30 of building in public with OpenClaw. Follow for the rest.
