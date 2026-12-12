const DEFAULTS = {
  enabled: true,
  bgMode: "static",
  bgImage: "",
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

function updateHtmlStatus(html) {
  const el = document.getElementById("htmlStatus");
  if (html && html.trim()) {
    el.textContent = "Animated wallpaper loaded (" + Math.round(html.length / 1024) + " KB).";
  } else {
    el.textContent = "";
  }
}

function load() {
  chrome.storage.local.get(["bgImage", "bgHtml", "bgVideo"], (local) => {
    chrome.storage.sync.get(DEFAULTS, (items) => {
      document.getElementById("enabled").checked = items.enabled !== false;
      const mode = items.bgMode || "static";
      updateModeUI(mode);

      const bg = local.bgImage || items.bgImage || "";
      document.getElementById("bgImage").value = bg.startsWith("data:") ? "" : bg;
      document.getElementById("overlayColor").value = items.overlayColor;
      updatePreview(bg);
      updateHtmlStatus(local.bgHtml || "");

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
    overlayColor: document.getElementById("overlayColor").value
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
    chrome.storage.local.set({ bgImage: reader.result, bgHtml: "", bgVideo: "" }, () => {
      document.getElementById("status").textContent = "Background image saved!";
      document.getElementById("bgImage").value = "";
      updatePreview(reader.result);
      updateHtmlStatus("");
    });
  };
  reader.readAsDataURL(file);
});

document.getElementById("htmlFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  const isVideo = file.type.startsWith("video/") || /\.(mp4|webm)$/i.test(file.name);
  const isHtml = file.type === "text/html" || /\.html?$/i.test(file.name);

  reader.onload = () => {
    if (isVideo) {
      chrome.storage.local.set({ bgVideo: reader.result, bgHtml: "", bgImage: "" }, () => {
        document.getElementById("status").textContent = "Video wallpaper saved!";
        updateHtmlStatus("Video loaded");
      });
    } else if (isHtml) {
      chrome.storage.local.set({ bgHtml: reader.result, bgImage: "", bgVideo: "" }, () => {
        document.getElementById("status").textContent = "HTML wallpaper saved!";
        updateHtmlStatus(reader.result);
      });
    } else {
      // Treat as image (GIF etc.)
      chrome.storage.local.set({ bgImage: reader.result, bgHtml: "", bgVideo: "" }, () => {
        document.getElementById("status").textContent = "Animated image saved!";
        updatePreview(reader.result);
      });
    }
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
  chrome.storage.local.set({ bgHtml: "", bgVideo: "" }, () => {
    document.getElementById("status").textContent = "Animated wallpaper cleared.";
    document.getElementById("htmlFile").value = "";
    updateHtmlStatus("");
  });
});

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
