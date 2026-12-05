import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import BackgroundSceneRemoval from "@/components/BackgroundSceneRemoval";

const state = vi.hoisted(() => ({ role: "admin" as string | null, removed: false }));
const remove = vi.hoisted(() => vi.fn());
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: state.role ? { role: state.role } : null }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/BackgroundMediaPreview", () => ({ default: () => null }));
vi.mock("@/lib/backgroundSlideshowConfig", () => ({
  BACKGROUND_SLIDESHOW_EVENT: "test-background-change",
  getBackgroundSlideshowConfig: () => ({}), getBackgroundMediaUrls: () => ({}),
  loadBackgroundSlideshowConfig: async () => {}, themeLabel: () => "Musique",
  listBackgroundEntries: () => state.removed ? [] : [{ id: "uploaded-86", theme: "musique", poster: "", source: "built-in" }],
  permanentlyDeleteBackgroundScene: remove,
}));

describe("private slideshow removal", () => {
  beforeEach(() => { state.role = "admin"; state.removed = false; remove.mockReset(); });
  it.each([null, "user", "moderator"])("does not expose destructive controls to %s", role => {
    state.role = role;
    render(<BackgroundSceneRemoval />);
    expect(screen.queryByRole("button", { name: /Retirer définitivement/ })).toBeNull();
  });
  it("requires confirmation before permanently removing a video", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<BackgroundSceneRemoval />);
    fireEvent.click(await screen.findByRole("button", { name: /Retirer définitivement/ }));
    expect(remove).not.toHaveBeenCalled();
  });
  it("removes the confirmed video and reads back the updated list", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    remove.mockImplementation(async () => { state.removed = true; window.dispatchEvent(new Event("test-background-change")); return null; });
    render(<BackgroundSceneRemoval />);
    fireEvent.click(await screen.findByRole("button", { name: /Retirer définitivement/ }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith("uploaded-86"));
    await waitFor(() => expect(screen.queryByRole("button", { name: /Retirer définitivement/ })).toBeNull());
  });
});