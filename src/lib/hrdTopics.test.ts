import { describe, it, expect } from "vitest";
import { HRD_UNITS, HRD_HUB, hrdTopics, hrdTopicsForLWTopics } from "./hrdTopics";
import content from "@/content/hrd.json";
import { DISCIPLINES } from "./disciplines";
import { getUnitForTopicSlug } from "./labourWelfareUnits";
import { sortNotesByPart } from "./noteParts";
import { readFileSync } from "node:fs";
import { BookOpen } from "lucide-react";

describe("HRD topics", () => {
  it("keeps titles and descriptions inside the search-result limits", () => {
    for (const t of hrdTopics) {
      expect(t.seoTitle, t.slug).toBeTruthy();
      expect(t.seoTitle!.length, `${t.slug} seoTitle`).toBeLessThanOrEqual(41);
      expect(t.metaDescription!.length, `${t.slug} metaDescription`).toBeLessThanOrEqual(160);
      expect(t.faqs?.length, `${t.slug} faqs`).toBeGreaterThan(0);
    }
  });

  it("registers an icon for every topic and keeps the hub copy in range", () => {
    for (const u of content.units) for (const t of u.topics) {
      const topic = hrdTopics.find(x => x.slug === t.slug)!;
      expect(topic.icon, `${t.slug} icon ${t.icon}`).not.toBe(BookOpen);
    }
    expect(HRD_HUB.seoTitle.length).toBeLessThanOrEqual(41);
    expect(HRD_HUB.seoDescription.length).toBeLessThanOrEqual(160);
  });

  it("uses slugs that are unique across every subject", () => {
    const all = DISCIPLINES.flatMap(d => d.topics.map(t => t.slug));
    for (const t of hrdTopics) expect(all.filter(s => s === t.slug), t.slug).toHaveLength(1);
  });

  it("numbers units in order and points at real UGC NET topics", () => {
    HRD_UNITS.forEach((u, i) => expect(u.number).toBe(i + 1));
    for (const t of hrdTopics) for (const s of t.lwTopics ?? []) expect(getUnitForTopicSlug(s), s).toBeDefined();
    expect(hrdTopicsForLWTopics(["u3-knowledge-management"]).map(t => t.slug)).toEqual(["knowledge-management"]);
  });

  it("lists every topic page in the sitemap", () => {
    const xml = readFileSync("public/sitemap.xml", "utf8");
    expect(xml).toContain("<loc>https://karnhracademy.com/hrd</loc>");
    for (const t of hrdTopics) expect(xml, t.slug).toContain(`<loc>https://karnhracademy.com/hrd/${t.slug}</loc>`);
  });
});

describe("sortNotesByPart", () => {
  it("orders parts numerically, then unnumbered notes newest first", () => {
    const notes = [
      { title: "Human Resource Accounting – Part 3", created_at: "2026-01-03" },
      { title: "Overview", created_at: "2026-01-01" },
      { title: "Human Resource Accounting - Part 1", created_at: "2026-01-05" },
      { title: "Extra reading", created_at: "2026-01-09" },
      { title: "Human Resource Accounting Part 2", created_at: "2026-01-04" },
    ];
    expect(sortNotesByPart(notes).map(n => n.title)).toEqual([
      "Human Resource Accounting - Part 1",
      "Human Resource Accounting Part 2",
      "Human Resource Accounting – Part 3",
      "Extra reading",
      "Overview",
    ]);
  });
});
