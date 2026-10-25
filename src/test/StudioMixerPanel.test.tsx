import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import StudioMixerPanel from "@/components/StudioMixerPanel";

describe("panneau de mixage Studio", () => {
  it("expose les 40 familles, les 1 000 traitements et les sons expressifs", () => {
    render(<StudioMixerPanel getEngine={() => null} audio={null} />);

    fireEvent.click(screen.getByRole("tab", { name: "Voix & effets" }));

    expect(screen.getByText(/40 timbres × 25 intensités = 1000 traitements modulables/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Son naturel" })).toHaveAttribute("aria-pressed", "true");

    const familyCatalog = screen.getByTestId("studio-voice-family-catalog");
    expect(within(familyCatalog).getAllByRole("button")).toHaveLength(40);

    const presetList = screen.getByRole("combobox", { name: "Catalogue des 1000 traitements" });
    expect(within(presetList).getAllByRole("option")).toHaveLength(1001);
    fireEvent.change(presetList, { target: { value: "alien-25" } });
    expect(screen.getByRole("button", { name: "Alien", pressed: true })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("studio-voice-modulation-toggle"));
    expect(screen.getByTestId("studio-voice-manual-controls")).toBeInTheDocument();
    const reverb = screen.getByRole("slider", { name: "Modulation manuelle de réverbération" });
    fireEvent.change(reverb, { target: { value: "35" } });
    expect(reverb).toHaveValue("35");

    fireEvent.click(screen.getByTestId("studio-voice-mode-expressions"));
    const effectCatalog = screen.getByTestId("studio-sound-effect-catalog");
    expect(within(effectCatalog).getAllByRole("button")).toHaveLength(40);
    for (const id of ["laugh", "cry", "surprise", "applause"]) {
      expect(screen.getByTestId(`studio-sound-effect-${id}`)).toBeInTheDocument();
    }
  });
});
