/** Keep launch artwork only until React has content ready to paint, not until media finishes loading. */
export function dismissLaunchSplashWhenReady(root: HTMLElement, splash: HTMLElement) {
  let queued = false;
  let hidden = false;
  const hide = () => {
    if (hidden) return;
    hidden = true;
    observer.disconnect();
    window.clearTimeout(safetyTimer);
    splash.classList.add("done");
    window.setTimeout(() => splash.remove(), 450);
  };
  const check = () => {
    if (queued || !root.firstElementChild) return;
    queued = true;
    // Let layout and the first frame paint before revealing the page.
    requestAnimationFrame(() => requestAnimationFrame(hide));
  };
  const observer = new MutationObserver(check);
  observer.observe(root, { childList: true, subtree: true });
  const safetyTimer = window.setTimeout(hide, 8000);
  check();
}