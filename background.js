chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.action === "CLOSE_INSTAGRAM_TAB") {
    // sender.tab.id = the exact tab that sent the message
    chrome.tabs.remove(sender.tab.id);
  }
});