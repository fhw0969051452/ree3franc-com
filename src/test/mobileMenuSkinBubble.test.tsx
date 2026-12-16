import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MobileMenuSkinBubble } from "@/components/MobileMenuSkinBubble";

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.style.removeProperty("--mnav-panel");
  document.documentElement.style.removeProperty("--mnav-section");
  document.documentElement.style.removeProperty("--mnav-text");
  document.documentElement.style.removeProperty("--mnav-border");
});

it("renders the palette outside clipping containers and applies a selected menu skin", () => {
  render(
    <div
      className="mobile-menu-drawer"
      style={{ overflow: "hidden" }}
      data-testid="menu-bounds"
    >
      <MobileMenuSkinBubble />
    </div>,
  );

  vi.spyOn(screen.getByTestId("menu-bounds"), "getBoundingClientRect").mockReturnValue({
    top: 100,
    bottom: 700,
    left: 10,
    right: 390,
    width: 380,
    height: 600,
  } as DOMRect);
  const trigger = screen.getByRole("button", { name: "Couleurs du menu mobile" });
  vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue({
    top: 200,
    bottom: 248,
    left: 30,
    right: 78,
    width: 48,
    height: 48,
  } as DOMRect);
  fireEvent.click(trigger);

  const panel = screen.getByTestId("mobile-menu-skin-panel");
  expect(panel.parentElement).toBe(document.body);
  expect(Number.parseFloat(panel.style.top)).toBe(256);
  expect(Number.parseFloat(panel.style.left)).toBe(12);
  expect(Number.parseFloat(panel.style.width)).toBe(300);
  const pearlSwatch = screen.getByRole("button", { name: "Perle" });
  expect(pearlSwatch.dataset.noGlass).toBe("true");
  expect(pearlSwatch.className).toContain("swatch");
  expect(pearlSwatch.querySelector<HTMLElement>(".mobile-menu-skin-swatch-checkerboard")?.style.backgroundSize).toBe("10px 10px");
  expect(pearlSwatch.querySelector<HTMLElement>(".mobile-menu-skin-swatch-preview")?.style.background).toContain("255, 255, 255");
  expect(pearlSwatch.querySelector(".mobile-menu-skin-swatch-section")).not.toBeNull();
  expect(pearlSwatch.querySelectorAll(".mobile-menu-skin-swatch-line")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Perle" }));
  expect(document.documentElement.style.getPropertyValue("--mnav-panel")).toBe("rgba(255,255,255,0.20)");
});
