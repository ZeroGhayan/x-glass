// Runs in extension origin — can create blob URLs that execute scripts
window.addEventListener("message", (event) => {
  if (!event.data || event.data.type !== "x-glass-html") return;
  const html = event.data.html || "";
  if (!html.trim()) return;

  try {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    // Navigate this extension page to the blob URL so the wallpaper HTML runs
    location.href = url;
  } catch (err) {
    console.error("X Glass wallpaper error:", err);
  }
});
