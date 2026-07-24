// Offscreen document exists solely to write to the clipboard without user
// gesture (service workers have no DOM; execCommand needs one).
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.target !== "offscreen" || msg.type !== "offscreen-copy") return;
  const buf = document.getElementById("buf");
  buf.value = msg.text;
  buf.select();
  document.execCommand("copy");
});
