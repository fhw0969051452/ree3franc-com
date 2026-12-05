import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BackgroundSceneRemoval from "@/components/BackgroundSceneRemoval";

const state = vi.hoisted(() => ({ role: "admin" as string | null, removed: false, imageRemoved: false, bannerRemoved: false }));
const remove = vi.hoisted(() => vi.fn());
const removeImage = vi.hoisted(() => vi.fn());
const removeBanner = vi.hoisted(() => vi.fn());
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: state.role ? { role: state.role } : null }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/MediaThumbnail", () => ({ default: () => null }));
vi.mock("@/lib/footerBannerMedia", () => ({
  BANNER_MEDIA_EVENT: "test-banner-change", loadBannerMedia: async () => {}, removeBannerMedia: removeBanner, resolveBannerMediaUrl: async () => undefined,
  getBannerMediaState: () => ({ items: state.bannerRemoved ? [] : [{ id: "banner-1", kind: "video", name: "Clip bannière", url: "/banner.mp4" }] }),
}));
vi.mock("@/lib/backgroundSlideshowConfig", () => ({
  BACKGROUND_SLIDESHOW_EVENT: "test-background-change",
  getBackgroundSlideshowConfig: () => ({}), getBackgroundMediaUrls: () => ({}),
  loadBackgroundSlideshowConfig: async () => {}, themeLabel: () => "Musique",
  listBackgroundEntries: () => state.removed ? [] : [{ id: "uploaded-86", theme: "musique", url: "/scene.mp4", poster: "", source: "built-in" }],
  permanentlyDeleteBackgroundScene: remove, permanentlyDeleteBackgroundMedia: removeImage,
}));
const backgrounds = [{ id: "img-1", label: "Image jardin", mediaType: "image" as const, url: "/image.jpg" }];

const renderPanel = (items = backgrounds) => render(
  <MemoryRouter><BackgroundSceneRemoval backgrounds={items} /></MemoryRouter>,
);

beforeEach(() => { cleanup(); state.role = "admin"; state.removed = false; state.imageRemoved = false; state.bannerRemoved = false; remove.mockReset(); removeImage.mockReset(); removeBanner.mockReset(); });
describe("private slideshow bulk removal", () => {
  it("shows administrators the selection controls and no sign-in hint", async () => {
    renderPanel();
    await screen.findByRole("checkbox", { name: /Vidéo 1/ });
    expect(screen.getByTestId("remove-selected-media")).toBeTruthy();
    expect(screen.queryByTestId("admin-removal-hint")).toBeNull();
  });
  it.each([null, "user", "moderator"])("points %s to the admin sign-in instead of hiding the option", async role => {
    state.role = role;
    renderPanel();
    await waitFor(() => expect(screen.getByTestId("media-removal-list").children.length).toBe(3));
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByTestId("remove-selected-media")).toBeNull();
    expect(screen.getByTestId("admin-removal-hint").textContent).toContain("administrateurs");
    expect(screen.getByTestId("admin-removal-signin").getAttribute("href")).toBe("/connexion");
  });
  it("requires confirmation before permanently removing checked media", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    renderPanel();
    fireEvent.click(await screen.findByRole("checkbox", { name: /Vidéo 1/ }));
    fireEvent.click(screen.getByTestId("remove-selected-media"));
    expect(remove).not.toHaveBeenCalled();
  });
  it("removes checked video, image and floating banner media and reads back the list", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    remove.mockImplementation(async () => { state.removed = true; window.dispatchEvent(new Event("test-background-change")); return null; });
    removeImage.mockResolvedValue(null);
    removeBanner.mockImplementation(async () => { state.bannerRemoved = true; window.dispatchEvent(new Event("test-banner-change")); return { message: null, localOnly: false }; });
    const result = renderPanel();
    fireEvent.click(await screen.findByRole("checkbox", { name: /Vidéo 1/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Image jardin/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Clip bannière/ }));
    fireEvent.click(screen.getByTestId("remove-selected-media"));
    await waitFor(() => expect(remove).toHaveBeenCalledWith("uploaded-86"));
    await waitFor(() => expect(removeImage).toHaveBeenCalledWith("/image.jpg"));
    await waitFor(() => expect(removeBanner).toHaveBeenCalledWith("banner-1"));
    result.rerender(<MemoryRouter><BackgroundSceneRemoval backgrounds={[]} /></MemoryRouter>);
    await waitFor(() => expect(screen.queryByRole("checkbox")).toBeNull());
  });
  it("mounts no video decoders in the removal list", async () => {
    const result = renderPanel();
    await screen.findByRole("checkbox", { name: /Vidéo 1/ });
    expect(result.container.querySelectorAll("video").length).toBe(0);
  });
});
