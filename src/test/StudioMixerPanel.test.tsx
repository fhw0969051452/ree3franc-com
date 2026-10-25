import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import StudioMixerPanel from "@/components/StudioMixerPanel";

describe("panneau de mixage Studio", () => {
  it("annonce honnêtement les familles et intensités des effets vocaux disponibles", () => {
    render(<StudioMixerPanel getEngine={() => null} audio={null} />);

    fireEvent.click(screen.getByRole("tab", { name: "Voix & effets" }));

    expect(screen.getByText(/12 familles d’effets × 25 intensités = 300 réglages/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Son naturel" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Alien" })).toHaveAttribute("aria-pressed", "false");

    const presetList = screen.getByRole("combobox", { name: "Liste des réglages d’effets vocaux" });
    expect(within(presetList).getAllByRole("option")).toHaveLength(301);
    fireEvent.change(presetList, { target: { value: "alien-25" } });
    expect(screen.getByRole("button", { name: "Alien" })).toHaveAttribute("aria-pressed", "true");
  });
});
