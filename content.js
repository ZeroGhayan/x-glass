// X Glassmorphism — individual element controls (all start at 0)
// + HTML animated wallpaper support via sandboxed iframe
// + Static / Animated mode toggle + basic video support

const DEFAULTS = {
  enabled: true,
  bgMode: "static",
  bgImage: "",
  bgHtml: "",
  bgVideo: "",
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

function updateHtmlWallpaper(html) {
  let iframe = document.getElementById("x-glass-html-bg");
  if (html && html.trim()) {
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.id = "x-glass-html-bg";
      iframe.src = chrome.runtime.getURL("sandbox.html");
      iframe.style.cssText = [
        "position: fixed !important",
        "inset: 0 !important",
        "z-index: -1 !important",
        "border: none !important",
        "pointer-events: none !important",
        "width: 100% !important",
        "height: 100% !important",
        "background: #000 !important"
      ].join("; ");
      (document.body || document.documentElement).appendChild(iframe);
    }

    const send = () => {
      try {
        iframe.contentWindow.postMessage({ type: "x-glass-html", html }, "*");
      } catch (e) {}
    };

    if (iframe.contentDocument && iframe.contentDocument.readyState === "complete") {
      send();
    } else {
      iframe.onload = send;
    }
  } else if (iframe) {
    iframe.remove();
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

  const mode = s.bgMode || "static";
  const useHtml = mode === "animated" && s.bgHtml && s.bgHtml.trim();
  const useVideo = mode === "animated" && s.bgVideo && s.bgVideo.trim();
  const useImage = mode === "static" && s.bgImage;

  updateHtmlWallpaper(useHtml ? s.bgHtml : "");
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

  const bgImageRule = (useHtml || useVideo) ? "none" : (useImage ? `url("${s.bgImage}")` : "none");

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
  chrome.storage.local.get(["bgImage", "bgHtml", "bgVideo"], (local) => {
    chrome.storage.sync.get(DEFAULTS, (items) => {
      const bg = local.bgImage || items.bgImage || "";
      const html = local.bgHtml || "";
      const video = local.bgVideo || "";
      applySettings({ ...items, bgImage: bg, bgHtml: html, bgVideo: video });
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
