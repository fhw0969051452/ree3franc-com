import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShopStudio } from "@/components/shop/ShopStudio";

vi.mock("@/lib/shopRemote", () => ({
  remoteDeleteProduct: vi.fn(),
  remoteLoadOrders: vi.fn(async () => []),
  remoteSaveProduct: vi.fn(async () => ({ error: null })),
  remoteSaveSetting: vi.fn(async () => ({ error: null })),
  remoteSetOrderStatus: vi.fn(async () => ({ error: null })),
  uploadShopMedia: vi.fn(async () => null),
}));

afterEach(() => cleanup());

describe("ShopStudio embedded administration", () => {
  it("renders the admin heading and product panel outside a dialog", () => {
    render(
      <ShopStudio
        open
        onOpenChange={vi.fn()}
        embedded
        catalog={[]}
        onProductsChanged={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Administration de la boutique" })).toBeInTheDocument();
    expect(screen.getByTestId("shop-admin-panel")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Produits" })).toBeInTheDocument();
  });
});
