import "./lib/resumeMediaPlayback";
import { installMediaProtection } from "./lib/mediaProtection";
installMediaProtection();
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App";
import "./index.css";
import "./components/BannerDepth.css";
import "./components/PremiumMedia.css";
import "./components/SiteClearGlass.css";
import "./components/LuxuryGlass.css";
import "./components/UnifiedPearlGlass.css";
import "./components/PrismSkin.css";
import "./components/SiteGlassDepth.css";
import "./components/ImageMenuTheme.css";
import "./components/AnimatedBackgroundPalette.css";
import "./components/InteractiveControlText.css";
import { applyImageTheme } from "./lib/imageMenuTheme";
import { initTilt3D } from "./lib/tilt3d";
import { initNavSkin } from "./lib/navSkins";
import { initInteractivity } from "./lib/interactivity";
import { initBannerDepth } from "./lib/bannerDepth";
import { registerServiceWorker } from "./lib/registerServiceWorker";
import { installSiteMirror } from "./lib/siteMirror";
import { applyButtonAppearance } from "./lib/buttonAppearance";
import { applyButtonGlass, applyGlassFinish, applyPrismSkin } from "./lib/glassFinish";
import { applyMenuMirror } from "./lib/menuMirror";
import { applyMenuBarPosters } from "./lib/menuBarPosters";
import { restoreAnimatedBackground } from "./lib/animatedBackgrounds";

restoreAnimatedBackground();
applyGlassFinish();
applyPrismSkin();
applyImageTheme();
applyButtonGlass();
applyMenuMirror();
applyMenuBarPosters();
installSiteMirror();
applyButtonAppearance();
initNavSkin();
initTilt3D();
initInteractivity();
initBannerDepth();

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Missing application root");
createRoot(rootElement).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>,
);

const LAUNCH_FORMAT_KEY = "lovanet.launch.format.v1";
const VIDEO_PREF_KEY = "site_disable_videos";
const VIDEO_PREF_MANUAL_KEY = "site_disable_videos_manual";
const LAUNCH_SPLASH_DURATION_MS = 8000;

const forcePreviewVideoVisibility = () => {
  if (typeof window === "undefined") return;

  const unhide = () => {
    document.body.removeAttribute("data-hide-videos");
    try {
      localStorage.setItem(VIDEO_PREF_KEY, JSON.stringify(false));
      localStorage.setItem(VIDEO_PREF_MANUAL_KEY, "0");
      sessionStorage.setItem(VIDEO_PREF_KEY, JSON.stringify(false));
      sessionStorage.setItem(VIDEO_PREF_MANUAL_KEY, "0");
    } catch {
      // ignore storage errors
    }
  };

  unhide();

  const playVisibleBackgroundVideos = () => {
    const nodes = document.querySelectorAll("video[data-bg-video], video.hero-banner-video");
    nodes.forEach((node) => {
      if (!(node instanceof HTMLVideoElement)) return;
      node.muted = true;
      const playPromise = node.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    });
  };

  // Keep videos visible if any stale code tries to re-add the body flag.
  const observer = new MutationObserver(() => {
    if (document.body.hasAttribute("data-hide-videos")) {
      unhide();
      playVisibleBackgroundVideos();
    }
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ["data-hide-videos"] });

  window.requestAnimationFrame(playVisibleBackgroundVideos);
};

const applyLaunchFormatBodyClass = () => {
  if (typeof window === "undefined") return;
  const stored = (() => {
    try {
      return localStorage.getItem(LAUNCH_FORMAT_KEY);
    } catch {
      return null;
    }
  })();
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const format = standalone
    ? (stored === "browser" || stored === "app" ? stored : "app")
    : "browser";
  document.body.dataset.launchFormat = format;
  document.body.classList.toggle("launch-format-app", format === "app");
  document.body.classList.toggle("launch-format-browser", format === "browser");
};

// A single scoped cleanup replaces the previous reload/cache-busting paths.
applyLaunchFormatBodyClass();
window.addEventListener("lovanet:launch-format", applyLaunchFormatBodyClass);
if (window.self !== window.top || import.meta.env.DEV) forcePreviewVideoVisibility();
registerServiceWorker();

const splash = document.getElementById("launch-splash");
if (splash) {
  const startedAt = performance.now();
  let hidden = false;
  const hide = () => {
    if (hidden) return;
    hidden = true;
    splash.classList.add("done");
    window.setTimeout(() => splash.remove(), 450);
  };
  const hideAfterLoad = () => {
    const remaining = Math.max(0, LAUNCH_SPLASH_DURATION_MS - (performance.now() - startedAt));
    window.setTimeout(hide, remaining);
  };
  if (document.readyState === "complete") hideAfterLoad();
  else window.addEventListener("load", hideAfterLoad, { once: true });
  window.setTimeout(hide, LAUNCH_SPLASH_DURATION_MS);
}
