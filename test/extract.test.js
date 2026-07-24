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
