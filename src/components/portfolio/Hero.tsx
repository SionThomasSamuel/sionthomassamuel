import { memo, useEffect, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Command } from "lucide-react";
import { heroStats, identitySpotlights, profile } from "@/data/portfolio";
import { inertialScrollToId } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";
import { sceneState, subscribeSceneState } from "@/types/sceneState";
import { CountUp, Scramble } from "./shared";

export const Hero = memo(function Hero({ revealed = true }: { revealed?: boolean }) {
  const [first, ...rest] = profile.name.split(" ");
  const words = [first ?? "", rest[0] ?? "", rest.slice(1).join(" ")];
  const heroEyebrow = profile.city;
  const [activeStat, setActiveStat] = useState<number | null>(null);
  const [activeIdentity, setActiveIdentity] = useState<string | null>(null);
  const [xrayActive, setXrayActive] = useState(false);

  useEffect(() => {
    setXrayActive(sceneState.xrayMode);
    return subscribeSceneState((snapshot, changedKey) => {
      if (changedKey === "xrayMode") setXrayActive(snapshot.xrayMode);
    });
  }, []);

  return (
    <section
      id="home"
      aria-labelledby="home-h"
      className={`hero-stage relative flex min-h-[100svh] scroll-mt-0 flex-col justify-between overflow-hidden px-[var(--gutter-x)] pb-[clamp(0.95rem,2.1vh,1.65rem)] pt-[clamp(4.15rem,6vh,5.25rem)] ${
        revealed ? "hero-revealed" : ""
      }`}
    >
      {/* Whisper-soft left-side editorial scrim leaving the right ~45% 3D Louvre Sculpture fully unobstructed */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-[min(64vw,820px)] transition-opacity duration-300"
        style={{
          background: xrayActive
            ? "radial-gradient(ellipse 84% 72% at 18% 46%, rgba(3, 6, 12, 0.88) 0%, rgba(3, 6, 12, 0.56) 52%, rgba(3, 6, 12, 0) 100%)"
            : "radial-gradient(ellipse 82% 70% at 18% 46%, rgba(5, 5, 7, 0.78) 0%, rgba(5, 5, 7, 0.36) 54%, rgba(5, 5, 7, 0) 100%)",
        }}
      />

      {/* Main Left-Dominant Open Typography Stage (Right ~45% pure 3D breathing room) */}
      <div className="relative z-10 mx-auto flex w-full max-w-[var(--container-max)] flex-1 flex-col justify-center">
        <div className="max-w-3xl">
          <div className="hero-line-mask mb-2.5">
            <p
              className="hero-line-inner inline-flex items-center gap-3 font-mono text-[clamp(0.62rem,0.82vw,0.72rem)] uppercase tracking-[0.28em] text-muted-foreground"
              style={{ transitionDelay: "20ms" }}
            >
              <Scramble
                text="01"
                active={revealed}
                className="font-semibold tabular-nums text-primary"
              />
              <span className="h-px w-8 bg-primary/55" aria-hidden="true" />
              <span>{heroEyebrow}</span>
            </p>
          </div>

          <h1
            id="home-h"
            tabIndex={-1}
            aria-label={profile.name}
            className="hero-display-title group/title font-serif text-[clamp(2.85rem,5.9vw,6.25rem)] font-semibold leading-[0.89] tracking-[-0.025em] text-foreground drop-shadow-[0_2px_22px_rgba(0,0,0,0.62)] [text-wrap:balance]"
          >
            <span aria-hidden="true" className="sr-only">
              {profile.name}
            </span>
            {words.map((word, wi) => (
              <span key={wi} aria-hidden="true" className="hero-line-mask block pb-[0.03em]">
                <span
                  aria-hidden="true"
                  className={`hero-line-inner block transition-[transform,filter] duration-300 ease-out group-hover/title:brightness-105 ${
                    wi === 1 ? "italic text-stroke" : ""
                  }`}
                  style={{ transitionDelay: `${40 + wi * 40}ms` }}
                >
                  {wi === 2 ? (
                    <span
                      aria-hidden="true"
                      className="letter hero-letter-interactive shine-text"
                      data-char={word}
                    />
                  ) : (
                    word.split("").map((ch, ci) => (
                      <span
                        key={ci}
                        aria-hidden="true"
                        className="letter hero-letter-interactive"
                        data-char={ch}
                      />
                    ))
                  )}
                </span>
              </span>
            ))}
          </h1>

          <div className="hero-line-mask mt-[clamp(0.6rem,1.2vh,1rem)]">
            <div
              className="hero-line-inner gold-hairline h-px w-full max-w-sm"
              style={{ transitionDelay: "120ms" }}
              aria-hidden="true"
            />
          </div>

          <div className="hero-line-mask mt-[clamp(0.55rem,1.1vh,0.9rem)]">
            <p
              className="hero-line-inner max-w-xl font-sans text-[clamp(0.98rem,1.3vw,1.18rem)] font-medium leading-snug text-foreground [text-wrap:balance]"
              style={{ transitionDelay: "145ms" }}
            >
              {profile.statement}
            </p>
          </div>

          <div className="hero-line-mask mt-1.5">
            <p
              className="hero-line-inner max-w-xl text-[clamp(0.84rem,0.94vw,0.94rem)] font-light leading-relaxed text-muted-foreground"
              style={{ transitionDelay: "165ms" }}
            >
              {profile.description}
            </p>
          </div>

          {/* Single-line Interactive Focus Strip (zero orphan leading dot on wrapped mobile) */}
          <div className="hero-line-mask mt-2">
            <ul
              className="hero-line-inner flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[clamp(0.56rem,0.7vw,0.65rem)] uppercase tracking-[0.12em] text-muted-foreground lg:flex-nowrap lg:gap-x-2"
              style={{ transitionDelay: "180ms" }}
              aria-label="Areas of focus"
            >
              {profile.identities.map((t, idx) => {
                const isSelected = activeIdentity === t;
                return (
                  <li
                    key={t}
                    className="stagger-child inline-flex shrink-0 items-center gap-2"
                    style={
                      {
                        "--i": idx,
                        "--stagger-base": "180ms",
                        "--stagger-step": "35ms",
                      } as CSSProperties
                    }
                  >
                    {idx > 0 && (
                      <span aria-hidden="true" className="hidden text-white/25 lg:inline">
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        soundEngine.playMechanicalSwitch();
                        setActiveIdentity((prev) => (prev === t ? null : t));
                      }}
                      data-cursor="VIEW"
                      data-sound-own="true"
                      className={`inline-flex min-h-6 cursor-pointer items-center border-b pb-0.5 whitespace-nowrap transition-[color,border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                        isSelected
                          ? xrayActive
                            ? "border-cyan-300 text-cyan-200 shadow-[0_1px_10px_rgba(103,232,249,0.5)]"
                            : "border-primary text-primary shadow-[0_1px_10px_rgba(226,192,125,0.5)]"
                          : "border-transparent text-muted-foreground hover:border-primary/45 hover:text-foreground"
                      }`}
                    >
                      {t}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {activeIdentity && identitySpotlights[activeIdentity] && (
            <div
              role="region"
              aria-label={`${activeIdentity} focus summary`}
              aria-live="polite"
              className="prologue-sheet mt-3 flex flex-col justify-between gap-2 border-y border-white/[0.12] py-2.5 sm:flex-row sm:items-center"
            >
              <p className="text-xs font-light leading-relaxed text-[#E4E4E7]">
                <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                  {activeIdentity}
                </span>
                {identitySpotlights[activeIdentity].summary}
              </p>
              <a
                href={`#${identitySpotlights[activeIdentity].target}`}
                data-cursor="EXPLORE"
                data-sound-own="true"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  soundEngine.playMechanicalSwitch();
                  inertialScrollToId(identitySpotlights[activeIdentity]!.target);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.18em] text-primary transition-transform duration-150 hover:translate-x-0.5"
              >
                <span>{identitySpotlights[activeIdentity].chapterLabel}</span>
                <ArrowRight className="size-3" aria-hidden="true" />
              </a>
            </div>
          )}

          {/* Refined CTAs: Primary Champagne Pill + Hairline Ghost + Whisper ⌘K Trigger */}
          <div className="hero-line-mask mt-[clamp(0.85rem,1.65vh,1.35rem)]">
            <div
              className="hero-line-inner flex flex-wrap items-center gap-3.5"
              style={{ transitionDelay: "195ms" }}
            >
              <a
                href="#about"
                data-cursor="EXPLORE"
                className="btn-gold-primary ripple magnetic group relative inline-flex min-h-10 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-[clamp(1.25rem,1.9vw,1.65rem)] text-[13px] font-semibold"
              >
                <span className="btn-shine" aria-hidden="true" />
                Explore My Work
                <ArrowDown
                  className="size-3.5 transition-transform duration-150 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
              <a
                href="#achievements"
                data-cursor="VIEW"
                className="ripple magnetic inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full border border-white/[0.18] bg-transparent px-[clamp(1.25rem,1.9vw,1.65rem)] text-[13px] font-medium text-foreground transition-colors duration-200 hover:border-primary/65 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
              >
                View Achievements
              </a>
              <button
                type="button"
                aria-label="Open universal command index"
                onClick={() => window.dispatchEvent(new CustomEvent("sts:open-command-palette"))}
                data-cursor="OPEN"
                className="inline-flex min-h-10 cursor-pointer items-center gap-2 whitespace-nowrap px-2 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
              >
                <Command className="size-3.5 text-primary" aria-hidden="true" />
                <span>Index</span>
                <kbd className="font-mono text-[10px] text-faint">⌘K</kbd>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Unboxed Typographic Proof Ledger (border-t hairline only, zero card box wall) */}
      <div className="relative z-10 mx-auto mt-[clamp(0.65rem,1.4vh,1.25rem)] w-full max-w-[var(--container-max)] border-t border-white/[0.1] pt-3 lg:pr-36">
        <div
          className={`hero-stat-pop grid grid-cols-2 gap-x-8 gap-y-2.5 lg:grid-cols-4 ${
            revealed ? "is-in" : ""
          }`}
        >
          {heroStats.map((s, i) => {
            const isSelected = activeStat === i;
            return (
              <a
                key={s.label}
                href={`#${s.target}`}
                onClick={(e) => {
                  setActiveStat(i);
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  soundEngine.playMechanicalSwitch();
                  inertialScrollToId(s.target);
                }}
                onMouseEnter={() => setActiveStat(i)}
                onMouseLeave={() => setActiveStat(null)}
                onFocus={() => setActiveStat(i)}
                onBlur={() => setActiveStat(null)}
                data-cursor="EXPLORE"
                data-sound-own="true"
                aria-label={`${s.prefix ?? ""}${s.value}${s.suffix ?? ""} ${s.label}, jump to ${s.chapterLabel}`}
                style={
                  {
                    "--i": i,
                    "--stagger-base": "220ms",
                    "--stagger-step": "55ms",
                  } as CSSProperties
                }
                className="stagger-child stat-cell group relative block cursor-pointer py-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-3 left-0 h-[1.5px] w-full origin-left bg-gradient-to-r from-primary/90 via-primary/50 to-transparent transition-[opacity,transform] duration-200 ${
                    isSelected
                      ? "scale-x-100 opacity-100"
                      : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                  }`}
                />
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-serif text-[clamp(1.6rem,2.45vw,2.4rem)] font-semibold leading-none tracking-[-0.025em] tabular-nums text-primary transition-transform duration-150 ease-out group-hover:-translate-y-0.5">
                    <CountUp
                      value={s.value}
                      prefix={s.prefix}
                      suffix={s.suffix}
                      active={revealed}
                      delay={i * 60}
                    />
                  </p>
                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center gap-0.5 font-mono text-[9px] tabular-nums uppercase tracking-[0.16em] text-primary transition-[opacity,transform] duration-150 ${
                      isSelected
                        ? "translate-x-0 opacity-95"
                        : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-90"
                    }`}
                  >
                    <span>{s.chapterLabel.split(" · ")[0]}</span>
                    <ArrowUpRight className="size-2.5" />
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] font-medium leading-tight text-foreground transition-colors duration-150 group-hover:text-primary/95">
                  {s.label}
                </p>
                <p className="mt-0.5 text-[10.5px] leading-tight text-muted-foreground">{s.detail}</p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
});
