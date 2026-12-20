const LAUNCH_FORMAT_KEY = "lovanet.launch.format.v1";

export type LaunchFormat = "browser" | "app";

function getStoredFormat(): LaunchFormat | null {
  try {
    const value = localStorage.getItem(LAUNCH_FORMAT_KEY);
    return value === "browser" || value === "app" ? value : null;
  } catch {
    return null;
  }
}

export function getLaunchFormat() {
  return getStoredFormat() ?? "app";
}

export function setLaunchFormat(format: LaunchFormat) {
  try {
    localStorage.setItem(LAUNCH_FORMAT_KEY, format);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent("lovanet:launch-format", { detail: { format } }));
}

export function clearLaunchFormat() {
  try {
    localStorage.removeItem(LAUNCH_FORMAT_KEY);
  } catch {
    /* ignore */
  }
}
