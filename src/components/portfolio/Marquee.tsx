import { memo, useEffect, useRef } from "react";
import { registerRafTask } from "@/lib/rafTicker";

const PILLARS = ["Technology", "Strategy", "Leadership", "Olympiads", "Community"] as const;
const TRACK_ITEMS = [...PILLARS, ...PILLARS, ...PILLARS, ...PILLARS];

function DiamondSeparator() {
  return (
    <svg
      viewBox="0 0 12 12"
      className="size-2.5 shrink-0 text-[var(--champagne)]/75"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <path d="M6 1 11 6 6 11 1 6Z" />
    </svg>
  );
}

export const Marquee = memo(function Marquee() {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  // Subtle scroll-velocity kinetic skew + drift on the unified rAF ticker (GPU transform only, paused offscreen/hidden/reduced)
  useEffect(() => {
    const el = wrapRef.current;
    const track = trackRef.current;
    const container = containerRef.current;
    if (!el || !track || !container || typeof window === "undefined") return;

    const prefersReduced = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    if (prefersReduced) {
      el.style.transform = "";
      el.style.willChange = "auto";
      track.style.willChange = "auto";
      track.style.animationPlayState = "paused";
      return;
    }

    let lastY = window.scrollY;
    let skew = 0;
    let inView = true;

    const setTrackActive = (active: boolean) => {
      track.style.willChange = active ? "transform" : "auto";
      track.style.animationPlayState = active ? "running" : "paused";
    };

    const applyMomentum = (value: number) => {
      const driftX = Math.max(-10, Math.min(10, value * 1.6));
      el.style.transform = `translate3d(${driftX.toFixed(2)}px, 0, 0) skewX(${value.toFixed(2)}deg)`;
    };

    const resetMomentum = () => {
      skew = 0;
      el.style.transform = "";
      el.style.willChange = "auto";
    };

    setTrackActive(!document.hidden);

    const task = registerRafTask(
      (dt) => {
        const decayFactor = Math.pow(0.84, dt * 60);
        skew *= decayFactor;
        if (Math.abs(skew) > 0.08) {
          applyMomentum(skew);
        } else {
          resetMomentum();
          task.sleep();
        }
      },
      { priority: 16, startActive: false },
    );

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (!inView) {
                resetMomentum();
                setTrackActive(false);
                task.sleep();
              } else {
                lastY = window.scrollY;
                setTrackActive(!document.hidden);
              }
            },
            { rootMargin: "160px 0px" },
          )
        : null;
    io?.observe(container);

    const onVisibilityChange = () => {
      if (document.hidden) {
        resetMomentum();
        setTrackActive(false);
        task.sleep();
      } else if (inView) {
        lastY = window.scrollY;
        setTrackActive(true);
      }
    };

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      if (!inView || document.hidden) return;
      skew = Math.max(-4.5, Math.min(4.5, skew + delta * 0.04));
      el.style.willChange = "transform";
      applyMomentum(skew);
      task.wake();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      io?.disconnect();
      task.dispose();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resetMomentum();
      track.style.willChange = "auto";
      track.style.animationPlayState = "";
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-cursor="EXPLORE"
      className="marquee group relative z-10 overflow-hidden border-y border-[var(--border)] bg-[var(--surface)]/92 py-[clamp(1.15rem,2.1vw,1.65rem)]"
      aria-hidden="true"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--champagne)]/35 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[var(--champagne)]/20 to-transparent" />
      <div ref={wrapRef} className="[backface-visibility:hidden]">
        <div
          ref={trackRef}
          className="marquee-track flex w-max items-center gap-[clamp(2rem,4vw,3.5rem)] font-serif text-[clamp(1.5rem,2.9vw,2.6rem)] font-medium tracking-[-0.015em] [backface-visibility:hidden]"
          style={{ willChange: "auto" }}
        >
          {TRACK_ITEMS.map((label, i) => (
            <span key={`${label}-${i}`} className="inline-flex items-center gap-[clamp(2rem,4vw,3.5rem)]">
              <span
                className={
                  i % 2 === 0
                    ? "select-none italic text-stroke transition-colors duration-200 hover:text-[var(--champagne-soft)]"
                    : "select-none text-foreground/90 transition-colors duration-200 hover:text-[var(--champagne-soft)]"
                }
              >
                {label}
              </span>
              <DiamondSeparator />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
});
