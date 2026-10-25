// Discourage one-click saving of images and videos (right-click, long-press, drag, copy, and save shortcuts).
const MEDIA_SELECTOR = "img, video, picture, canvas, [data-protected-media], .protected-media";

const isMedia = (target: EventTarget | null) => {
  if (!(target instanceof Node)) return false;
  const element = target instanceof Element ? target : target.parentElement;
  return !!element?.closest(MEDIA_SELECTOR);
};

export function installMediaProtection() {
  if (typeof document === "undefined") return;
  if (document.documentElement.dataset.mediaProtectionInstalled === "true") return;

  const blockMediaCopy = (event: Event) => {
    if (isMedia(event.target)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const protectedKeydown = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    const shouldBlockSaveShortcut = (event.ctrlKey || event.metaKey) && ["s", "c", "p", "a"].includes(key);

    if (isMedia(event.target) && shouldBlockSaveShortcut) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (key === "printscreen") {
      document.body.dataset.captureWarning = "true";
      window.setTimeout(() => { delete document.body.dataset.captureWarning; }, 900);
    }
  };

  const harden = (root: ParentNode | null) => {
    if (!root) return;
    root.querySelectorAll?.(MEDIA_SELECTOR).forEach((element) => {
      if (!(element instanceof HTMLElement)) return;
      element.setAttribute("draggable", "false");
      element.setAttribute("data-protected-media", "true");
      element.style.setProperty("-webkit-user-drag", "none");
      element.style.setProperty("-webkit-touch-callout", "none");
      element.style.setProperty("user-select", "none");
      element.style.setProperty("-webkit-user-select", "none");

      if (element.tagName === "VIDEO") {
        const video = element as HTMLVideoElement;
        video.setAttribute("controlsList", "nodownload noremoteplayback");
        video.setAttribute("disablePictureInPicture", "");
        video.setAttribute("disableRemotePlayback", "");
      }
    });
  };

  document.addEventListener("contextmenu", blockMediaCopy, true);
  document.addEventListener("dragstart", blockMediaCopy, true);
  document.addEventListener("dragover", blockMediaCopy, true);
  document.addEventListener("drop", blockMediaCopy, true);
  document.addEventListener("copy", blockMediaCopy, true);
  document.addEventListener("cut", blockMediaCopy, true);
  document.addEventListener("paste", blockMediaCopy, true);
  document.addEventListener("keydown", protectedKeydown, true);

  harden(document);
  new MutationObserver((mutations) => mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
    if (node instanceof HTMLElement) {
      harden(node);
      if (node.matches(MEDIA_SELECTOR)) harden(node.parentElement ?? node);
    }
  }))).observe(document.documentElement, { childList: true, subtree: true });

  const style = document.createElement("style");
  style.dataset.mediaProtection = "true";
  style.textContent = [
    "img,video,canvas,picture,[data-protected-media],.protected-media{",
    "-webkit-touch-callout:none;",
    "-webkit-user-drag:none;",
    "-webkit-user-select:none;",
    "user-select:none;",
    "pointer-events:auto;",
    "}",
    "body[data-capture-warning='true']::after{",
    "content:'Capture d’écran protégée';",
    "position:fixed;",
    "inset:auto 1rem 1rem auto;",
    "padding:.5rem .8rem;",
    "border-radius:999px;",
    "background:rgba(12,16,25,.8);",
    "color:#fff;",
    "font:600 12px/1.2 Inter,system-ui,sans-serif;",
    "backdrop-filter:blur(12px);",
    "pointer-events:none;",
    "z-index:2147483647;",
    "}",
    "@media print{img,video,canvas,picture,[data-protected-media],.protected-media{visibility:hidden!important}}",
  ].join("");
  document.head.appendChild(style);
  document.documentElement.dataset.mediaProtectionInstalled = "true";
}
