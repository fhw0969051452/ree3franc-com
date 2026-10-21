import { describe, expect, it } from "vitest";
import { detectMarketplace } from "@/data/marketplaces";
import { addOrder, loadOrders, type Order } from "@/lib/shopStore";

describe("shop store", () => {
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
});
