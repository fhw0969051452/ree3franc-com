export const BUTTON_APPEARANCE_KEY = "central20158.button-appearance.v1";
export const BUTTON_APPEARANCE_EVENT = "central20158:button-appearance";

export type ButtonStyle = "pearl" | "white" | "multicolor" | "pearl-rgb";
export type ButtonStyleScope = "page" | "site";
export type ButtonAppearance = {
  site: ButtonStyle;
  pages: Record<string, ButtonStyle>;
};

const DEFAULT_APPEARANCE: ButtonAppearance = { site: "pearl", pages: {} };

export const normalizeButtonPage = (pathname: string) => {
  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
};

export function readButtonAppearance(raw: string | null): ButtonAppearance {
  if (!raw) return { ...DEFAULT_APPEARANCE, pages: {} };
  try {
    const parsed = JSON.parse(raw) as Partial<ButtonAppearance>;
    const pages = Object.fromEntries(
      Object.entries(parsed.pages ?? {}).filter(
        ([page, style]) =>
          typeof page === "string" && (style === "pearl" || style === "white" || style === "multicolor" || style === "pearl-rgb"),
      ),
    ) as Record<string, ButtonStyle>;
    return {
      site: parsed.site === "multicolor" || parsed.site === "white" || parsed.site === "pearl-rgb" ? parsed.site : "pearl",
      pages,
    };
  } catch {
    return { ...DEFAULT_APPEARANCE, pages: {} };
  }
}

export function getButtonStyle(appearance: ButtonAppearance, pathname: string): ButtonStyle {
  return appearance.pages[normalizeButtonPage(pathname)] ?? appearance.site;
}

export function updateButtonAppearance(
  appearance: ButtonAppearance,
  style: ButtonStyle,
  scope: ButtonStyleScope,
  pathname: string,
): ButtonAppearance {
  if (scope === "site") return { site: style, pages: {} };
  return {
    ...appearance,
    pages: { ...appearance.pages, [normalizeButtonPage(pathname)]: style },
  };
}

export function loadButtonAppearance(): ButtonAppearance {
  try {
    return readButtonAppearance(window.localStorage.getItem(BUTTON_APPEARANCE_KEY));
  } catch {
    return { ...DEFAULT_APPEARANCE, pages: {} };
  }
}

export function applyButtonAppearance(pathname = window.location.pathname) {
  document.documentElement.dataset.buttonStyle = getButtonStyle(loadButtonAppearance(), pathname);
}

export function saveButtonAppearance(
  style: ButtonStyle,
  scope: ButtonStyleScope,
  pathname: string,
): ButtonAppearance {
  const next = updateButtonAppearance(loadButtonAppearance(), style, scope, pathname);
  window.localStorage.setItem(BUTTON_APPEARANCE_KEY, JSON.stringify(next));
  document.documentElement.dataset.buttonStyle = getButtonStyle(next, pathname);
  window.dispatchEvent(new Event(BUTTON_APPEARANCE_EVENT));
  return next;
}
