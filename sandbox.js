// Runs inside sandbox.html, which Chrome loads as a *sandboxed extension page*:
// opaque origin, no chrome.* APIs, no access to x.com, and a CSP (manifest.json)
// that allows inline scripts but no network at all. Wallpaper HTML therefore
// cannot run in the X page, cannot read X's DOM/cookies and cannot phone home.
//
// Protocol (all via postMessage, only accepted from the embedding parent):
//   sandbox -> parent : { type: "x-glass-ready" }            (sent on load)
//   parent  -> sandbox: { type: "x-glass-html", html }       load/replace wallpaper
//   parent  -> sandbox: { type: "x-glass-ctl", paused, fps } pause/resume, fps cap (0 = unlimited)

const inner = document.getElementById("inner");
let ctl = { paused: false, fps: 0 };

// Injected at the top of the wallpaper document. It wraps requestAnimationFrame
// so the host can freeze the animation on the current frame (hidden tab, prefers-
// reduced-motion) and cap the frame rate. While paused the wallpaper's own time
// (the rAF timestamp) is also frozen, so dt-based animations do not jump on resume.
const SHIM = "(" + function () {
  var nativeRaf = window.requestAnimationFrame.bind(window);
  var pending = new Map();
  var nextId = 0, scheduled = false, paused = false, minDelta = 0;
  var lastTs = -1e9, skew = 0, pausedAt = 0;
  function schedule() { if (!scheduled && !paused) { scheduled = true; nativeRaf(tick); } }
  function tick(ts) {
    scheduled = false;
    if (paused) return;
    if (minDelta && ts - lastTs < minDelta - 1) { schedule(); return; }
    lastTs = ts;
    var batch = Array.from(pending.values());
    pending.clear();
    for (var i = 0; i < batch.length; i++) {
      try { batch[i](ts - skew); } catch (e) { console.error(e); }
    }
    if (pending.size) schedule();
  }
  window.requestAnimationFrame = function (cb) {
    var id = ++nextId;
    pending.set(id, cb);
    schedule();
    return id;
  };
  window.cancelAnimationFrame = function (id) { pending.delete(id); };
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (!d || d.type !== "x-glass-ctl" || e.source !== window.parent) return;
    minDelta = d.fps > 0 ? 1000 / d.fps : 0;
    if (d.paused && !paused) { paused = true; pausedAt = performance.now(); }
    else if (!d.paused && paused) { paused = false; skew += performance.now() - pausedAt; schedule(); }
  });
}.toString() + ")();";

// Put the shim after <head>/<html>/doctype so we never push the document into quirks mode.
function withShim(html) {
  const tag = "<script>" + SHIM.replace(/<\/script/gi, "<\\/script") + "</script>";
  let m = /<head[^>]*>/i.exec(html) || /<html[^>]*>/i.exec(html) || /<!doctype[^>]*>/i.exec(html);
  if (!m) return tag + html;
  const at = m.index + m[0].length;
  return html.slice(0, at) + tag + html.slice(at);
}

function sendCtl() {
  try { inner.contentWindow.postMessage({ type: "x-glass-ctl", ...ctl }, "*"); } catch (e) {}
}

inner.addEventListener("load", sendCtl);

window.addEventListener("message", (event) => {
  if (event.source !== window.parent) return;
  const d = event.data;
  if (!d) return;
  if (d.type === "x-glass-html") {
    inner.srcdoc = typeof d.html === "string" && d.html.trim() ? withShim(d.html) : "";
  } else if (d.type === "x-glass-ctl") {
    ctl = { paused: !!d.paused, fps: Number(d.fps) || 0 };
    sendCtl();
  }
});

window.parent.postMessage({ type: "x-glass-ready" }, "*");
