import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { achievements } from "@/data/portfolio";
import { SectionHeading, toneStyle, toneVar } from "./shared";

/**
 * Section 03 — Centered 3D Horological Vertical Cylinder Deck with Active-Theory-style
 * scroll-pinned progression. Scrolling the wheel smoothly scrubs through every card
 * (01 -> 05) before releasing to the next section; ↑ / ↓ arrow keys work automatically
 * as soon as the section is in view without needing to click the deck first.
 */
export const AchievementDrum = memo(function AchievementDrum() {
  const total = achievements.length;
  const maxIdx = Math.max(0, total - 1);
  const faceAngle = total > 0 ? 360 / total : 72;

  const [activeIndex, setActiveIndex] = useState(0);
  const [flashTick, setFlashTick] = useState(0);
  const [dragging, setDragging] = useState(false);

  const runwayRef = useRef<HTMLDivElement>(null);
  const cylinderRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const activeIdxRef = useRef(0);
  const dragStartY = useRef<number | null>(null);
  const dragDegRef = useRef(0);
  const draggingRef = useRef(false);
  const programmaticScrollUntil = useRef(0);
  const rafRef = useRef(0);

  activeIdxRef.current = activeIndex;

  const setVisualProgress = useCallback(
    (progressIdx: number, dragOffsetDeg = 0) => {
      const node = cylinderRef.current;
      if (node) {
        node.style.setProperty("--drum-angle", `${progressIdx * faceAngle + dragOffsetDeg}deg`);
      }
      const bar = progressBarRef.current;
      if (bar && maxIdx > 0) {
        const clamped = Math.max(0, Math.min(1, progressIdx / maxIdx));
        bar.style.transform = `scaleX(${clamped})`;
      }
    },
    [faceAngle, maxIdx],
  );

  /** Scrolls the sticky runway smoothly to the exact stop for `targetIdx` (no-op in jsdom / reduced-motion). */
  const scrollRunwayToIndex = useCallback(
    (targetIdx: number) => {
      const runway = runwayRef.current;
      if (!runway || maxIdx <= 0) return;
      const vh = window.innerHeight || 0;
      const scrollable = runway.offsetHeight - vh;
      if (scrollable <= 20) return;
      const rect = runway.getBoundingClientRect();
      const runwayTop = window.scrollY + rect.top;
      const targetY = runwayTop + (targetIdx / maxIdx) * scrollable;
      const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      programmaticScrollUntil.current = performance.now() + (prefersReduced ? 80 : 650);
      window.scrollTo({ top: targetY, behavior: prefersReduced ? "auto" : "smooth" });
    },
    [maxIdx],
  );

  const goToIndex = useCallback(
    (nextIdx: number, syncScroll = true) => {
      if (total === 0) return;
      const clamped = Math.max(0, Math.min(maxIdx, nextIdx));
      if (clamped !== activeIdxRef.current) {
        activeIdxRef.current = clamped;
        setActiveIndex(clamped);
        setFlashTick((t) => t + 1);
      }
      setVisualProgress(clamped, 0);
      if (syncScroll) scrollRunwayToIndex(clamped);
    },
    [maxIdx, scrollRunwayToIndex, setVisualProgress, total],
  );

  const stepBy = useCallback(
    (delta: number, wrap = false) => {
      if (delta === 0 || total === 0) return;
      const cur = activeIdxRef.current;
      const next = wrap ? ((cur + delta) % total + total) % total : Math.max(0, Math.min(maxIdx, cur + delta));
      goToIndex(next, true);
    },
    [goToIndex, maxIdx, total],
  );

  // Sync visual angle when activeIndex changes via non-scroll controls
  useEffect(() => {
    if (!draggingRef.current) {
      setVisualProgress(activeIndex, 0);
    }
  }, [activeIndex, setVisualProgress]);

  // Active-Theory-style continuous scroll-pinned scrubbing (zero React re-renders per scroll frame)
  useEffect(() => {
    if (total <= 1) return;
    let scrollRaf = 0;

    const updateFromScroll = () => {
      scrollRaf = 0;
      if (draggingRef.current) return;
      const runway = runwayRef.current;
      if (!runway) return;
      const vh = window.innerHeight || 0;
      const scrollable = runway.offsetHeight - vh;
      if (scrollable <= 20) return;

      const rect = runway.getBoundingClientRect();
      // Only scrub while runway overlaps or is pinned in viewport
      if (rect.bottom < -vh * 0.5 || rect.top > vh * 1.5) return;

      const rawProgress = Math.max(0, Math.min(1, -rect.top / scrollable));
      const floatIdx = rawProgress * maxIdx;
      const nearest = Math.round(floatIdx);

      // Update continuous 3D drum rotation directly on DOM via CSS custom property
      setVisualProgress(floatIdx, 0);

      // Only trigger React state update when crossing a card boundary (and not fighting smooth scrollTo)
      if (nearest !== activeIdxRef.current && performance.now() > programmaticScrollUntil.current) {
        activeIdxRef.current = nearest;
        setActiveIndex(nearest);
        setFlashTick((t) => t + 1);
      }
    };

    const onScroll = () => {
      if (!scrollRaf) {
        scrollRaf = requestAnimationFrame(updateFromScroll);
      }
    };

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [maxIdx, setVisualProgress, total]);

  // Global ArrowUp / ArrowDown works automatically as soon as Section 03 is on screen (no clicking required!)
  useEffect(() => {
    if (total === 0) return;
    const onWindowKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable ||
          target.closest(".monolith-cube-stage") ||
          target.closest(".deck-stage") ||
          target.closest(".monogram-surface"))
      ) {
        return;
      }
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const isFocusedInside = runway.contains(document.activeElement);
      const vh = window.innerHeight || 800;
      const isPinnedOrInView =
        rect.height > 0 && rect.top <= vh * 0.45 && rect.bottom >= vh * 0.55;
      if (!isFocusedInside && !isPinnedOrInView) return;

      const dir = event.key === "ArrowDown" ? 1 : -1;
      const cur = activeIdxRef.current;
      const next = cur + dir;

      // At the start/end of the deck, release arrow keys naturally so the user can continue scrolling up/down
      if (!isFocusedInside && (next < 0 || next > maxIdx)) return;

      event.preventDefault();
      if (next >= 0 && next <= maxIdx) {
        goToIndex(next, true);
      }
    };

    window.addEventListener("keydown", onWindowKeyDown);
    return () => window.removeEventListener("keydown", onWindowKeyDown);
  }, [goToIndex, maxIdx, total]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const handleDrumKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        stepBy(1, true);
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        event.preventDefault();
        event.stopPropagation();
        stepBy(-1, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        goToIndex(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        goToIndex(maxIdx, true);
      }
    },
    [goToIndex, maxIdx, stepBy],
  );

  const handleDrumPointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    dragStartY.current = event.clientY;
    dragDegRef.current = 0;
    draggingRef.current = true;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const handleDrumPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (dragStartY.current === null) return;
      const dy = event.clientY - dragStartY.current;
      dragDegRef.current = Math.max(-54, Math.min(54, -dy * 0.25));
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setVisualProgress(activeIdxRef.current, dragDegRef.current);
      });
    },
    [setVisualProgress],
  );

  const finishDrumDrag = useCallback(() => {
    if (dragStartY.current === null) return;
    const settled = dragDegRef.current;
    dragStartY.current = null;
    dragDegRef.current = 0;
    draggingRef.current = false;
    cancelAnimationFrame(rafRef.current);
    setDragging(false);
    if (settled > 14) stepBy(1, false);
    else if (settled < -14) stepBy(-1, false);
    else setVisualProgress(activeIdxRef.current, 0);
  }, [setVisualProgress, stepBy]);

  if (total === 0) return null;

  return (
    <div ref={runwayRef} className="scroll-runway scroll-runway-achievements">
      <div className="scroll-sticky-stage">
        <div className="mx-auto flex w-full max-w-[var(--container-max)] flex-col">
          <div className="sticky-section-header">
            <SectionHeading
              id="achievements"
              index="03"
              eyebrow="Achievements"
              title="Results across code, competition and community."
              intro="Scroll through every milestone as each card rolls into view."
            />
          </div>

          {/* Centered Main 3D Horological Vertical Cylinder Deck (No Sidebar) */}
          <div className="mx-auto w-full max-w-[min(100%,900px)]">
            <div
              role="region"
              aria-label="Achievements 3D vertical drum"
              tabIndex={0}
              data-cursor="EXPLORE"
              onKeyDown={handleDrumKeyDown}
              onPointerDown={handleDrumPointerDown}
              onPointerMove={handleDrumPointerMove}
              onPointerUp={finishDrumDrag}
              onPointerCancel={finishDrumDrag}
              className={`drum-stage relative flex h-[clamp(410px,53vh,515px)] w-full items-center justify-center overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 px-[clamp(1rem,3.5vw,3.5rem)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                dragging ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {/* Engraved Architectural Brass Degree Rails */}
              <div className="drum-rail drum-rail-left pointer-events-none" aria-hidden="true" />
              <div className="drum-rail drum-rail-right pointer-events-none" aria-hidden="true" />
              {/* Chamber Depth Vignettes */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-20 h-16 bg-gradient-to-b from-[var(--background)] via-[var(--background)]/65 to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/65 to-transparent"
                aria-hidden="true"
              />

              <div
                ref={cylinderRef}
                className={`drum-cylinder is-scroll-driven relative h-[clamp(290px,38vh,365px)] w-full max-w-[min(100%,720px)] ${
                  dragging ? "is-dragging" : ""
                }`}
                style={{ "--drum-angle": `${activeIndex * faceAngle}deg` } as CSSProperties}
              >
                {achievements.map((a, idx) => {
                  const signedDiff = idx - activeIndex;
                  const absDiff = Math.abs(signedDiff);
                  const isFront = signedDiff === 0;
                  const isNeighbor = absDiff === 1;

                  return (
                    <div
                      key={a.title}
                      onClick={() => {
                        if (!isFront && isNeighbor) goToIndex(idx, true);
                      }}
                      style={
                        {
                          "--face-angle": `${-idx * faceAngle}deg`,
                          opacity: isFront ? 1 : isNeighbor ? 0.36 : 0,
                          pointerEvents: isFront || isNeighbor ? "auto" : "none",
                        } as CSSProperties
                      }
                      className={`drum-face absolute inset-0 ${isFront ? "is-front" : "cursor-pointer"}`}
                    >
                      <article
                        style={toneStyle(a.tone)}
                        className={`glass-card luxury-frame relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 sm:p-8 ${
                          isFront ? "border-primary/35" : "border-[var(--border)]"
                        }`}
                      >
                        {isFront && <span key={flashTick} className="flash-sweep" aria-hidden="true" />}
                        <div>
                          <div className="relative flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-[0.16em] text-muted-foreground">
                            <div className="flex flex-wrap items-center gap-2">
                              <span style={{ color: toneVar(a.tone) }}>{a.category}</span>
                              {a.when && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{a.when}</span>
                                </>
                              )}
                            </div>
                            <span className="tabular-nums text-primary">
                              0{idx + 1} / 0{total}
                            </span>
                          </div>

                          <h3 className="relative mt-3.5 font-serif text-2xl font-semibold leading-tight tracking-[-0.015em] text-foreground [text-wrap:balance] sm:text-4xl">
                            {a.title}
                          </h3>
                          <p className="relative mt-1.5 font-sans text-sm font-medium text-primary sm:text-base">
                            {a.result}
                          </p>
                          <p className="relative mt-0.5 text-xs text-faint">{a.org}</p>
                        </div>

                        <ul className="relative mt-3.5 grid gap-2 border-t border-[var(--border)] pt-3.5 sm:grid-cols-2">
                          {a.points.map((p) => (
                            <li
                              key={p}
                              className="flex gap-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]"
                            >
                              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </article>
                    </div>
                  );
                })}
              </div>

              {/* Subtle Champagne Scroll Progress Hairline at Base of Chamber */}
              <div className="pointer-events-none absolute inset-x-8 bottom-3 z-30 h-[2px] overflow-hidden rounded-full bg-foreground/[0.08]">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left bg-primary"
                  style={{ transform: `scaleX(${maxIdx > 0 ? activeIndex / maxIdx : 1})` }}
                />
              </div>
            </div>

            {/* Minimal Centered Controls & Progress Tabs (No Sidebar) */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous achievement"
                  onClick={() => stepBy(-1, true)}
                  className="btn-gold-glass grid size-10 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                >
                  <ChevronUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next achievement"
                  onClick={() => stepBy(1, true)}
                  className="btn-gold-glass grid size-10 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                >
                  <ChevronDown className="size-4" aria-hidden="true" />
                </button>
                <span className="ml-1 font-mono text-[11px] tabular-nums tracking-[0.18em] text-muted-foreground">
                  <span className="text-primary">0{activeIndex + 1}</span> / 0{total}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Select achievement"
                className="flex items-center gap-2"
              >
                {achievements.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`0${idx + 1} ${item.title}`}
                      onClick={() => goToIndex(idx, true)}
                      className={`h-2 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                        selected
                          ? "w-8 bg-primary"
                          : "w-2.5 bg-foreground/20 hover:bg-foreground/45"
                      }`}
                    />
                  );
                })}
              </div>

              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
                Scroll to advance · ↑ / ↓ optional
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default AchievementDrum;
