import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SiteModePreview from "@/components/SiteModePreview";

const categories = ["gaming", "cinema", "music", "sport", "pets", "exploration", "racing", "anime", "nature", "creation"];

describe("Site mode preview scenes", () => {
  it("renders a distinct themed scene for all 50 category and version combinations", () => {
    render(
      <div>
        {categories.flatMap((categoryId) =>
          Array.from({ length: 5 }, (_, index) => (
            <SiteModePreview key={`${categoryId}-${index}`} categoryId={categoryId} index={index} accent="#42e8c5" secondary="#4785ef" />
          )),
        )}
      </div>,
    );

    const previews = screen.getAllByTestId(/^site-mode-preview-/);
    expect(previews).toHaveLength(50);
    expect(new Set(previews.map((preview) => preview.getAttribute("data-testid"))).size).toBe(50);
    for (const categoryId of categories) {
      for (let version = 1; version <= 5; version += 1) {
        const preview = screen.getByTestId(`site-mode-preview-${categoryId}-${version}`);
        expect(preview).toHaveAttribute("data-category", categoryId);
        expect(preview).toHaveAttribute("data-version", String(version));
        expect(preview.querySelector(`.site-mode-scene--${categoryId}`)).toBeInTheDocument();
      }
    }
  });
});