import { Scale, BookOpen } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DisciplineTopic } from "@/components/DisciplineTopicPage";
import content from "@/content/hrm-topics.json";

// HRM topics that carry full page content (overview, contents, FAQ), kept in
// src/content/hrm-topics.json so scripts/generate-og-previews.mjs can
// prerender the same words for search engines and link previews. They are
// appended to the HRM topic list in HRTopicsSection.tsx; each also needs a
// { label, slug } entry under "hrm" in disciplines.ts (for the admin topic
// picker and courses) and its URL in public/sitemap.xml.
//
// Multi-note topics such as Job Evaluation show their notes in "Part N"
// order, so upload each note with "Part N" in its title.

const ICONS: Record<string, LucideIcon> = { Scale, BookOpen };

export const HRM_RICH_TOPICS: DisciplineTopic[] = content.topics.map(({ icon, ...t }) => ({
  ...t,
  icon: ICONS[icon] ?? BookOpen,
}));
