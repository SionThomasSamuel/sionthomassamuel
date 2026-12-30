import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Bookmark, Eye, EyeOff, FileText, RotateCcw, X } from "lucide-react";
import { manuscriptAuthorNotes, manuscriptDossierEntries } from "@/data/manuscriptNotes";
import { thrillerPrologueBlocks, thrillerPrologueMeta } from "@/data/thrillerPrologue";
import { RedactedNote } from "./RedactedNote";

interface PrologueReaderModalProps {
  open: boolean;
  onClose: () => void;
  returnFocusTo?: HTMLElement | null;
}

type FontScaleId = "compact" | "editorial" | "large";

const FONT_SCALE_STORAGE_KEY = "sts-prologue-font-scale";
const BOOKMARK_STORAGE_KEY = "sts-prologue-scroll-ratio";

const FONT_SCALE_OPTIONS: readonly { id: FontScaleId; label: string; shortLabel: string; className: string }[] = [
  {
    id: "compact",
    label: "Compact",
    shortLabel: "A-",
    className: "text-[15px] leading-[1.78] sm:text-base",
  },
  {
    id: "editorial",
    label: "Editorial",
    shortLabel: "A",
    className: "text-base leading-[1.85] md:text-lg",
  },
  {
    id: "large",
    label: "Large",
    shortLabel: "A+",
    className: "text-lg leading-[1.92] md:text-[1.2rem]",
  },
] as const;

function readSavedFontScale(): FontScaleId {
  try {
    const stored = window.localStorage.getItem(FONT_SCALE_STORAGE_KEY);
    if (stored === "compact" || stored === "editorial" || stored === "large") {
      return stored;
    }
  } catch {
    // Ignore storage read failures in restricted contexts.
  }
  return "editorial";
}

function readSavedScrollRatio(): number {
  try {
    const raw = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0.04 && parsed < 0.96) {
      return parsed;
    }
  } catch {
    // Ignore storage read failures.
  }
  return 0;
}

export function PrologueReaderModal({ open, onClose, returnFocusTo }: PrologueReaderModalProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastSavedRatioRef = useRef<number>(-1);

  const [fontScale, setFontScale] = useState<FontScaleId>("editorial");
  const [focusMode, setFocusMode] = useState(false);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [resumedBookmark, setResumedBookmark] = useState(false);
  const [readPercent, setReadPercent] = useState(0);

  const persistBookmark = useCallback((ratio: number) => {
    if (Math.abs(ratio - lastSavedRatioRef.current) < 0.015) return;
    lastSavedRatioRef.current = ratio;
    try {
      if (ratio <= 0.02 || ratio >= 0.98) {
        window.localStorage.removeItem(BOOKMARK_STORAGE_KEY);
      } else {
        window.localStorage.setItem(BOOKMARK_STORAGE_KEY, ratio.toFixed(4));
      }
    } catch {
      // Ignore storage write errors.
    }
  }, []);

  const updateProgress = useCallback(() => {
    const scroller = scrollContainerRef.current;
    const bar = progressBarRef.current;
    if (!scroller || !bar) return;
    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    const ratio = maxScroll <= 0 ? 1 : Math.min(1, Math.max(0, scroller.scrollTop / maxScroll));
    bar.style.transform = `scaleX(${ratio})`;
    const nextPercent = maxScroll <= 0 ? 0 : Math.round(ratio * 100);
    setReadPercent((prev) => (prev === nextPercent ? prev : nextPercent));
    if (maxScroll > 0) {
      persistBookmark(ratio);
    }
  }, [persistBookmark]);

  const handleFontScaleChange = useCallback((nextScale: FontScaleId) => {
    setFontScale(nextScale);
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, nextScale);
    } catch {
      // Ignore storage write failures.
    }
  }, []);

  const handleToggleFocusMode = useCallback(() => {
    setFocusMode((prev) => {
      const next = !prev;
      if (next) {
        setDossierOpen(false);
      }
      return next;
    });
  }, []);

  const handleToggleDossier = useCallback(() => {
    setDossierOpen((prev) => {
      const next = !prev;
      if (next) {
        setFocusMode(false);
      }
      return next;
    });
  }, []);

  const handleResetToTop = useCallback(() => {
    const scroller = scrollContainerRef.current;
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: "smooth" });
    }
    setResumedBookmark(false);
    lastSavedRatioRef.current = 0;
    try {
      window.localStorage.removeItem(BOOKMARK_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;

    setFontScale(readSavedFontScale());
    setFocusMode(false);
    setDossierOpen(false);
    const savedRatio = readSavedScrollRatio();

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === "Tab" && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        const active = document.activeElement;
        if (event.shiftKey) {
          if (!active || active === first || !modalRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !modalRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", updateProgress, { passive: true });

    const frame = window.requestAnimationFrame(() => {
      const scroller = scrollContainerRef.current;
      if (scroller && savedRatio > 0) {
        const maxScroll = scroller.scrollHeight - scroller.clientHeight;
        if (maxScroll > 0) {
          scroller.scrollTop = Math.round(savedRatio * maxScroll);
          setResumedBookmark(true);
        }
      } else {
        setResumedBookmark(false);
      }
      closeButtonRef.current?.focus();
      updateProgress();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", updateProgress);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      returnFocusTo?.focus?.();
    };
  }, [open, onClose, returnFocusTo, updateProgress]);

  const handleBackdropClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) {
        onClose();
      }
    },
    [onClose],
  );

  if (!open || typeof document === "undefined") return null;

  const activeTypographyClass =
    FONT_SCALE_OPTIONS.find((opt) => opt.id === fontScale)?.className ??
    "text-base leading-[1.85] md:text-lg";

  let openingParagraphRendered = false;

  const modalContent = (
    <div
      className="prologue-backdrop fixed inset-0 z-[85] flex items-center justify-center bg-black/82 p-3 backdrop-blur-md sm:p-6"
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="prologue-modal-title"
        aria-describedby="prologue-modal-subtitle"
        data-focus-mode={focusMode ? "on" : "off"}
        data-font-scale={fontScale}
        className={`prologue-sheet relative flex max-h-[92svh] w-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[#08080C]/96 shadow-[0_36px_100px_-18px_rgba(0,0,0,0.96)] backdrop-blur-2xl transition-[max-width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:max-h-[88svh] ${
          dossierOpen ? "max-w-5xl" : "max-w-2xl"
        }`}
      >
        {/* Top 1.5px Brushed Champagne-Gold Reading Progress Bar (Zero-Rerender Compositor Transform) */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[1.5px] bg-foreground/[0.06]"
          aria-hidden="true"
        >
          <div
            ref={progressBarRef}
            className="prologue-progress-bar h-full w-full origin-left scale-x-0 bg-primary"
          />
        </div>

        {/* Subtle Top Ambient Glow */}
        <div
          className={`prologue-ambient-glow pointer-events-none absolute inset-x-0 top-0 h-44 transition-opacity duration-300 ${
            focusMode ? "opacity-15" : "opacity-35"
          }`}
          aria-hidden="true"
        />

        {/* Obsidian Editorial Running Header & Reading Room Controls */}
        <header
          className={`relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[#09090D]/92 px-4 py-3 backdrop-blur-xl transition-opacity duration-300 sm:px-6 ${
            focusMode ? "opacity-30 hover:opacity-100 focus-within:opacity-100" : "opacity-100"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <BookOpen className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate text-foreground/90">{thrillerPrologueMeta.workTitle}</span>
            <span className="hidden text-foreground/25 sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden shrink-0 text-primary/90 sm:inline">
              {thrillerPrologueMeta.readTime}
            </span>
            {readPercent > 0 && (
              <>
                <span className="hidden text-foreground/25 md:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden shrink-0 tabular-nums text-faint md:inline">
                  {readPercent}%
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Typography Scale Switcher (Compact / Editorial / Large) */}
            <div
              role="group"
              aria-label="Typography scale"
              className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--background)] p-0.5"
            >
              {FONT_SCALE_OPTIONS.map((opt) => {
                const active = fontScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${opt.label} text size`}
                    title={`${opt.label} text size`}
                    onClick={() => handleFontScaleChange(opt.id)}
                    className={`min-h-8 min-w-9 rounded-md px-2 font-mono text-[11px] tracking-[0.04em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                      active
                        ? "bg-primary/20 text-primary ring-1 ring-primary/45"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Focus Mode Dimming Toggle */}
            <button
              type="button"
              aria-pressed={focusMode}
              onClick={handleToggleFocusMode}
              className={`inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                focusMode
                  ? "border-primary/50 bg-primary/18 text-primary"
                  : "border-[var(--border)] bg-[var(--background)] text-muted-foreground hover:border-foreground/20 hover:text-foreground"
              }`}
            >
              {focusMode ? (
                <EyeOff className="size-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Eye className="size-3.5 text-primary/80" aria-hidden="true" />
              )}
              <span>Focus</span>
            </button>

            {/* Classified Dossier Drawer Toggle */}
            <button
              type="button"
              aria-expanded={dossierOpen}
              aria-controls="prologue-classified-dossier"
              onClick={handleToggleDossier}
              className={`inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                dossierOpen
                  ? "border-primary/50 bg-primary/18 text-primary"
                  : "border-[var(--border)] bg-[var(--background)] text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              <FileText className="size-3.5 text-primary" aria-hidden="true" />
              <span>Dossier</span>
            </button>

            {/* Close Control */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close prologue reader"
              data-cursor="CLOSE"
              data-sound-own="true"
              className="btn-gold-glass inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
            >
              <span>Close</span>
              <span className="hidden text-primary/80 sm:inline" aria-hidden="true">
                (ESC)
              </span>
              <X className="size-3.5 text-primary" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Resumed Bookmark Banner */}
        {resumedBookmark && (
          <div
            role="status"
            className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-primary/20 bg-[#13100A]/90 px-5 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-primary sm:px-8"
          >
            <span className="inline-flex items-center gap-2">
              <Bookmark className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>Resumed from your last reading position</span>
            </span>
            <button
              type="button"
              onClick={handleResetToTop}
              className="inline-flex items-center gap-1 text-foreground/85 underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Start from top</span>
            </button>
          </div>
        )}

        {/* Main Obsidian Reading Body + Optional Classified Dossier Drawer */}
        <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
          {/* Scrollable Book Manuscript Body */}
          <div
            ref={scrollContainerRef}
            onScroll={updateProgress}
            className="prologue-scroll relative min-w-0 flex-1 overflow-y-auto overscroll-contain px-6 py-10 sm:px-12 sm:py-14"
          >
            <article className="mx-auto max-w-[65ch]">
              {/* Chapter Title Page Header */}
              <div className="text-center">
                <h2
                  id="prologue-modal-title"
                  className="font-serif text-4xl font-semibold tracking-[0.14em] text-foreground sm:text-5xl"
                >
                  {thrillerPrologueMeta.chapterLabel}
                </h2>
                <p
                  id="prologue-modal-subtitle"
                  className="mt-2 font-serif text-xl italic tracking-[0.04em] text-primary sm:text-2xl"
                >
                  {thrillerPrologueMeta.chapterTitle}
                </p>
                <div
                  className="gold-hairline mx-auto mt-6 h-px w-28 opacity-80"
                  aria-hidden="true"
                />
              </div>

              {/* Opening Epigraph */}
              <figure className="mx-auto my-9 max-w-[52ch] border-y border-[var(--border)] py-6 text-center">
                <blockquote className="font-serif text-lg italic leading-relaxed text-foreground/95 sm:text-[1.25rem]">
                  {thrillerPrologueMeta.epigraph}
                </blockquote>
                <figcaption className="mt-3 font-mono text-[11px] tracking-[0.14em] text-primary/85">
                  — {thrillerPrologueMeta.epigraphSource}
                </figcaption>
              </figure>

              {/* Scene Dateline */}
              <p className="mb-8 font-mono text-xs uppercase tracking-[0.22em] text-primary">
                {thrillerPrologueMeta.dateline}
              </p>

              {/* Multi-Paragraph Prologue Prose */}
              <div className={`space-y-6 font-sans text-foreground/90 [text-wrap:pretty] ${activeTypographyClass}`}>
                {thrillerPrologueBlocks.map((block, index) => {
                  if (block.type === "divider") {
                    return (
                      <div
                        key={`divider-${index}`}
                        className="my-10 flex items-center justify-center gap-4 py-2 text-primary/80"
                        aria-hidden="true"
                      >
                        <span className="h-px w-16 bg-gradient-to-r from-transparent to-primary/50" />
                        <svg
                          viewBox="0 0 44 12"
                          className="h-3 w-11 text-primary"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1"
                        >
                          <path d="M6 2L10 6L6 10L2 6Z" />
                          <path d="M22 1L27 6L22 11L17 6Z" fill="currentColor" fillOpacity="0.25" />
                          <path d="M38 2L42 6L38 10L34 6Z" />
                        </svg>
                        <span className="h-px w-16 bg-gradient-to-l from-transparent to-primary/50" />
                      </div>
                    );
                  }

                  if (block.type === "alert") {
                    return (
                      <div
                        key={`alert-${index}`}
                        role="note"
                        className="my-8 rounded-xl border border-primary/30 bg-[#14100A]/85 px-5 py-4 text-center font-mono text-xs font-medium tracking-[0.14em] text-[var(--champagne-soft)] sm:text-[13px]"
                      >
                        {block.text}
                      </div>
                    );
                  }

                  if (block.type === "dispatch") {
                    return (
                      <div
                        key={`dispatch-${index}`}
                        role="note"
                        className="mx-auto my-8 max-w-md rounded-xl border border-[var(--border)] bg-[var(--background)]/90 px-6 py-5 text-center font-mono text-xs uppercase tracking-[0.2em] text-foreground sm:text-[13px]"
                      >
                        <div className="space-y-2">
                          {block.lines.map((line, lineIdx) => (
                            <p
                              key={`${line}-${lineIdx}`}
                              className={
                                lineIdx === 0
                                  ? "font-semibold text-primary"
                                  : lineIdx === block.lines.length - 1
                                    ? "pt-1 text-[var(--champagne-soft)]"
                                    : "text-foreground/90"
                              }
                            >
                              {line}
                            </p>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (block.type === "closing") {
                    return (
                      <p
                        key={`closing-${index}`}
                        className="pt-4 text-center font-serif text-xl font-semibold tracking-[0.24em] text-primary sm:text-2xl"
                      >
                        {block.text}
                      </p>
                    );
                  }

                  const isOpening = !openingParagraphRendered;
                  openingParagraphRendered = true;

                  return (
                    <p
                      key={`p-${index}`}
                      className={isOpening ? "prologue-dropcap text-foreground/92" : "text-foreground/90"}
                    >
                      {block.text}
                    </p>
                  );
                })}
              </div>

              {/* Interactive Redacted Margin Annotations (Inline Fallback when Dossier is closed) */}
              {!dossierOpen && (
                <aside
                  aria-label="Redacted author margin notes"
                  className={`mt-12 space-y-3 border-t border-[var(--border)] pt-8 transition-opacity duration-300 ${
                    focusMode ? "opacity-35 hover:opacity-100" : "opacity-100"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
                      Editorial Margin Dossier · Classified Notes
                    </p>
                    <button
                      type="button"
                      onClick={handleToggleDossier}
                      className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                    >
                      Open Full World Dossier →
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {manuscriptAuthorNotes.map((note) => (
                      <RedactedNote key={note.id} note={note} />
                    ))}
                  </div>
                </aside>
              )}

              {/* Bottom Colophon */}
              <footer
                className={`mt-12 border-t border-[var(--border)] pt-8 text-center transition-opacity duration-300 ${
                  focusMode ? "opacity-40 hover:opacity-100" : "opacity-100"
                }`}
              >
                <div
                  className="gold-hairline mx-auto mb-5 h-px w-20 opacity-65"
                  aria-hidden="true"
                />
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  {thrillerPrologueMeta.colophon}
                </p>
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={onClose}
                    data-cursor="CLOSE"
                    data-sound-own="true"
                    className="btn-gold-glass inline-flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                  >
                    Return to Portfolio
                  </button>
                </div>
              </footer>
            </article>
          </div>

          {/* Interactive Classified Dossier Drawer (Side panel on desktop, slide-over on compact viewports) */}
          {dossierOpen && (
            <aside
              id="prologue-classified-dossier"
              aria-label="Classified world dossier"
              className="absolute inset-0 z-30 flex flex-col overflow-hidden border-l border-[var(--border)] bg-[#060609]/98 backdrop-blur-xl lg:static lg:w-[340px] lg:shrink-0"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
                    Classified Dossier
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    World index &amp; author margin notes
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDossierOpen(false)}
                  aria-label="Close classified dossier"
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-muted-foreground transition-colors hover:border-primary/45 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5">
                {/* Structured World Entries */}
                <div className="space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
                    Prologue Reference Index · {manuscriptDossierEntries.length} Files
                  </p>
                  <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                    {manuscriptDossierEntries.map((entry) => (
                      <section key={entry.id} className="py-3.5">
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.12em]">
                          <span className="text-primary">
                            {entry.index} · {entry.category}
                          </span>
                          {entry.timestamp && (
                            <span className="tabular-nums text-faint">{entry.timestamp}</span>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-serif text-base font-semibold text-foreground">
                          {entry.title}
                        </h3>
                        <p className="font-mono text-[11px] tracking-[0.06em] text-primary/85">
                          {entry.subtitle}
                        </p>
                        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                          {entry.summary}
                        </p>
                      </section>
                    ))}
                  </div>
                </div>

                {/* Redacted Margin Notes */}
                <div className="space-y-2.5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">
                    Author Margin Notes · Hover or tap
                  </p>
                  <div className="space-y-2.5">
                    {manuscriptAuthorNotes.map((note) => (
                      <RedactedNote key={note.id} note={note} />
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export default PrologueReaderModal;
