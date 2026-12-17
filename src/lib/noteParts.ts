// "… – Part 2" → 2. Notes without a part number sort after numbered ones,
// newest first, so a multi-part topic always reads Part 1, Part 2, Part 3.
export function partNumber(title: string | null | undefined): number | null {
  const m = /\bpart\s*[-–:]?\s*(\d+)\b/i.exec(title ?? "");
  return m ? Number(m[1]) : null;
}
export function sortNotesByPart<T extends { title?: string | null; created_at?: string | null }>(notes: T[]): T[] {
  return [...notes].sort((a, b) => {
    const pa = partNumber(a.title), pb = partNumber(b.title);
    if (pa !== null && pb !== null && pa !== pb) return pa - pb;
    if (pa !== null && pb === null) return -1;
    if (pa === null && pb !== null) return 1;
    return (b.created_at ?? "").localeCompare(a.created_at ?? "");
  });
}
