// Run with: node test/extract.test.js
const assert = require("node:assert");
const EZMFA = require("../src/extract.js");

const cases = [
  // [input, expected]
  ["Your verification code is 482910", "482910"],
  ["Your examplesite.com verification code is: 12345", "12345"],
  ["G-482910 is your Google verification code", "482910"],
  ["Use verification code 123 456 to sign in", "123456"],
  ["Microsoft account security code: 7305882", "7305882"],
  ["Your Uber code is 1484", "1484"],
  ["483920 is your Instagram code", "483920"],
  ["Your one-time passcode is 55-33-99 no wait 774411", "774411"],
  ["Enter the code 9021 to verify your device", "9021"],
  ["Verification code — 30259 (expires in 10 minutes)", "30259"],
  ["Sign-in code: 2024", "2024"], // year-shaped but labeled as a code
  // Rejections
  ["Save 20% with code 482910 this weekend only", null],
  ["Your order #482910 has shipped", null],
  ["Flight 4829 departs at 6:45, confirmation X8B2", null],
  ["Party at 8pm on 07/24, bring a friend", null],
  ["Your invoice 883220 is ready to view", null],
  ["Meeting confirmed for 2026 planning offsite", null],
  ["Track your shipment: tracking number 88392011", null],
  ["", null],
  ["No digits here, just a verification reminder", null],
  // "confirm" or "verify" with no code word: the number nearby is not a code
  ["Your reservation is confirmed — Confirmation number 58291034. We look forward to seeing you.", null],
  ["Booking confirmation: 2291034 — Thanks for booking with us", null],
  ["Please verify your email address — Click the button below. Acme Inc, 1600 Amphitheatre Parkway", null],
  ["Confirm your appointment — See you Tuesday at 1430 Main Street", null],
  ["Your Amazon order confirmation — Arriving Thursday. Order total 4599", null],
  ["Zoom meeting confirmation — Meeting ID 8842 1193 220", null],
  // Year-shaped codes that a code word introduces
  ["Your Uber code is 2015", "2015"],
  ["Your verification code is 2024", "2024"],
  ["Your verification code is 1987. It expires in 10 minutes.", "1987"],
  ["2019 is your Instagram code", "2019"],
  // A footer does not veto a labelled code
  ["Your code is 482910 — Your receipt from Acme is attached. Unsubscribe", "482910"],
  // Guards around the new rules
  ["Your confirmation code is 448291", "448291"],
  ["Our code of conduct was updated in 2024", null],
  ["Your access code expires in 2025", null],
  ["Your receipt: total 4821. Use code SPRING. Unsubscribe", null],
];

let failures = 0;
for (const [input, expected] of cases) {
  const got = EZMFA.extract(input);
  if (got !== expected) {
    failures += 1;
    console.error(
      `FAIL: extract(${JSON.stringify(input)}) → ${JSON.stringify(
        got
      )}, expected ${JSON.stringify(expected)}`
    );
  }
}

if (failures) {
  console.error(`\n${failures}/${cases.length} cases failed`);
  process.exit(1);
}
console.log(`All ${cases.length} extractor cases passed`);
