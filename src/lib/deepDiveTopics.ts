import { hrdTopics } from "./hrdTopics";
import { HRM_RICH_TOPICS } from "./hrmTopics";

// Topic pages, in any subject, that give detailed notes for UGC NET Labour
// Welfare syllabus topics (via their `lwTopics`). The Labour Welfare unit
// pages list these as "Detailed notes for this unit".
const SOURCES = [
  { prefix: "/hr", topics: HRM_RICH_TOPICS },
  { prefix: "/hrd", topics: hrdTopics },
];

export function deepDivesForLWTopics(lwSlugs: string[]): { label: string; to: string }[] {
  const wanted = new Set(lwSlugs);
  return SOURCES.flatMap(({ prefix, topics }) =>
    topics
      .filter(t => t.lwTopics?.some(s => wanted.has(s)))
      .map(t => ({ label: t.label, to: `${prefix}/${t.slug}` })),
  );
}
