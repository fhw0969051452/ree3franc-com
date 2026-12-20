import { act, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";

const CONSENT_KEY = "gtgwhte.cookie-consent.v1";

function renderBanner() {
  return render(
    <MemoryRouter>
      <CookieConsentBanner />
    </MemoryRouter>,
  );
}

describe("CookieConsentBanner", () => {
  beforeEach(() => {
    localStorage.clear();
    document.querySelectorAll('script[data-cookie-optional="true"]').forEach((script) => script.remove());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
    document.querySelectorAll('script[data-cookie-optional="true"]').forEach((script) => script.remove());
  });

  it("offers accept and refuse before optional scripts load", () => {
    renderBanner();

    expect(screen.getByText("Préférences cookies")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accepter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refuser" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accepter" }).closest("[data-no-text-glow]")).not.toBeNull();
    expect(document.querySelectorAll('script[data-cookie-optional="true"]')).toHaveLength(0);
  });

  it("retracts after ten seconds without recording consent and can reopen", () => {
    vi.useFakeTimers();
    renderBanner();

    act(() => vi.advanceTimersByTime(9_999));
    expect(screen.getByRole("button", { name: "Accepter" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("button", { name: "Accepter" })).not.toBeInTheDocument();
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(document.querySelectorAll('script[data-cookie-optional="true"]')).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Préférences cookies" }));
    expect(screen.getByRole("button", { name: "Refuser" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Refuser" }));
    expect(localStorage.getItem(CONSENT_KEY)).toBe("refused");
  });

  it("does not retract while the visitor is using the popup", () => {
    vi.useFakeTimers();
    renderBanner();
    const accept = screen.getByRole("button", { name: "Accepter" });
    fireEvent.focus(accept);
    act(() => vi.advanceTimersByTime(20_000));
    expect(accept).toBeInTheDocument();
    fireEvent.blur(accept);
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.queryByRole("button", { name: "Accepter" })).not.toBeInTheDocument();
  });

  it("loads optional scripts only after acceptance and remembers the choice", () => {
    renderBanner();
    fireEvent.click(screen.getByRole("button", { name: "Accepter" }));

    expect(localStorage.getItem(CONSENT_KEY)).toBe("accepted");
    expect(document.querySelectorAll('script[data-cookie-optional="true"]')).toHaveLength(2);
    const adsense = document.querySelector<HTMLScriptElement>("#cookie-consent-ads");
    expect(adsense?.src).toBe("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6377816269623272");
    expect(adsense?.async).toBe(true);
    expect(adsense?.crossOrigin).toBe("anonymous");
    expect(screen.getByRole("button", { name: "Préférences cookies" })).toBeInTheDocument();
  });

  it("publishes the AdSense account and ads.txt seller declaration", () => {
    const appShell = readFileSync("index.html", "utf8");
    const sellers = readFileSync("public/ads.txt", "utf8");

    expect(appShell).toContain('<meta name="google-adsense-account" content="ca-pub-6377816269623272"');
    expect(sellers.trim().split(/\r?\n/)).toContain("google.com, pub-6377816269623272, DIRECT, f08c47fec0942fa0");
  });

  it("remembers a refusal without loading optional scripts", () => {
    renderBanner();
    fireEvent.click(screen.getByRole("button", { name: "Refuser" }));

    expect(localStorage.getItem(CONSENT_KEY)).toBe("refused");
    expect(document.querySelectorAll('script[data-cookie-optional="true"]')).toHaveLength(0);
  });

  it("keeps optional scripts disabled when the choice cannot be saved", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage is unavailable", "QuotaExceededError");
    });
    renderBanner();
    fireEvent.click(screen.getByRole("button", { name: "Accepter" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Les services facultatifs restent désactivés.");
    expect(document.querySelectorAll('script[data-cookie-optional="true"]')).toHaveLength(0);
  });
});
