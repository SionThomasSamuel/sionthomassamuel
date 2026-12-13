import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Tone } from "@/data/portfolio";
import { isLowEndOrAuditEnvironment } from "@/lib/idlePrefetch";
import { soundEngine } from "@/lib/sound";

export const toneVar = (t: Tone) => `var(--${t})`;
export const toneStyle = (t: Tone) => ({ "--tone": toneVar(t) }) as CSSProperties;

export function useInView<T extends Element>(once = true) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

    if (typeof IntersectionObserver === "undefined" || prefersReduced || isLowEndOrAuditEnvironment()) {
      setInView(true);
      return;
    }

    let revealed = false;
    let rafId = 0;
    let io: IntersectionObserver | null = null;

    const cleanupListeners = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      io?.disconnect();
      io = null;
      window.removeEventListener("scroll", checkRect);
      window.removeEventListener("resize", checkRect);
    };

    const markVisible = () => {
      if (revealed) return;
      revealed = true;
      setInView(true);
      if (once) cleanupListeners();
    };

    const checkRect = () => {
      if (revealed) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      // Reveal when element enters viewport (with 60px anticipation) or if the user scrolled past it
      if (rect.top <= vh + 60) {
        markVisible();
      }
    };

    io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting || e.intersectionRatio > 0)) {
          markVisible();
        }
      },
      { threshold: 0, rootMargin: "80px 0px 40px 0px" },
    );
    io.observe(el);

    // Immediate rAF rect check + passive scroll fallback guarantee elements never stay stuck invisible
    rafId = window.requestAnimationFrame(checkRect);
    window.addEventListener("scroll", checkRect, { passive: true });
    window.addEventListener("resize", checkRect, { passive: true });

    return cleanupListeners;
  }, [once]);

  return { ref, inView };
}

export type RevealVariant =
  | "default"
  | "pop"
  | "slide-left"
  | "slide-right"
  | "zoom"
  | "flip"
  | "editorial-rtl"
  | "cascade-ltr"
  | "shutter-unfold"
  | "split-left"
  | "split-right"
  | "iris-aperture"
  | "mosaic-stage"
  | "curtain-drop"
  | "rise-below";

const EXACT_DELAY_VARIANTS = new Set<RevealVariant>([
  "editorial-rtl",
  "cascade-ltr",
  "shutter-unfold",
  "split-left",
  "split-right",
  "iris-aperture",
  "mosaic-stage",
  "curtain-drop",
  "rise-below",
]);

function getRevealClassName(variant: RevealVariant): string {
  switch (variant) {
    case "pop":
      return "reveal reveal-pop";
    case "slide-left":
      return "reveal reveal-slide-left";
    case "slide-right":
      return "reveal reveal-slide-right";
    case "zoom":
      return "reveal reveal-zoom";
    case "flip":
      return "reveal reveal-flip";
    case "editorial-rtl":
      return "reveal reveal-editorial-rtl";
    case "cascade-ltr":
      return "reveal reveal-cascade-ltr";
    case "shutter-unfold":
      return "reveal reveal-shutter-unfold";
    case "split-left":
      return "reveal reveal-split-left";
    case "split-right":
      return "reveal reveal-split-right";
    case "iris-aperture":
      return "reveal reveal-iris-aperture";
    case "mosaic-stage":
      return "reveal-mosaic-stage";
    case "curtain-drop":
      return "reveal reveal-curtain-drop";
    case "rise-below":
      return "reveal reveal-rise-below";
    default:
      return "reveal";
  }
}

export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
  variant = "default",
  style,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "article";
  variant?: RevealVariant;
  style?: CSSProperties;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const variantClass = getRevealClassName(variant);
  const resolvedDelay = EXACT_DELAY_VARIANTS.has(variant) ? delay : Math.round(delay * 0.65);

  return (
    <Tag
      ref={ref as never}
      className={`${variantClass} ${inView ? "is-in" : ""} ${className}`}
      style={{ ...style, "--d": `${resolvedDelay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** Zero-React-rerender counter: mutates DOM textContent directly via ref during rAF animation. */
export function CountUp({
  value,
  prefix = "",
  suffix = "",
  active = true,
  delay = 0,
}: {
  value: number;
  prefix?: string | undefined;
  suffix?: string | undefined;
  active?: boolean;
  delay?: number;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const textRef = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const node = textRef.current;
    if (!inView || !active || started.current || !node) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      isLowEndOrAuditEnvironment()
    ) {
      started.current = true;
      node.textContent = `${prefix}${value.toLocaleString("en-IN")}${suffix}`;
      return;
    }

    let cancelled = false;
    let raf = 0;
    const dur = 920;
    const startLoop = () => {
      if (cancelled) return;
      const start = performance.now();
      let lastShown = -1;
      const tick = (t: number) => {
        if (cancelled) return;
        const p = Math.min(1, (t - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const current = Math.round(value * eased);
        if (current !== lastShown) {
          lastShown = current;
          node.textContent = `${prefix}${current.toLocaleString("en-IN")}${suffix}`;
        }
        if (p < 1) {
          raf = requestAnimationFrame(tick);
        } else {
          started.current = true;
        }
      };
      node.textContent = `${prefix}0${suffix}`;
      raf = requestAnimationFrame(tick);
    };

    const timer = delay > 0 ? window.setTimeout(startLoop, delay) : 0;
    if (delay <= 0) startLoop();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [inView, active, value, prefix, suffix, delay]);

  return (
    <span ref={ref} className="tabular-nums">
      <span ref={textRef}>
        {prefix}
        {value.toLocaleString("en-IN")}
        {suffix}
      </span>
    </span>
  );
}

/** Architectural 1px Swiss grid + kinetic intersection crosshairs + champagne top sweep line. */
export function SectionCrosshairs({ active = true }: { active?: boolean }) {
  return (
    <div
      className={`section-divider-wrap pointer-events-none absolute inset-x-0 top-0 z-10 px-[var(--gutter-x)] ${
        active ? "is-in" : ""
      }`}
      aria-hidden="true"
    >
      <span className="section-top-beam" />
      <div className="relative mx-auto w-full max-w-[var(--container-max)]">
        <span className="arch-crosshair arch-crosshair-left">+</span>
        <span className="arch-crosshair arch-crosshair-right">+</span>
      </div>
    </div>
  );
}

export function SectionHeading({
  id,
  index,
  eyebrow,
  title,
  intro,
  variant = "default",
  wipeAccent,
}: {
  id: string;
  index: string;
  eyebrow: string;
  title: ReactNode;
  intro?: string;
  tone?: Tone;
  variant?: RevealVariant;
  wipeAccent?: "gold" | "redline";
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const variantClass = getRevealClassName(variant);
  const wipeClass =
    wipeAccent === "gold"
      ? "heading-wipe-gold"
      : wipeAccent === "redline"
        ? "heading-wipe-redline"
        : "";

  const titleText = typeof title === "string" ? title : null;
  return (
    <div
      ref={ref}
      className={`${variantClass} section-heading mb-[var(--heading-mb)] ${wipeClass} ${inView ? "is-in" : ""}`}
    >
      <div className="mb-5 flex items-center gap-4 font-mono text-[clamp(0.65rem,0.85vw,0.72rem)] uppercase tracking-[0.26em] text-muted-foreground">
        <Scramble text={index} active={inView} className="font-semibold tabular-nums text-primary" />
        <span className="heading-line h-px w-10 bg-primary/40" aria-hidden="true" />
        <Typewriter text={eyebrow} active={inView} speed={26} delay={60} caret={true} />
      </div>
      {titleText !== null ? (
        <h2
          id={`${id}-h`}
          className="section-heading-title max-w-4xl font-serif text-[clamp(2rem,4.4vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-foreground [text-wrap:balance]"
        >
          <WordRise text={titleText} active={inView} />
        </h2>
      ) : (
        <h2
          id={`${id}-h`}
          className="section-heading-title max-w-4xl font-serif text-[clamp(2rem,4.4vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.02em] text-foreground [text-wrap:balance]"
        >
          {title}
        </h2>
      )}
      {intro && (
        <p className="mt-4 max-w-2xl text-[clamp(0.95rem,1.2vw,1.15rem)] font-light leading-relaxed text-muted-foreground">
          <Typewriter text={intro} active={inView} speed={18} delay={220} caret={true} />
        </p>
      )}
      {wipeAccent && <span className="chapter-editorial-wipe mt-6 block h-px w-full" aria-hidden="true" />}
    </div>
  );
}

/** Word-by-word masked 3D blur-to-sharp rise for display titles (reduced-motion safe). */
export function WordRise({
  text,
  active,
  baseDelay = 0,
  className = "",
}: {
  text: string;
  active?: boolean;
  baseDelay?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const go = active ?? inView;
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const words = text.split(" ");
  if (reduce) return <span className={className}>{text}</span>;
  return (
    <span ref={ref} aria-label={text} className={`word-rise-wrap ${className}`}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} aria-hidden="true" className="word-rise-mask">
          <span
            className={`word-rise-word ${go ? "is-in" : ""}`}
            style={{ transitionDelay: `${baseDelay + i * 62}ms` }}
          >
            {w}
            {i < words.length - 1 ? "\u00A0" : ""}
          </span>
        </span>
      ))}
    </span>
  );
}

export function Section({
  id,
  children,
  className = "",
  choreography,
}: {
  id: string;
  children: ReactNode;
  className?: string;
  choreography?: string;
}) {
  const { ref, inView } = useInView<HTMLElement>();
  const tickedRef = useRef(false);

  useEffect(() => {
    if (!inView || tickedRef.current || id === "home") return;
    tickedRef.current = true;
    if (isLowEndOrAuditEnvironment()) return;
    soundEngine.playHoverTick();
  }, [inView, id]);

  return (
    <section
      ref={ref}
      id={id}
      data-choreography={choreography}
      aria-labelledby={`${id}-h`}
      className={`section-shell relative scroll-mt-24 overflow-x-clip border-t border-white/[0.06] px-[var(--gutter-x)] py-28 md:py-36 ${
        inView ? "section-in-view" : ""
      } ${className}`}
    >
      <SectionCrosshairs active={inView} />
      <div className="mx-auto w-full max-w-[var(--container-max)]">{children}</div>
    </section>
  );
}

export function Pill({ children, tone }: { children: ReactNode; tone?: Tone }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-surface/70 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
      style={
        tone
          ? {
              color: toneVar(tone),
              borderColor: `color-mix(in oklab, ${toneVar(tone)} 32%, rgba(255,255,255,0.08))`,
            }
          : undefined
      }
    >
      {typeof children === "string" ? <Scramble text={children} /> : children}
    </span>
  );
}

const GLYPHS = "0123456789#%&/<>+=*";
/** Zero-React-rerender kinetic character-decode: updates DOM textContent directly via ref. */
export function Scramble({ text, active, className = "" }: { text: string; active?: boolean; className?: string }) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const outRef = useRef<HTMLSpanElement>(null);
  const go = active ?? inView;

  useEffect(() => {
    const node = outRef.current;
    if (!node) return;
    if (
      !go ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      isLowEndOrAuditEnvironment()
    ) {
      node.textContent = text;
      return;
    }
    let raf = 0;
    const start = performance.now();
    const dur = 540;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      const locked = Math.floor(p * text.length);
      let next = "";
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i] ?? "";
        next += i < locked || ch === " " ? ch : (GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? ch);
      }
      node.textContent = next;
      if (p < 1) raf = requestAnimationFrame(tick);
      else node.textContent = text;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [go, text]);

  return (
    <span ref={ref} className={className} aria-label={text}>
      <span ref={outRef} aria-hidden="true">
        {text}
      </span>
    </span>
  );
}

/**
 * Zero-React-rerender typewriter:
 * - Renders an invisible layout ghost to reserve exact multi-line dimensions with zero reflow or mid-word splits.
 * - Marks completion strictly after the final character types, so React StrictMode double-effects and
 *   Preloader active-state toggles never leave text blank or frozen mid-sentence.
 */
export function Typewriter({
  text,
  speed = 28,
  delay = 0,
  caret = true,
  active = true,
  keepCaret = false,
  triggerKey,
  className = "",
}: {
  text: string;
  speed?: number;
  delay?: number;
  caret?: boolean;
  active?: boolean;
  keepCaret?: boolean;
  triggerKey?: string | number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const typedRef = useRef<HTMLSpanElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const completedSignature = useRef<string | null>(null);

  useEffect(() => {
    const typedEl = typedRef.current;
    const caretEl = caretRef.current;
    if (!typedEl) return;

    const showFull = () => {
      typedEl.textContent = text;
      if (caretEl) {
        caretEl.style.display = caret && keepCaret ? "inline-block" : "none";
        caretEl.className = "type-caret type-caret-blink";
      }
    };

    const runSig = `${text}::${triggerKey ?? ""}`;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      isLowEndOrAuditEnvironment()
    ) {
      completedSignature.current = runSig;
      showFull();
      return;
    }

    if (!inView || !active) {
      if (completedSignature.current !== runSig) {
        typedEl.textContent = "";
        if (caretEl) caretEl.style.display = "none";
      } else {
        showFull();
      }
      return;
    }

    if (completedSignature.current === runSig) {
      showFull();
      return;
    }

    typedEl.textContent = "";
    if (caretEl && caret) {
      caretEl.style.display = "inline-block";
      caretEl.className = "type-caret type-caret-active";
    }

    let cancelled = false;
    let i = 0;
    let t: ReturnType<typeof setTimeout> | undefined;

    const step = () => {
      if (cancelled) return;
      i += 1;
      typedEl.textContent = text.slice(0, i);
      const typedChar = text[i - 1];
      if (i < text.length) {
        const punctuationPause =
          typedChar === "." || typedChar === "!" || typedChar === "?"
            ? speed * 5.2
            : typedChar === "," || typedChar === "·" || typedChar === "—"
              ? speed * 2.6
              : 0;
        const jitter = Math.random() * speed * 0.4;
        t = setTimeout(step, speed + jitter + punctuationPause);
      } else {
        completedSignature.current = runSig;
        if (caretEl && caret) {
          caretEl.className = "type-caret type-caret-blink";
          if (!keepCaret) {
            t = setTimeout(() => {
              if (!cancelled && caretEl) caretEl.style.display = "none";
            }, 1100);
          }
        }
      }
    };

    if (text.length === 0) {
      completedSignature.current = runSig;
      showFull();
    } else {
      t = setTimeout(step, delay);
    }

    return () => {
      cancelled = true;
      if (t !== undefined) clearTimeout(t);
    };
  }, [inView, active, text, speed, delay, caret, keepCaret, triggerKey]);

  return (
    <span ref={ref} aria-label={text} className={`typewriter-wrap ${className}`}>
      <span className="invisible select-none" aria-hidden="true">
        {text}
      </span>
      <span className="absolute inset-0" aria-hidden="true">
        <span ref={typedRef}>{text}</span>
        {caret && (
          <span
            ref={caretRef}
            style={{ display: "none" }}
            className="type-caret type-caret-blink"
          />
        )}
      </span>
    </span>
  );
}
