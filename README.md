# Get Off the Internet 👻

A tiny ghost that stops you from doom scrolling Instagram.

After a long streak of Reels or feed posts, a small ghost pops up, flies to a
fake tab at the top of the page, clicks its ✕, and the real Instagram tab closes.

## What it does

- Counts consecutive Reels (default: 12) and feed posts (default: about 22)
- Ignores DMs, profiles, stories and reading single posts
- Resets the count if you leave the feed or pause for 60 seconds, so normal
  browsing isn't interrupted
- Has an on/off switch in the popup and a counter of how many times the ghost
  has closed Instagram

## Install

It isn't on the Chrome Web Store yet, so you load it manually:

1. Download this repo and unzip it
2. Open `chrome://extensions` in Chrome
3. Turn on Developer mode (top right)
4. Click Load unpacked and select the unzipped folder
5. Pin the ghost from the puzzle-piece menu, then refresh Instagram

## Change the limits

At the top of `content.js`:

- `REEL_LIMIT`: how many Reels in a row
- `FEED_LIMIT`: how many feed posts in a row
- `IDLE_RESET_MS`: how long a pause (in milliseconds) restarts the count

## How it works

- `content.js` runs on Instagram. It counts Reels by watching the URL and feed
  posts with an `IntersectionObserver`, and it draws the ghost.
- `background.js` closes the tab when `content.js` asks it to.
- `popup.html` and `popup.js` are the on/off switch and stats, saved with
  `chrome.storage`.

## Heads up

- Instagram changes its page structure often. This extension depends on the
  URL pattern for Reels and on posts being `<article>` elements, so it may
  break someday.
- It only runs on instagram.com, collects no data, and makes no network
  requests. The only permission it asks for is `storage`.
- Not affiliated with Instagram or Meta.

## Ideas for later

- YouTube Shorts and other platforms
- Different characters

- This is a personal project I built to learn JavaScript and Chrome extensions.
The idea, the design (the ghost, the 12 reel / 22 post limits, the pause rule)
and all the testing are mine. The code itself was written with AI help, using
Claude and ChatGPT. I describe what I want and what I'm seeing (often with
screenshots), they write and explain the code, and I test it on Instagram and
go back when something breaks.
