// Runs on mail.google.com. Two detection paths, both local:
//  1. MutationObserver over the visible thread list — instant, works while the
//     tab is hidden because Gmail's own server push updates the DOM.
//  2. Gmail's authenticated Atom feed (same-origin fetch, cookie auth) — covers
//     mail that lands in a category tab whose rows aren't in the DOM.
// Both mark everything present at startup as seen, then only react to mail
// that arrives afterwards and is at most 3 minutes old.
(() => {
  if (window.top !== window) return;

  const FRESH_MS = 3 * 60 * 1000;
  const acct = (location.pathname.match(/\/mail\/u\/(\d+)/) || [, "0"])[1];
  const FEED_URL = `${location.origin}/mail/u/${acct}/feed/atom`;

  const seenRows = new Set();
  let rowsBaselined = false;
  const seenFeed = new Set();
  let feedBaselined = false;
  let feedFailures = 0;

  function report(code, senderName, senderEmail, subject, via) {
    try {
      chrome.runtime
        .sendMessage({
          type: "code-found",
          code,
          senderName,
          senderEmail,
          subject,
          via,
          at: Date.now(),
        })
        .catch(() => {});
    } catch {
      // Extension was reloaded; this stale content script can't talk anymore.
    }
  }

  function trimSet(set, max) {
    if (set.size <= max) return;
    const keep = Array.from(set).slice(-Math.floor(max / 2));
    set.clear();
    for (const v of keep) set.add(v);
  }

  function rowTimestamp(row) {
    const el = row.querySelector("td.xW span[title], span.xW span[title]");
    if (!el) return null;
    const parsed = Date.parse(el.getAttribute("title"));
    return Number.isNaN(parsed) ? null : parsed;
  }

  function scanRows() {
    const rows = Array.from(document.querySelectorAll("tr.zA")).slice(0, 30);
    rows.forEach((row, index) => {
      const senderSpan = row.querySelector(".yW span[email]");
      const senderEmail = senderSpan?.getAttribute("email") || "";
      const senderName =
        senderSpan?.getAttribute("name") ||
        senderSpan?.textContent?.trim() ||
        row.querySelector(".yW")?.textContent?.trim() ||
        senderEmail;
      const subject = row.querySelector("span.bog")?.textContent?.trim() || "";
      const snippet =
        row
          .querySelector("span.y2")
          ?.textContent?.replace(/^\s*[-–—]\s*/, "")
          .trim() || "";
      const timeText = row.querySelector("td.xW")?.textContent?.trim() || "";

      const fingerprint = [senderEmail, subject, snippet, timeText].join("|");
      if (seenRows.has(fingerprint)) return;
      seenRows.add(fingerprint);
      if (!rowsBaselined) return;

      // Only unread, recent arrivals count. If the row's timestamp can't be
      // parsed (non-English locale), fall back to "near the top of the list".
      if (!row.classList.contains("zE")) return;
      const ts = rowTimestamp(row);
      if (ts !== null && Date.now() - ts > FRESH_MS) return;
      if (ts === null && index > 5) return;

      const code = EZMFA.extract(`${subject} — ${snippet}`);
      if (code) report(code, senderName, senderEmail, subject, "dom");
    });
    rowsBaselined = true;
    trimSet(seenRows, 600);
  }

  async function pollFeed() {
    let delay = document.hidden ? 15000 : 2500;
    try {
      const res = await fetch(FEED_URL, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`feed ${res.status}`);
      feedFailures = 0;
      const xml = new DOMParser().parseFromString(
        await res.text(),
        "text/xml"
      );
      for (const entry of xml.querySelectorAll("entry")) {
        const id = entry.querySelector("id")?.textContent || "";
        if (!id || seenFeed.has(id)) continue;
        seenFeed.add(id);
        if (!feedBaselined) continue;

        const issued = Date.parse(
          entry.querySelector("issued, published, modified")?.textContent || ""
        );
        if (!Number.isNaN(issued) && Date.now() - issued > FRESH_MS) continue;

        const subject = entry.querySelector("title")?.textContent || "";
        const snippet = entry.querySelector("summary")?.textContent || "";
        const senderName =
          entry.querySelector("author > name")?.textContent || "";
        const senderEmail =
          entry.querySelector("author > email")?.textContent || "";

        const code = EZMFA.extract(`${subject} — ${snippet}`);
        if (code) report(code, senderName, senderEmail, subject, "feed");
      }
      feedBaselined = true;
      trimSet(seenFeed, 600);
    } catch {
      feedFailures += 1;
      if (feedFailures >= 3) delay = 60000;
    }
    setTimeout(pollFeed, delay);
  }

  let scanQueued = false;
  const observer = new MutationObserver(() => {
    if (scanQueued) return;
    scanQueued = true;
    setTimeout(() => {
      scanQueued = false;
      scanRows();
    }, 250);
  });
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true,
  });

  scanRows();
  pollFeed();
})();
