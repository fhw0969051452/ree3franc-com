import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LocaleProvider } from "@/contexts/LocaleContext";
import MobileMenuSkinBubble from "@/components/MobileMenuSkinBubble";

afterEach(() => { cleanup(); localStorage.clear(); });

it("opens the shared coded palettes and saves a chosen desktop palette", () => {
  render(<LocaleProvider><MobileMenuSkinBubble /></LocaleProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Couleurs du menu mobile" }));
  const option = screen.getByTestId("theme-option-teal-soft-holo");
  expect(option).toHaveTextContent("#AFC3F4");
  fireEvent.click(option);
  expect(localStorage.getItem("lovanet.theme")).toBe("teal-soft-holo");
  expect(screen.queryByTestId("mobile-menu-skin-panel")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Couleurs du menu mobile" }));
  expect(screen.getByTestId("theme-option-teal-soft-holo")).toHaveAttribute("aria-pressed", "true");
});

it("preserves the previously saved mobile drawer colours", () => {
  localStorage.setItem("lovanet:mobile-menu-skin", "ocean");
  render(<LocaleProvider><MobileMenuSkinBubble /></LocaleProvider>);
  expect(document.documentElement.style.getPropertyValue("--mnav-panel")).toBe("rgba(3,32,54,0.32)");
  expect(localStorage.getItem("lovanet:mobile-menu-skin")).toBe("ocean");
});
