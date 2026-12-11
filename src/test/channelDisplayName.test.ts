import { describe, expect, it } from "vitest";
import { channelDisplayName } from "@/lib/channelDisplayName";

describe("channelDisplayName", () => {
  it("uses current YouTube titles for channel handles", () => {
    const cases = [
      ["yinwinwlo TOKYO SQUAD", "https://www.youtube.com/@yinwinwloTOKYOSQUAD", "yinwinwloTOKYOSQUAD「団 画"],
      ["@yinwinwloTOKYOSQUAD", "https://www.youtube.com/@yinwiwloPRADOOAQUAND%C3%8B", "@yinwinwloTOKYOSQUAD「団 画"],
      ["Coass Squad", "https://www.youtube.com/@Coasscc.CoassccLondonaSquad", "Coass cc & Coass cc Londona Squad「団 画"],
      ["愛S O I H A LL愛j", "https://www.youtube.com/@%E6%84%9BSOIHALL%E6%84%9B%E6%84%9Ba%E6%84%9Bb%E6%84%9Bo%E6%84%9Bp", "愛S O I H A LL愛j「団 画"],
      ["愛a愛b愛o愛pluxce", "https://www.youtube.com/@%E6%84%9Ba%E6%84%9Bb%E6%84%9Bo%E6%84%9Bpluxce", "愛a愛b愛o愛pluxce「団 画"],
      ["l_愛y愛yl愛a愛b愛o愛+l", "https://www.youtube.com/@l_%E6%84%9By%E6%84%9Byl%E6%84%9Ba%E6%84%9Bb%E6%84%9Bo%E6%84%9B", "l_愛y愛yl愛a愛b愛o「団 画"],
    ];

    for (const [name, url, expected] of cases) {
      expect(channelDisplayName(name, url)).toBe(expected);
    }
  });

  it("leaves other channels unchanged", () => {
    expect(channelDisplayName("Coass Squad", "https://www.youtube.com/@Coass")).toBe("Coass Squad");
    expect(channelDisplayName("Unrelated", "https://example.com/@yinwinwloTOKYOSQUAD")).toBe("Unrelated");
  });
});
