import { describe, expect, it } from "vitest";
import { installMediaProtection } from "@/lib/mediaProtection";

describe("protection des médias publics", () => {
  it("bloque la copie facile des médias sans bloquer les formulaires ou les captures système", () => {
    const video = document.createElement("video");
    const input = document.createElement("input");
    document.body.append(video, input);
    installMediaProtection();
    for (const type of ["contextmenu", "dragstart", "copy", "cut", "paste"]) {
      expect(video.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))).toBe(false);
      expect(input.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))).toBe(true);
    }
    expect(video.getAttribute("controlsList")).toBe("nodownload noremoteplayback");
    expect(video.hasAttribute("disableRemotePlayback")).toBe(true);
    expect(video.getAttribute("draggable")).toBe("false");

    const saveShortcut = new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true, cancelable: true });
    expect(video.dispatchEvent(saveShortcut)).toBe(false);
    expect(input.dispatchEvent(new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true, cancelable: true }))).toBe(true);

    expect(document.dispatchEvent(new KeyboardEvent("keydown", { key: "PrintScreen", cancelable: true }))).toBe(true);
    installMediaProtection();
    expect(document.querySelectorAll("style[data-media-protection]")).toHaveLength(1);
    video.remove();
    input.remove();
  });
});