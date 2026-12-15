import { memo, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { aboutBio, aboutPillars, profile } from "@/data/portfolio";
import { inertialScrollToId } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";
import { PipelineVisualizer } from "./PipelineVisualizer";
import { ProjectShowcase } from "./ProjectShowcase";
import { Reveal, Scramble, Section, SectionHeading, Typewriter, WordRise } from "./shared";

/* ---------- Section 02: About & Featured Work (2-Column Luxury Bento Grid) ---------- */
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
              <WordRise text="competing and organising." baseDelay={240} />
            </span>
          </>
        }
      />

      {/* Primary 2-Column Luxury Bento Grid: Bio + 3 Pillars (Left) | Interactive 2-Tab Showcase (Right) */}
      <div className="about-layout grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-7">
        {/* Left Bento Column: Biography Card + 3 Pillars Strip */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <Reveal variant="slide-left" className="flex-1">
            <div
              data-tilt-max="2.5"
              className="glass-card bento-spotlight luxury-frame luxury-corners tilt-specular flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 sm:p-8"
            >
              <span className="flash-sweep" aria-hidden="true" />
              <div className="relative z-10 space-y-5 text-base font-light leading-relaxed text-muted-foreground">
                <p
                  className="stagger-child font-mono text-[11px] uppercase tracking-[0.24em] text-primary"
                  style={{ "--i": 0 } as CSSProperties}
                >
                  <Typewriter text={`Profile · ${profile.city}`} speed={24} delay={120} caret={true} />
                </p>
                <p className="stagger-child" style={{ "--i": 1 } as CSSProperties}>
                  <span className="float-left mr-3 mt-1 font-serif text-6xl font-semibold leading-[0.8] text-primary transition-transform duration-200 hover:scale-110">
                    I
                  </span>
                  'm {profile.firstName}, based in{" "}
                  <span className="font-medium text-foreground">{profile.city}</span>.{" "}
                  {aboutBio.lead}
                </p>
                <p className="stagger-child" style={{ "--i": 2 } as CSSProperties}>
                  I led my team to first place at the HridhAi Hackathon 2026 by building its backend and a retrieval-based
                  knowledge base. Before that, I built and launched club software for Chess.com that found 18 clients in
                  two days.
                </p>
                <p className="stagger-child" style={{ "--i": 3 } as CSSProperties}>
                  Away from the keyboard I compete as a FIDE Arena Candidate Master (ACM) in chess, have medaled in
                  science and logic olympiads, and served as a bloc leader at Model UN.
                </p>
              </div>
            </div>
          </Reveal>

          {/* 3 Pillars Bento Strip + Integrated Evidence Readout */}
          <Reveal variant="pop" delay={90}>
            <div
              data-tilt-max="2.5"
              className="glass-card bento-spotlight luxury-frame tilt-specular relative overflow-hidden rounded-2xl"
            >
              <span className="flash-sweep" aria-hidden="true" />
              <div className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.08] text-center min-[420px]:grid-cols-3 min-[420px]:divide-x min-[420px]:divide-y-0">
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
                      style={{ "--i": idx, "--stagger-base": "90ms", "--stagger-step": "75ms" } as CSSProperties}
                      className={`stagger-child stat-cell tactile-surface ripple group relative cursor-pointer p-5 text-center transition-[transform,background-color] duration-200 active:scale-[0.97] sm:p-6 ${
                        isSelected ? "bg-[#E2C07D]/[0.07]" : "hover:bg-[#E2C07D]/[0.04]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-primary to-transparent transition-opacity duration-200 ${
                          isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-75"
                        }`}
                      />
                      <p className="font-mono text-[10px] tabular-nums tracking-[0.2em] text-faint transition-colors group-hover:text-primary">
                        <Scramble text={pillar.num} />
                      </p>
                      <p
                        className="mt-2 font-sans text-sm font-semibold transition-transform duration-200 group-hover:-translate-y-0.5 sm:text-base"
                        style={{ color: `var(--${pillar.tone})` }}
                      >
                        {pillar.label}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{pillar.detail}</p>
                    </button>
                  );
                })}
              </div>

              {aboutPillars[activePillar] && (
                <div
                  aria-live="polite"
                  className="relative z-10 flex flex-col justify-between gap-2 border-t border-white/[0.08] px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <p className="text-xs font-light leading-relaxed text-muted-foreground">
                    <span className="mr-2 font-mono text-[10px] tabular-nums uppercase tracking-[0.18em] text-primary">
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
                    className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-primary transition-colors hover:text-[#FFF2CE]"
                  >
                    <span>{aboutPillars[activePillar].targetLabel}</span>
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </Reveal>
        </div>

        {/* Right Bento Column: Interactive 2-Tab Showcase */}
        <Reveal variant="editorial-rtl" delay={115} className="lg:col-span-7">
          <ProjectShowcase />
        </Reveal>

        {/* Full-Width Interactive 4-Stage Multi-Agent Engineering Pipeline */}
        <Reveal variant="pop" delay={135} className="lg:col-span-12">
          <PipelineVisualizer />
        </Reveal>
      </div>
    </Section>
  );
});
