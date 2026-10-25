import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ShopHeroBanner } from "@/components/ShopHeroBanner";

describe("ShopHeroBanner", () => {
  it("renders existing video banners with accessible navigation and sound controls", () => {
    render(<ShopHeroBanner products={[]} onOpen={vi.fn()} onOpenCart={vi.fn()} cartCount={0} />);

    expect(screen.getByTestId("shop-hero-banner")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Moments Anime · Drop TikTok viral" })).toBeInTheDocument();
    expect(screen.getByLabelText("Activer le son de la vidéo")).toBeInTheDocument();
    expect(document.querySelector("video")).toHaveAttribute("src", "/banner-seq-2.mp4");

    fireEvent.click(screen.getByRole("button", { name: "Bannière suivante" }));
    expect(screen.getByRole("heading", { name: "Édition YouTube Officielle" })).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Activer le son de la vidéo"));
    expect(screen.getByLabelText("Couper le son de la vidéo")).toBeInTheDocument();
  });
});
