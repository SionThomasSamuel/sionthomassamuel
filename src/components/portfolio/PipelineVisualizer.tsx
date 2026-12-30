import { memo, useCallback, useState, type CSSProperties, type KeyboardEvent } from "react";
import { multiAgentPipeline } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

/**
 * Interactive 4-stage Multi-Agent Engineering Pipeline spine for Section 02.
 * Open architectural layout anchored by a single hairline track with GPU-composited pulse beam.
 */
export const PipelineVisualizer = memo(function PipelineVisualizer() {
  const [activeIndex, setActiveIndex] = useState(1);
  const activeStage = multiAgentPipeline[activeIndex] ?? multiAgentPipeline[0];

  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const total = multiAgentPipeline.length;
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? total - 1
          : event.key === "ArrowRight" || event.key === "ArrowDown"
            ? (index + 1) % total
            : (index - 1 + total) % total;
    if (next !== activeIndex) {
      soundEngine.playMicroClick?.();
    }
    setActiveIndex(next);
    const nextStage = multiAgentPipeline[next];
    if (nextStage) {
      document.getElementById(`pipeline-node-${nextStage.id}`)?.focus();
    }
  }, [activeIndex]);

  if (!activeStage) return null;

  return (
    <div
      role="region"
      aria-label="Multi-Agent Engineering Pipeline"
      className="relative border-t border-[var(--border)] pt-8 sm:pt-10"
    >
      {/* Open editorial header */}
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-3 sm:mb-10">
        <div className="flex flex-wrap items-baseline gap-3">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.24em] text-primary">
            Multi-Agent Engineering Pipeline
          </h3>
          <span className="hidden text-foreground/20 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
            Single GitHub Source of Truth
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums uppercase tracking-[0.18em] text-muted-foreground">
          {activeStage.step} / 0{multiAgentPipeline.length}
        </span>
      </div>

      {/* Unified spine track + 4 open stages */}
      <div className="relative">
        {/* Desktop horizontal hairline spine + traveling champagne pulse beam */}
        <div
          aria-hidden="true"
          className="pipeline-connector-h pointer-events-none absolute inset-x-0 top-[9px] hidden h-px overflow-hidden bg-foreground/[0.12] lg:block"
        >
          <span className="pipeline-pulse-h absolute inset-y-0 left-0 w-40 bg-gradient-to-r from-transparent via-[var(--champagne-soft)] to-primary" />
        </div>

        {/* Mobile vertical hairline spine + traveling champagne pulse beam */}
        <div
          aria-hidden="true"
          className="pipeline-connector-v pointer-events-none absolute bottom-4 left-[9px] top-3 w-px overflow-hidden bg-foreground/[0.12] lg:hidden"
        >
          <span className="pipeline-pulse-v absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-[var(--champagne-soft)] to-primary" />
        </div>

        <div
          role="group"
          aria-label="Inspect pipeline stages"
          className="relative z-10 grid grid-cols-1 gap-7 lg:grid-cols-4 lg:gap-8"
        >
          {multiAgentPipeline.map((stage, idx) => {
            const isActive = idx === activeIndex;
            const isPassed = idx < activeIndex;

            return (
              <button
                key={stage.id}
                id={`pipeline-node-${stage.id}`}
                type="button"
                aria-pressed={isActive}
                data-sound-own="true"
                onMouseEnter={() => {
                  setActiveIndex(idx);
                }}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => {
                  if (idx !== activeIndex) soundEngine.playMicroClick?.();
                  setActiveIndex(idx);
                }}
                onKeyDown={(event) => handleKeyDown(event, idx)}
                data-cursor="VIEW"
                style={{ "--i": idx, "--stagger-base": "70ms", "--stagger-step": "65ms" } as CSSProperties}
                className="stagger-child group relative flex cursor-pointer flex-col items-start pl-9 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/75 lg:pl-0"
              >
                {/* Marker anchored directly on the spine */}
                <div className="absolute left-0 top-0.5 flex items-center gap-3 lg:static lg:mb-5">
                  <span
                    aria-hidden="true"
                    className={`flex size-[19px] items-center justify-center bg-background transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive ? "scale-110" : "group-hover:scale-105"
                    }`}
                  >
                    <span
                      className={`size-2.5 rotate-45 border transition-[background-color,border-color] duration-200 ${
                        isActive
                          ? "border-primary bg-primary"
                          : isPassed
                            ? "border-primary/70 bg-primary/35"
                            : "border-foreground/30 bg-background group-hover:border-primary/65"
                      }`}
                    />
                  </span>
                  <span
                    className={`hidden font-mono text-[11px] font-medium tabular-nums tracking-[0.18em] transition-colors lg:inline ${
                      isActive ? "text-primary" : "text-faint group-hover:text-foreground"
                    }`}
                  >
                    {stage.step}
                  </span>
                </div>

                {/* Mobile step label */}
                <span
                  className={`mb-1 font-mono text-[11px] font-medium tabular-nums tracking-[0.2em] transition-colors lg:hidden ${
                    isActive ? "text-primary" : "text-faint"
                  }`}
                >
                  {stage.step}
                </span>

                <h4
                  className={`font-serif text-xl font-semibold leading-snug tracking-[-0.015em] [text-wrap:balance] transition-colors duration-200 sm:text-[1.35rem] ${
                    isActive ? "text-[var(--champagne-soft)]" : "text-foreground/85 group-hover:text-foreground"
                  }`}
                >
                  {stage.title}
                </h4>

                <p className="mt-2 text-[13px] font-normal leading-relaxed text-muted-foreground">
                  {stage.summary}
                </p>

                <p className="mt-3 font-mono text-[11px] tracking-[0.08em] text-primary/90">
                  {stage.tools.join(" · ")}
                </p>

                {/* Crisp open bottom active hairline */}
                <span
                  aria-hidden="true"
                  className={`mt-4 block h-px w-full transition-colors duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-primary via-primary/50 to-transparent"
                      : "bg-[var(--border)] group-hover:bg-foreground/20"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Unboxed bottom detail readout strip */}
      <div
        aria-live="polite"
        className="mt-7 flex flex-col gap-2 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-baseline sm:gap-4"
      >
        <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums uppercase tracking-[0.18em] text-primary">
          {activeStage.step} · {activeStage.title}
        </span>
        <span className="hidden h-3 w-px shrink-0 bg-foreground/15 sm:inline-block" aria-hidden="true" />
        <p className="max-w-[65ch] text-sm font-normal leading-relaxed text-foreground/90">
          {activeStage.detail}
        </p>
      </div>
    </div>
  );
});
