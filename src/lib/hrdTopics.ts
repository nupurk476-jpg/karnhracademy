import {
  Network, AlertTriangle, UserMinus, Moon, Brain, Calculator, ClipboardCheck, Award, BadgeCheck, BookOpen,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DisciplineTopic } from "@/components/DisciplineTopicPage";
import content from "@/content/hrd.json";

// Human Resource Development (HRD) — the section at /hrd.
//
// All of its words live in src/content/hrd.json: the hub copy, the units,
// and every topic's title, meta description, overview, contents list, FAQ
// and UGC NET links. The site reads that file through this module; the
// post-build script scripts/generate-og-previews.mjs reads the same file to
// prerender each page's <head> and text for search engines and link
// previews. One file, so the two can never disagree.
//
// Adding notes:
//   • Another part of an existing topic (e.g. "Human Resource Accounting –
//     Part 4"): upload it in Admin → Notes with subject "Human Resource
//     Development" and that topic. Notes on a topic page are ordered by the
//     "Part N" in their title.
//   • A new topic: add it to the right unit (or a new unit) in hrd.json,
//     register its icon below if it uses a new one, and add its URL to
//     public/sitemap.xml (hrdTopics.test.ts checks the sitemap).
//
// Slugs are plain, readable URLs ("/hrd/employee-attrition") rather than the
// "u<unit>-" form the UGC NET and Economics syllabi use: the HRD units are an
// editorial grouping, not an exam syllabus, so a topic can move between units
// without its URL — and its search ranking — changing. Slugs must be unique
// across every subject, since topic slugs are resolved site-wide.
//
// `seoTitle` stays at 41 characters or fewer so the " — Karn HR Academy"
// suffix survives SEO.tsx's 60-character cap; `metaDescription` at 160 or
// fewer. `lwTopics` lists the UGC NET Labour Welfare topics a page serves;
// those Labour Welfare unit pages link back here as "detailed notes".

const ICONS: Record<string, LucideIcon> = {
  Network, AlertTriangle, UserMinus, Moon, Brain, Calculator, ClipboardCheck, Award, BadgeCheck, BookOpen,
};

export type HrdUnit = { number: number; title: string; topics: DisciplineTopic[] };

export const HRD_HUB = content.hub;

export const HRD_UNITS: HrdUnit[] = content.units.map(u => ({
  number: u.number,
  title: u.title,
  topics: u.topics.map(({ icon, ...t }) => ({ ...t, icon: ICONS[icon] ?? BookOpen })),
}));

export const hrdTopics: DisciplineTopic[] = HRD_UNITS.flatMap(u => u.topics);

/** HRD topic pages that give detailed notes for the given UGC NET Labour Welfare topics. */
export function hrdTopicsForLWTopics(lwSlugs: string[]): DisciplineTopic[] {
  const wanted = new Set(lwSlugs);
  return hrdTopics.filter(t => t.lwTopics?.some(s => wanted.has(s)));
}
