import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { toast, useToast } from "@/hooks/use-toast";

describe("shared toast runtime", () => {
  it("mounts its hook and shares notifications without an invalid React dispatcher", () => {
    const { result, unmount } = renderHook(() => useToast());
    let id = "";
    act(() => { id = toast({ title: "Runtime check" }).id; });
    expect(result.current.toasts.some(item => item.id === id && item.open)).toBe(true);
    act(() => result.current.dismiss(id));
    expect(result.current.toasts.find(item => item.id === id)?.open).toBe(false);
    unmount();
  });
});