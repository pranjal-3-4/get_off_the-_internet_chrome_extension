const toggle = document.getElementById("toggle");
const statusText = document.getElementById("status");
const countEl = document.getElementById("count");

// updates how the popup looks for on/off
function render(enabled) {
  toggle.checked = enabled;
  document.body.classList.toggle("off", !enabled);
  statusText.textContent = enabled ? "On guard ♡" : "Napping 💤";
}

// when the popup opens: load the saved settings
chrome.storage.local.get({ enabled: true, closedCount: 0 }, (data) => {
  render(data.enabled);
  countEl.textContent = data.closedCount + (data.closedCount === 1 ? " time" : " times");
});

// when the switch is flipped: save it
toggle.addEventListener("change", () => {
  chrome.storage.local.set({ enabled: toggle.checked });
  render(toggle.checked);
});