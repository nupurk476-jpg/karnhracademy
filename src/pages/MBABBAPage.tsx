import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import ContentLoadError from "@/components/ContentLoadError";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import Breadcrumbs from "@/components/Breadcrumbs";
import { DISCIPLINES, getDiscipline } from "@/lib/disciplines";
import { getSignedFileUrl } from "@/lib/signedFileUrl";
import { useDownloadGate } from "@/hooks/use-download-gate";
import SubjectCard from "@/components/SubjectCard";
import {
  ArrowRight, FileText, HelpCircle, PlayCircle, BookOpen,
  GraduationCap, Layers, Presentation, TrendingUp,
} from "lucide-react";

// The core semester-programme disciplines — excludes the standalone hubs
// (Labour Welfare for UGC NET, Micro Economics) and the Economics tracks
// (which have their own unit-based hubs and their own section below).
const STANDALONE_VALUES: string[] = ["lw", "micro-eco"];
const ECONOMICS_VALUES: string[] = ["mba-eco", "bba-eco"];
const PROGRAMME_DISCIPLINES = DISCIPLINES.filter(
  d => !STANDALONE_VALUES.includes(d.value) && !ECONOMICS_VALUES.includes(d.value),
);
const ECONOMICS_DISCIPLINES = DISCIPLINES.filter(d => ECONOMICS_VALUES.includes(d.value));

// Curated semester guidance — which subject typically lands in which
// semester of Indian BBA/MBA programmes. This is the page's unique
// editorial content (varies slightly by university; framed as "typically").
const SEMESTER_GUIDE = [
  {
    programme: "BBA / B.Com",
    rows: [
      { sem: "Sem 1–2", subjects: ["Principles of Management", "Business Communication", "Business Economics"] },
      { sem: "Sem 3–4", subjects: ["Organisational Behaviour", "Human Resource Management"] },
      { sem: "Sem 5–6", subjects: ["Strategic Management", "OD & Change Management (elective)"] },
    ],
  },
  {
    programme: "MBA / PGDM",
    rows: [
      { sem: "Sem 1", subjects: ["Principles of Management", "Organisational Behaviour", "Business Communication", "Managerial Economics"] },
      { sem: "Sem 2", subjects: ["Human Resource Management", "Strategic Management"] },
      { sem: "Sem 3–4 (HR specialisation)", subjects: ["Human Resource Development", "OD & Change Management", "International HRM Practices"] },
    ],
  },
];

const isPpt = (url: string | null) => !!url && /\.pptx?$/i.test(url.split("?")[0]);

const MBABBAPage = () => {
  const { request, GateDialog } = useDownloadGate();

  const { data: bundle, isError } = useQuery({
    queryKey: ["mba-content"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const [notesRes, quizRes, lectureRes] = await Promise.all([
        supabase.from("notes").select("id, title, description, file_url, subject, created_at"),
        (supabase.from("quizzes") as any).select("subject, published"),
        (supabase.from("lectures" as any) as any).select("subject"),
      ]);
      // Swallowed, this left every subject card with blank counts and an
      // empty deck list, with nothing saying the request had failed.
      const failed = [notesRes, quizRes, lectureRes].find((r: any) => r.error);
      if (failed?.error) throw failed.error;
      const noteRows = notesRes.data;
      const quizRows = quizRes.data;
      const lectureRows = lectureRes.data;
      const tally = (rows: any[] | null, filter?: (r: any) => boolean) => {
        const out: Record<string, number> = {};
        (rows ?? []).filter(r => !filter || filter(r)).forEach((r: any) => {
          const s = r.subject || "hrm";
          out[s] = (out[s] || 0) + 1;
        });
        return out;
      };
      return {
        counts: {
          notes: tally(noteRows),
          quizzes: tally(quizRows, (q: any) => q.published !== false),
          lectures: tally(lectureRows),
        },
        pptNotes: (noteRows ?? [])
          .filter((n: any) => isPpt(n.file_url))
          .sort((a: any, b: any) => +new Date(b.created_at) - +new Date(a.created_at)),
      };
    },
  });
  const counts = bundle?.counts ?? null;
  const pptNotes = useMemo(() => bundle?.pptNotes ?? [], [bundle]);

  // Same gated open flow as the Notes page: one-time email gate, then a
  // fresh short-lived signed URL (the bucket is private), plus a view count.
  const openPpt = (note: any) => {
    request(
      () => getSignedFileUrl(note.file_url, "notes", false),
      () => {
        supabase.rpc("increment_note_views" as any, { _note_id: note.id }).then(({ error }) => {
          if (error) console.error("view count failed", error);
        });
      },
    );
  };

  const total = (kind: "notes" | "quizzes" | "lectures") =>
    counts ? PROGRAMME_DISCIPLINES.reduce((sum, d) => sum + (counts[kind][d.value] || 0), 0) : null;

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="MBA / BBA HR & Management Studies — Notes, MCQs & Video Lectures"
        description="Free semester-wise study resources for MBA, BBA, PGDM and B.Com students — HRM, Organisational Behaviour, Principles of Management, Strategic Management, Business Communication, Human Resource Development, OD & Change Management and International HRM notes, MCQ practice sets and video lectures."
        path="/mba-bba"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: "MBA / BBA HR & Management Studies Hub",
          description: "Free notes, MCQ practice and video lectures across eight core HR & Management subjects for MBA, BBA, PGDM and B.Com students.",
          provider: { "@type": "EducationalOrganization", name: "Karn HR Academy", url: "https://karnhracademy.com" },
          isAccessibleForFree: true,
          inLanguage: "en",
          hasCourseInstance: { "@type": "CourseInstance", courseMode: "online" },
        }}
      />
      <Header />

      <main id="main-content">
        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto max-w-6xl px-6 py-10">
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "MBA / BBA Hub" }]} />

            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-accent-deep">MBA · BBA · PGDM · B.Com</p>
            <h1 className="mb-3 text-3xl font-bold leading-tight text-foreground sm:text-4xl">
              MBA / BBA Management Studies Hub
            </h1>
            <p className="mb-6 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Eight core HR &amp; Management subjects — from Principles of Management in your first semester to
              Human Resource Development, OD &amp; Change Management and International HRM in specialisation — with study notes, topic-wise
              MCQ practice and video lectures, all free.
            </p>

            <div className="flex flex-wrap gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-slate-50 px-3 py-1.5"><Layers className="h-3.5 w-3.5 text-accent-deep" /><strong className="text-foreground">{PROGRAMME_DISCIPLINES.length}</strong>&nbsp;Subjects</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-slate-50 px-3 py-1.5"><FileText className="h-3.5 w-3.5 text-accent-deep" /><strong className="text-foreground">{total("notes") ?? "…"}</strong>&nbsp;Notes</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-slate-50 px-3 py-1.5"><HelpCircle className="h-3.5 w-3.5 text-accent-deep" /><strong className="text-foreground">{total("quizzes") ?? "…"}</strong>&nbsp;MCQ Sets</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-slate-50 px-3 py-1.5"><PlayCircle className="h-3.5 w-3.5 text-accent-deep" /><strong className="text-foreground">{total("lectures") ?? "…"}</strong>&nbsp;Video Lectures</span>
            </div>
          </div>
        </section>

        {/* ── Semester guide ───────────────────────────────────────────── */}
        <section className="border-b border-border bg-slate-50 py-10" aria-labelledby="semester-guide-heading">
          <div className="mx-auto max-w-6xl px-6">
            <h2 id="semester-guide-heading" className="mb-1 text-lg font-bold text-foreground">Which subject in which semester?</h2>
            <p className="mb-4 text-xs text-muted-foreground">
              Typical placement across Indian universities — your programme may vary slightly, but this is the usual order.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {SEMESTER_GUIDE.map(g => (
                <div key={g.programme} className="rounded-lg border border-border bg-white p-5">
                  <p className="mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                    <GraduationCap className="h-4 w-4 text-accent-deep" /> {g.programme}
                  </p>
                  <div className="space-y-2.5">
                    {g.rows.map(r => (
                      <div key={r.sem} className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
                        <span className="w-40 flex-shrink-0 text-xs font-bold uppercase tracking-wide text-accent-deep">{r.sem}</span>
                        <span className="text-sm text-muted-foreground">{r.subjects.join(" · ")}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {isError && (
          <div className="mx-auto max-w-6xl px-6 pt-8">
            <ContentLoadError what="the subject inventory" compact />
          </div>
        )}

        {/* ── Subject cards ────────────────────────────────────────────── */}
        <section className="py-10" aria-labelledby="subjects-heading">
          <div className="mx-auto max-w-6xl px-6">
            <h2 id="subjects-heading" className="mb-4 text-lg font-bold text-foreground">Browse by Subject</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {PROGRAMME_DISCIPLINES.map(d => (
                <SubjectCard
                  key={d.value}
                  discipline={d}
                  notes={counts ? (counts.notes[d.value] || 0) : null}
                  quizzes={counts ? (counts.quizzes[d.value] || 0) : null}
                  lectures={counts ? (counts.lectures[d.value] || 0) : null}
                  minNotes={0}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ── Economics tracks ─────────────────────────────────────────── */}
        <section className="border-t border-border bg-white py-10" aria-labelledby="economics-heading">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-1 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-accent-deep" />
              <h2 id="economics-heading" className="text-lg font-bold text-foreground">Economics</h2>
            </div>
            <p className="mb-4 text-xs text-muted-foreground">
              Separate unit-wise hubs for MBA Managerial Economics and BBA Business Economics — different depth, same rigour.
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {ECONOMICS_DISCIPLINES.map(d => (
                <SubjectCard
                  key={d.value}
                  discipline={d}
                  notes={counts ? (counts.notes[d.value] || 0) : null}
                  quizzes={counts ? (counts.quizzes[d.value] || 0) : null}
                  lectures={counts ? (counts.lectures[d.value] || 0) : null}
                  minNotes={0}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ── PPT notes ────────────────────────────────────────────────── */}
        {pptNotes.length > 0 && (
          <section className="border-t border-border bg-slate-50 py-10" aria-labelledby="ppt-notes-heading">
            <div className="mx-auto max-w-6xl px-6">
              <div className="mb-1 flex items-center gap-2">
                <Presentation className="h-5 w-5 text-accent-deep" />
                <h2 id="ppt-notes-heading" className="text-lg font-bold text-foreground">PPT Notes</h2>
              </div>
              <p className="mb-4 text-xs text-muted-foreground">
                Slide-format notes — quick to revise from, ready for classroom presentations and seminars.
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {pptNotes.map((note: any) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => openPpt(note)}
                    className="group flex flex-col gap-1.5 rounded-lg border border-border bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <span className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-brand-cream">
                      <Presentation className="h-4 w-4 text-brand-gold-deep" />
                    </span>
                    <h3 className="text-sm font-bold leading-snug text-foreground line-clamp-2">{note.title}</h3>
                    <p className="text-[11px] text-muted-foreground">
                      {getDiscipline(note.subject)?.short ?? note.subject?.toUpperCase() ?? ""}
                    </p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-semibold text-brand-gold-deep">
                      Open PPT <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── CTA strip ────────────────────────────────────────────────── */}
        <section className="border-t border-border bg-slate-50 py-10">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-foreground">Start with your current semester's subject</h2>
              <p className="text-sm text-muted-foreground">Read the notes, then test yourself with the matching MCQ sets.</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link to="/notes" className="inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground hover:brightness-110">
                <BookOpen className="h-4 w-4" /> Browse Notes
              </Link>
              <Link to="/quizzes" className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted">
                <HelpCircle className="h-4 w-4" /> Practice MCQs
              </Link>
              <Link to="/lectures" className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted">
                <PlayCircle className="h-4 w-4" /> Video Lectures <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <GateDialog />
      <Footer />
    </div>
  );
};

export default MBABBAPage;
