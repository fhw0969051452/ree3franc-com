import { describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import PosterCoverflow from "@/components/PosterCoverflow";

class IO { observe() {} disconnect() {} unobserve() {} }
(globalThis as any).IntersectionObserver = IO;

const items = Array.from({ length: 30 }, (_, i) => ({ id: i, title: `T${i}`, image: "x.jpg" }));

describe("PosterCoverflow", () => {
  it("boucle sans fin de liste et répond aux flèches du clavier", () => {
    render(<PosterCoverflow items={items} />);
    const box = screen.getByTestId("poster-coverflow");
    expect(box.getAttribute("data-infinite")).toBe("true");
    const start = Number(box.getAttribute("data-position"));
    act(() => { for (let i = 0; i < 40; i++) box.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); });
    const after = Number(box.getAttribute("data-position"));
    expect(after).toBeGreaterThanOrEqual(0);
    expect(after).toBeLessThan(30);
    expect(after).not.toBe(start);
  });

  it("réduit les affiches en mode compact", () => {
    render(<PosterCoverflow items={items} compact />);
    const box = screen.getByTestId("poster-coverflow");
    const card = box.querySelector('[data-testid^="coverflow-card-"]');
    expect(box.style.height).toBe("500px");
    expect(card?.getAttribute("style")).toContain("width: 230px");
    expect(card?.getAttribute("style")).toContain("height: 345px");
  });
});
