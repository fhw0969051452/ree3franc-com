import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AccountPaused from "@/pages/AccountPaused";

const { refreshProfile, upsert } = vi.hoisted(() => ({
  refreshProfile: vi.fn(async () => {}),
  upsert: vi.fn(async () => ({ error: null })),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { user_id: "user-1" },
    logout: vi.fn(),
    refreshProfile,
  }),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ upsert }) },
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AccountPaused", () => {
  it("lets the signed-in user reactivate their account", async () => {
    render(<AccountPaused />);

    fireEvent.click(screen.getByRole("button", { name: /réactiver mon compte/i }));

    await waitFor(() => expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      id: "user-1",
      account_paused: false,
    })));
    expect(refreshProfile).toHaveBeenCalledOnce();
  });
});
