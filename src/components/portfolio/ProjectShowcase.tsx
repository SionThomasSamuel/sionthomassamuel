import { useEffect, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowUpRight, ExternalLink, Maximize2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { aboutShowcase, showcaseProjects, type ShowcaseProject } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

function getPreviewHost(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

function ChessClubVisual({ project }: { project: ShowcaseProject }) {
  return (
    <div className="border-y border-[var(--border)] py-6 sm:py-8">
      <div className="grid gap-7">
        {project.metrics && project.metrics.length > 0 && (
          <div className="grid grid-cols-1 divide-y divide-[var(--border)] min-[420px]:grid-cols-3 min-[420px]:divide-x min-[420px]:divide-y-0">
            {project.metrics.map((metric, idx) => (
              <div
                key={metric.label}
                style={{ "--i": idx } as CSSProperties}
                className={`kinetic-pop py-3 sm:py-4 ${
                  idx === 0 ? "min-[420px]:pr-5" : idx === 1 ? "min-[420px]:px-5" : "min-[420px]:pl-5"
                }`}
              >
                <p
                  className={`font-serif text-3xl font-semibold leading-none tabular-nums sm:text-4xl ${
                    idx === 0 ? "text-primary" : "text-foreground"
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
          <div className="grid gap-6 border-t border-[var(--border)] pt-6 sm:grid-cols-2">
            {project.features.map((feature, idx) => (
              <div
                key={feature.title}
                style={{ "--i": idx + 2 } as CSSProperties}
                className="kinetic-pop group"
              >
                <p className="font-mono text-[11px] tabular-nums text-primary">0{idx + 1}</p>
                <h4 className="mt-1.5 font-sans text-sm font-semibold text-foreground [text-wrap:balance] transition-colors duration-150 group-hover:text-primary">
                  {feature.title}
                </h4>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{feature.detail}</p>
              </div>
            ))}
          </div>
        )}

        <p className="border-t border-[var(--border)] pt-4 font-mono text-[11px] text-faint">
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
  const fallbackCapture =
    activeProject?.image ?? (activeProject?.id === "clauseguard" ? aboutShowcase.image : undefined);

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

  const captureWidth =
    fallbackCapture && "width" in fallbackCapture && typeof fallbackCapture.width === "number"
      ? fallbackCapture.width
      : 1200;
  const captureHeight =
    fallbackCapture && "height" in fallbackCapture && typeof fallbackCapture.height === "number"
      ? fallbackCapture.height
      : 720;
  const captureAlt =
    fallbackCapture && "alt" in fallbackCapture ? fallbackCapture.alt : aboutShowcase.alt;
  const previewHost = getPreviewHost(activeProject.embedUrl);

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

  const renderViewportControls = () => (
    <div className="flex min-h-10 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-3.5 font-mono text-[11px]">
      <span className="truncate tracking-[0.04em] text-muted-foreground">
        {previewHost ?? activeProject.title.toLowerCase()}
      </span>
      <div className="flex shrink-0 items-center gap-3">
        {activeProject.embedUrl && fallbackCapture && (
          <div
            role="group"
            aria-label="Preview mode"
            className="flex items-center gap-3 text-[11px] uppercase tracking-[0.14em]"
          >
            <button
              type="button"
              aria-pressed={previewMode === "live"}
              onClick={() => {
                if (previewMode !== "live") soundEngine.playMechanicalSwitch();
                setPreviewMode("live");
              }}
              data-sound-own="true"
              className={`min-h-8 cursor-pointer border-b pb-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                previewMode === "live"
                  ? "border-primary text-primary"
                  : "border-transparent text-faint hover:text-foreground"
              }`}
            >
              Live
            </button>
            <button
              type="button"
              aria-pressed={previewMode === "capture"}
              onClick={() => {
                if (previewMode !== "capture") soundEngine.playMechanicalSwitch();
                setPreviewMode("capture");
              }}
              data-sound-own="true"
              className={`min-h-8 cursor-pointer border-b pb-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                previewMode === "capture"
                  ? "border-primary text-primary"
                  : "border-transparent text-faint hover:text-foreground"
              }`}
            >
              Capture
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
              <button
                type="button"
                data-cursor="VIEW"
                data-sound-own="true"
                aria-label={`Expand ${activeProject.title} preview`}
                title="Expand preview"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
              >
                <Maximize2 className="size-3.5" aria-hidden="true" />
              </button>
            </DialogTrigger>
            <DialogContent className="showcase-dialog">
              <DialogTitle>{activeProject.title}</DialogTitle>
              <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-background">
                <div className="flex h-9 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-3.5 font-mono text-[11px] tracking-[0.04em] text-muted-foreground">
                  <span className="truncate">{previewHost ?? activeProject.title}</span>
                  <span className="tabular-nums text-faint">
                    {captureWidth}×{captureHeight}
                  </span>
                </div>
                {activeProject.embedUrl && previewMode === "live" ? (
                  <iframe
                    src={activeProject.embedUrl}
                    title={`${activeProject.title} expanded live preview`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                    className="block h-[72vh] w-full border-0 bg-background"
                  />
                ) : (
                  fallbackCapture && (
                    <div className="relative aspect-[5/3] w-full overflow-hidden bg-background">
                      <img
                        src={fallbackCapture.url}
                        alt={captureAlt}
                        loading="lazy"
                        decoding="async"
                        width={captureWidth}
                        height={captureHeight}
                        referrerPolicy="no-referrer"
                        className="block aspect-[5/3] h-full w-full object-contain"
                      />
                    </div>
                  )
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );

  return (
    <div
      data-cursor="VIEW"
      className="about-showcase showcase-panel flex h-full flex-col"
    >
      {/* Single-line editorial header + clean underline switcher */}
      <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-3.5 sm:flex-row sm:items-end sm:justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-primary">
          Featured Work
        </p>

        <div
          role="tablist"
          aria-label="Flagship builds"
          className="flex items-center gap-5 sm:gap-6"
        >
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
                onMouseEnter={() => {
                  if (!selected) soundEngine.playHarmonicHover?.();
                }}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className={`relative -mb-[15px] min-h-9 cursor-pointer whitespace-nowrap border-b-2 pb-3 text-xs font-medium transition-[color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 sm:text-[13px] ${
                  selected
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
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
        className="showcase-fade flex flex-1 flex-col pt-6"
      >
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <h3
              style={{ "--i": 0 } as CSSProperties}
              className="kinetic-pop font-serif text-2xl font-semibold tracking-[-0.018em] text-foreground [text-wrap:balance] sm:text-3xl"
            >
              {activeProject.title}
            </h3>
            <p className="mt-1 font-mono text-[11px] text-faint">
              {activeProject.subtitle}
            </p>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">
            {activeProject.badge}
          </p>
        </div>

        <div className="flex-1">
          {activeProject.embedUrl || fallbackCapture ? (
            <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-background">
              {renderViewportControls()}
              {activeProject.embedUrl && previewMode === "live" ? (
                <div className="relative bg-background">
                  {!iframeLoaded && (
                    <div
                      aria-live="polite"
                      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[var(--surface)]/95 px-6 text-center"
                    >
                      <div className="h-px w-28 overflow-hidden bg-white/[0.12]">
                        <div className="progress-shimmer h-full w-full bg-primary" />
                      </div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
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
                          className="min-h-9 cursor-pointer border-b border-primary/70 pb-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                        >
                          Switch to capture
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
                    className="block aspect-[5/3] h-auto w-full border-0 bg-background"
                  />
                </div>
              ) : (
                fallbackCapture && (
                  <figure className="relative aspect-[5/3] w-full overflow-hidden bg-background">
                    <img
                      src={fallbackCapture.url}
                      alt={captureAlt}
                      loading="lazy"
                      decoding="async"
                      width={captureWidth}
                      height={captureHeight}
                      referrerPolicy="no-referrer"
                      className="block aspect-[5/3] h-full w-full object-cover object-top"
                    />
                  </figure>
                )
              )}
            </div>
          ) : (
            <ChessClubVisual project={activeProject} />
          )}
        </div>

        <p
          style={{ "--i": 2 } as CSSProperties}
          className="kinetic-pop mt-5 max-w-[65ch] text-sm leading-relaxed text-muted-foreground"
        >
          {activeProject.summary}
        </p>

        {activeProject.links.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-3">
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
                      ? "kinetic-pop btn-gold-primary inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                      : "kinetic-pop btn-gold-glass inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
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
