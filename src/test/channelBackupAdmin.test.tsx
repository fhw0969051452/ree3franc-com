import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChannelBackupAdmin from "@/pages/ChannelBackupAdmin";

const mocks = vi.hoisted(() => ({
  session: false,
  admin: false,
  rpc: vi.fn(),
  reload: vi.fn(),
}));

vi.mock("@/components/PageShell", () => ({ PageShell: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("react-helmet-async", () => ({ Helmet: () => null }));
vi.mock("@/lib/channelData", () => ({
  useChannelData: () => ({ channels: [{ id: "c1", name: "Channel" }], items: [], error: false, reload: mocks.reload }),
}));
vi.mock("@/lib/channelBackupAdmin", () => ({
  channelBackupAdmin: {
    auth: {
      getSession: async () => ({ data: { session: mocks.session ? {} : null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signOut: vi.fn(),
    },
    rpc: mocks.rpc,
  },
}));

describe("backup channel administration", () => {
  beforeEach(() => {
    mocks.session = false;
    mocks.admin = false;
    mocks.rpc.mockReset().mockImplementation(async (name: string) =>
      name === "backup_is_channel_admin" ? { data: mocks.admin, error: null } : { data: null, error: null });
    mocks.reload.mockReset().mockResolvedValue(undefined);
  });

  it("does not show editing controls to a signed-out visitor", async () => {
    render(<ChannelBackupAdmin />);
    expect(await screen.findByRole("button", { name: "Se connecter" })).toBeInTheDocument();
    expect(screen.queryByText("Ajouter une chaîne")).not.toBeInTheDocument();
  });

  it("denies editing to a signed-in non-administrator", async () => {
    mocks.session = true;
    render(<ChannelBackupAdmin />);
    expect(await screen.findByText(/ne possède pas les droits/)).toBeInTheDocument();
    expect(screen.queryByText("Ajouter une chaîne")).not.toBeInTheDocument();
  });

  it("sends a channel addition to the protected backup RPC", async () => {
    mocks.session = true;
    mocks.admin = true;
    render(<ChannelBackupAdmin />);
    fireEvent.change(await screen.findByLabelText("Nom de la chaîne"), { target: { value: "Example" } });
    fireEvent.change(screen.getByLabelText("Lien de la chaîne"), { target: { value: "https://www.youtube.com/@example" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Ajouter" })[0]);
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("backup_manage_channels", expect.objectContaining({
      action: "add_channel",
      data: expect.objectContaining({ name: "Example", url: "https://www.youtube.com/@example" }),
    })));
    expect(await screen.findByText("Chaîne ajoutée.")).toBeInTheDocument();
  });
});
