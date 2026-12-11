import { describe, expect, it } from "vitest";
import { channelDisplayName } from "@/lib/channelDisplayName";

describe("channelDisplayName", () => {
  it("uses the current YouTube title for the matching handle", () => {
    expect(channelDisplayName(
      "yinwinwlo TOKYO SQUAD",
      "https://www.youtube.com/@yinwinwloTOKYOSQUAD",
    )).toBe("yinwinwloTOKYOSQUAD「団 画");
  });

  it("leaves other channels unchanged", () => {
    expect(channelDisplayName("Coass Squad", "https://www.youtube.com/@Coass")).toBe("Coass Squad");
    expect(channelDisplayName("Unrelated", "https://example.com/@yinwinwloTOKYOSQUAD")).toBe("Unrelated");
  });
});
