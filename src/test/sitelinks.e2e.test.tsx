import { describe, it, expect } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Footer } from "@/components/Footer";

// Minimal in-memory routing harness — simulates a click on each footer link
// and asserts the router lands on the exact internal URL.

const InternalSitelinks: Array<[RegExp, string]> = [
  [/^Accueil$/i, "/"],
  [/^Moments Anime$/i, "/moments"],
  [/^Monde$/i, "/monde"],
  [/^Cinéma$/i, "/cinema"],
  [/^Prochainement$/i, "/prochainement"],
  [/^Sélection$/i, "/selection"],
  [/^Studio IA$/i, "/studio-ia"],
  [/^Actus$/i, "/actus"],
  [/^Magasin$/i, "/magasin"],
  [/^Nous écrire$/i, "/nous-ecrire"],
  [/^Podium$/i, "/podium"],
];

function AppUnderTest({ path }: { path: string }) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<div><h1>route:/</h1><Footer /></div>} />
        <Route path="/monde" element={<div><h1>route:/monde</h1><Footer /></div>} />
        <Route path="/magasin" element={<div><h1>route:/magasin</h1><Footer /></div>} />
        <Route path="/prochainement" element={<div><h1>route:/prochainement</h1><Footer /></div>} />
        <Route path="/moments" element={<div><h1>route:/moments</h1><Footer /></div>} />
        <Route path="/cinema" element={<div><h1>route:/cinema</h1><Footer /></div>} />
        <Route path="/actus" element={<div><h1>route:/actus</h1><Footer /></div>} />
        <Route path="/selection" element={<div><h1>route:/selection</h1><Footer /></div>} />
        <Route path="/studio-ia" element={<div><h1>route:/studio-ia</h1><Footer /></div>} />
        <Route path="/nous-ecrire" element={<div><h1>route:/nous-ecrire</h1><Footer /></div>} />
        <Route path="/podium" element={<div><h1>route:/podium</h1><Footer /></div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("E2E — footer navigation", () => {
  it.each(InternalSitelinks)("clicking %s navigates to %s (no _blank)", async (label, path) => {
    const user = (await import("@testing-library/react")).fireEvent;
    const { unmount } = render(<AppUnderTest path="/" />);
    const link = screen.getAllByRole("link", { name: label })[0];
    expect(link.getAttribute("href")).toBe(path);
    expect(link).not.toHaveAttribute("target", "_blank");
    user.click(link, { button: 0 });
    expect(await screen.findByRole("heading", { name: `route:${path}` })).toBeInTheDocument();
    unmount();
  });

  it("uses the uploaded image backdrop and plays the footer clips in order", () => {
    render(<AppUnderTest path="/" />);
    expect(screen.getByTestId("footer-backdrop-video").getAttribute("src")).toContain("footer-menu-new-background-4.mp4");
    expect(screen.getByTestId("footer-menu-video").getAttribute("src")).toContain("footer-menu-drive-right.mp4");
    fireEvent.ended(screen.getByTestId("footer-menu-video"));
    expect(screen.getByTestId("footer-menu-video").getAttribute("src")).toContain("footer-menu-drive-background.mp4");
    fireEvent.ended(screen.getByTestId("footer-menu-video"));
    expect(screen.getByTestId("footer-menu-video").getAttribute("src")).toContain("footer-menu-drive-third.mp4");
  });

  it("moves the Footer video only from its handle, not when the video is touched", () => {
    render(<AppUnderTest path="/" />);
    const panel = screen.getByTestId("footer-draggable-video");
    const video = screen.getByTestId("footer-menu-video");
    const handle = screen.getByTestId("footer-video-drag-handle");
    const initialLeft = (panel as HTMLDivElement).style.left;

    fireEvent.pointerDown(video, { pointerId: 1, clientX: 10, clientY: 10 });
    expect((panel as HTMLDivElement).style.left).toBe(initialLeft);

    const dispatchPointer = (target: EventTarget, type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, {
        pointerId: { value: 2 },
        clientX: { value: x },
        clientY: { value: y },
      });
      act(() => target.dispatchEvent(event));
    };
    dispatchPointer(handle, "pointerdown", 10, 10);
    dispatchPointer(window, "pointermove", 90, 70);
    dispatchPointer(window, "pointerup", 90, 70);
    expect((panel as HTMLDivElement).style.left).toBe("80px");
    expect((panel as HTMLDivElement).style.top).toBe("60px");
  });
});
