const DEFAULTS = {
  enabled: true,
  bgMode: "static",
  bgImage: "",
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
  searchOuterOpacity: 0,
  searchFormOpacity: 0,
  searchInnerOpacity: 0,
  searchKemksiOpacity: 0,
  premiumOpacity: 0,
  trendsOpacity: 0,
  whoToFollowOpacity: 0
};

const BUILTIN_WALLPAPERS = [
  { id: "hex-zygarde", name: "Hexagons — red (Zygarde)", file: "wallpapers/hex-zygarde.html" },
  { id: "rain", name: "Rain — blue", file: "wallpapers/rain.html" },
  { id: "waves", name: "Vertical waves — pink", file: "wallpapers/waves.html" },
  { id: "squares", name: "Squares — orange", file: "wallpapers/squares.html" }
];

const SLIDERS = [
  "timelineOpacity", "toolbarMainOpacity", "toolbarReplyOpacity", "toolbarPostOpacity",
  "composerAreaOpacity", "toolbarContainerOpacity", "navOpacity",
  "searchOuterOpacity", "searchFormOpacity", "searchInnerOpacity", "searchKemksiOpacity",
  "premiumOpacity", "trendsOpacity", "whoToFollowOpacity"
];

function updateModeUI(mode) {
  const staticSec = document.getElementById("staticSection");
  const animSec = document.getElementById("animatedSection");
  if (mode === "animated") {
    staticSec.style.display = "none";
    animSec.style.display = "block";
    document.getElementById("modeAnimated").checked = true;
  } else {
    staticSec.style.display = "block";
    animSec.style.display = "none";
    document.getElementById("modeStatic").checked = true;
  }
}

function updatePreview(src) {
  const img = document.getElementById("preview");
  if (src && !src.startsWith("data:text")) {
    img.src = src;
    img.style.display = "block";
  } else {
    img.style.display = "none";
    img.src = "";
  }
}

function updateHtmlStatus(local) {
  const el = document.getElementById("htmlStatus");
  const sel = document.getElementById("builtinSelect");
  const kind = local.bgAnimKind || (local.bgHtml ? "html" : local.bgVideo ? "video" : local.bgAnimImage ? "gif" : "");
  let text = "";
  if (kind === "html" && local.bgHtml) {
    const bi = BUILTIN_WALLPAPERS.find((w) => "builtin:" + w.id === local.bgHtmlName);
    text = "Active: " + (bi ? bi.name + " (built-in)" : local.bgHtmlName || "custom HTML") + " (" + Math.max(1, Math.round(local.bgHtml.length / 1024)) + " KB).";
  } else if (kind === "video" && local.bgVideo) {
    text = "Active: video wallpaper.";
  } else if (kind === "gif" && local.bgAnimImage) {
    text = "Active: GIF wallpaper.";
  }
  el.textContent = text;
  const builtin = kind === "html" && /^builtin:/.test(local.bgHtmlName || "") ? local.bgHtmlName.slice(8) : "";
  sel.value = builtin;
}

function setStatus(msg, bad) {
  const el = document.getElementById("status");
  el.style.color = bad ? "#f88" : "#8f8";
  el.textContent = msg;
}

// storage.local.set never throws on quota errors; it only sets runtime.lastError.
function setLocal(values, okMsg) {
  chrome.storage.local.set(values, () => {
    if (chrome.runtime.lastError) {
      setStatus("Could not save: " + chrome.runtime.lastError.message + " (file too large for browser storage?)", true);
      return;
    }
    setStatus(okMsg);
    chrome.storage.local.get(ANIM_KEYS, updateHtmlStatus);
  });
}

const ANIM_KEYS = ["bgHtml", "bgHtmlName", "bgVideo", "bgAnimImage", "bgAnimKind"];

function load() {
  const sel = document.getElementById("builtinSelect");
  if (sel.options.length <= 1) {
    BUILTIN_WALLPAPERS.forEach((w) => sel.add(new Option(w.name, w.id)));
  }
  chrome.storage.local.get(["bgImage", ...ANIM_KEYS], (local) => {
    chrome.storage.sync.get(DEFAULTS, (items) => {
      document.getElementById("enabled").checked = items.enabled !== false;
      const mode = items.bgMode || "static";
      updateModeUI(mode);

      const bg = local.bgImage || items.bgImage || "";
      document.getElementById("bgImage").value = bg.startsWith("data:") ? "" : bg;
      document.getElementById("overlayColor").value = items.overlayColor;
      updatePreview(bg);
      updateHtmlStatus(local);
      document.getElementById("reduceMotion").checked = items.bgReduceMotion !== false;
      document.getElementById("fpsLimit").value = String(items.bgFps || 0);

      SLIDERS.forEach(id => {
        const el = document.getElementById(id);
        const valId = id === "whoToFollowOpacity" ? "whoVal" : id.replace("Opacity", "Val");
        if (el) {
          el.value = items[id] ?? 0;
          const span = document.getElementById(valId);
          if (span) span.textContent = Number(items[id] ?? 0).toFixed(2);
        }
      });
    });
  });
}

function save() {
  const mode = document.querySelector('input[name="bgMode"]:checked')?.value || "static";
  const settings = {
    enabled: document.getElementById("enabled").checked,
    bgMode: mode,
    textColor: document.getElementById("textColor").value,
    textOpacity: Number(document.getElementById("textOpacity").value),
    overlayColor: document.getElementById("overlayColor").value,
    bgReduceMotion: document.getElementById("reduceMotion").checked,
    bgFps: Number(document.getElementById("fpsLimit").value) || 0
  };
  SLIDERS.forEach(id => {
    const el = document.getElementById(id);
    if (el) settings[id] = Number(el.value);
  });
  chrome.storage.sync.set(settings);

  const url = document.getElementById("bgImage").value.trim();
  if (url && !url.startsWith("data:")) {
    chrome.storage.local.set({ bgImage: url }, () => updatePreview(url));
  }
  document.getElementById("status").style.color = "#8f8";
  document.getElementById("status").textContent = "Saved!";
  setTimeout(() => document.getElementById("status").textContent = "", 1500);
}

document.getElementById("modeStatic").addEventListener("change", () => { updateModeUI("static"); save(); });
document.getElementById("modeAnimated").addEventListener("change", () => { updateModeUI("animated"); save(); });

document.getElementById("file").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    // Only the static image changes; animated wallpapers are kept for the other mode.
    chrome.storage.local.set({ bgImage: reader.result }, () => {
      if (chrome.runtime.lastError) {
        setStatus("Could not save: " + chrome.runtime.lastError.message, true);
        return;
      }
      setStatus("Background image saved!");
      document.getElementById("bgImage").value = "";
      updatePreview(reader.result);
    });
  };
  reader.readAsDataURL(file);
});

function switchToAnimated() {
  updateModeUI("animated");
  chrome.storage.sync.set({ bgMode: "animated" });
}

document.getElementById("builtinSelect").addEventListener("change", async (e) => {
  const w = BUILTIN_WALLPAPERS.find((x) => x.id === e.target.value);
  if (!w) return;
  try {
    const html = await (await fetch(chrome.runtime.getURL(w.file))).text();
    setLocal({ bgHtml: html, bgHtmlName: "builtin:" + w.id, bgAnimKind: "html" }, "Wallpaper applied: " + w.name);
    switchToAnimated();
  } catch (err) {
    setStatus("Could not load built-in wallpaper: " + err.message, true);
  }
});

document.getElementById("htmlFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  const isVideo = file.type.startsWith("video/") || /\.(mp4|webm)$/i.test(file.name);
  const isHtml = file.type === "text/html" || /\.html?$/i.test(file.name);
  const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name);
  if (!isVideo && !isHtml && !isGif) {
    setStatus("Unsupported file type. Use .html, .gif, .mp4 or .webm.", true);
    return;
  }

  reader.onload = () => {
    if (isVideo) {
      setLocal({ bgVideo: reader.result, bgAnimKind: "video" }, "Video wallpaper saved!");
    } else if (isHtml) {
      setLocal({ bgHtml: reader.result, bgHtmlName: file.name, bgAnimKind: "html" }, "HTML wallpaper saved!");
    } else {
      setLocal({ bgAnimImage: reader.result, bgAnimKind: "gif" }, "GIF wallpaper saved!");
    }
    switchToAnimated();
  };
  if (isHtml) reader.readAsText(file);
  else reader.readAsDataURL(file);
});

document.getElementById("clear").addEventListener("click", () => {
  chrome.storage.local.set({ bgImage: "" }, () => {
    document.getElementById("status").textContent = "Background cleared.";
    document.getElementById("file").value = "";
    document.getElementById("bgImage").value = "";
    updatePreview("");
  });
});

document.getElementById("clearHtml").addEventListener("click", () => {
  chrome.storage.local.remove(ANIM_KEYS, () => {
    setStatus("Animated wallpaper cleared.");
    document.getElementById("htmlFile").value = "";
    document.getElementById("builtinSelect").value = "";
    updateHtmlStatus({});
  });
});

document.getElementById("reduceMotion").addEventListener("change", save);
document.getElementById("fpsLimit").addEventListener("change", save);

SLIDERS.forEach(id => {
  const el = document.getElementById(id);
  const valId = id === "whoToFollowOpacity" ? "whoVal" : id.replace("Opacity", "Val");
  if (el) {
    el.addEventListener("input", (e) => {
      const span = document.getElementById(valId);
      if (span) span.textContent = Number(e.target.value).toFixed(2);
      save();
    });
  }
});

document.getElementById("mainGroupOpacity").addEventListener("input", (e) => {
  const val = e.target.value;
  document.getElementById("mainGroupVal").textContent = Number(val).toFixed(2);
  ["timelineOpacity", "composerAreaOpacity", "toolbarContainerOpacity", "toolbarMainOpacity", "toolbarReplyOpacity", "toolbarPostOpacity"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = val;
      const valId = id.replace("Opacity", "Val");
      const span = document.getElementById(valId);
      if (span) span.textContent = Number(val).toFixed(2);
    }
  });
  save();
});

document.getElementById("searchGroupOpacity").addEventListener("input", (e) => {
  const val = e.target.value;
  document.getElementById("searchGroupVal").textContent = Number(val).toFixed(2);
  ["searchOuterOpacity", "searchFormOpacity", "searchInnerOpacity", "searchKemksiOpacity"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = val;
      const valId = id.replace("Opacity", "Val");
      const span = document.getElementById(valId);
      if (span) span.textContent = Number(val).toFixed(2);
    }
  });
  save();
});

document.getElementById("textColor").addEventListener("change", save);
document.getElementById("overlayColor").addEventListener("change", save);
document.getElementById("bgImage").addEventListener("change", save);
document.getElementById("save").addEventListener("click", save);

load();
