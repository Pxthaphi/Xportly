// Popup — trigger settings modal on active tab then close
chrome.runtime.sendMessage({ type: "openSettingsModal" }, () => {
  setTimeout(() => window.close(), 200);
});
