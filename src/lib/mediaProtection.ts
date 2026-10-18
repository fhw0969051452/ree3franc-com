// Discourage one-click saving of images and videos (right-click, long-press, drag).
const isMedia = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest("img, video, picture, canvas, [data-protected-media]");

export function installMediaProtection() {
  if (typeof document === "undefined") return;
  if (document.querySelector("style[data-media-protection]")) return;
  const blockMediaCopy = (e: Event) => { if (isMedia(e.target)) e.preventDefault(); };
  document.addEventListener("contextmenu", blockMediaCopy, true);
  document.addEventListener("dragstart", blockMediaCopy, true);
  document.addEventListener("copy", blockMediaCopy, true);
  // OS screenshots cannot be blocked by website JavaScript; preserve keyboard navigation.
  const harden = (root: ParentNode) => {
    root.querySelectorAll?.("video").forEach((v) => {
      v.setAttribute("controlsList", "nodownload noremoteplayback");
      v.setAttribute("disablePictureInPicture", "");
      v.setAttribute("disableRemotePlayback", "");
    });
    root.querySelectorAll?.("img").forEach((i) => i.setAttribute("draggable", "false"));
  };
  harden(document);
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => {
    if (n instanceof HTMLElement) { harden(n); if (n.matches("video,img")) harden(n.parentElement ?? n); }
  }))).observe(document.documentElement, { childList: true, subtree: true });
  const style = document.createElement("style");
  style.dataset.mediaProtection = "true";
  style.textContent = "img,video,canvas,[data-protected-media]{-webkit-touch-callout:none;-webkit-user-drag:none;user-select:none}@media print{img,video,canvas,picture,[data-protected-media]{visibility:hidden!important}}";
  document.head.appendChild(style);
}
