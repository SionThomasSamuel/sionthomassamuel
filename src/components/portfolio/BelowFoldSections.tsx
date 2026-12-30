import {
  Suspense,
  lazy,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Command,
  Download,
  FlaskConical,
  Landmark,
  Palette,
  RotateCcw,
  Trophy,
  Users,
} from "lucide-react";
import { BrandMark } from "@/components/branding/BrandMark";
import { branding } from "@/data/branding";
import { manuscriptAuthorNotes } from "@/data/manuscriptNotes";
import { soundEngine } from "@/lib/sound";

type ExtendedSoundEngine = typeof soundEngine & {
  playHarmonicHover?: (pan?: number) => void;
  playMicroClick?: (pan?: number) => void;
};
const sfx = soundEngine as ExtendedSoundEngine;

const panFromPointer = (clientX: number): number => {
  if (typeof window === "undefined" || window.innerWidth <= 0) return 0;
  return Math.max(-0.65, Math.min(0.65, (clientX / window.innerWidth) * 2 - 1));
};
import {
  achievements,
  beyondActivities,
  futureProjects,
  olympiadTimeline,
  olympiadGrades,
  profile,
  socialLinks,
  type BeyondActivity,
} from "@/data/portfolio";
import { loadPrologueReaderChunk } from "@/lib/idlePrefetch";
import { inertialScrollTo } from "@/lib/scrollPhysics";
import { RedactedNote } from "./RedactedNote";
import {
  Reveal,
  Scramble,
  Section,
  SectionHeading,
  Typewriter,
  toneStyle,
  toneVar,
} from "./shared";

/* ---------- Section 03: Achievements (Clean 5-Card Luxury Bento Grid — Top 5 Flagship Only) ---------- */
export const Achievements = memo(function Achievements() {
  const topFive = achievements.slice(0, 5);

  return (
    <Section id="achievements" choreography="cascade-ltr" className="below-fold-section">
      <SectionHeading
        id="achievements"
        index="03"
        eyebrow="Achievements"
        variant="cascade-ltr"
        title="Five flagship results across code, olympiads and chess."
        intro="Selected headline honours only, with no repeats from other sections."
      />

      <div
        role="region"
        aria-label="Top 5 flagship achievements"
        className="grid grid-cols-1 gap-5 md:grid-cols-6 lg:gap-6"
      >
        {topFive.map((item, idx) => {
          const isPrimarySpotlight = idx === 0;
          const isSecondarySpotlight = idx === 1;
          const colSpan = isPrimarySpotlight
            ? "md:col-span-6 lg:col-span-4"
            : isSecondarySpotlight
              ? "md:col-span-6 lg:col-span-2"
              : "md:col-span-3 lg:col-span-2";

          return (
            <Reveal key={item.title} variant="cascade-ltr" delay={idx * 70} className={colSpan}>
              <article
                data-tilt-max="3.2"
                data-cursor="VIEW"
                style={toneStyle(item.tone)}
                className={`glass-card bento-spotlight luxury-frame tilt-specular ripple group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1.5 active:scale-[0.99] sm:p-8 ${
                  isPrimarySpotlight
                    ? "luxury-corners border-[#E2C07D]/36 bg-gradient-to-br from-[#19150E]/94 via-[#0F0F13]/92 to-[#0A0A0E]/95"
                    : ""
                }`}
              >
                <span className="flash-sweep" aria-hidden="true" />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3 font-mono text-[11px] tracking-[0.2em]">
                    <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                      <span className="text-primary">{item.category}</span>
                      {item.when && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.when}</span>
                        </>
                      )}
                    </div>
                    <Scramble text={`0${idx + 1} / 05`} className="shrink-0 tabular-nums text-faint" />
                  </div>

                  <h3
                    className={`stagger-child mt-5 font-serif font-semibold tracking-[-0.015em] text-foreground transition-colors duration-200 group-hover:text-[#FFF8E8] [text-wrap:balance] ${
                      isPrimarySpotlight ? "text-3xl sm:text-4xl" : "text-2xl sm:text-[1.75rem]"
                    }`}
                    style={{ "--i": 0 } as CSSProperties}
                  >
                    {item.title}
                  </h3>
                  <p className="mt-2 font-sans text-sm font-medium text-primary sm:text-base">
                    <Typewriter text={item.result} speed={22} delay={160 + idx * 60} caret={true} />
                  </p>
                  <p className="stagger-child mt-1 text-xs text-faint" style={{ "--i": 1 } as CSSProperties}>
                    {item.org}
                  </p>
                </div>

                <ul
                  className={`relative z-10 mt-6 grid gap-2.5 border-t border-white/[0.08] pt-5 text-sm leading-relaxed text-muted-foreground ${
                    isPrimarySpotlight ? "sm:grid-cols-2 sm:gap-x-6" : "grid-cols-1"
                  }`}
                >
                  {item.points.map((pt, ptIdx) => (
                    <li
                      key={pt}
                      style={{ "--i": ptIdx, "--stagger-base": "140ms", "--stagger-step": "55ms" } as CSSProperties}
                      className="stagger-row interactive-bullet flex items-start gap-2.5 rounded-lg px-1.5 py-0.5 -mx-1.5 transition-[transform,color,background-color] duration-150"
                    >
                      <span
                        aria-hidden="true"
                        className="interactive-bullet-dot mt-2 size-1.5 shrink-0 rounded-full bg-primary/80 transition-transform duration-150"
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
});

/* ---------- Section 04: Olympiads (Interactive Grade Filter & LogiQuids Percentile Bar) ---------- */
const OLYMPIAD_FILTERS = [
  { id: "all", label: "All Grades" },
  { id: "5", label: "Grade 5" },
  { id: "6", label: "Grade 6" },
  { id: "7", label: "Grade 7" },
] as const;

type OlympiadFilterId = (typeof OLYMPIAD_FILTERS)[number]["id"];

export const Olympiads = memo(function Olympiads() {
  const [activeFilter, setActiveFilter] = useState<OlympiadFilterId>("all");
  const [activeRound, setActiveRound] = useState(2);
  const lq = olympiadTimeline.find((o) => o.title === "LogiQuids");

  const activeFilterIdx = Math.max(
    0,
    OLYMPIAD_FILTERS.findIndex((f) => f.id === activeFilter),
  );

  const visibleAwards = olympiadGrades.flatMap((g) => {
    if (activeFilter !== "all" && String(g.grade) !== activeFilter) return [];
    return g.awards.map((award) => ({
      grade: g.grade,
      headline: g.headline,
      tone: g.tone,
      ...award,
    }));
  });

  const showLogiQuids = Boolean(lq?.rounds) && (activeFilter === "all" || activeFilter === "6");

  return (
    <Section id="olympiads" choreography="shutter-unfold" className="below-fold-section">
      <SectionHeading
        id="olympiads"
        index="04"
        eyebrow="Olympiads"
        tone="cyan"
        variant="shutter-unfold"
        title="Grade by grade, medal by medal."
      />

      <Reveal variant="shutter-unfold" delay={35}>
        {/* Sliding Champagne-Gold Grade Filter Tabs */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter olympiads by grade"
            className="relative grid w-full max-w-xl grid-cols-4 rounded-xl border border-white/[0.1] bg-[#08080D]/92 p-1"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1 left-1 w-[calc(25%-0.125rem)] rounded-lg bg-gradient-to-b from-[#F2DA9E] via-[#E2C07D] to-[#C79F52] shadow-[0_10px_24px_-8px_rgba(226,192,125,0.68)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ transform: `translate3d(${activeFilterIdx * 100}%, 0, 0)` }}
            />
            {OLYMPIAD_FILTERS.map((tab, idx) => {
              const selected = tab.id === activeFilter;
              return (
                <button
                  key={tab.id}
                  id={`olympiad-filter-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="olympiad-cards-panel"
                  tabIndex={selected ? 0 : -1}
                  data-cursor="SWITCH"
                  data-sound-own="true"
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") sfx.playHarmonicHover?.(panFromPointer(e.clientX));
                  }}
                  onClick={() => {
                    if (tab.id !== activeFilter) soundEngine.playMechanicalSwitch();
                    setActiveFilter(tab.id);
                  }}
                  onKeyDown={(event) => {
                    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
                    event.preventDefault();
                    const nextIdx =
                      event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? OLYMPIAD_FILTERS.length - 1
                          : (idx + (event.key === "ArrowRight" ? 1 : -1) + OLYMPIAD_FILTERS.length) %
                            OLYMPIAD_FILTERS.length;
                    const nextTab = OLYMPIAD_FILTERS[nextIdx];
                    if (nextTab) {
                      if (nextTab.id !== activeFilter) soundEngine.playMechanicalSwitch();
                      setActiveFilter(nextTab.id);
                      document.getElementById(`olympiad-filter-${nextTab.id}`)?.focus();
                    }
                  }}
                  className={`relative z-10 min-h-11 cursor-pointer whitespace-nowrap rounded-lg px-2 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:px-3 sm:text-xs ${
                    selected ? "text-[#050507]" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <p className="font-mono text-[11px] tabular-nums uppercase tracking-[0.2em] text-faint">
            Showing {visibleAwards.length + (showLogiQuids ? 1 : 0)}{" "}
            {visibleAwards.length + (showLogiQuids ? 1 : 0) === 1 ? "result" : "results"}
          </p>
        </div>
      </Reveal>

        <div
          id="olympiad-cards-panel"
          role="tabpanel"
          aria-labelledby={`olympiad-filter-${activeFilter}`}
          className="space-y-6"
        >
          {/* Flagship LogiQuids 2024 Card with Top 0.12% Nationally Percentile Bar */}
          {showLogiQuids && lq?.rounds && (
            <Reveal variant="shutter-unfold" delay={75}>
              <article
                data-tilt-max="2.5"
                className="glass-card bento-spotlight luxury-frame luxury-corners tilt-specular relative overflow-hidden rounded-2xl border border-[#E2C07D]/32 bg-gradient-to-br from-[#17130C]/92 via-[#0D0D12]/94 to-[#08080C]/96 p-6 sm:p-8"
              >
              <span className="flash-sweep" aria-hidden="true" />
              <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] tabular-nums uppercase tracking-[0.22em] text-primary">
                    Grade 6 · {lq.when} · National Logic Olympiad
                  </p>
                  <h3 className="mt-2 font-serif text-2xl font-semibold tabular-nums text-foreground [text-wrap:balance] sm:text-3xl">
                    {lq.title} {lq.when}: 89th of 75,467
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm font-light leading-relaxed text-muted-foreground sm:text-base">
                    {lq.body}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums uppercase tracking-[0.2em] text-primary">
                  Top 0.12% Nationally
                </span>
              </div>

              {/* Interactive 3-Round Funnel */}
              <div className="relative z-10 mt-6 border-t border-white/[0.08]">
                <div className="grid grid-cols-1 divide-y divide-white/[0.08] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  {lq.rounds.map((r, j) => {
                    const isSelected = activeRound === j;
                    return (
                      <button
                        key={r.label}
                        type="button"
                        aria-pressed={isSelected}
                        data-cursor="VIEW"
                        onMouseEnter={() => setActiveRound(j)}
                        onClick={() => setActiveRound(j)}
                        className={`stat-cell tactile-surface ripple group relative cursor-pointer px-4 py-4 text-left transition-[transform,background-color] duration-200 active:scale-[0.98] sm:px-5 sm:py-5 ${
                          isSelected ? "bg-[#E5C17B]/[0.08]" : "hover:bg-[#E5C17B]/[0.04]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-primary to-transparent transition-opacity duration-200 ${
                            isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-65"
                          }`}
                        />
                        <p
                          className={`font-serif text-3xl font-semibold leading-none tabular-nums transition-transform duration-200 group-hover:-translate-y-0.5 ${
                            isSelected || j === 2 ? "text-primary" : "text-foreground"
                          }`}
                        >
                          {r.value}
                        </p>
                        <p className="mt-2 text-xs text-faint">{r.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sleek Visual Percentile Bar Highlighting Top 0.12% Nationally */}
              <div className="relative z-10 mt-1 border-t border-white/[0.08] pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.18em]">
                  <span className="text-muted-foreground">Final-Round National Percentile</span>
                  <span className="font-semibold tabular-nums text-primary">
                    99.88th Percentile · Top 0.12% Nationally
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="LogiQuids 2024 national percentile standing: Top 0.12% Nationally"
                  aria-valuenow={99.88}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="relative mt-3 h-2 w-full overflow-hidden rounded-full border border-white/[0.08] bg-[#101017]"
                >
                  <div
                    className="progress-shimmer h-full w-full origin-left rounded-full bg-gradient-to-r from-[#8E6F3A] via-[#E2C07D] to-[#FFF2CE] shadow-[0_0_16px_rgba(226,192,125,0.6)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{ transform: "scaleX(0.9988)" }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[10px] tabular-nums tracking-[0.14em] text-faint">
                  <span>75,467 Finalists</span>
                  <span className="text-primary">Rank #89</span>
                </div>
              </div>
              </article>
            </Reveal>
          )}

          {/* Filtered Olympiad Medal Cards (NSO, IEO, ICSO, ISOCSEA) */}
          <ul
            aria-label="Olympiad awards by grade"
            className={`grid grid-cols-1 gap-5 ${
              visibleAwards.length === 1 ? "md:grid-cols-1 max-w-xl" : "md:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {visibleAwards.map((a, i) => {
              const c = toneVar(a.tone);
              return (
                <Reveal
                  key={`${a.grade}-${a.name}-${a.medal}`}
                  as="li"
                  variant="shutter-unfold"
                  delay={60 + (i % 3) * 80 + Math.floor(i / 3) * 55}
                  className="h-full"
                >
                  <article
                    style={toneStyle(a.tone)}
                    className="glass-card bento-spotlight luxury-frame tilt-specular tactile-surface ripple group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0B10]/82 p-6 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-1 hover:border-[#E2C07D]/55 hover:bg-[#111017]/90"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] tabular-nums uppercase tracking-[0.2em] text-primary">
                          Grade {a.grade} · {a.headline}
                        </span>
                        <span
                          className="grade-medal grid size-10 shrink-0 place-items-center rounded-xl border bg-[#0A0A0F] font-serif text-base font-semibold tracking-wider transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3"
                          style={{ borderColor: c, color: c }}
                          aria-hidden="true"
                        >
                          {a.medal.includes("Silver") ? "II" : a.medal.includes("Bronze") ? "III" : "★"}
                        </span>
                      </div>

                      <h3 className="mt-4 font-serif text-2xl font-semibold text-foreground [text-wrap:balance] transition-colors group-hover:text-[#FFF8E8]">
                        {a.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-faint">{a.full}</p>
                    </div>

                    <p
                      className="mt-5 border-t border-white/[0.08] pt-3.5 font-mono text-xs uppercase tracking-[0.18em]"
                      style={{ color: c }}
                    >
                      {a.medal}
                    </p>
                  </article>
                </Reveal>
              );
            })}
          </ul>
        </div>
    </Section>
  );
});

const LazyPrologueReaderModal = lazy(loadPrologueReaderChunk);

/* ---------- Section 08: Future Projects (Active Builds & Milestones · In Progress) ---------- */
export const Projects = memo(function Projects() {
  const [prologueOpen, setPrologueOpen] = useState(false);
  const prologueTriggerRef = useRef<HTMLButtonElement>(null);

  const handleOpenPrologue = useCallback(() => {
    soundEngine.playDrawerChime();
    setPrologueOpen(true);
  }, []);

  const handleClosePrologue = useCallback(() => {
    soundEngine.playDrawerClose();
    setPrologueOpen(false);
  }, []);

  useEffect(() => {
    const onOpenPrologue = () => {
      soundEngine.playDrawerChime();
      setPrologueOpen(true);
    };
    window.addEventListener("sts:open-prologue", onOpenPrologue);
    return () => window.removeEventListener("sts:open-prologue", onOpenPrologue);
  }, []);

  return (
    <Section id="projects" choreography="curtain-redline" className="below-fold-section">
      <SectionHeading
        id="projects"
        index="08"
        eyebrow="Future Projects"
        variant="curtain-drop"
        wipeAccent="redline"
        title="What's next is still being built."
        intro="Active Builds & Milestones · In Progress"
      />
      <div
        role="region"
        aria-label="Active builds and milestones in progress"
        className="flex flex-col gap-6 lg:gap-7"
      >
        {futureProjects.map((project, idx) => {
          const marginNotes = project.prologueCta
            ? manuscriptAuthorNotes.filter((n) => n.placement === "card-and-modal")
            : [];
          const hasBreakdown = Boolean(project.breakdown && project.breakdown.length > 0);
          const hasProgress = Boolean(project.progress && project.progress.total > 0);
          const hasDossier = marginNotes.length > 0 || hasBreakdown || hasProgress;
          const progressPct =
            project.progress && project.progress.total > 0
              ? Math.min(100, Math.max(0, Math.round((project.progress.current / project.progress.total) * 100)))
              : null;
          const remainingCount =
            project.progress && project.progress.total > 0
              ? Math.max(0, project.progress.total - project.progress.current)
              : 0;

          return (
            <Reveal key={project.id} variant="rise-below" delay={80 + idx * 90} className="h-full">
              <article
                data-tilt-max="2.2"
                data-cursor="VIEW"
                style={toneStyle(project.tone)}
                className="glass-card bento-spotlight luxury-frame luxury-corners tilt-specular ripple group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#14120D]/92 via-[#0B0B10]/94 to-[#07070B]/96 p-6 transition-[transform,border-color] duration-300 hover:-translate-y-1.5 hover:border-[#E2C07D]/65 active:scale-[0.99] sm:p-8 lg:p-10"
              >
                <span className="flash-sweep" aria-hidden="true" />
                <div
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  style={{
                    background: "radial-gradient(560px circle at 18% 0%, rgba(226, 192, 125, 0.14), transparent 68%)",
                  }}
                  aria-hidden="true"
                />

                <div
                  className={`relative z-10 ${
                    hasDossier ? "grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10" : ""
                  }`}
                >
                  <div className={hasDossier ? "lg:col-span-7" : ""}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(226,192,125,0.75)]"
                          aria-hidden="true"
                        />
                        {project.status}
                      </span>
                      <Scramble
                        text={`0${idx + 1} / 0${futureProjects.length}`}
                        className="shrink-0 font-mono text-[11px] tabular-nums tracking-[0.2em] text-faint"
                      />
                    </div>

                    <h3
                      className="stagger-child mt-5 font-serif text-[clamp(1.7rem,2.6vw,2.35rem)] font-semibold leading-[1.12] tracking-[-0.015em] text-foreground transition-colors duration-200 group-hover:text-[#FFF8E8] [text-wrap:balance]"
                      style={{ "--i": 0 } as CSSProperties}
                    >
                      {project.title}
                    </h3>

                    {project.description && (
                      <p
                        className="stagger-child mt-4 max-w-2xl text-sm font-light leading-relaxed text-muted-foreground sm:text-base"
                        style={{ "--i": 1 } as CSSProperties}
                      >
                        {project.description}
                      </p>
                    )}

                    {project.milestone && (
                      <p
                        className="stagger-child mt-3 max-w-2xl text-sm font-light leading-relaxed text-[#E4E4E7]/90"
                        style={{ "--i": 1 } as CSSProperties}
                      >
                        {project.milestone}
                      </p>
                    )}

                    {project.latestUpdate && !hasProgress && (
                      <p
                        className="stagger-child mt-4 font-mono text-xs tabular-nums tracking-[0.12em] text-primary/95"
                        style={{ "--i": 1 } as CSSProperties}
                      >
                        {project.latestUpdate}
                      </p>
                    )}

                    {project.metrics && project.metrics.length > 0 && (
                      <div
                        className="stagger-child mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.08] pt-4 font-mono text-xs"
                        style={{ "--i": 2 } as CSSProperties}
                      >
                        {project.metrics.map((metric, mIdx) => (
                          <span key={metric.label} className="inline-flex items-center gap-4">
                            {mIdx > 0 && (
                              <span className="h-3 w-px bg-white/15" aria-hidden="true" />
                            )}
                            <span className="uppercase tracking-[0.14em] text-faint">
                              {metric.label}{" "}
                              <span className="ml-1 font-semibold normal-case tracking-[0.04em] tabular-nums text-foreground">
                                {metric.value}
                              </span>
                            </span>
                          </span>
                        ))}
                        {hasProgress && !project.progress?.milestones && remainingCount > 0 && (
                          <span className="inline-flex items-center gap-4">
                            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
                            <span className="uppercase tracking-[0.14em] text-faint">
                              Remaining{" "}
                              <span className="ml-1 font-semibold normal-case tracking-[0.04em] tabular-nums text-primary">
                                {remainingCount} {remainingCount === 1 ? "course" : "courses"}
                              </span>
                            </span>
                          </span>
                        )}
                      </div>
                    )}

                    {project.prologueCta && (
                      <div className="mt-7 flex flex-wrap items-center gap-3">
                        <button
                          ref={prologueTriggerRef}
                          type="button"
                          onClick={handleOpenPrologue}
                          data-cursor="READ"
                          data-sound-own="true"
                          aria-haspopup="dialog"
                          aria-expanded={prologueOpen}
                          className="btn-gold-primary ripple magnetic group/read relative inline-flex min-h-11 cursor-pointer items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full px-6 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5E0B3] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
                        >
                          <span className="btn-shine" aria-hidden="true" />
                          <BookOpen
                            className="size-4 shrink-0 transition-transform duration-200 group-hover/read:-rotate-6"
                            aria-hidden="true"
                          />
                          <span>{project.prologueCta}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {marginNotes.length > 0 && (
                    <div
                      className="space-y-2.5 border-t border-white/[0.08] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
                      aria-label="Classified author margin notes"
                    >
                      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-primary/90">
                        {project.dossierHeading ?? "Manuscript Dossier · Author Margin Notes"}
                      </p>
                      {marginNotes.map((note) => (
                        <RedactedNote key={note.id} note={note} compact />
                      ))}
                    </div>
                  )}

                  {hasBreakdown && project.breakdown && (
                    <div
                      className="border-t border-white/[0.08] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
                      aria-label="Puzzle rating categories"
                    >
                      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-primary/90">
                        {project.dossierHeading ?? "Puzzle Rating Categories"}
                      </p>
                      <dl className="space-y-2">
                        {project.breakdown.map((item, bIdx) => (
                          <div
                            key={item.label}
                            className="group/tier rounded-xl border border-[#E2C07D]/26 bg-[#E2C07D]/[0.055] px-4 py-2.5 transition-[border-color,background-color] duration-200 hover:border-[#E2C07D]/60 hover:bg-[#E2C07D]/[0.1]"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <dt className="flex items-baseline gap-2.5">
                                {item.code && (
                                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary/85">
                                    {item.code}
                                  </span>
                                )}
                                <span className="font-mono text-xs font-semibold tabular-nums tracking-[0.06em] text-foreground">
                                  {item.label}
                                </span>
                              </dt>
                              <dd className="font-mono text-[11px] tabular-nums tracking-[0.06em] text-primary">
                                {item.value}
                              </dd>
                            </div>
                            <div
                              className="mt-2 grid grid-cols-4 gap-1"
                              aria-hidden="true"
                            >
                              {[0, 1, 2, 3].map((segIdx) => (
                                <span
                                  key={segIdx}
                                  className={`h-1 rounded-full transition-colors duration-200 ${
                                    segIdx === bIdx
                                      ? "bg-gradient-to-r from-[#C9A259] via-[#E2C07D] to-[#F2DDB1] shadow-[0_0_8px_rgba(226,192,125,0.45)]"
                                      : segIdx < bIdx
                                        ? "bg-[#E2C07D]/28"
                                        : "bg-white/[0.07]"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}

                  {hasProgress && project.progress && progressPct !== null && (
                    <div
                      className="border-t border-white/[0.08] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
                      aria-label={project.progress.milestones ? "Title prerequisites tracker" : "Course completion tracker"}
                    >
                      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-primary/90">
                        {project.dossierHeading ?? "Curriculum Tracker"}
                      </p>
                      <div className="rounded-xl border border-[#E2C07D]/32 bg-[#E2C07D]/[0.06] p-5 transition-[border-color,background-color] duration-200 group-hover:border-[#E2C07D]/55 group-hover:bg-[#E2C07D]/[0.085]">
                        <div className="flex items-end justify-between gap-4">
                          <div>
                            <p className="font-serif text-4xl font-semibold leading-none tabular-nums text-foreground sm:text-[2.65rem]">
                              <span className="text-primary">{project.progress.current}</span>
                              <span className="mx-1.5 text-2xl font-normal text-white/35">/</span>
                              <span>{project.progress.total}</span>
                            </p>
                            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                              {project.progress.unit}
                            </p>
                          </div>
                          <span className="rounded-full border border-[#E2C07D]/35 bg-[#E2C07D]/[0.12] px-3 py-1 font-mono text-xs font-semibold tabular-nums tracking-[0.12em] text-primary">
                            {progressPct}%
                          </span>
                        </div>

                        {project.progress.milestones && project.progress.milestones.length > 0 ? (
                          <div
                            role="progressbar"
                            aria-valuenow={project.progress.current}
                            aria-valuemin={0}
                            aria-valuemax={project.progress.total}
                            aria-label={`${project.title}: ${project.progress.current} of ${project.progress.total} ${project.progress.unit}`}
                            className="mt-5 space-y-2.5"
                          >
                            {project.progress.milestones.map((req) => (
                              <div
                                key={req.code}
                                className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors duration-200 ${
                                  req.done
                                    ? "border-[#E2C07D]/55 bg-[#E2C07D]/[0.12]"
                                    : "border-white/[0.1] bg-[#07070B]/55"
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <span
                                    className={`flex size-6 shrink-0 items-center justify-center rounded border font-mono text-[10px] tabular-nums ${
                                      req.done
                                        ? "border-[#F2DDB1]/75 bg-gradient-to-b from-[#F2DDB1] via-[#E2C07D] to-[#C9A259] font-semibold text-[#050507]"
                                        : "border-[#E2C07D]/35 bg-[#E2C07D]/[0.06] text-primary/85"
                                    }`}
                                    aria-hidden="true"
                                  >
                                    {req.code}
                                  </span>
                                  <span className="text-xs font-light leading-snug text-foreground sm:text-[13px]">
                                    {req.label}
                                  </span>
                                </div>
                                <span
                                  className={`shrink-0 font-mono text-[9px] uppercase tracking-[0.18em] ${
                                    req.done ? "font-semibold text-primary" : "text-faint"
                                  }`}
                                >
                                  {req.done ? "Done" : "Pending"}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div
                            role="progressbar"
                            aria-valuenow={project.progress.current}
                            aria-valuemin={0}
                            aria-valuemax={project.progress.total}
                            aria-label={`${project.title}: ${project.progress.current} of ${project.progress.total} ${project.progress.unit}`}
                            className="mt-5 grid grid-cols-5 gap-1.5 sm:grid-cols-10"
                          >
                            {Array.from({ length: project.progress.total }).map((_, segIdx) => {
                              const done = segIdx < project.progress!.current;
                              return (
                                <span
                                  key={segIdx}
                                  className={`flex h-7 items-center justify-center rounded border font-mono text-[9px] tabular-nums transition-colors duration-300 ${
                                    done
                                      ? "border-[#F2DDB1]/70 bg-gradient-to-b from-[#F2DDB1] via-[#E2C07D] to-[#C9A259] font-semibold text-[#050507] shadow-[0_0_12px_rgba(226,192,125,0.45)]"
                                      : "border-white/[0.1] bg-[#07070B]/55 text-faint/65"
                                  }`}
                                  aria-hidden="true"
                                >
                                  {String(segIdx + 1).padStart(2, "0")}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {project.progress.caption && (
                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2C07D]/18 pt-3 font-mono text-[10px] tracking-[0.12em] text-muted-foreground">
                            <span>{project.progress.caption}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative z-10 mt-8 pt-1">
                  <div
                    className="gold-hairline h-px w-full opacity-55 transition-opacity duration-300 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>

      {prologueOpen && (
        <Suspense fallback={null}>
          <LazyPrologueReaderModal
            open={prologueOpen}
            onClose={handleClosePrologue}
            returnFocusTo={prologueTriggerRef.current}
          />
        </Suspense>
      )}
    </Section>
  );
});

/* ---------- Section 07: Beyond Academics (3D Fanned Card Deck ONLY, Arrow-Key Controlled) ---------- */
const BeyondIcon = memo(function BeyondIcon({ icon }: { icon: BeyondActivity["icon"] }) {
  const cls = "lift-icon size-6 text-primary";
  switch (icon) {
    case "users":
      return <Users className={cls} aria-hidden="true" />;
    case "trophy":
      return <Trophy className={cls} aria-hidden="true" />;
    case "palette":
      return <Palette className={cls} aria-hidden="true" />;
    case "flask":
      return <FlaskConical className={cls} aria-hidden="true" />;
    case "landmark":
      return <Landmark className={cls} aria-hidden="true" />;
  }
});

export const Beyond = memo(function Beyond() {
  const [deckIndex, setDeckIndex] = useState(0);
  const [flashTick, setFlashTick] = useState(0);
  const sectionHostRef = useRef<HTMLDivElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);
  const total = beyondActivities.length;

  const goToCard = useCallback(
    (next: number) => {
      const wrapped = (next + total) % total;
      setDeckIndex(wrapped);
      setFlashTick((t) => t + 1);
    },
    [total],
  );

  const handleDeckPointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    swipeStartRef.current = { x: event.clientX, y: event.clientY };
    suppressClickRef.current = false;
  }, []);

  const handleDeckPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const start = swipeStartRef.current;
      swipeStartRef.current = null;
      if (!start) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        suppressClickRef.current = true;
        soundEngine.playMechanicalSwitch();
        goToCard(dx < 0 ? deckIndex + 1 : deckIndex - 1);
      }
    },
    [deckIndex, goToCard],
  );

  const handleDeckPointerCancel = useCallback(() => {
    swipeStartRef.current = null;
  }, []);

  useEffect(() => {
    const onWindowKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (
        document.querySelector('[role="dialog"][aria-modal="true"]') ||
        (target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable ||
            target.closest('[role="tablist"]') ||
            target.closest(".drum-stage") ||
            target.closest(".monolith-cube-stage") ||
            target.closest(".monogram-surface")))
      ) {
        return;
      }
      const host = sectionHostRef.current;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const isFocusedInside = host.contains(document.activeElement);
      const vh = window.innerHeight || 800;
      const isInViewport = rect.height > 0 && rect.top < vh * 0.72 && rect.bottom > vh * 0.28;
      if (!isFocusedInside && !isInViewport) return;

      event.preventDefault();
      setDeckIndex((prev) => (prev + (event.key === "ArrowRight" ? 1 : -1) + total) % total);
      setFlashTick((t) => t + 1);
    };

    window.addEventListener("keydown", onWindowKeyDown);
    return () => window.removeEventListener("keydown", onWindowKeyDown);
  }, [total]);

  const handleDeckKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        goToCard(deckIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        event.stopPropagation();
        goToCard(deckIndex - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        event.stopPropagation();
        goToCard(0);
      } else if (event.key === "End") {
        event.preventDefault();
        event.stopPropagation();
        goToCard(total - 1);
      }
    },
    [deckIndex, goToCard, total],
  );

  const deckTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const handleDeckTabKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, idx: number) => {
      let nextIdx: number | null = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        nextIdx = (idx + 1) % total;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        nextIdx = (idx - 1 + total) % total;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = total - 1;
      }
      if (nextIdx !== null) {
        event.preventDefault();
        event.stopPropagation();
        goToCard(nextIdx);
        deckTabRefs.current[nextIdx]?.focus();
      }
    },
    [goToCard, total],
  );

  const activeBeyond = beyondActivities[deckIndex];

  return (
    <Section id="beyond" choreography="mosaic-diagonal" className="below-fold-section overflow-x-clip">
      <div ref={sectionHostRef}>
        <SectionHeading
          id="beyond"
          index="07"
          eyebrow="Beyond Academics"
          tone="purple"
          title="Debate tables and basketball courts."
        />

        <Reveal variant="mosaic-stage" className="choreo-mosaic-stage">
          <div
            role="region"
            aria-label="Beyond Academics 3D card deck"
            tabIndex={0}
            onKeyDown={handleDeckKeyDown}
            className="rounded-2xl py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
          >
            <div
              data-cursor="EXPLORE"
              onPointerDown={handleDeckPointerDown}
              onPointerUp={handleDeckPointerUp}
              onPointerCancel={handleDeckPointerCancel}
              className="deck-stage touch-pan-y relative mx-auto flex h-[clamp(395px,46vh,470px)] max-w-5xl items-center justify-center select-none"
            >
              {beyondActivities.map((item, idx) => {
                let offset = idx - deckIndex;
                if (offset > Math.floor(total / 2)) offset -= total;
                if (offset < -Math.floor(total / 2)) offset += total;
                const absOffset = Math.abs(offset);
                const isFront = offset === 0;
                const opacity = absOffset > 2 ? 0 : Math.max(0.3, 1 - absOffset * 0.31);

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (suppressClickRef.current) {
                        suppressClickRef.current = false;
                        return;
                      }
                      goToCard(idx);
                    }}
                    style={
                      {
                        "--deck-offset": offset,
                        "--deck-abs": absOffset,
                        opacity,
                        zIndex: 20 - absOffset,
                        pointerEvents: absOffset > 2 ? "none" : "auto",
                      } as CSSProperties
                    }
                    className="deck-slot absolute w-[clamp(272px,82vw,520px)] cursor-pointer"
                  >
                    <div
                      className="choreo-mosaic-tile"
                      data-mosaic-side={idx % 2 === 0 ? "left" : "right"}
                      style={{ "--mosaic-delay": `${idx * 55}ms` } as CSSProperties}
                    >
                      <article
                        style={toneStyle(item.tone)}
                        data-tilt-max={isFront ? "5" : "0"}
                        className={`glass-card luxury-frame relative overflow-hidden rounded-2xl p-7 sm:p-9 ${
                          isFront ? "tilt-specular card-spotlight-active luxury-pulse-border" : "hover:border-primary/40"
                        }`}
                      >
                      {isFront && <span key={flashTick} className="flash-sweep" aria-hidden="true" />}
                      {item.id === "basketball" && (
                        <svg
                          viewBox="0 0 200 200"
                          className="pointer-events-none absolute -bottom-16 -right-16 size-56 text-primary opacity-[0.07]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <circle cx="100" cy="100" r="90" />
                          <path d="M10 100 H190 M100 10 V190" />
                          <path d="M36 36 C70 70 70 130 36 164 M164 36 C130 70 130 130 164 164" />
                        </svg>
                      )}
                      <div className="relative flex items-center justify-between gap-3">
                        <span className={isFront ? "icon-float inline-flex" : "inline-flex"}>
                          <BeyondIcon icon={item.icon} />
                        </span>
                        <span className="font-mono text-[11px] tabular-nums uppercase tracking-[0.22em] text-primary">
                          0{idx + 1} / 0{total}
                        </span>
                      </div>
                      <h3
                        key={isFront ? `title-${flashTick}` : "title-idle"}
                        style={{ "--i": 0 } as CSSProperties}
                        className={`relative mt-6 font-serif text-3xl font-semibold text-foreground [text-wrap:balance] sm:text-4xl ${
                          isFront ? "kinetic-pop" : ""
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p className="relative mt-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-primary/90">
                        <Typewriter
                          text={item.subtitle}
                          active={isFront}
                          triggerKey={`${item.id}-${flashTick}`}
                          speed={22}
                          delay={80}
                          caret={true}
                        />
                      </p>
                      <p
                        key={isFront ? `body-${flashTick}` : "body-idle"}
                        style={{ "--i": 1 } as CSSProperties}
                        className={`relative mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base ${
                          isFront ? "kinetic-pop" : ""
                        }`}
                      >
                        {item.body}
                      </p>
                      {item.tags && item.tags.length > 0 && (
                        <ul className="relative mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-white/[0.08] pt-4 font-mono text-[11px] tracking-[0.14em] text-muted-foreground">
                          {item.tags.map((t, tagIdx) => (
                            <li
                              key={isFront ? `${t}-${flashTick}` : t}
                              style={{ "--i": 2 + tagIdx } as CSSProperties}
                              className={`inline-flex items-center gap-2.5 transition-colors duration-150 hover:text-primary ${
                                isFront ? "kinetic-pop" : ""
                              }`}
                            >
                              {tagIdx > 0 && (
                                <span aria-hidden="true" className="text-white/25">
                                  ·
                                </span>
                              )}
                              <span>{t}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      </article>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col items-center gap-3">
              <div className="flex items-center justify-center gap-3 sm:gap-4">
                <button
                  type="button"
                  aria-label="Previous Beyond Academics card"
                  data-sound-own="true"
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") sfx.playHarmonicHover?.(panFromPointer(e.clientX));
                  }}
                  onClick={(e) => {
                    sfx.playMicroClick?.(panFromPointer(e.clientX));
                    goToCard(deckIndex - 1);
                  }}
                  className="btn-gold-glass ripple magnetic grid size-11 place-items-center rounded-full active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-1" role="tablist" aria-label="Select Beyond Academics card">
                  {beyondActivities.map((item, idx) => {
                    const selected = idx === deckIndex;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          deckTabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        tabIndex={selected ? 0 : -1}
                        aria-selected={selected}
                        aria-label={item.title}
                        data-sound-own="true"
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") sfx.playHarmonicHover?.(panFromPointer(e.clientX));
                        }}
                        onClick={(e) => {
                          sfx.playMicroClick?.(panFromPointer(e.clientX));
                          goToCard(idx);
                        }}
                        onKeyDown={(e) => handleDeckTabKeyDown(e, idx)}
                        className="group inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-1 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:min-w-8"
                      >
                        <span
                          aria-hidden="true"
                          className={`block h-2 rounded-full transition-[transform,background-color] duration-300 ${
                            selected
                              ? "w-8 bg-primary shadow-[0_0_14px_rgba(229,193,123,0.65)]"
                              : "w-2 bg-white/25 group-hover:bg-white/50"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  aria-label="Next Beyond Academics card"
                  data-sound-own="true"
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") sfx.playHarmonicHover?.(panFromPointer(e.clientX));
                  }}
                  onClick={(e) => {
                    sfx.playMicroClick?.(panFromPointer(e.clientX));
                    goToCard(deckIndex + 1);
                  }}
                  className="btn-gold-glass ripple magnetic grid size-11 place-items-center rounded-full active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
              <p
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="sr-only"
              >
                {activeBeyond
                  ? `Beyond Academics card ${deckIndex + 1} of ${total}: ${activeBeyond.title} — ${activeBeyond.subtitle}`
                  : ""}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-faint">
                ← / → Arrow keys, swipe, or click side cards to rotate
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
});

export const Footer = memo(function Footer() {
  return (
    <footer className="below-fold-section relative overflow-hidden border-t border-white/[0.08] bg-[#040406]/90 px-[var(--gutter-x)] pb-8 pt-[clamp(3rem,6vw,5.5rem)]">
      <div className="gold-hairline pointer-events-none absolute inset-x-0 top-0 h-px opacity-75" aria-hidden="true" />

      <Reveal variant="pop">
        <div className="mx-auto w-full max-w-[var(--container-max)]">
          {/* Clean Utility Actions Bar */}
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {profile.city}
            </span>

            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("sts:open-command-palette"))}
                data-cursor="OPEN"
                className="btn-champagne inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#0B0B10]/90 px-3 py-1.5 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                <Command className="size-3 text-primary" aria-hidden="true" />
                <span>Index</span>
                <kbd className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[9px] text-primary">⌘K</kbd>
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("sts:replay-intro"))}
                data-cursor="VIEW"
                className="btn-champagne inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#0B0B10]/90 px-3 py-1.5 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                <RotateCcw className="size-3 text-primary" aria-hidden="true" />
                <span>Replay Intro</span>
              </button>

              <a
                href="/sion-favicon-pfp.png"
                download="sion-favicon-pfp.png"
                data-cursor="OPEN"
                className="btn-champagne inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-primary/30 bg-[#0B0B10]/90 px-3 py-1.5 text-primary/90 transition-colors hover:border-primary/65 hover:text-primary"
              >
                <Download className="size-3 text-primary" aria-hidden="true" />
                <span>Download Favicon PFP</span>
              </a>
            </div>
          </div>

          {/* Primary Identity & External Links Row */}
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div className="stagger-child flex items-center gap-5" style={{ "--i": 0 } as CSSProperties}>
              <a
                href="#home"
                data-cursor="EXPLORE"
                aria-label={`${profile.name}, back to top`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  inertialScrollTo(0);
                }}
                className="magnetic ripple rounded-full p-1 transition-transform duration-200 hover:scale-110 active:scale-95"
              >
                <BrandMark decorative className="w-11 shrink-0" />
              </a>
              <div>
                <p className="font-serif text-2xl font-semibold text-foreground sm:text-3xl">{profile.name}</p>
                <p className="mt-1.5 font-mono text-[10px] tracking-[0.18em] text-primary">
                  <Typewriter text={branding.tagline} speed={26} delay={120} caret={true} />
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3.5 md:items-end">
              {socialLinks.length > 0 && (
                <ul
                  aria-label="External profiles"
                  className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground"
                >
                  {socialLinks.map((s, idx) => (
                    <li
                      key={s.label}
                      className="stagger-child"
                      style={{ "--i": idx + 1, "--stagger-base": "90ms", "--stagger-step": "55ms" } as CSSProperties}
                    >
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${s.label} profile`}
                        data-cursor="OPEN"
                        className="btn-champagne interactive-chip ripple inline-flex rounded-full border border-white/[0.08] bg-[#0B0B10]/85 px-3 py-1 transition-[transform,border-color,color] duration-150 hover:-translate-y-0.5 hover:border-primary/55 hover:text-primary active:scale-95"
                      >
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <div
                className="stagger-child flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono uppercase tracking-[0.2em] text-faint"
                style={{ "--i": socialLinks.length + 1 } as CSSProperties}
              >
                <a
                  href="#home"
                  aria-label="Scroll back to top"
                  data-cursor="EXPLORE"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    inertialScrollTo(0);
                  }}
                  className="magnetic ripple rounded-full px-2.5 py-1 text-primary/90 transition-colors hover:text-primary"
                >
                  Back to top ↑
                </a>
              </div>
            </div>
          </div>

          {/* Oversized Architectural Wordmark Finale */}
          <div
            aria-hidden="true"
            className="mt-12 overflow-hidden border-t border-white/[0.06] pt-6 select-none"
          >
            <p className="text-center font-serif text-[clamp(2.4rem,9.2vw,8.4rem)] font-semibold leading-[0.88] tracking-[-0.03em] text-transparent [-webkit-text-stroke:1px_rgba(226,192,125,0.22)]">
              {profile.name.toUpperCase()}
            </p>
          </div>
        </div>
      </Reveal>
    </footer>
  );
});

export function BelowFoldGroupTop() {
  return (
    <>
      <Achievements />
      <Olympiads />
    </>
  );
}

export function BelowFoldGroupBottom() {
  return (
    <>
      <Beyond />
      <Projects />
      <Footer />
    </>
  );
}

export default BelowFoldGroupTop;
