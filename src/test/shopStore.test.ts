import { describe, expect, it } from "vitest";
import { detectMarketplace, MARKETPLACES, marketplacesOfKind } from "@/data/marketplaces";
import {
  addOrder, loadAppearance, loadOrders, saveAppearance, type Order,
} from "@/lib/shopStore";

describe("shop store", () => {
  it("only offers the retained storefronts", () => {
    expect(MARKETPLACES.map(m => m.id)).toEqual(["aliexpress", "amazon"]);
    expect(marketplacesOfKind("digital")).toEqual([]);
  });
  it("detects marketplaces from affiliate links", () => {
    expect(detectMarketplace("https://s.click.aliexpress.com/e/_x")).toBe("aliexpress");
    expect(detectMarketplace("https://www.amazon.fr/dp/1")).toBe("amazon");
    expect(detectMarketplace("https://www.eneba.com/x")).toBe("eneba");
    expect(detectMarketplace("https://www.instant-gaming.com/fr/1")).toBe("instantgaming");
    expect(detectMarketplace("https://www.ebay.fr/itm/1")).toBeUndefined();
    expect(detectMarketplace("https://www.temu.com/x")).toBeUndefined();
    expect(detectMarketplace("https://example.com")).toBeUndefined();
  });
  it("persists orders newest first", () => {
    const base = { total: 1, status: "pending_payment", payment: "card", lines: [], customer: {} } as unknown as Order;
    addOrder({ ...base, id: "A", createdAt: "x" });
    addOrder({ ...base, id: "B", createdAt: "y" });
    expect(loadOrders().map(o => o.id)).toEqual(["B", "A"]);
  });
  it("persists storefront controls with backward-compatible defaults", () => {
    const appearance = loadAppearance();
    expect(appearance).toMatchObject({
      storeTitle: "Boutique Central 20158",
      showHero: true,
      showCampaignBanner: true,
      showTrust: true,
    });
    saveAppearance({ ...appearance, storeTitle: "Vitrine de test", showTrust: false });
    expect(loadAppearance()).toMatchObject({ storeTitle: "Vitrine de test", showTrust: false });
    saveAppearance({ ...appearance });
  });
});
