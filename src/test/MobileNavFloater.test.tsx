import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { MobileNavFloater } from "@/components/MobileNavFloater";

vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "fr" }) }));
vi.mock("@/components/HelpBubble", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: ReactNode }) => children,
  motion: {
    div: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    button: ({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) =>
      <button onClick={onClick} className={className}>{children}</button>,
  },
}));
vi.mock("@/components/ThemeSwitcher", () => ({ ThemeSwitcher: () => <button>Couleurs</button> }));
vi.mock("@/components/BackgroundVideoPicker", () => ({ default: () => <button>Fonds</button> }));
vi.mock("@/components/SiteModePicker", () => ({ SiteModePicker: () => <button>Mode</button> }));

describe("mobile quick appearance panel", () => {
  it("groups appearance controls and the APK download in the bottom menu", () => {
    render(<MemoryRouter><MobileNavFloater isOpen onToggle={vi.fn()} /></MemoryRouter>);

    expect(screen.queryByRole("button", { name: "Couleurs" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Ambiance du site" }));

    expect(screen.getByRole("button", { name: "Couleurs" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fonds" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mode" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Télécharger l’APK Android" }))
      .toHaveAttribute("href", "/application/GTGWHTE-TEST-ARM64.apk");
  });
});
