import { afterEach, describe, expect, it, vi } from "vitest";
import { dismissLaunchSplashWhenReady } from "@/lib/launchSplash";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.body.innerHTML = ""; });

function setup(content: boolean) {
  vi.useFakeTimers();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => window.setTimeout(() => callback(0), 16));
  document.body.innerHTML = `<div id="root">${content ? "<main>Ready</main>" : ""}</div><div id="splash"></div>`;
  const root = document.getElementById("root")!;
  const splash = document.getElementById("splash")!;
  dismissLaunchSplashWhenReady(root, splash);
  return { root, splash };
}

describe("launch screen readiness", () => {
  it("reveals mounted content after two frames without waiting eight seconds or window load", () => {
    const { splash } = setup(true);
    vi.advanceTimersByTime(31);
    expect(splash.classList.contains("done")).toBe(false);
    vi.advanceTimersByTime(1);
    expect(splash.classList.contains("done")).toBe(true);
  });
  it("keeps launch artwork until delayed content mounts", async () => {
    const { root, splash } = setup(false);
    vi.advanceTimersByTime(1000);
    expect(splash.classList.contains("done")).toBe(false);
    root.innerHTML = "<main>Ready</main>";
    await Promise.resolve();
    vi.advanceTimersByTime(32);
    expect(splash.classList.contains("done")).toBe(true);
  });
  it("retains a safety exit if the page never mounts", () => {
    const { splash } = setup(false);
    vi.advanceTimersByTime(7999);
    expect(splash.classList.contains("done")).toBe(false);
    vi.advanceTimersByTime(1);
    expect(splash.classList.contains("done")).toBe(true);
  });
});