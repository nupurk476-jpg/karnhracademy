import { useParams, Link, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import ContentLoadError from "@/components/ContentLoadError";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getDiscipline } from "@/lib/disciplines";
import { getSignedFileUrl, isPdfFile } from "@/lib/signedFileUrl";
import { useDownloadGate } from "@/hooks/use-download-gate";
import { getUnitForTopicSlug, unitRoman } from "@/lib/labourWelfareUnits";
import { partNumber, sortNotesByPart } from "@/lib/noteParts";
import { ArrowLeft, FileText, Download, Eye, HelpCircle, ChevronRight, PlayCircle, ListChecks, Users, GraduationCap } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type TopicLecture = { id: string; title: string; video_url: string | null; duration_minutes: number | null; subject: string | null };

export interface TopicFaq { q: string; a: string }
export interface TopicSyllabusPart { heading: string; items: string[] }

export interface DisciplineTopic {
  label: string;
  slug: string;
  icon: LucideIcon;
  desc: string;
  // Optional editorial content. A topic that sets these gets a fuller page:
  // its own <title>/meta description, an indexable overview (search engines
  // read this, not the PDF), a contents list, an FAQ (also emitted as
  // FAQPage structured data) and links to the UGC NET syllabus topics it
  // serves. Topics without them render exactly as before.
  /** Page <title>; keep to 41 characters so the site-name suffix survives. */
  seoTitle?: string;
  /** Meta description, up to 160 characters. */
  metaDescription?: string;
  keywords?: string[];
  overview?: string[];
  syllabus?: TopicSyllabusPart[];
  audience?: string[];
  faqs?: TopicFaq[];
  /** UGC NET Labour Welfare topic slugs this page gives detailed notes for. */
  lwTopics?: string[];
}

interface DisciplineTopicPageProps {
  subject: string;
  topics: DisciplineTopic[];
  backLink: string;
  backLabel: string;
  accentBg?: string;
  accentText?: string;
  routePrefix: string;
}

const DisciplineTopicPage = ({
  subject,
  topics,
  backLink,
  backLabel,
  accentBg = "bg-primary/10",
  accentText = "text-primary",
  routePrefix,
}: DisciplineTopicPageProps) => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const topic = topics.find((t) => t.slug === slug);
  const [notes, setNotes] = useState<any[]>([]);
  const [lectures, setLectures] = useState<TopicLecture[]>([]);
  const [failed, setFailed] = useState(false);
  const { request, openFree, GateDialog } = useDownloadGate();

  // Same free-view / gated-download split as the main Notes page: PDFs open
  // in the branded in-app reader (/notes/view/:id), everything else opens a
  // signed URL directly. Viewing stays friction-free; downloads keep the
  // one-time email gate.
  const recordView = (note: any) => {
    supabase.rpc("increment_note_views" as any, { _note_id: note.id }).then(({ error }) => {
      if (error) console.error("view count failed", error);
    });
  };
  const requestNote = (note: any, mode: "view" | "download") => {
    if (!note.file_url) return;
    if (mode === "view" && isPdfFile(note.file_url)) { navigate(`/notes/view/${note.id}`); return; }
    const open = mode === "download" ? request : openFree;
    open(() => getSignedFileUrl(note.file_url, "notes", mode === "download"), () => recordView(note));
  };

  useEffect(() => {
    if (!slug) return;
    supabase
      .from("notes")
      .select("*")
      .eq("topic_slug", slug)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        // Returning early left notes at [], rendering "No resources
        // uploaded for <topic> yet" on what was really a failed request.
        if (error) { console.error("DisciplineTopicPage: failed to load notes", error); setFailed(true); return; }
        if (!data) return;
        // Legacy HRM notes were saved with subject = null before the "subject" column existed.
        const scoped = subject === "hrm" ? data.filter((n) => !n.subject || n.subject === "hrm") : data.filter((n) => n.subject === subject);
        setNotes(sortNotesByPart(scoped));
      });
    // Video lectures filed under this topic. Optional extra: a failure here
    // just leaves the section hidden rather than flagging the whole page.
    supabase
      .from("lectures")
      .select("id, title, video_url, duration_minutes, subject")
      .eq("topic_slug", slug)
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) { console.error("DisciplineTopicPage: failed to load lectures", error); return; }
        setLectures((data ?? []).filter((l) => (subject === "hrm" ? !l.subject || l.subject === "hrm" : l.subject === subject)));
      });
  }, [slug, subject]);

  const lwLinks = useMemo(() => {
    const out: { label: string; to: string }[] = [];
    const seen = new Set<number>();
    for (const s of topic?.lwTopics ?? []) {
      const u = getUnitForTopicSlug(s);
      if (u && !seen.has(u.number)) {
        seen.add(u.number);
        out.push({ label: `UGC NET Labour Welfare — Unit ${unitRoman(u.number)}: ${u.title}`, to: `/ugc-net-labour-welfare/unit-${u.number}` });
      }
    }
    return out;
  }, [topic]);

  if (!topic) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="py-20 text-center text-muted-foreground">Topic not found.</div>
        <Footer />
      </div>
    );
  }

  const discipline = getDiscipline(subject);
  const relatedTopics = topics.filter((t) => t.slug !== topic.slug).slice(0, 6);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={topic.seoTitle ?? topic.label}
        description={topic.metaDescription ?? topic.desc}
        path={`/${routePrefix}/${topic.slug}`}
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "LearningResource",
            name: topic.label,
            description: topic.metaDescription ?? topic.desc,
            learningResourceType: "study notes",
            educationalLevel: "postgraduate",
            isAccessibleForFree: true,
            inLanguage: "en",
            ...(topic.keywords?.length ? { keywords: topic.keywords.join(", ") } : {}),
            ...(discipline ? { about: discipline.label } : {}),
            ...(topic.audience?.length ? { audience: topic.audience.map((a) => ({ "@type": "Audience", audienceType: a })) } : {}),
            provider: { "@type": "EducationalOrganization", name: "Karn HR Academy", url: "https://karnhracademy.com" },
          },
          ...(topic.faqs?.length ? [{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: topic.faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }] : []),
        ]}
      />
      <Header />
      <main id="main-content" className="mx-auto max-w-4xl px-6 py-16">
        <Breadcrumbs items={[
          { label: "Home", to: "/" },
          { label: discipline?.short ?? "Notes", to: `/${routePrefix}` },
          { label: topic.label },
        ]} />
        <Link to={backLink} className="mb-6 inline-flex items-center gap-1 text-sm text-accent-deep hover:underline">
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </Link>
        <div className="mb-8 flex items-center gap-4">
          <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${accentBg} ${accentText}`}>
            <topic.icon className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {topic.label}
            </h1>
            <p className="mt-1 text-muted-foreground">{topic.desc}</p>
          </div>
        </div>

        {failed ? (
          <ContentLoadError what={`notes for ${topic.label}`} />
        ) : notes.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-8 text-muted-foreground">
            <p>
              No resources uploaded for <strong className="text-foreground">{topic.label}</strong> yet. Check back later.
            </p>
          </div>
        ) : null}
        {notes.length > 0 && topic.overview?.length ? (
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-foreground">
            <FileText className="h-5 w-5 text-accent-deep" />
            {topic.label} notes (PDF){notes.length > 1 ? ` — ${notes.length} ${notes.every((n) => partNumber(n.title) !== null) ? "parts" : "notes"}` : ""}
          </h2>
        ) : null}
        {notes.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {notes.map((note) => (
              <div key={note.id} className="group flex flex-col rounded-lg border border-border bg-card p-5 transition-shadow hover:shadow-md">
                {note.video_url ? (
                  <video src={note.video_url} controls className="mb-3 w-full rounded-md bg-black aspect-video" />
                ) : (
                  <FileText className="mb-3 h-8 w-8 text-accent-deep" />
                )}
                <h3 className="mb-1 text-sm font-semibold text-foreground">{note.title}</h3>
                {note.description && <p className="mb-3 text-xs text-muted-foreground">{note.description}</p>}
                {note.file_url && (
                  <div className="mt-auto flex items-center gap-2 self-start">
                    <button
                      onClick={() => requestNote(note, "view")}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                    <button
                      onClick={() => requestNote(note, "download")}
                      className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:brightness-110"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {lectures.length > 0 && (
          <section id="lectures" className="mt-12 scroll-mt-24">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-foreground">
              <PlayCircle className="h-5 w-5 text-accent-deep" /> Video lectures on {topic.label}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {lectures.map((lec) => (
                <a key={lec.id} href={lec.video_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-md border border-border p-4 hover:border-accent/50">
                  <PlayCircle className="h-8 w-8 shrink-0 text-accent-deep" />
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground">{lec.title}</h3>
                    {lec.duration_minutes && <p className="text-xs text-muted-foreground">{lec.duration_minutes} min</p>}
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {topic.overview?.length ? (
          <section className="mt-12" aria-labelledby="overview-heading">
            <h2 id="overview-heading" className="mb-3 text-xl font-bold text-foreground">About {topic.label}</h2>
            <div className="space-y-3 text-[15px] leading-relaxed text-muted-foreground">
              {topic.overview.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </section>
        ) : null}

        {topic.syllabus?.length ? (
          <section className="mt-10" aria-labelledby="contents-heading">
            <h2 id="contents-heading" className="mb-4 flex items-center gap-2 text-xl font-bold text-foreground">
              <ListChecks className="h-5 w-5 text-accent-deep" /> What's inside the notes
            </h2>
            <div className={`grid gap-4 ${topic.syllabus.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {topic.syllabus.map((part) => (
                <div key={part.heading} className="rounded-lg border border-border bg-card p-5">
                  <h3 className="mb-2 text-sm font-bold text-foreground">{part.heading}</h3>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {part.items.map((it) => <li key={it}>{it}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {(topic.audience?.length || lwLinks.length > 0) ? (
          <section className="mt-10" aria-labelledby="audience-heading">
            <h2 id="audience-heading" className="mb-3 flex items-center gap-2 text-xl font-bold text-foreground">
              <Users className="h-5 w-5 text-accent-deep" /> Who these notes are for
            </h2>
            {topic.audience?.length ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {topic.audience.map((a) => <li key={a}>{a}</li>)}
              </ul>
            ) : null}
            {lwLinks.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {lwLinks.map((l) => (
                  <Link key={l.to} to={l.to} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-muted-foreground transition-colors hover:border-accent hover:text-accent-deep">
                    <GraduationCap className="h-3.5 w-3.5" /> {l.label} <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {topic.faqs?.length ? (
          <section className="mt-10" aria-labelledby="faq-heading">
            <h2 id="faq-heading" className="mb-4 flex items-center gap-2 text-xl font-bold text-foreground">
              <HelpCircle className="h-5 w-5 text-accent-deep" /> {topic.label}: frequently asked questions
            </h2>
            <div className="space-y-2.5">
              {topic.faqs.map((f) => (
                <details key={f.q} className="group rounded-lg border border-border bg-card p-4 open:shadow-sm">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-foreground">
                    <span className="mr-2 inline-block transition-transform group-open:rotate-90">›</span>{f.q}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {/* Related content — keeps every note within reach and gives crawlers
            a dense internal-link mesh between sibling topics. */}
        <section className="mt-12 border-t border-border pt-8">
          <h2 className="mb-4 text-lg font-bold text-foreground">Continue studying {discipline?.short ?? "this subject"}</h2>
          {relatedTopics.length > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {relatedTopics.map((t) => (
                <Link
                  key={t.slug}
                  to={`/${routePrefix}/${t.slug}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-muted-foreground transition-colors hover:border-accent hover:text-accent-deep"
                >
                  {t.label} <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Link to={`/notes?subject=${subject}`} className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted">
              <FileText className="h-4 w-4 text-accent-deep" /> All {discipline?.short ?? ""} notes
            </Link>
            <Link to={`/quizzes?subject=${subject}`} className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted">
              <HelpCircle className="h-4 w-4 text-accent-deep" /> Practice {discipline?.short ?? ""} MCQs
            </Link>
          </div>
        </section>
      </main>
      <GateDialog />
      <Footer />
    </div>
  );
};

export default DisciplineTopicPage;
