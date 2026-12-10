/** Near-duplicate key: same story from two sources shares its first five title words. */
export function storyKey(title?: string | null): string {
  const words = String(title || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  return words.length >= 6 ? `p:${words.slice(0, 5).join(" ")}` : "";
}
