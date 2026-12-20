import { act, fireEvent, render, screen } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApplicationPromo } from "@/components/ApplicationPromo";

describe("application presentation", () => {
  afterEach(() => vi.useRealTimers());

  it("offers the existing debug APK as an ARM64 test download", () => {
    const page = readFileSync("public/application.html", "utf8");
    expect(page).toContain('href="/application/GTGWHTE-TEST-ARM64.apk" download');
    expect(page).toContain("Version de test pour Android ARM64");
    expect(existsSync("public/application/GTGWHTE-TEST-ARM64.apk")).toBe(true);
  });

  it("keeps the APK prompt closed until the visitor opens it", () => {
    vi.useFakeTimers();
    render(<ApplicationPromo />);
    expect(screen.queryByRole("link", { name: "Voir la présentation" })).toBeNull();
    act(() => vi.advanceTimersByTime(16000));
    expect(screen.queryByRole("link", { name: "Voir la présentation" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Application GTGWHTE" }));
    expect(screen.getByRole("link", { name: "Voir la présentation" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Télécharger l’APK Android ARM64" }))
      .toHaveAttribute("href", "/application/GTGWHTE-TEST-ARM64.apk");
    expect(screen.getByRole("link", { name: "Télécharger l’APK Android ARM64" }))
      .toHaveAttribute("download");
    expect(screen.getByLabelText("Présentation de l’application GTGWHTE")).toHaveAttribute("preload", "none");
    fireEvent.click(screen.getByRole("button", { name: "Réduire la présentation" }));
    expect(screen.queryByRole("link", { name: "Voir la présentation" })).toBeNull();
  });
});
