import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ShopAdmin from "@/pages/ShopAdmin";
import type { ReactNode } from "react";

const { authState } = vi.hoisted(() => ({
  authState: { user: null as null | { email: string; role?: string }, loading: false },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => authState,
}));
vi.mock("@/components/PageShell", () => ({
  PageShell: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/shop/ShopStudio", () => ({
  ShopStudio: () => <div data-testid="shop-studio-mock" />,
}));
vi.mock("@/lib/shopRemote", () => ({
  syncShopFromRemote: vi.fn(() => new Promise(() => {})),
}));

const renderAdmin = () => render(<MemoryRouter><ShopAdmin /></MemoryRouter>);

describe("ShopAdmin access states", () => {
  beforeEach(() => {
    authState.user = null;
    authState.loading = false;
  });

  it("shows a login action instead of a blank page when signed out", () => {
    renderAdmin();
    expect(screen.getByTestId("shop-admin-access")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /se connecter/i })).toHaveAttribute("href", "/login");
    expect(screen.queryByTestId("shop-studio-mock")).not.toBeInTheDocument();
  });

  it("explains missing admin rights to a signed-in user", () => {
    authState.user = { email: "manager@example.com", role: "user" };
    renderAdmin();
    expect(screen.getByText(/accès administrateur non attribué/i)).toBeInTheDocument();
    expect(screen.getByText(/manager@example.com/)).toBeInTheDocument();
    expect(screen.queryByTestId("shop-studio-mock")).not.toBeInTheDocument();
  });

  it("opens the full shop studio for an administrator", () => {
    authState.user = { email: "admin@example.com", role: "admin" };
    renderAdmin();
    expect(screen.getByTestId("shop-studio-mock")).toBeInTheDocument();
  });
});
