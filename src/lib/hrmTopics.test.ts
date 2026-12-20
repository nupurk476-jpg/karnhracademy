import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { BookOpen } from "lucide-react";
import { HRM_RICH_TOPICS } from "./hrmTopics";
import { DISCIPLINES } from "./disciplines";
import { getUnitForTopicSlug } from "./labourWelfareUnits";
import { deepDivesForLWTopics } from "./deepDiveTopics";
import { hrTopics } from "@/components/HRTopicsSection";

describe("HRM topics with full page content", () => {
  const hrm = DISCIPLINES.find(d => d.value === "hrm")!;
  const xml = readFileSync("public/sitemap.xml", "utf8");

  it("are complete, in range, routed, listed and in the sitemap", () => {
    for (const t of HRM_RICH_TOPICS) {
      expect(t.seoTitle!.length, t.slug).toBeLessThanOrEqual(41);
      expect(t.metaDescription!.length, t.slug).toBeLessThanOrEqual(160);
      expect(t.faqs?.length, t.slug).toBeGreaterThan(0);
      expect(t.icon, t.slug).not.toBe(BookOpen);
      expect(hrTopics.some(x => x.slug === t.slug), `${t.slug} routed under /hr`).toBe(true);
      expect(hrm.topics.some(x => x.slug === t.slug), `${t.slug} in disciplines.ts`).toBe(true);
      expect(xml, t.slug).toContain(`<loc>https://karnhracademy.com/hr/${t.slug}</loc>`);
      for (const s of t.lwTopics ?? []) expect(getUnitForTopicSlug(s), s).toBeDefined();
    }
  });

  it("use slugs unique across every subject", () => {
    const all = DISCIPLINES.flatMap(d => d.topics.map(t => t.slug));
    for (const t of HRM_RICH_TOPICS) expect(all.filter(s => s === t.slug), t.slug).toHaveLength(1);
  });

  it("are linked from the UGC NET units they serve", () => {
    expect(deepDivesForLWTopics(["u2-job-evaluation"])).toContainEqual({ label: "Job Evaluation", to: "/hr/job-evaluation" });
    expect(deepDivesForLWTopics(["u3-knowledge-management"])).toContainEqual({ label: "Knowledge Management", to: "/hrd/knowledge-management" });
  });
});
