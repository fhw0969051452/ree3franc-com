export function pickNextWithoutRepeats(
  items: readonly string[],
  played: Set<string>,
  previous?: string,
  random: () => number = Math.random,
): string | undefined {
  if (items.length === 0) return undefined;

  let candidates = items.filter((item) => !played.has(item));
  if (candidates.length === 0) {
    played.clear();
    candidates = items.filter((item) => item !== previous);
  }
  if (candidates.length === 0) candidates = [...items];

  const index = Math.min(candidates.length - 1, Math.floor(random() * candidates.length));
  const next = candidates[index];
  played.add(next);
  return next;
}
