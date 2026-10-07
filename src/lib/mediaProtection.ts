// Discourage one-click saving of images and videos (right-click, long-press, drag).
const isMedia = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest("img, video, picture, canvas, [data-protected-media]");

export function installMediaProtection() {
  if (typeof document === "undefined") return;
  document.addEventListener("contextmenu", (e) => { if (isMedia(e.target)) e.preventDefault(); }, true);
  document.addEventListener("dragstart", (e) => { if (isMedia(e.target)) e.preventDefault(); }, true);
  const harden = (root: ParentNode) => {
    root.querySelectorAll?.("video").forEach((v) => {
      v.setAttribute("controlsList", "nodownload noremoteplayback");
      v.setAttribute("disablePictureInPicture", "");
    });
    root.querySelectorAll?.("img").forEach((i) => i.setAttribute("draggable", "false"));
  };
  harden(document);
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => {
    if (n instanceof HTMLElement) { harden(n); if (n.matches("video,img")) harden(n.parentElement ?? n); }
  }))).observe(document.documentElement, { childList: true, subtree: true });
  const style = document.createElement("style");
  style.textContent = "img,video{-webkit-touch-callout:none;-webkit-user-drag:none;user-select:none}";
  document.head.appendChild(style);
}
