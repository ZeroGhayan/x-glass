# HTML animated wallpapers

**Status (v1.7.0):** working. Verified in Chromium with the unpacked extension against a mock x.com page that
sends a strict CSP (`script-src 'self'`, no inline scripts, no eval).

## How it works

```
x.com page (strict CSP)
 └─ <iframe id="x-glass-html-bg" src="chrome-extension://…/sandbox.html">   fixed, z-index -1, pointer-events none
      └─ sandbox.html  (sandboxed extension page: opaque origin, no chrome.* APIs, own CSP from manifest.json)
           └─ <iframe sandbox="allow-scripts" srcdoc="…wallpaper HTML + tiny rAF shim…">
```

1. `content.js` adds the iframe pointing at `sandbox.html` (declared under `sandbox.pages` and listed in
   `web_accessible_resources`). Extension frames are not subject to the page's CSP, so X cannot block it.
2. `sandbox.js` runs inside it and posts `x-glass-ready` to its parent once loaded.
3. `content.js` answers with `x-glass-html` (the wallpaper HTML read from `chrome.storage.local.bgHtml`).
   It is re-sent only when the HTML changes.
4. `sandbox.js` puts the HTML into the inner `srcdoc` iframe, with a small `requestAnimationFrame` wrapper
   injected after `<head>`. The wrapper lets `content.js` freeze the animation on its current frame
   (`x-glass-ctl { paused }`) and cap the frame rate (`fps` 0/30/15).

Because the wallpaper lives in a sandboxed page, user-imported HTML with inline scripts **never runs in the X page**
and cannot see X's DOM, cookies or the extension's storage.

### Sandbox CSP (manifest.json)

`sandbox allow-scripts; default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline';
img-src data: blob:; media-src data: blob:; font-src data:; frame-src 'self' about: data:`

- Inline `<script>`/`<style>` and canvas work.
- No `eval`/`new Function` (dropped `unsafe-eval` from v1.5), no network, no remote scripts, no external images/fonts.
  This keeps MV3's "no remote code" rule and means a wallpaper cannot send data anywhere.

### Pausing / performance

- Frozen while the X tab is hidden (`visibilitychange`).
- Frozen while the OS asks for reduced motion (`prefers-reduced-motion: reduce`) — option, on by default.
- Optional FPS cap (30 / 15) in Options.
- The wrapper offsets the rAF timestamp by the paused time, so dt-based animations don't jump after resuming.

## Using it

Options → **Background mode: Animated** →
- pick one of the **built-in** wallpapers (`wallpapers/*.html`: hexagons, rain, vertical waves, squares), or
- **import** any self-contained `.html` (or `.gif`, `.mp4`/`.webm`).

Storage keys (`chrome.storage.local`): `bgImage` (static), `bgHtml` + `bgHtmlName` (`builtin:<id>` or file name),
`bgAnimImage` (GIF), `bgVideo`, `bgAnimKind` (`html` | `gif` | `video`: which animated source is active).
Sync keys: `bgMode`, `bgReduceMotion`, `bgFps`.
Each source has its own key, so switching Static ⇄ Animated no longer loses either wallpaper.

## What was wrong before (v1.1–v1.6)

1. **The HTML was never delivered.** `updateHtmlWallpaper` checked `iframe.contentDocument.readyState === "complete"`
   right after creating the iframe. A new iframe starts on `about:blank` (already "complete"), so the HTML was
   `postMessage`d to the blank placeholder, and the later `load` of `sandbox.html` never re-sent it. The sandbox stayed empty
   (black) even though the CSP setup of v1.5 was fine.
2. `sandbox.html` called `document.open()`, which erases the page's own `message` listener, so a second wallpaper
   could never be received. It now uses a nested `srcdoc` frame that is simply replaced.
3. Every settings change re-ran the apply code. It now re-sends only when the HTML changed.
4. In Animated mode a GIF was saved to `bgImage` but only painted in Static mode, so it never showed; uploading
   HTML/GIF also erased the static image. Sources are now stored separately.
5. `chrome.storage.local.set` failures (quota) were silent; Options now shows the error.
6. `wallpaper-runner.*` (attempts 2–3) were dead files and were removed; `web_accessible_resources` lists only `sandbox.html`.

## Limits

- Everything must be inside the file: external CSS/JS/images/fonts/`fetch` are blocked (use `data:` URLs).
- No `eval`/`new Function`/`setTimeout("string")`.
- Only `requestAnimationFrame` animations can be frozen/capped; pure `setInterval`/CSS animations keep running when paused
  (they still stop while the tab is hidden because Chrome throttles them).
- GIF/video wallpapers are stored in `chrome.storage.local` (≈10 MB quota); large files fail with an error message.
  Video is still a `<video>` element in the X page, so X's `media-src` CSP could block it (not verified on the real site).
- Mouse/keyboard don't reach the wallpaper (click-through by design).
