import { beforeEach, describe, expect, it } from "vitest";
import { getLaunchFormat, setLaunchFormat } from "@/components/LaunchFormatPicker";

describe("launch format", () => {
  beforeEach(() => localStorage.clear());

  it("defaults to the app presentation while preserving the browser fallback", () => {
    expect(getLaunchFormat()).toBe("app");
    setLaunchFormat("browser");
    expect(getLaunchFormat()).toBe("browser");
  });
});
