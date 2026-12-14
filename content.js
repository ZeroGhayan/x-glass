// X Glassmorphism — individual element controls (all start at 0)
// + HTML animated wallpaper support via a sandboxed extension page (sandbox.html)
// + Static / Animated mode toggle + basic video support

const DEFAULTS = {
  enabled: true,
  bgMode: "static",
  bgImage: "",
  bgHtml: "",
  bgVideo: "",
  bgAnimImage: "",
  bgAnimKind: "",
  bgReduceMotion: true,
  bgFps: 0,
  blurAmount: 8,
  textColor: "#ffffff",
  textOpacity: 1,
  overlayColor: "#000000",
  timelineOpacity: 0,
  toolbarMainOpacity: 0,
  toolbarReplyOpacity: 0,
  toolbarPostOpacity: 0,
  composerAreaOpacity: 0,
  toolbarContainerOpacity: 0,
  navOpacity: 0,
  tabsOpacity: 0,
  composerOpacity: 0,
  composerToolbarOpacity: 0,
  searchOpacity: 0,
  searchOuterOpacity: 0,
  searchFormOpacity: 0,
  searchInnerOpacity: 0,
  searchKemksiOpacity: 0,
  premiumOpacity: 0,
  trendsOpacity: 0,
  whoToFollowOpacity: 0,
  primaryColumnOpacity: 0,
  sidebarColumnOpacity: 0
};

function hexToRgba(hex, opacity) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

// ---- HTML wallpaper -------------------------------------------------------
// The wallpaper HTML never runs in the X page (X's CSP forbids inline scripts, and
// we would not want untrusted scripts next to X anyway). It is rendered by
// sandbox.html, a sandboxed extension page embedded as a fixed, click-through
// iframe behind the UI. We talk to it only with postMessage:
//   1. the sandbox page announces "x-glass-ready" once it has loaded,
//   2. we answer with the HTML (re-sent only when the HTML actually changes),
//   3. we send "x-glass-ctl" to pause (hidden tab / reduced motion) or cap FPS.
let htmlFrame = null;
let htmlFrameReady = false;
let htmlSent = "";
let htmlWanted = "";
const htmlCtl = { reduceMotion: true, fps: 0 };

function sendHtmlCtl() {
  if (!htmlFrame || !htmlFrameReady) return;
  const reduced = htmlCtl.reduceMotion && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  htmlFrame.contentWindow.postMessage(
    { type: "x-glass-ctl", paused: document.hidden || reduced, fps: htmlCtl.fps },
    "*"
  );
}

function flushHtml() {
  if (!htmlFrame || !htmlFrameReady || !htmlWanted || htmlWanted === htmlSent) return;
  htmlFrame.contentWindow.postMessage({ type: "x-glass-html", html: htmlWanted }, "*");
  htmlSent = htmlWanted;
  sendHtmlCtl();
}

window.addEventListener("message", (event) => {
  if (!htmlFrame || event.source !== htmlFrame.contentWindow) return;
  if (!event.data || event.data.type !== "x-glass-ready") return;
  htmlFrameReady = true;
  htmlSent = ""; // a (re)loaded sandbox page has nothing yet
  flushHtml();
  sendHtmlCtl();
});

document.addEventListener("visibilitychange", sendHtmlCtl);
window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", sendHtmlCtl);

function removeHtmlFrame() {
  if (htmlFrame) htmlFrame.remove();
  htmlFrame = null;
  htmlFrameReady = false;
  htmlSent = "";
}

function updateHtmlWallpaper(html, opts) {
  htmlWanted = html && html.trim() ? html : "";
  if (opts) {
    htmlCtl.reduceMotion = opts.reduceMotion !== false;
    htmlCtl.fps = Number(opts.fps) || 0;
  }
  if (!htmlWanted) {
    removeHtmlFrame();
    return;
  }
  if (htmlFrame && !htmlFrame.isConnected) removeHtmlFrame(); // X's React tree dropped it
  if (!htmlFrame) {
    htmlFrame = document.createElement("iframe");
    htmlFrame.id = "x-glass-html-bg";
    htmlFrame.src = chrome.runtime.getURL("sandbox.html");
    htmlFrame.setAttribute("aria-hidden", "true");
    htmlFrame.tabIndex = -1;
    htmlFrame.style.cssText = [
      "position: fixed !important",
      "inset: 0 !important",
      "z-index: -1 !important",
      "border: none !important",
      "pointer-events: none !important",
      "width: 100% !important",
      "height: 100% !important",
      "background: #000 !important"
    ].join("; ");
    (document.body || document.documentElement).appendChild(htmlFrame);
  } else {
    flushHtml();
    sendHtmlCtl();
  }
}

function updateVideoWallpaper(videoSrc) {
  let video = document.getElementById("x-glass-video-bg");
  if (videoSrc && videoSrc.trim()) {
    if (!video) {
      video = document.createElement("video");
      video.id = "x-glass-video-bg";
      video.muted = true;
      video.loop = true;
      video.autoplay = true;
      video.playsInline = true;
      video.style.cssText = [
        "position: fixed !important",
        "inset: 0 !important",
        "z-index: -1 !important",
        "pointer-events: none !important",
        "width: 100% !important",
        "height: 100% !important",
        "object-fit: cover !important",
        "background: #000 !important"
      ].join("; ");
      (document.body || document.documentElement).appendChild(video);
    }
    video.src = videoSrc;
    video.play().catch(() => {});
  } else if (video) {
    video.remove();
  }
}

function applySettings(settings) {
  const s = { ...DEFAULTS, ...settings };

  const styleId = "x-glass-dynamic";
  let style = document.getElementById(styleId);
  if (!style) {
    style = document.createElement("style");
    style.id = styleId;
    (document.head || document.documentElement).appendChild(style);
  }

  if (s.enabled === false) {
    style.textContent = `
      body::before { display: none !important; content: none !important; }
      body, #react-root, main { background-color: unset !important; }
    `;
    updateHtmlWallpaper("");
    updateVideoWallpaper("");
    return;
  }

  // Each source keeps its own storage key, so switching modes never loses a
  // wallpaper. bgAnimKind says which animated source is the active one.
  const mode = s.bgMode || "static";
  const hasHtml = !!(s.bgHtml && s.bgHtml.trim());
  const hasVideo = !!(s.bgVideo && s.bgVideo.trim());
  const hasGif = !!s.bgAnimImage;
  const kind = s.bgAnimKind || (hasHtml ? "html" : hasVideo ? "video" : hasGif ? "gif" : "");
  const animated = mode === "animated";
  const useHtml = animated && kind === "html" && hasHtml;
  const useVideo = animated && kind === "video" && hasVideo;
  const useGif = animated && kind === "gif" && hasGif;
  // Animated mode with nothing animated configured falls back to the static image.
  const useImage = !!s.bgImage && !(useHtml || useVideo || useGif);
  const imageSrc = useGif ? s.bgAnimImage : s.bgImage;

  updateHtmlWallpaper(useHtml ? s.bgHtml : "", { reduceMotion: s.bgReduceMotion, fps: s.bgFps });
  updateVideoWallpaper(useVideo ? s.bgVideo : "");

  const textRgba = hexToRgba(s.textColor, s.textOpacity);
  const timelineRgba = hexToRgba(s.overlayColor, s.timelineOpacity);
  const toolbarMainRgba = hexToRgba(s.overlayColor, s.toolbarMainOpacity);
  const toolbarReplyRgba = hexToRgba(s.overlayColor, s.toolbarReplyOpacity);
  const toolbarPostRgba = hexToRgba(s.overlayColor, s.toolbarPostOpacity);
  const composerAreaRgba = hexToRgba(s.overlayColor, s.composerAreaOpacity);
  const toolbarContainerRgba = hexToRgba(s.overlayColor, s.toolbarContainerOpacity);
  const navRgba = hexToRgba(s.overlayColor, s.navOpacity);
  const tabsRgba = hexToRgba(s.overlayColor, s.tabsOpacity);
  const searchRgba = hexToRgba(s.overlayColor, s.searchOpacity);
  const searchOuterRgba = hexToRgba(s.overlayColor, s.searchOuterOpacity);
  const searchFormRgba = hexToRgba(s.overlayColor, s.searchFormOpacity);
  const searchInnerRgba = hexToRgba(s.overlayColor, s.searchInnerOpacity);
  const searchKemksiRgba = hexToRgba(s.overlayColor, s.searchKemksiOpacity);
  const premiumRgba = hexToRgba(s.overlayColor, s.premiumOpacity);
  const trendsRgba = hexToRgba(s.overlayColor, s.trendsOpacity);
  const whoRgba = hexToRgba(s.overlayColor, s.whoToFollowOpacity);
  const primaryRgba = hexToRgba(s.overlayColor, s.primaryColumnOpacity);
  const sidebarRgba = hexToRgba(s.overlayColor, s.sidebarColumnOpacity);

  const bgImageRule = (useGif || useImage) ? `url("${imageSrc}")` : "none";

  style.textContent = `
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      background-image: ${bgImageRule};
    }

    body, article, [data-testid="tweet"], [data-testid="tweetText"],
    [data-testid="User-Name"], span, div, p, a {
      color: ${textRgba} !important;
    }

    article,
    [data-testid="tweet"] {
      background-color: ${timelineRgba} !important;
    }

    div.r-kemksi.r-184en5c:has(> div > [role="progressbar"]) {
      background-color: ${composerAreaRgba} !important;
    }

    div.r-jumn1c.r-kemksi:has([data-testid="toolBar"]) {
      background-color: ${toolbarContainerRgba} !important;
    }

    div[data-testid="toolBar"] nav[role="navigation"] {
      background-color: ${toolbarMainRgba} !important;
    }

    button[aria-label="Qualquer pessoa pode responder"] {
      background-color: ${toolbarReplyRgba} !important;
    }

    button[data-testid="tweetButtonInline"] {
      background-color: ${toolbarPostRgba} !important;
    }

    nav[aria-label="Principal"],
    nav[aria-label="Primary"] {
      background-color: ${navRgba} !important;
    }

    nav[aria-live="polite"][role="navigation"] div[role="tablist"] {
      background-color: transparent !important;
    }

    div.r-kemksi.r-1kqtdi0:has(aside[aria-label="Assine o Premium"]),
    aside[aria-label="Assine o Premium"] {
      background-color: ${premiumRgba} !important;
    }

    div.r-kemksi.r-1kqtdi0:has([aria-label="Timeline: Assuntos do momento"]),
    section:has([aria-label="Timeline: Assuntos do momento"]) {
      background-color: ${trendsRgba} !important;
    }

    div.r-kemksi.r-1kqtdi0:has(aside[aria-label="Quem seguir"]),
    aside[aria-label="Quem seguir"] {
      background-color: ${whoRgba} !important;
    }

    div:has(> div > div > form[aria-label="Buscar"]) {
      background-color: ${searchOuterRgba} !important;
    }
    form[aria-label="Buscar"] {
      background-color: ${searchFormRgba} !important;
    }
    form[aria-label="Buscar"] div.r-kemksi,
    div.r-kemksi:has([data-testid="SearchBox_Search_Input"]) {
      background-color: ${searchKemksiRgba} !important;
    }
    [data-testid="SearchBox_Search_Input_label"] {
      background-color: ${searchInnerRgba} !important;
    }

    [data-testid="primaryColumn"],
    [data-testid="sidebarColumn"] {
      background-color: transparent !important;
    }

    body, #react-root, main {
      background-color: transparent !important;
      background: transparent !important;
    }

    .public-DraftStyleDefault-block,
    .public-DraftEditor-content {
      /* intentionally empty */
    }
  `;
}

function loadAndApply() {
  chrome.storage.local.get(["bgImage", "bgHtml", "bgVideo", "bgAnimImage", "bgAnimKind"], (local) => {
    chrome.storage.sync.get(DEFAULTS, (items) => {
      const bg = local.bgImage || items.bgImage || "";
      const html = local.bgHtml || "";
      const video = local.bgVideo || "";
      applySettings({ ...items, bgImage: bg, bgHtml: html, bgVideo: video, bgAnimImage: local.bgAnimImage || "", bgAnimKind: local.bgAnimKind || "" });
    });
  });
}

function whenXReady(cb) {
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    obs.disconnect();
    clearTimeout(fallback);
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    idle(() => cb(), { timeout: 2000 });
  };
  const ready = () => document.querySelector('[data-testid="primaryColumn"]');
  const obs = new MutationObserver(() => { if (ready()) fire(); });
  const fallback = setTimeout(fire, 8000);
  if (ready()) return fire();
  obs.observe(document.documentElement, { childList: true, subtree: true });
}

whenXReady(loadAndApply);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" || area === "local") {
    loadAndApply();
  }
});
