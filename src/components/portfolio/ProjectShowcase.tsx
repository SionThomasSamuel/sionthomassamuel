import { useEffect, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowUpRight, ExternalLink, Image as ImageIcon, Monitor, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { aboutShowcase, showcaseProjects, type ShowcaseProject } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";
import { Typewriter } from "./shared";

function ChessClubVisual({ project }: { project: ShowcaseProject }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0a0d]/90 p-5 sm:p-7">
      <div
        className="pointer-events-none absolute -right-10 -top-10 grid size-44 grid-cols-4 opacity-[0.06]"
        aria-hidden="true"
      >
        {Array.from({ length: 16 }).map((_, idx) => {
          const filled = (Math.floor(idx / 4) + idx) % 2 === 0;
          return <span key={idx} className={filled ? "bg-primary" : "bg-transparent"} />;
        })}
      </div>

      <div className="relative grid gap-6">
        {project.metrics && project.metrics.length > 0 && (
          <div className="grid grid-cols-1 divide-y divide-white/[0.08] overflow-hidden rounded-xl border border-white/[0.08] bg-[#121216]/75 min-[420px]:grid-cols-3 min-[420px]:divide-x min-[420px]:divide-y-0">
            {project.metrics.map((metric, idx) => (
              <div
                key={metric.label}
                style={{ "--i": idx } as CSSProperties}
                className="kinetic-pop stat-cell tactile-surface ripple group px-3 py-4 transition-colors duration-200 hover:bg-[#E2C07D]/[0.06] sm:px-5 sm:py-5"
              >
                <p
                  className={`font-serif text-3xl font-semibold leading-none tabular-nums transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 sm:text-4xl ${
                    idx === 0 ? "text-primary" : "text-foreground group-hover:text-primary"
                  }`}
                >
                  {metric.value}
                </p>
                <p className="mt-2 text-xs leading-snug text-muted-foreground">{metric.label}</p>
              </div>
            ))}
          </div>
        )}

        {project.features && project.features.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {project.features.map((feature, idx) => (
              <div
                key={feature.title}
                style={{ "--i": idx + 2 } as CSSProperties}
                className="kinetic-pop tactile-surface ripple group rounded-xl border border-white/[0.08] bg-[#0d0d12]/70 p-4 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-[#13131a]/85"
              >
                <p className="font-mono text-[11px] tabular-nums text-primary">0{idx + 1}</p>
                <h4 className="mt-1.5 font-sans text-sm font-semibold text-foreground transition-colors duration-150 group-hover:text-primary">
                  {feature.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{feature.detail}</p>
              </div>
            ))}
          </div>
        )}

        <p className="border-t border-white/[0.08] pt-4 font-mono text-[11px] text-faint">
          Independent release · Paused to prioritise academics
        </p>
      </div>
    </div>
  );
}

export function ProjectShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previewMode, setPreviewMode] = useState<"live" | "capture">("capture");
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeSlow, setIframeSlow] = useState(false);
  const activeProject = showcaseProjects[activeIndex] ?? showcaseProjects[0];

  const hasEmbed = Boolean(activeProject?.embedUrl);
  const fallbackCapture = activeProject?.image ?? (activeProject?.id === "clauseguard" ? aboutShowcase.image : undefined);

  useEffect(() => {
    setPreviewMode(fallbackCapture ? "capture" : "live");
    setIframeLoaded(false);
    setIframeSlow(false);
  }, [activeProject?.id, fallbackCapture]);

  useEffect(() => {
    if (!hasEmbed || previewMode !== "live" || iframeLoaded) {
      setIframeSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setIframeSlow(true), 4500);
    return () => window.clearTimeout(timer);
  }, [hasEmbed, previewMode, iframeLoaded, activeProject?.id]);

  if (!activeProject) return null;

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const count = showcaseProjects.length;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? count - 1
          : (index + (event.key === "ArrowRight" ? 1 : -1) + count) % count;
    if (next !== activeIndex) {
      soundEngine.playMechanicalSwitch();
    }
    setActiveIndex(next);
    const nextProject = showcaseProjects[next];
    if (nextProject) {
      document.getElementById(`showcase-tab-${nextProject.id}`)?.focus();
    }
  };

  return (
    <div
      data-tilt-max="2.5"
      data-cursor="VIEW"
      className="about-showcase showcase-panel bento-spotlight glass-card luxury-frame luxury-corners tilt-specular flex h-full flex-col rounded-2xl p-6 sm:p-8"
    >
      <div className="relative z-10 flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-primary">
            <Typewriter text="Featured Work" speed={24} delay={120} caret={true} />
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Flagship builds"
          className="relative grid w-full grid-cols-2 items-center rounded-full border border-white/[0.09] bg-[#070709]/85 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:w-auto sm:min-w-[clamp(280px,28vw,380px)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-gradient-to-b from-[#E5C17B]/28 to-[#D4AF37]/14 ring-1 ring-[#E5C17B]/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_8px_18px_-6px_rgba(212,175,55,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.45,0.64,1)] will-change-transform"
            style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
          />
          {showcaseProjects.map((project, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={project.id}
                id={`showcase-tab-${project.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`showcase-panel-${project.id}`}
                tabIndex={selected ? 0 : -1}
                data-cursor="SWITCH"
                data-sound-own="true"
                onClick={() => {
                  if (index !== activeIndex) soundEngine.playMechanicalSwitch();
                  setActiveIndex(index);
                }}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className={`ripple relative z-10 min-h-11 min-w-0 truncate whitespace-nowrap rounded-full px-2.5 py-2 text-center text-[11px] font-medium transition-[color,transform] duration-150 active:scale-95 sm:px-4 sm:text-xs ${
                  selected ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {project.tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`showcase-panel-${activeProject.id}`}
        role="tabpanel"
        aria-labelledby={`showcase-tab-${activeProject.id}`}
        key={activeProject.id}
        className="showcase-fade relative z-10 flex flex-1 flex-col pt-6"
      >
        <span className="flash-sweep" aria-hidden="true" />
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-medium tracking-[0.16em] text-primary">
              <Typewriter text={activeProject.badge} triggerKey={activeProject.id} speed={22} delay={60} caret={true} />
            </p>
            <h3
              style={{ "--i": 0 } as CSSProperties}
              className="kinetic-pop mt-2 font-serif text-2xl font-semibold tracking-[-0.015em] text-foreground [text-wrap:balance] sm:text-3xl"
            >
              {activeProject.title}
            </h3>
            <p className="mt-1 font-mono text-xs text-faint">
              <Typewriter text={activeProject.subtitle} triggerKey={activeProject.id} speed={18} delay={200} caret={true} />
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activeProject.embedUrl && fallbackCapture && (
              <div
                role="group"
                aria-label="Preview mode"
                className="inline-flex items-center rounded-full border border-white/[0.1] bg-[#07070B]/90 p-0.5 font-mono text-[10px] uppercase tracking-[0.14em]"
              >
                <button
                  type="button"
                  aria-pressed={previewMode === "live"}
                  onClick={() => {
                    if (previewMode !== "live") soundEngine.playMechanicalSwitch();
                    setPreviewMode("live");
                  }}
                  data-sound-own="true"
                  className={`inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                    previewMode === "live" ? "bg-primary/18 text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Monitor className="size-3" aria-hidden="true" />
                  <span>Live</span>
                </button>
                <button
                  type="button"
                  aria-pressed={previewMode === "capture"}
                  onClick={() => {
                    if (previewMode !== "capture") soundEngine.playMechanicalSwitch();
                    setPreviewMode("capture");
                  }}
                  data-sound-own="true"
                  className={`inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                    previewMode === "capture" ? "bg-primary/18 text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ImageIcon className="size-3" aria-hidden="true" />
                  <span>Capture</span>
                </button>
              </div>
            )}

            {(activeProject.embedUrl || activeProject.image) && (
              <Dialog
                onOpenChange={(open) => {
                  if (open) soundEngine.playDrawerChime();
                  else soundEngine.playDrawerClose();
                }}
              >
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    data-cursor="VIEW"
                    data-sound-own="true"
                    aria-label={`Expand ${activeProject.title} preview`}
                    title="Expand preview"
                    className="btn-champagne shrink-0 rounded-full border-white/[0.1] bg-surface/80 hover:text-primary"
                  >
                    <Maximize2 className="size-4" aria-hidden="true" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="showcase-dialog">
                  <DialogTitle>{activeProject.title}</DialogTitle>
                  {activeProject.embedUrl && previewMode === "live" ? (
                    <iframe
                      src={activeProject.embedUrl}
                      title={`${activeProject.title} expanded live preview`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                      className="h-[76vh] w-full rounded-xl border border-border bg-background"
                    />
                  ) : (
                    fallbackCapture && (
                      <img
                        src={fallbackCapture.url}
                        alt={
                          "alt" in fallbackCapture
                            ? fallbackCapture.alt
                            : aboutShowcase.alt
                        }
                        decoding="async"
                        width={"width" in fallbackCapture ? fallbackCapture.width : undefined}
                        height={"height" in fallbackCapture ? fallbackCapture.height : undefined}
                        referrerPolicy="no-referrer"
                        className="w-full rounded-xl"
                      />
                    )
                  )}
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        <div className="flex-1">
          {activeProject.embedUrl && previewMode === "live" ? (
            <div className="rounded-xl bg-gradient-to-b from-[#E5C17B]/28 via-white/[0.08] to-white/[0.02] p-[1px] shadow-[0_20px_44px_-22px_rgba(0,0,0,0.85)]">
              <div className="relative overflow-hidden rounded-[11px] bg-background">
                {!iframeLoaded && (
                  <div
                    aria-live="polite"
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#08080D]/94 px-6 text-center"
                  >
                    <div className="h-0.5 w-32 overflow-hidden rounded-full bg-white/[0.08]">
                      <div className="progress-shimmer h-full w-full bg-gradient-to-r from-[#B59460] via-[#E2C07D] to-[#FFF2CE]" />
                    </div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
                      Connecting to live workspace…
                    </p>
                    {iframeSlow && fallbackCapture && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMechanicalSwitch();
                          setPreviewMode("capture");
                        }}
                        data-sound-own="true"
                        className="btn-gold-glass inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-foreground"
                      >
                        <ImageIcon className="size-3.5 text-primary" aria-hidden="true" />
                        <span>Switch to static capture</span>
                      </button>
                    )}
                  </div>
                )}
                <iframe
                  src={activeProject.embedUrl}
                  title={`${activeProject.title} live preview`}
                  loading="lazy"
                  onLoad={() => setIframeLoaded(true)}
                  referrerPolicy="no-referrer"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                  className="block h-[clamp(290px,42vh,460px)] w-full border-0 bg-background"
                />
              </div>
            </div>
          ) : fallbackCapture ? (
            <figure className="rounded-xl bg-gradient-to-b from-[#E5C17B]/28 via-white/[0.08] to-white/[0.02] p-[1px]">
              <div className="overflow-hidden rounded-[11px] bg-background">
                <img
                  src={fallbackCapture.url}
                  alt={
                    "alt" in fallbackCapture
                      ? fallbackCapture.alt
                      : aboutShowcase.alt
                  }
                  loading="lazy"
                  decoding="async"
                  width={"width" in fallbackCapture ? fallbackCapture.width : undefined}
                  height={"height" in fallbackCapture ? fallbackCapture.height : undefined}
                  referrerPolicy="no-referrer"
                  className="block h-auto w-full"
                />
              </div>
            </figure>
          ) : (
            <ChessClubVisual project={activeProject} />
          )}
        </div>

        <p
          style={{ "--i": 2 } as CSSProperties}
          className="kinetic-pop mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground"
        >
          {activeProject.summary}
        </p>

        {activeProject.links.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {activeProject.links.map((link, linkIdx) => {
              const isPrimary = link.variant === "primary";
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="OPEN"
                  style={{ "--i": 3 + linkIdx } as CSSProperties}
                  className={
                    isPrimary
                      ? "kinetic-pop btn-gold-primary ripple magnetic inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2 text-xs font-semibold"
                      : "kinetic-pop btn-gold-glass ripple magnetic inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2 text-xs font-medium"
                  }
                >
                  <span>{link.label}</span>
                  {isPrimary ? (
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  ) : (
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  )}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
