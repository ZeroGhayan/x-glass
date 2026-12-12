# HTML Wallpaper Attempts — Status for Grok Bot

**Current version:** 1.5.0  
**Status:** HTML animated wallpapers do **not** work yet. Static images work.  
**Goal:** Make self-contained HTML files (with canvas/JS animations) render as a full-screen background behind x.com, bypassing the page's strict Content Security Policy (CSP).

## What the user wants
- Upload a `.html` file (self-contained, with `<canvas>` + inline JS) via the Options page.
- It should appear as a fixed full-screen background (`z-index: -1`, `pointer-events: none`) behind the X interface.
- Opacity controls and the rest of the extension must continue to work.
- Later: toggle between static image mode and animated mode (GIF / HTML / MP4).

## Attempts so far (all failed due to CSP)

### 1. Direct DOM injection + `new Function` / script re-execution (v1.1 → v1.4)
- Parsed the uploaded HTML with `DOMParser`.
- Injected styles + non-script nodes into a fixed div.
- Tried to re-execute `<script>` tags by creating new script elements or using `new Function(code)()`.
- **Result:** Blocked.
  - Page CSP: `script-src 'self' ... chrome-extension://<id>/` (no `unsafe-inline`, no `unsafe-eval`).
  - Extension CSP also blocks `unsafe-eval` in content scripts.
- Error examples:
  ```
  Executing inline script violates the following Content Security Policy directive 'script-src 'self' ...'
  EvalError: Evaluating a string as JavaScript violates ... 'unsafe-eval' is not an allowed source
  ```

### 2. Extension-origin iframe + `postMessage` + `document.write` (v1.2)
- Created `wallpaper-runner.html` as a `web_accessible_resource`.
- Content script created an iframe pointing to `chrome.runtime.getURL("wallpaper-runner.html")`.
- Sent the HTML via `postMessage`; runner did `document.write(html)`.
- **Result:** Blocked. The runner page itself has the extension's default CSP (`script-src 'self'`), so its own inline script and the written content were blocked.

### 3. External JS runner + blob URL navigation (v1.3)
- Moved runner logic to `wallpaper-runner.js` (external file).
- On message, created a `Blob` of the HTML and set `location.href = blobUrl`.
- **Result:** Still failed. Blob URLs created this way did not successfully execute the wallpaper scripts under the CSP constraints.

### 4. Sandboxed iframe (current — v1.5.0)
- Declared `sandbox.html` in the manifest under `"sandbox": { "pages": ["sandbox.html"] }`.
- Set a relaxed CSP for the sandbox:
  ```json
  "content_security_policy": {
    "sandbox": "sandbox allow-scripts ...; script-src 'self' 'unsafe-inline' 'unsafe-eval'; ..."
  }
  ```
- Content script creates an iframe with `src = chrome.runtime.getURL("sandbox.html")` and `postMessage`s the HTML.
- Sandbox page does `document.write(html)`.
- **Result:** Not yet confirmed working by the user. Previous console logs still showed CSP violations related to the runner. Needs fresh testing after a full extension reload.

## Relevant files
- `content.js` — `updateHtmlWallpaper()` creates the iframe and sends the HTML.
- `sandbox.html` — receives the message and does `document.write`.
- `manifest.json` — sandbox declaration + relaxed CSP + web_accessible_resources.
- `options.html` / `options.js` — file input for `.html`, stores content in `chrome.storage.local` as `bgHtml`.
- Storage keys:
  - `chrome.storage.local.bgHtml` — the raw HTML string.
  - `chrome.storage.local.bgImage` — static image (data URL or remote URL).
  - Setting one clears the other.

## Known constraints
- x.com has a very strict CSP that blocks inline scripts and `eval`/`new Function`.
- Content scripts run in an isolated world, but `new Function` is still blocked by the extension CSP.
- Scripts loaded from `chrome-extension://<extension-id>/` are allowed by the page CSP.
- Sandboxed extension pages can have a custom CSP that allows `unsafe-inline` and `unsafe-eval`.

## Suggested next steps for the bot
1. Verify whether the current sandbox approach (v1.5) actually works after a clean reload. Check the console for any remaining CSP errors mentioning `sandbox.html` or the wallpaper.
2. If the sandbox iframe loads but the canvas stays black, ensure the canvas size is set (dispatch a `resize` event or explicitly set canvas width/height after write).
3. Alternative robust approaches if sandbox still fails:
   - Inject a web-accessible script from the extension that runs in the page and creates its own canvas, then drive the animation from the content script via `postMessage` (the animation logic would need to be adapted or the HTML parsed for canvas setup).
   - Use `chrome.scripting.executeScript` from the service worker with `world: "MAIN"` and a carefully prepared function (still limited by CSP for arbitrary code).
   - For simple canvas wallpapers, extract the animation parameters and re-implement a generic renderer in the content script.
4. Once HTML works, implement the static ↔ animated toggle (see below).

## Next feature requested by the user
Add a switch (in both popup and options) to toggle between:
- **Static mode:** PNG, JPEG, WebP, etc. (current image behavior).
- **Animated mode:** GIF, HTML, MP4, etc.

Support for additional formats can be prepared now:
- GIF already works as a regular image if set as `bgImage`.
- MP4 would require injecting a `<video>` element (muted, loop, autoplay) instead of a CSS background-image.
- The toggle should decide which storage key is applied (`bgImage` vs `bgHtml` vs a future `bgVideo`).

---
*Documented so the Grok Bot can continue debugging the HTML wallpaper while the main development proceeds with the static/animated toggle.*
