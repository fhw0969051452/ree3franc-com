import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopHeroBanner } from "@/components/ShopHeroBanner";
import heroBannerVideo from "@/assets/shop-hero-banner.mp4.asset.json";

describe("bannière vidéo du magasin", () => {
  it("lit la vidéo fournie en boucle, sans texte ni commandes superposés", () => {
    render(<ShopHeroBanner />);

    const banner = screen.getByRole("img", { name: "Bandeau vidéo Central 20158" });
    const video = screen.getByTestId("shop-hero-banner-video");

    expect(banner).toBeInTheDocument();
    expect(video).toBeInTheDocument();
    expect(video.tagName).toBe("VIDEO");
    expect(video).toHaveAttribute("src", heroBannerVideo.url);
    expect((video as HTMLVideoElement).muted).toBe(true);
    expect(video).toHaveAttribute("loop");
    expect(video).toHaveAttribute("autoplay");
    expect(video).toHaveClass("absolute", "inset-0", "h-full", "w-full", "object-cover");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/soldes|livraison|anime|central market/i)).not.toBeInTheDocument();
  });

  it("ne réaffiche plus les anciens bandeaux SVG en rotation", () => {
    render(<ShopHeroBanner />);
    expect(document.querySelector("img[data-testid='shop-hero-banner-image']")).not.toBeInTheDocument();
  });
});
