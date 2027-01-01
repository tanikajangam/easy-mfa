// Shared verification-code extractor. Loaded before gmail-watcher.js in the
// Gmail content script, and require()-able from Node for tests.
//
// Strategy: only consider text that mentions a verification-ish trigger word,
// reject promo/transactional contexts, then score every 4–8 digit run by its
// distance to the nearest trigger and by how OTP-shaped it is.
var EZMFA = (() => {
  const TRIGGER =
    /\b(verification|verificat|verify|confirm(?:ation)?(?: code)?|one[\s-]?time|otp|2fa|mfa|passcode|pass code|(?<!(?:area|dress|postal|zip|country|dial|promo|coupon|referral|invite|discount|qr|source)\s)code\b|pin is)\b/gi;

  const PROMO =
    /\d+\s?%|\b(percent off|discount|coupon|promo(?:\s?code)?|sale|deal ends|save \$|free shipping|order (?:no\.?|number|#)|invoice|tracking (?:no\.?|number|code)|shipment)\b/i;

  // Footer words. Many real code emails carry them, so they only count as promo
  // when the text has no labelled code ("your code is 482910", "code: 482910").
  const FOOTER = /\b(receipt|unsubscribe)\b/i;
  const LABELLED =
    /(?<!(?:area|dress|postal|zip|country|dial|promo|coupon|referral|invite|discount|qr|source|tracking)\s)\b(?:code|passcode|pin|otp)\s*(?:is\b|:)\s*\d/i;

  // "confirm", "confirmation" and "verify" alone also open bookings, orders and
  // "verify your email" mail. Without one of the other triggers (they all name a
  // code in some way) a number near them is not taken.
  const WEAK = /^(?:confirm|confirmation|verify)$/i;

  const STRONG =
    /\b(verification|one[\s-]?time|otp|2fa|mfa|security code|passcode|sign[\s-]?in code|login code)\b/i;

  // Things that, right before a number, mean it is not a code.
  const BAD_BEFORE =
    /(?:order|invoice|ticket|case|ref(?:erence)?|item|model|zip|ext|flight|seat|room|suite|apt|acct|account ending|card ending|last|usd|confirmation (?:no\.?|number)|booking (?:no\.?|number)|meeting id|total|\$|#|£|€)\s*[:#.\-]?\s*$/i;

  const LEN_BONUS = { 4: 8, 5: 15, 6: 40, 7: 18, 8: 22 };

  function extract(text) {
    if (!text) return null;
    const t = String(text).replace(/\s+/g, " ");

    const triggerIdx = [];
    TRIGGER.lastIndex = 0;
    let tm;
    let named = false; // some trigger other than a bare confirm / verify
    while ((tm = TRIGGER.exec(t))) {
      triggerIdx.push(tm.index);
      if (!WEAK.test(tm[0])) named = true;
    }
    if (!triggerIdx.length || !named) return null;

    // Promo-looking mail only passes with strong verification language.
    if (PROMO.test(t) && !STRONG.test(t)) return null;
    if (FOOTER.test(t) && !STRONG.test(t) && !LABELLED.test(t)) return null;

    const re = /(?<![\d.,])(\d{3}[ -]\d{3}|\d{4,8})(?![\d.]\d)(?!\d)/g;
    let m;
    let best = null;
    while ((m = re.exec(t))) {
      const code = m[1].replace(/[ -]/g, "");
      if (code.length < 4 || code.length > 8) continue;

      const before = t.slice(Math.max(0, m.index - 28), m.index);
      if (BAD_BEFORE.test(before)) continue;

      const looksLikeYear = /^(19|20)\d{2}$/.test(code);
      const codeLabelBefore = /\bcode\b[^a-z0-9]{0,10}$/i.test(before);
      // A year-shaped number is a code only when the text says so: "code is 2015",
      // "PIN: 1987", or the number opens the text and "is your ... code" follows.
      const introduced = /\b(?:code|passcode|pin|otp)\s*(?:is|:)\s*$/i.test(before);
      const leads =
        m.index <= 2 &&
        /^\s+is\s+(?:your\s+)?(?:[\w.-]+\s+){0,3}(?:code|passcode|pin|otp)\b/i.test(
          t.slice(m.index + m[1].length, m.index + m[1].length + 60)
        );
      if (looksLikeYear && !codeLabelBefore && !introduced && !leads) continue;

      let score = 0;
      let dist = Infinity;
      for (const i of triggerIdx) dist = Math.min(dist, Math.abs(i - m.index));
      score -= Math.min(dist, 400) / 4;
      score += LEN_BONUS[code.length] || 0;
      if (codeLabelBefore) score += 60;
      if (/\b(is|:)\s*$/i.test(before)) score += 25;

      if (!best || score > best.score) best = { code, score };
    }

    if (!best || best.score < -40) return null;
    return best.code;
  }

  return { extract };
})();

if (typeof module !== "undefined" && module.exports) module.exports = EZMFA;
