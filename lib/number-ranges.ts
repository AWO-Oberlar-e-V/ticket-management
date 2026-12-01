/**
 * Numbers as ranges where they follow each other: [1,2,3,4,7] with prefix "#"
 * gives "#1–4, #7".
 */
export function formatNumberRanges(numbers: number[], prefix = ""): string {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  if (sorted.length === 0) return "";

  const label = (from: number, to: number) =>
    from === to ? `${prefix}${from}` : `${prefix}${from}–${to}`;
  const parts: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (const n of sorted.slice(1)) {
    if (n === prev + 1) {
      prev = n;
      continue;
    }
    parts.push(label(start, prev));
    start = n;
    prev = n;
  }
  parts.push(label(start, prev));
  return parts.join(", ");
}
