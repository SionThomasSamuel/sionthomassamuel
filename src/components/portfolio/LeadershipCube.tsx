import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ArrowRight } from "lucide-react";
import { leadership } from "@/data/portfolio";
import { registerRafTask, type RafTaskHandle } from "@/lib/rafTicker";
import { inertialScrollTo } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";
import { subscribeSceneState, updateSceneState } from "@/types/sceneState";
import { Reveal, SectionHeading, Typewriter, toneStyle, toneVar } from "./shared";

/**
 * Section 06 — Centered 4-Faced Solid 3D Obsidian Architectural Cube with Active-Theory-style
 * scroll-pinned progression. Scrolling the wheel smoothly rotates through all 4 faces
 * (01 -> 04) before releasing to Section 07; arrow keys work automatically whenever the
 * section is in view without needing to click the cube first.
 */
export const LeadershipCube = memo(function LeadershipCube() {
  const total = leadership.length;
  const maxIdx = Math.max(0, total - 1);

  const [activeIndex, setActiveIndex] = useState(0);
  const [flashTick, setFlashTick] = useState(0);
  const [dragging, setDragging] = useState(false);

  const runwayRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<HTMLDivElement>(null);
  const turntableRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const activeIdxRef = useRef(0);
  const floatIdxRef = useRef(0);
  const dragStartX = useRef<number | null>(null);
  const dragDegRef = useRef(0);
  const dragMovedRef = useRef(false);
  const hoverTiltRef = useRef({ rx: -4.5, ry: 0 });
  const draggingRef = useRef(false);
  const programmaticScrollUntil = useRef(0);
  const stageRectRef = useRef<DOMRect | null>(null);
  const pointerRafTaskRef = useRef<RafTaskHandle | null>(null);

  activeIdxRef.current = activeIndex;

  const syncCubeTransforms = useCallback(
    (progressIdx = floatIdxRef.current) => {
      const drag = dragDegRef.current;
      const isDrag = draggingRef.current;
      const tilt = hoverTiltRef.current;
      const yaw = -progressIdx * 90 + drag + (isDrag ? 0 : tilt.ry);
      const pitch = isDrag ? -5.5 : tilt.rx;

      if (cubeRef.current) {
        cubeRef.current.style.setProperty("--cube-yaw", `${yaw}deg`);
        cubeRef.current.style.setProperty("--cube-pitch", `${pitch}deg`);
      }
      if (turntableRef.current) {
        turntableRef.current.style.setProperty("--turntable-rot", `${progressIdx * 90 - drag}deg`);
      }
      if (progressBarRef.current && maxIdx > 0) {
        const clamped = Math.max(0, Math.min(1, progressIdx / maxIdx));
        progressBarRef.current.style.transform = `scaleX(${clamped})`;
      }
    },
    [maxIdx],
  );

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
      if (prefersReduced) {
        window.scrollTo({ top: targetY, behavior: "auto" });
      } else {
        inertialScrollTo(targetY);
      }
    },
    [maxIdx],
  );

  const goToFace = useCallback(
    (nextIdx: number, syncScroll = true) => {
      if (total === 0) return;
      const clamped = Math.max(0, Math.min(maxIdx, nextIdx));
      floatIdxRef.current = clamped;
      if (clamped !== activeIdxRef.current) {
        activeIdxRef.current = clamped;
        setActiveIndex(clamped);
        setFlashTick((t) => t + 1);
        updateSceneState({ activeLeadershipIndex: clamped });
        soundEngine.playMechanicalSwitch();
      } else {
        updateSceneState({ activeLeadershipIndex: clamped });
      }
      syncCubeTransforms(clamped);
      if (syncScroll) scrollRunwayToIndex(clamped);
    },
    [maxIdx, scrollRunwayToIndex, syncCubeTransforms, total],
  );

  const spinBy = useCallback(
    (delta: number, wrap = true) => {
      if (delta === 0 || total === 0) return;
      const cur = activeIdxRef.current;
      const next = wrap ? ((cur + delta) % total + total) % total : Math.max(0, Math.min(maxIdx, cur + delta));
      goToFace(next, true);
    },
    [goToFace, maxIdx, total],
  );

  useEffect(() => {
    if (!draggingRef.current) {
      floatIdxRef.current = activeIndex;
      syncCubeTransforms(activeIndex);
    }
  }, [activeIndex, syncCubeTransforms]);

  // Bidirectional sync with shared sceneState.activeLeadershipIndex and CommandPalette jump event
  useEffect(() => {
    if (total === 0) return;
    const unsubscribe = subscribeSceneState((snapshot, changedKey) => {
      if (changedKey !== "activeLeadershipIndex") return;
      const next = Math.max(0, Math.min(maxIdx, snapshot.activeLeadershipIndex));
      if (next !== activeIdxRef.current) {
        activeIdxRef.current = next;
        floatIdxRef.current = next;
        setActiveIndex(next);
        setFlashTick((t) => t + 1);
        syncCubeTransforms(next);
      }
    });

    const onFaceJump = (event: Event) => {
      const detail = (event as CustomEvent<{ index?: unknown }>).detail;
      if (typeof detail?.index === "number" && Number.isFinite(detail.index)) {
        goToFace(Math.trunc(detail.index), true);
      }
    };

    window.addEventListener("sts:leadership-face", onFaceJump);
    return () => {
      unsubscribe();
      window.removeEventListener("sts:leadership-face", onFaceJump);
    };
  }, [goToFace, maxIdx, syncCubeTransforms, total]);

  // Active-Theory-style continuous scroll-pinned 3D cube rotation on the unified rAF ticker
  // (zero React re-renders per scroll frame, zero per-scroll getBoundingClientRect(), paused off-screen)
  useEffect(() => {
    if (total <= 1) return;
    const runway = runwayRef.current;
    if (!runway) return;

    let inRange = true;
    let cachedVh = window.innerHeight || 0;
    let cachedRunwayH = runway.offsetHeight;
    let cachedRunwayTop = runway.getBoundingClientRect().top + window.scrollY;

    const measure = () => {
      cachedVh = window.innerHeight || 0;
      cachedRunwayH = runway.offsetHeight;
      cachedRunwayTop = runway.getBoundingClientRect().top + window.scrollY;
      stageRectRef.current = null;
    };
    measure();

    const updateFromScroll = () => {
      if (draggingRef.current || !inRange) return;
      const scrollable = cachedRunwayH - cachedVh;
      if (scrollable <= 20) return;

      const top = cachedRunwayTop - window.scrollY;
      const bottom = top + cachedRunwayH;
      if (bottom < -cachedVh * 0.5 || top > cachedVh * 1.5) return;

      const rawProgress = Math.max(0, Math.min(1, -top / scrollable));
      const floatIdx = rawProgress * maxIdx;
      const nearest = Math.round(floatIdx);

      floatIdxRef.current = floatIdx;
      syncCubeTransforms(floatIdx);

      if (nearest !== activeIdxRef.current && performance.now() > programmaticScrollUntil.current) {
        activeIdxRef.current = nearest;
        setActiveIndex(nearest);
        setFlashTick((t) => t + 1);
        updateSceneState({ activeLeadershipIndex: nearest });
      }
    };

    const scrollTask = registerRafTask(
      () => {
        updateFromScroll();
        scrollTask.sleep();
      },
      { priority: 12, startActive: false },
    );

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              inRange = Boolean(entry?.isIntersecting);
              if (inRange) {
                measure();
                scrollTask.wake();
              } else {
                scrollTask.sleep();
              }
            },
            { rootMargin: "320px 0px" },
          )
        : null;
    io?.observe(runway);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            measure();
            if (inRange) scrollTask.wake();
          })
        : null;
    if (ro) {
      ro.observe(runway);
      if (document.body) ro.observe(document.body);
    }

    const onScroll = () => {
      stageRectRef.current = null;
      if (!inRange) return;
      scrollTask.wake();
    };

    const onResize = () => {
      measure();
      if (inRange) scrollTask.wake();
    };

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      io?.disconnect();
      ro?.disconnect();
      scrollTask.dispose();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [maxIdx, syncCubeTransforms, total]);

  // Zero-click Arrow key support whenever Section 06 is pinned or in viewport
  useEffect(() => {
    if (total === 0) return;
    const onWindowKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (
        event.key !== "ArrowRight" &&
        event.key !== "ArrowLeft" &&
        event.key !== "ArrowDown" &&
        event.key !== "ArrowUp"
      ) {
        return;
      }
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable ||
          target.closest(".drum-stage") ||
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

      const dir = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
      const next = activeIdxRef.current + dir;
      if (!isFocusedInside && (next < 0 || next > maxIdx)) return;

      event.preventDefault();
      if (next >= 0 && next <= maxIdx) {
        goToFace(next, true);
      }
    };

    window.addEventListener("keydown", onWindowKeyDown);
    return () => window.removeEventListener("keydown", onWindowKeyDown);
  }, [goToFace, maxIdx, total]);

  useEffect(() => {
    const task = registerRafTask(
      () => {
        syncCubeTransforms(floatIdxRef.current);
        task.sleep();
      },
      { priority: 13, startActive: false },
    );
    pointerRafTaskRef.current = task;
    return () => {
      task.dispose();
      pointerRafTaskRef.current = null;
    };
  }, [syncCubeTransforms]);

  const handleCubeKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        event.stopPropagation();
        spinBy(1, true);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        event.stopPropagation();
        spinBy(-1, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        goToFace(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        goToFace(maxIdx, true);
      }
    },
    [goToFace, maxIdx, spinBy],
  );

  const dossierTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleDossierKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, idx: number) => {
      let nextIdx: number | null = null;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        nextIdx = (idx + 1) % total;
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        nextIdx = (idx - 1 + total) % total;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = maxIdx;
      }
      if (nextIdx !== null) {
        event.preventDefault();
        event.stopPropagation();
        goToFace(nextIdx, true);
        dossierTabRefs.current[nextIdx]?.focus();
      }
    },
    [goToFace, maxIdx, total],
  );

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    dragStartX.current = event.clientX;
    dragDegRef.current = 0;
    dragMovedRef.current = false;
    draggingRef.current = true;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const handlePointerEnter = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    stageRectRef.current = event.currentTarget.getBoundingClientRect();
  }, []);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (dragStartX.current !== null) {
        const dx = event.clientX - dragStartX.current;
        if (Math.abs(dx) >= 6) dragMovedRef.current = true;
        dragDegRef.current = Math.max(-68, Math.min(68, dx * 0.28));
        pointerRafTaskRef.current?.wake();
        return;
      }
      const rect = stageRectRef.current ?? event.currentTarget.getBoundingClientRect();
      stageRectRef.current = rect;
      if (rect.width > 0 && rect.height > 0) {
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        hoverTiltRef.current.rx = -4.5 - ny * 6.5;
        hoverTiltRef.current.ry = nx * 8;
        pointerRafTaskRef.current?.wake();
      }
    },
    [],
  );

  const finishCubeDrag = useCallback(() => {
    if (dragStartX.current === null) return;
    const settled = dragDegRef.current;
    dragStartX.current = null;
    dragDegRef.current = 0;
    draggingRef.current = false;
    pointerRafTaskRef.current?.sleep();
    setDragging(false);
    if (settled < -16) spinBy(1, false);
    else if (settled > 16) spinBy(-1, false);
    else syncCubeTransforms(floatIdxRef.current);
  }, [spinBy, syncCubeTransforms]);

  const handleCubeClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if ((event.target as HTMLElement).closest("button")) return;
      if (dragMovedRef.current) {
        dragMovedRef.current = false;
        return;
      }
      spinBy(1, true);
    },
    [spinBy],
  );

  const handlePointerLeave = useCallback(() => {
    stageRectRef.current = null;
    if (draggingRef.current) return;
    hoverTiltRef.current.rx = -4.5;
    hoverTiltRef.current.ry = 0;
    pointerRafTaskRef.current?.wake();
  }, []);

  if (total === 0) return null;

  return (
    <div ref={runwayRef} className="scroll-runway scroll-runway-leadership">
      <div className="scroll-sticky-stage">
        <div className="mx-auto flex w-full max-w-[var(--container-max)] flex-col">
          <div className="sticky-section-header">
            <SectionHeading
              id="leadership"
              index="06"
              eyebrow="Leadership"
              tone="gold"
              title="Bringing people together, at scale."
              intro="Rotate the 3D cube or select any card in the leadership dossier; both stay in sync."
            />
          </div>

          <Reveal variant="iris-aperture">
            <div className="leadership-split grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Left Column (7 cols): Interactive 4-Faced Solid 3D Obsidian Architectural Cube */}
            <div className="flex flex-col items-center lg:col-span-7">
              <div
                role="region"
                aria-label="Leadership 3D rotating cube"
                tabIndex={0}
                data-cursor="EXPLORE"
                data-sound-own="true"
                onClick={handleCubeClick}
                onKeyDown={handleCubeKeyDown}
                onPointerEnter={handlePointerEnter}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishCubeDrag}
                onPointerCancel={finishCubeDrag}
                onPointerLeave={handlePointerLeave}
                className={`monolith-cube-stage relative mx-auto flex flex-col items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                  dragging ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                <div
                  ref={cubeRef}
                  className={`monolith-cube is-scroll-driven relative ${dragging ? "is-dragging" : ""}`}
                  style={
                    {
                      "--cube-yaw": `${-activeIndex * 90}deg`,
                      "--cube-pitch": "-4.5deg",
                    } as CSSProperties
                  }
                >
                  {/* Architectural Brushed-Gold Etched Top Roof & Bottom Cap */}
                  <div className="monolith-cap monolith-cap-top pointer-events-none" aria-hidden="true" />
                  <div className="monolith-cap monolith-cap-bottom pointer-events-none" aria-hidden="true" />

                  {leadership.map((l, idx) => {
                    const isFront = idx === activeIndex;
                    return (
                      <div
                        key={l.name}
                        aria-hidden={!isFront}
                        style={{ "--face-yaw": `${idx * 90}deg` } as CSSProperties}
                        className={`monolith-face absolute inset-0 ${isFront ? "is-front" : ""}`}
                      >
                        <article
                          style={toneStyle(l.tone)}
                          className={`monolith-wall luxury-frame relative grid h-full content-center gap-3 overflow-hidden rounded-2xl p-5 sm:p-6 xl:grid-cols-[1.35fr_1fr] xl:gap-5 ${
                            isFront ? "card-spotlight-active luxury-pulse-border" : ""
                          }`}
                        >
                          {/* Crisp Corner CAD Etch Ticks */}
                          <span className="monolith-tick monolith-tick-tl pointer-events-none" aria-hidden="true" />
                          <span className="monolith-tick monolith-tick-tr pointer-events-none" aria-hidden="true" />
                          <span className="monolith-tick monolith-tick-bl pointer-events-none" aria-hidden="true" />
                          <span className="monolith-tick monolith-tick-br pointer-events-none" aria-hidden="true" />
                          {isFront && <span key={flashTick} className="flash-sweep" aria-hidden="true" />}
                          <div className="flex flex-col justify-center">
                            <p className="mb-1.5 font-mono text-[10px] tracking-[0.18em] text-faint">
                              Face {l.no} ·{" "}
                              <span style={{ color: toneVar(l.tone) }}>
                                <Typewriter
                                  text={l.role}
                                  active={isFront}
                                  triggerKey={`${idx}-${flashTick}`}
                                  speed={24}
                                  delay={90}
                                  caret={true}
                                />
                              </span>
                            </p>
                            <h3
                              key={isFront ? `cube-h-${flashTick}` : "cube-h-idle"}
                              style={{ "--i": 0 } as CSSProperties}
                              className={`font-serif text-2xl font-semibold text-foreground [text-wrap:balance] sm:text-[1.75rem] ${
                                isFront ? "kinetic-pop" : ""
                              }`}
                            >
                              {l.name}
                            </h3>
                            <p
                              key={isFront ? `cube-b-${flashTick}` : "cube-b-idle"}
                              style={{ "--i": 1 } as CSSProperties}
                              className={`mt-2 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-[13px] ${
                                isFront ? "kinetic-pop" : ""
                              }`}
                            >
                              {l.body}
                            </p>
                          </div>
                          <div
                            key={isFront ? `cube-m-${flashTick}` : "cube-m-idle"}
                            style={{ "--i": 2 } as CSSProperties}
                            className={`flex flex-col justify-center border-t border-white/[0.08] pt-3 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0 xl:text-right ${
                              isFront ? "kinetic-pop" : ""
                            }`}
                          >
                            <p className="font-serif text-[clamp(2rem,3.3vw,3.1rem)] font-semibold leading-none tabular-nums text-primary">
                              {l.metric}
                            </p>
                            <p className="mt-1.5 text-xs text-faint sm:text-sm">{l.metricLabel}</p>
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>

                {/* Synchronized Chamfered Isometric Square Architectural Plinth Pedestal */}
                <div className="plinth-floor pointer-events-none" aria-hidden="true">
                  <div
                    ref={turntableRef}
                    className="plinth-pedestal is-scroll-driven"
                    style={{ "--turntable-rot": `${activeIndex * 90}deg` } as CSSProperties}
                  >
                    <span className="plinth-crosshair" />
                    <span className="plinth-corner plinth-corner-tl" />
                    <span className="plinth-corner plinth-corner-tr" />
                    <span className="plinth-corner plinth-corner-bl" />
                    <span className="plinth-corner plinth-corner-br" />
                    <span className="plinth-mark plinth-mark-0">I</span>
                    <span className="plinth-mark plinth-mark-90">II</span>
                    <span className="plinth-mark plinth-mark-180">III</span>
                    <span className="plinth-mark plinth-mark-270">IV</span>
                  </div>
                </div>
              </div>

              {/* Architectural Cube Turntable Control — Scroll Progress + Clean Next Face Action */}
              <div className="mt-1 flex w-full max-w-[min(100%,520px)] flex-col items-center gap-1.5">
                <div className="h-[2px] w-44 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden="true">
                  <div
                    ref={progressBarRef}
                    className="progress-shimmer h-full w-full origin-left bg-gradient-to-r from-[#B89867] via-[#E5C17B] to-[#F7E7C4]"
                    style={{ transform: `scaleX(${maxIdx > 0 ? activeIndex / maxIdx : 1})` }}
                  />
                </div>
                <div className="flex items-center justify-center gap-3.5">
                  <span className="font-mono text-[11px] tabular-nums tracking-[0.2em] text-muted-foreground">
                    <span className="text-primary">0{activeIndex + 1}</span> / 0{total}
                  </span>
                  <button
                    type="button"
                    data-cursor="EXPLORE"
                    data-sound-own="true"
                    onClick={() => spinBy(1, true)}
                    className="btn-gold-glass ripple magnetic group inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-5 font-mono text-xs tracking-[0.16em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
                  >
                    <span>Next Face</span>
                    <ArrowRight
                      className="size-4 text-primary transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>
                </div>
                <p
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                  className="sr-only"
                >
                  {leadership[activeIndex]
                    ? `Leadership face ${activeIndex + 1} of ${total}: ${leadership[activeIndex].name} — ${leadership[activeIndex].role}, ${leadership[activeIndex].metric} ${leadership[activeIndex].metricLabel}`
                    : ""}
                </p>
                <p className="text-center font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                  Scroll, drag or click cube · ← / → keys · or select from dossier
                </p>
              </div>
            </div>

            {/* Right Column (5 cols): Synchronized 4-Card Leadership Dossier */}
            <div className="flex flex-col lg:col-span-5">
              <div className="leadership-dossier-header mb-2.5 flex items-center justify-between px-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#E2C07D]">
                  Leadership Dossier
                </span>
                <span className="font-mono text-[10px] tabular-nums uppercase tracking-[0.18em] text-faint">
                  Synced · 0{activeIndex + 1} / 0{total}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Leadership dossier"
                aria-orientation="vertical"
                className="leadership-dossier-list grid grid-cols-1 divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#06070C]/82 backdrop-blur-md shadow-[0_24px_60px_rgba(0,0,0,0.48)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-1 lg:divide-y"
              >
                {leadership.map((item, idx) => {
                  const selected = activeIndex === idx;
                  return (
                    <button
                      key={item.name}
                      ref={(el) => {
                        dossierTabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      tabIndex={selected ? 0 : -1}
                      aria-selected={selected}
                      aria-label={`${item.no} ${item.name}: ${item.metric} ${item.metricLabel}`}
                      data-cursor="INSPECT"
                      data-sound-own="true"
                      onClick={() => goToFace(idx, true)}
                      onKeyDown={(e) => handleDossierKeyDown(e, idx)}
                      className={`leadership-dossier-card group relative flex flex-col justify-between gap-1.5 overflow-hidden px-3.5 py-3 text-left transition-[background-color,color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2C07D] ${
                        selected
                          ? "bg-[#E2C07D]/[0.06]"
                          : "bg-transparent hover:bg-white/[0.03]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-y-2 left-0 w-[2px] rounded-full bg-gradient-to-b from-[#F5DFA9] via-[#E2C07D] to-[#B89867] transition-opacity duration-200 ${
                          selected ? "opacity-100" : "opacity-0 group-hover:opacity-45"
                        }`}
                      />

                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums uppercase tracking-[0.18em]">
                            <span className={selected ? "text-[#F5DFA9]" : "text-[#E2C07D]/70"}>{item.no}</span>
                            <span className="text-white/20" aria-hidden="true">
                              ·
                            </span>
                            <span className={selected ? "text-[#E2C07D]" : "text-faint"}>{item.role}</span>
                          </div>
                          <p
                            className={`leadership-dossier-title mt-0.5 font-serif text-lg font-semibold leading-snug [text-wrap:balance] transition-colors ${
                              selected ? "text-foreground" : "text-foreground/82 group-hover:text-foreground"
                            }`}
                          >
                            {item.name}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p
                            className={`leadership-dossier-metric font-serif text-xl font-semibold leading-none tabular-nums transition-colors sm:text-2xl ${
                              selected ? "text-[#F5DFA9]" : "text-[#E2C07D]/80 group-hover:text-[#E2C07D]"
                            }`}
                          >
                            {item.metric}
                          </p>
                          <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
                            {item.metricLabel}
                          </p>
                        </div>
                      </div>

                      <p className="leadership-dossier-body line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.body}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
});

export default LeadershipCube;
