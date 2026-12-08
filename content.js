console.log("Your tiny internet bodyguard is watching!");

// ---- tweak these ----
const REEL_LIMIT = 12;        // reels in a row before the ghost comes
const FEED_LIMIT = 22;        // feed posts in a row before the ghost comes
const IDLE_RESET_MS = 60000;  // pause this long (ms) and the counters restart
const GHOST_SIZE = 56;        // ghost width in px
// --------------------

// on/off switch, controlled by the popup
let enabled = true;
chrome.storage.local.get({ enabled: true }, (data) => {
  enabled = data.enabled;
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.enabled) {
    enabled = changes.enabled.newValue;
  }
});

// =====================================================
//  REELS (counted by watching the URL change)
// =====================================================
let reelCount = 0;
let lastReelId = null;
let lastReelTime = 0;

function getReelId() {
  const match = location.pathname.match(/^\/reels?\/([^\/]+)/);
  return match ? match[1] : null;
}

function checkReels() {
  const reelId = getReelId();

  if (reelId === null) {
    if (reelCount > 0) {
      console.log("Left reels, counter reset.");
    }
    reelCount = 0;
    lastReelId = null;
    return;
  }

  if (reelId !== lastReelId) {
    lastReelId = reelId;

    // if you paused for a long time, start counting from scratch
    const now = Date.now();
    if (reelCount > 0 && now - lastReelTime > IDLE_RESET_MS) {
      console.log("Paused for a while, reel counter reset.");
      reelCount = 0;
    }
    lastReelTime = now;

    reelCount++;
    console.log("Reel count:", reelCount, "| id:", reelId);

    if (reelCount >= REEL_LIMIT) {
      console.log("TIME TO GET OFF THE INTERNET 🚨 (reels)");
      showCharacter();
      reelCount = 0;
    }
  }
}

// =====================================================
//  FEED POSTS (counted by watching which post is in the middle of the screen)
// =====================================================
let feedCount = 0;
let lastFeedTime = 0;
const seenPostIds = new Set();        // post IDs already counted in this streak
const observedArticles = new WeakSet(); // articles we've already started watching

// finds the post's ID from the link inside it, e.g. /p/DgSdCGngZMq/ -> DgSdCGngZMq
function getPostId(article) {
  const link = article.querySelector('a[href*="/p/"], a[href*="/reel/"]');
  if (!link) return null;
  const match = link.getAttribute("href").match(/\/(?:p|reel)\/([^\/?]+)/);
  return match ? match[1] : null;
}

function countFeedPost(article) {
  if (!enabled) return;
  if (location.pathname !== "/") return;

  const id = getPostId(article);
  if (id === null) {
    console.log("Article without a post link, skipped.");
    return;
  }
  if (seenPostIds.has(id)) return; // already counted this post

  // if you paused for a long time, start counting from scratch
  const now = Date.now();
  if (feedCount > 0 && now - lastFeedTime > IDLE_RESET_MS) {
    console.log("Paused for a while, feed counter reset.");
    feedCount = 0;
    seenPostIds.clear();
  }
  lastFeedTime = now;

  seenPostIds.add(id);
  feedCount++;
  console.log("Feed count:", feedCount, "| id:", id);

  if (feedCount >= FEED_LIMIT) {
    console.log("TIME TO GET OFF THE INTERNET 🚨 (feed)");
    showCharacter();
    feedCount = 0;
    seenPostIds.clear();
  }
}

// watches a thin strip across the middle of the screen.
// when a post crosses that strip, it counts as "being looked at".
const feedObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        countFeedPost(entry.target);
      }
    }
  },
  { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
);

function checkFeed() {
  // only the home feed counts (not DMs, profiles, etc.)
  if (location.pathname !== "/") {
    if (feedCount > 0) {
      console.log("Left home feed, counter reset.");
    }
    feedCount = 0;
    seenPostIds.clear();
    return;
  }

  // start watching any new posts that have loaded
  document.querySelectorAll("article").forEach((article) => {
    if (!observedArticles.has(article)) {
      observedArticles.add(article);
      feedObserver.observe(article);
    }
  });
}

// =====================================================
//  THE GHOST
// =====================================================
function showCharacter() {
  if (document.getElementById("ggoti-character")) return;

  // 1. animations: bob, poke, ripple, chip dropping in, chip popping out
  const style = document.createElement("style");
  style.textContent = `
    @keyframes ggoti-bob {
      0%, 100% { transform: translateY(0) rotate(-3deg); }
      50%      { transform: translateY(-5px) rotate(3deg); }
    }
    @keyframes ggoti-poke {
      0%   { transform: scale(1, 1); }
      40%  { transform: scale(1.25, 0.75); }
      100% { transform: scale(1, 1); }
    }
    @keyframes ggoti-ripple {
      0%   { transform: scale(0.2); opacity: 1; }
      100% { transform: scale(1.4); opacity: 0; }
    }
    @keyframes ggoti-drop {
      0%   { transform: translateY(-70px); opacity: 0; }
      100% { transform: translateY(0); opacity: 1; }
    }
    @keyframes ggoti-pop {
      0%   { transform: scale(1); opacity: 1; }
      100% { transform: scale(0); opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  // 2. random starting spot for the ghost (not too close to the top)
  const startX = Math.random() * (window.innerWidth - GHOST_SIZE);
  const startY = window.innerHeight * 0.3 +
                 Math.random() * (window.innerHeight * 0.6 - GHOST_SIZE);

  // 3. ghost: OUTER div = position, INNER div = wobble/squish
  const ghost = document.createElement("div");
  ghost.id = "ggoti-character";
  ghost.style.cssText = `
    position: fixed;
    left: ${startX}px;
    top: ${startY}px;
    width: ${GHOST_SIZE}px;
    z-index: 999999;
    pointer-events: none;
    opacity: 0;
    transition: left 1.2s ease-in-out, top 1.2s ease-in-out, opacity 0.3s;
  `;

  const inner = document.createElement("div");
  inner.style.cssText = `
    animation: ggoti-bob 0.8s ease-in-out infinite;
    filter: drop-shadow(0 3px 5px rgba(0,0,0,0.35));
  `;
  inner.innerHTML = `
    <svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg">
      <path d="M10 62 C10 30 28 10 50 10 C72 10 90 30 90 62 V92
               a13.33 13.33 0 0 1 -26.67 0
               a13.33 13.33 0 0 1 -26.67 0
               a13.33 13.33 0 0 1 -26.66 0 Z"
            fill="white" stroke="#e6e0ff" stroke-width="3"/>
      <circle cx="8" cy="76" r="7" fill="white" stroke="#e6e0ff" stroke-width="2"/>
      <circle cx="92" cy="76" r="7" fill="white" stroke="#e6e0ff" stroke-width="2"/>
      <circle cx="36" cy="56" r="7" fill="#222"/>
      <circle cx="64" cy="56" r="7" fill="#222"/>
      <circle cx="38.5" cy="53" r="2.5" fill="white"/>
      <circle cx="66.5" cy="53" r="2.5" fill="white"/>
      <ellipse cx="22" cy="70" rx="6" ry="4" fill="#ff8fb1" opacity="0.6"/>
      <ellipse cx="78" cy="70" rx="6" ry="4" fill="#ff8fb1" opacity="0.6"/>
      <path d="M44 68 q6 6 12 0" stroke="#222" stroke-width="2.5"
            fill="none" stroke-linecap="round"/>
    </svg>
  `;
  ghost.appendChild(inner);
  document.body.appendChild(ghost);

  // these get filled in later during the timeline
  let chip = null;
  let xBtn = null;

  // ---------------- TIMELINE ----------------

  // t=50ms: ghost fades in
  setTimeout(() => { ghost.style.opacity = "1"; }, 50);

  // t=300ms: the fake tab drops in at the top of the page
  setTimeout(() => {
    chip = document.createElement("div");
    chip.style.cssText = `
      position: fixed;
      top: 14px;
      left: ${window.innerWidth / 2 - 80}px;
      width: 160px;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 10px 8px 12px;
      background: white;
      color: #222;
      border-radius: 12px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.35);
      font: 600 13px sans-serif;
      z-index: 999998;
      pointer-events: none;
      animation: ggoti-drop 0.5s ease-out forwards;
    `;
    chip.innerHTML = `<span>📷 Instagram</span>`;

    xBtn = document.createElement("span");
    xBtn.textContent = "✕";
    xBtn.style.cssText = `
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #eee;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      transition: background 0.15s, color 0.15s;
    `;
    chip.appendChild(xBtn);
    document.body.appendChild(chip);
  }, 300);

  // t=1100ms: ghost flies to the fake X (we measure where it is)
  setTimeout(() => {
    const r = xBtn.getBoundingClientRect();
    ghost.style.left = (r.left + r.width / 2 - GHOST_SIZE / 2) + "px";
    ghost.style.top = (r.bottom - 6) + "px"; // head touches the X from below
  }, 1100);

  // t=2400ms: arrived. squish + ripple + X lights up
  setTimeout(() => {
    inner.style.animation = "ggoti-poke 0.3s ease-out";
    xBtn.style.background = "#ff5c8a";
    xBtn.style.color = "white";

    const r = xBtn.getBoundingClientRect();
    const ripple = document.createElement("div");
    ripple.id = "ggoti-ripple";
    ripple.style.cssText = `
      position: fixed;
      left: ${r.left + r.width / 2 - 18}px;
      top: ${r.top + r.height / 2 - 18}px;
      width: 36px;
      height: 36px;
      border: 3px solid #ff5c8a;
      border-radius: 50%;
      z-index: 999999;
      pointer-events: none;
      animation: ggoti-ripple 0.5s ease-out forwards;
    `;
    document.body.appendChild(ripple);
  }, 2400);

  // t=2800ms: the fake tab pops away
  setTimeout(() => {
    chip.style.animation = "ggoti-pop 0.25s ease-in forwards";
  }, 2800);

  // t=3100ms: clean up and close the real tab
  setTimeout(() => {
    ghost.remove();
    if (chip) chip.remove();
    const ripple = document.getElementById("ggoti-ripple");
    if (ripple) ripple.remove();
    style.remove();
    // add 1 to the "times closed" stat, then close the tab
    chrome.storage.local.get({ closedCount: 0 }, (data) => {
      chrome.storage.local.set({ closedCount: data.closedCount + 1 }, () => {
        chrome.runtime.sendMessage({ action: "CLOSE_INSTAGRAM_TAB" });
      });
        });
  }, 3100);
}

// =====================================================
//  MAIN LOOP: check everything twice a second
// =====================================================
setInterval(() => {
  if (!enabled) return;
  checkReels();
  checkFeed();
}, 500);