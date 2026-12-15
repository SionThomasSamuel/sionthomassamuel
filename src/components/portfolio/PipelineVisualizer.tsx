import { Fragment, memo, useCallback, useState, type CSSProperties, type KeyboardEvent } from "react";
import { multiAgentPipeline } from "@/data/portfolio";
import { Scramble, Typewriter } from "./shared";

/**
 * Interactive 4-stage Multi-Agent Engineering Pipeline visualizer for Section 02.
 * Uses GPU-composited transform/opacity pulse connectors and zero-rerender CSS transitions.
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
    setActiveIndex(next);
    const nextStage = multiAgentPipeline[next];
    if (nextStage) {
      document.getElementById(`pipeline-node-${nextStage.id}`)?.focus();
    }
  }, []);

  if (!activeStage) return null;

  return (
    <div
      role="region"
      aria-label="Multi-Agent Engineering Pipeline"
      data-tilt-max="2"
      className="glass-card bento-spotlight luxury-frame luxury-corners tilt-specular relative overflow-hidden rounded-2xl p-6 sm:p-8"
    >
      <span className="flash-sweep" aria-hidden="true" />

      {/* Header Row */}
      <div className="relative z-10 mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">
            <Typewriter text="Multi-Agent Engineering Pipeline" speed={22} delay={110} caret={true} />
          </h3>
          <span className="hidden text-white/20 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">
            Single GitHub Source of Truth
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums uppercase tracking-[0.2em] text-muted-foreground">
          Stage {activeStage.step} / 0{multiAgentPipeline.length}
        </span>
      </div>

      {/* 4-Stage Node Flow: Horizontal on Desktop, Vertical on Mobile */}
      <div
        role="group"
        aria-label="Inspect pipeline stages"
        className="relative z-10 flex flex-col items-stretch lg:flex-row lg:items-stretch"
      >
        {multiAgentPipeline.map((stage, idx) => {
          const isActive = idx === activeIndex;
          const isPassed = idx < activeIndex;

          return (
            <Fragment key={stage.id}>
              <button
                id={`pipeline-node-${stage.id}`}
                type="button"
                aria-pressed={isActive}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(event) => handleKeyDown(event, idx)}
                data-cursor="VIEW"
                style={{ "--i": idx, "--stagger-base": "80ms", "--stagger-step": "75ms" } as CSSProperties}
                className={`stagger-child tactile-surface ripple group relative flex flex-1 cursor-pointer flex-col justify-between rounded-xl border p-5 text-left transition-[transform,border-color,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 active:scale-[0.985] ${
                  isActive
                    ? "border-[#E2C07D]/80 bg-gradient-to-br from-[#19150D]/95 via-[#0E0D12]/95 to-[#09090D]/96 shadow-[0_14px_34px_-14px_rgba(226,192,125,0.45)]"
                    : "border-white/[0.09] bg-[#08080D]/86 hover:-translate-y-0.5 hover:border-[#E2C07D]/50 hover:bg-[#0D0C12]/92"
                }`}
              >
                {/* Top Active Gold Hairline */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-3 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-primary to-transparent transition-opacity duration-200 ${
                    isActive ? "opacity-100" : "opacity-0 group-hover:opacity-65"
                  }`}
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[11px] font-semibold tabular-nums tracking-[0.22em] transition-colors ${
                        isActive ? "text-primary" : "text-faint group-hover:text-primary/85"
                      }`}
                    >
                      NODE <Scramble text={stage.step} />
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rotate-45 border transition-colors duration-200 ${
                        isActive
                          ? "border-primary bg-primary shadow-[0_0_10px_rgba(226,192,125,0.85)]"
                          : isPassed
                            ? "border-primary/70 bg-primary/35"
                            : "border-white/25 bg-transparent"
                      }`}
                    />
                  </div>

                  <h4
                    className={`mt-3 font-serif text-xl font-semibold leading-snug tracking-[-0.01em] [text-wrap:balance] transition-colors sm:text-[1.35rem] ${
                      isActive ? "text-[#FFF8E8]" : "text-foreground group-hover:text-[#FFF8E8]"
                    }`}
                  >
                    {stage.title}
                  </h4>

                  <p className="mt-2.5 text-xs font-light leading-relaxed text-muted-foreground sm:text-[13px]">
                    {stage.summary}
                  </p>
                </div>

                {/* Unboxed editorial tool line with subtle typographic separators */}
                <p className="mt-4 border-t border-white/[0.07] pt-3 font-mono text-[10px] tracking-[0.12em] text-primary/85">
                  {stage.tools.join(" · ")}
                </p>
              </button>

              {/* Animated Champagne-Gold Pulse Connector */}
              {idx < multiAgentPipeline.length - 1 && (
                <div
                  aria-hidden="true"
                  className="flex shrink-0 items-center justify-center py-1 lg:px-1.5 lg:py-0"
                >
                  {/* Desktop horizontal pulse track */}
                  <div
                    className={`pipeline-connector-h relative hidden h-[2px] w-7 overflow-hidden rounded-full lg:block xl:w-9 ${
                      idx < activeIndex ? "bg-[#E2C07D]/45" : "bg-white/[0.12]"
                    }`}
                  >
                    <span
                      className="pipeline-pulse-h absolute inset-y-0 left-0 w-4 rounded-full bg-gradient-to-r from-transparent via-[#FFF0C9] to-[#E2C07D]"
                      style={{ animationDelay: `${idx * 550}ms` }}
                    />
                  </div>

                  {/* Mobile vertical pulse track */}
                  <div
                    className={`pipeline-connector-v relative h-6 w-[2px] overflow-hidden rounded-full lg:hidden ${
                      idx < activeIndex ? "bg-[#E2C07D]/45" : "bg-white/[0.12]"
                    }`}
                  >
                    <span
                      className="pipeline-pulse-v absolute inset-x-0 top-0 h-3.5 rounded-full bg-gradient-to-b from-transparent via-[#FFF0C9] to-[#E2C07D]"
                      style={{ animationDelay: `${idx * 550}ms` }}
                    />
                  </div>
                </div>
              )}
            </Fragment>
          );
        })}
      </div>

      {/* Crisp 1-Line Technical Detail Readout Underneath */}
      <div
        aria-live="polite"
        className="relative z-10 mt-6 flex flex-col gap-2 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center sm:gap-3.5"
      >
        <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums uppercase tracking-[0.2em] text-primary">
          {activeStage.step} · {activeStage.title}
        </span>
        <span className="hidden h-3.5 w-px shrink-0 bg-white/15 sm:inline-block" aria-hidden="true" />
        <p className="text-xs font-light leading-relaxed text-[#E4E4E7] sm:text-sm">
          {activeStage.detail}
        </p>
      </div>
    </div>
  );
});
