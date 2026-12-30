import { memo, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { aboutBio, aboutPillars, profile } from "@/data/portfolio";
import { inertialScrollToId } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";
import { PipelineVisualizer } from "./PipelineVisualizer";
import { ProjectShowcase } from "./ProjectShowcase";
import { Reveal, Scramble, Section, SectionHeading, WordRise } from "./shared";

/* ---------- Section 02: About & Featured Work (Open Swiss-Editorial Layout) ---------- */
export const About = memo(function About() {
  const [activePillar, setActivePillar] = useState(0);

  return (
    <Section id="about" choreography="editorial-rtl">
      <SectionHeading
        id="about"
        index="02"
        eyebrow="About & Featured Work"
        variant="editorial-rtl"
        wipeAccent="gold"
        title={
          <>
            <WordRise text="Building software," />{" "}
            <span className="italic text-muted-foreground">
              <WordRise text="competing and organising." baseDelay={220} />
            </span>
          </>
        }
      />

      {/* Open Swiss-Editorial Grid: Unboxed Biography + Underline Pillars (Left) | Showcase (Right) */}
      <div className="about-layout grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Left Column: Open Reading Column + Unboxed 3-Pillar Underline Tab Strip */}
        <div className="flex flex-col gap-10 lg:col-span-5">
          <Reveal variant="slide-left">
            <div className="max-w-[65ch] space-y-5 text-[15.5px] font-normal leading-[1.74] text-muted-foreground [text-wrap:pretty] sm:text-base">
              <p
                className="stagger-child font-mono text-[11px] uppercase tracking-[0.22em] text-primary"
                style={{ "--i": 0 } as CSSProperties}
              >
                {`Profile · ${profile.city}`}
              </p>
              <p className="stagger-child" style={{ "--i": 1 } as CSSProperties}>
                <span className="float-left mr-3.5 mt-1 font-serif text-[3.8rem] font-semibold leading-[0.78] text-primary">
                  I
                </span>
                &apos;m {profile.firstName}, based in{" "}
                <span className="font-medium text-foreground">{profile.city}</span>.{" "}
                {aboutBio.lead}
              </p>
              <p className="stagger-child" style={{ "--i": 2 } as CSSProperties}>
                I led my team to first place at the HridhAi Hackathon 2026 by building its backend
                and a retrieval-based knowledge base. Before that, I built and launched club
                software for Chess.com that found 18 clients in two days.
              </p>
              <p className="stagger-child" style={{ "--i": 3 } as CSSProperties}>
                Away from the keyboard I compete as a FIDE Arena Candidate Master (ACM) in chess,
                have medaled in science and logic olympiads, and served as a bloc leader at Model
                UN.
              </p>
            </div>
          </Reveal>

          {/* Unboxed Hairline-Only 3-Pillar Underline Tab Strip + Evidence Readout */}
          <Reveal variant="pop" delay={90}>
            <div className="border-t border-[var(--border)]">
              <div className="grid grid-cols-1 divide-y divide-[var(--border)] min-[420px]:grid-cols-3 min-[420px]:divide-x min-[420px]:divide-y-0">
                {aboutPillars.map((pillar, idx) => {
                  const isSelected = activePillar === idx;
                  return (
                    <button
                      key={pillar.label}
                      type="button"
                      aria-pressed={isSelected}
                      onMouseEnter={() => setActivePillar(idx)}
                      onClick={() => setActivePillar(idx)}
                      data-cursor="VIEW"
                      style={
                        {
                          "--i": idx,
                          "--stagger-base": "90ms",
                          "--stagger-step": "75ms",
                        } as CSSProperties
                      }
                      className="stagger-child stat-cell group relative min-h-11 cursor-pointer px-3 py-4 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 min-[420px]:px-4 min-[420px]:py-5"
                    >
                      <p className="font-mono text-[11px] tabular-nums tracking-[0.18em] text-faint transition-colors group-hover:text-primary">
                        <Scramble text={pillar.num} />
                      </p>
                      <p
                        className="mt-1.5 font-sans text-sm font-semibold transition-colors duration-200 sm:text-[15px]"
                        style={{ color: `var(--${pillar.tone})` }}
                      >
                        {pillar.label}
                      </p>
                      <p className="mt-1 text-xs leading-snug text-muted-foreground">
                        {pillar.detail}
                      </p>
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-primary transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          isSelected
                            ? "scale-x-100 opacity-100"
                            : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-60"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {aboutPillars[activePillar] && (
                <div
                  aria-live="polite"
                  className="flex flex-col justify-between gap-3 border-y border-[var(--border)] py-4 sm:flex-row sm:items-center"
                >
                  <p className="text-[13px] font-normal leading-relaxed text-muted-foreground">
                    <span className="mr-2 font-mono text-[11px] tabular-nums uppercase tracking-[0.16em] text-primary">
                      {aboutPillars[activePillar].num} · {aboutPillars[activePillar].label}
                    </span>
                    {aboutPillars[activePillar].evidence}
                  </p>
                  <a
                    href={`#${aboutPillars[activePillar].target}`}
                    data-cursor="EXPLORE"
                    data-sound-own="true"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      soundEngine.playMechanicalSwitch();
                      inertialScrollToId(aboutPillars[activePillar]!.target);
                    }}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 font-mono text-[11px] uppercase tracking-[0.16em] text-primary transition-colors hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                  >
                    <span>{aboutPillars[activePillar].targetLabel}</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </Reveal>
        </div>

        {/* Right Column: Exhibition Project Showcase (no extra wrapper box) */}
        <Reveal variant="editorial-rtl" delay={115} className="lg:col-span-7">
          <ProjectShowcase />
        </Reveal>

        {/* Full-Width Open Architectural Timeline Spine */}
        <Reveal
          variant="pop"
          delay={135}
          className="pt-2 lg:col-span-12"
        >
          <PipelineVisualizer />
        </Reveal>
      </div>
    </Section>
  );
});
