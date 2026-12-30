import { memo, useEffect, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { heroStats, identitySpotlights, profile } from "@/data/portfolio";
import { inertialScrollToId } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";
import { sceneState, subscribeSceneState } from "@/types/sceneState";
import { CountUp, Scramble } from "./shared";

export const Hero = memo(function Hero({ revealed = true }: { revealed?: boolean }) {
  const [first, ...rest] = profile.name.split(" ");
  const words = [first ?? "", rest[0] ?? "", rest.slice(1).join(" ")];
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
      className={`hero-stage relative flex min-h-[100svh] scroll-mt-0 flex-col justify-between overflow-hidden px-[var(--gutter-x)] pb-[calc(5.25rem+env(safe-area-inset-bottom))] pt-[clamp(4.25rem,6.5vh,5.5rem)] sm:pb-[clamp(1rem,2.1vh,1.75rem)] ${
        revealed ? "hero-revealed" : ""
      }`}
    >
      {/* Whisper-soft left-side reading scrim leaving the right ~45% 3D louvers + traced STS relief clear */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-[min(64vw,820px)] transition-opacity duration-300"
        style={{
          background: xrayActive
            ? "radial-gradient(ellipse 84% 72% at 18% 46%, rgba(3, 6, 12, 0.88) 0%, rgba(3, 6, 12, 0.54) 52%, rgba(3, 6, 12, 0) 100%)"
            : "radial-gradient(ellipse 82% 70% at 18% 46%, rgba(5, 5, 7, 0.82) 0%, rgba(5, 5, 7, 0.36) 54%, rgba(5, 5, 7, 0) 100%)",
        }}
      />

      {/* Main Left-Dominant Open Typography Stage (Right ~45% pure 3D breathing room) */}
      <div className="relative z-10 mx-auto flex w-full max-w-[var(--container-max)] flex-1 flex-col justify-center">
        <div className="max-w-3xl">
          <h1
            id="home-h"
            tabIndex={-1}
            aria-label={profile.name}
            className="hero-display-title group/title font-serif text-[clamp(2.85rem,5.9vw,6rem)] font-semibold leading-[0.9] tracking-[-0.025em] text-foreground [text-wrap:balance]"
          >
            <span aria-hidden="true" className="sr-only">
              {profile.name}
            </span>
            {words.map((word, wi) => (
              <span key={wi} aria-hidden="true" className="hero-line-mask block pb-[0.03em]">
                <span
                  aria-hidden="true"
                  className={`hero-line-inner block transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    wi === 1 ? "italic text-stroke" : ""
                  }`}
                  style={{ transitionDelay: `${30 + wi * 40}ms` }}
                >
                  {wi === 2 ? (
                    <span
                      aria-hidden="true"
                      className="letter hero-letter-interactive text-[var(--champagne-soft)]"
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

          {/* Folio Rule + Chapter Index & City (placed cleanly beneath h1, zero kicker above headline) */}
          <div className="hero-line-mask mt-[clamp(0.75rem,1.45vh,1.2rem)]">
            <div
              className="hero-line-inner flex flex-wrap items-center gap-3.5"
              style={{ transitionDelay: "120ms" }}
            >
              <span
                className="gold-hairline h-px w-20 shrink-0 sm:w-32"
                aria-hidden="true"
              />
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                <Scramble
                  text="01"
                  active={revealed}
                  className="font-medium tabular-nums text-[var(--champagne)]"
                />
                <span aria-hidden="true" className="text-[var(--faint)]">
                  ·
                </span>
                <span>{profile.city}</span>
              </span>
            </div>
          </div>

          <div className="hero-line-mask mt-[clamp(0.7rem,1.35vh,1.05rem)]">
            <p
              className="hero-line-inner max-w-xl font-sans text-[clamp(1rem,1.3vw,1.2rem)] font-medium leading-[1.35] text-foreground [text-wrap:balance]"
              style={{ transitionDelay: "145ms" }}
            >
              {profile.statement}
            </p>
          </div>

          <div className="hero-line-mask mt-2">
            <p
              className="hero-line-inner max-w-[60ch] text-[clamp(0.875rem,0.96vw,0.96rem)] font-normal leading-relaxed text-muted-foreground [text-wrap:pretty]"
              style={{ transitionDelay: "165ms" }}
            >
              {profile.description}
            </p>
          </div>

          {/* Interactive Focus Strip — crisp underline tabs with AA readability */}
          <div className="hero-line-mask mt-3">
            <ul
              className="hero-line-inner flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground lg:flex-nowrap lg:gap-x-2"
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
                      className={`inline-flex min-h-8 cursor-pointer items-center border-b pb-0.5 whitespace-nowrap transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] ${
                        isSelected
                          ? xrayActive
                            ? "border-[var(--xray-cyan)] text-[var(--xray-cyan)]"
                            : "border-[var(--champagne)] text-[var(--champagne-soft)]"
                          : "border-transparent text-muted-foreground hover:border-[var(--champagne)]/45 hover:text-foreground"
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
              className="prologue-sheet mt-3 flex flex-col justify-between gap-2.5 border-y border-[var(--border)] py-3 sm:flex-row sm:items-center"
            >
              <p className="max-w-[60ch] text-sm font-normal leading-relaxed text-foreground/90">
                <span className="mr-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--champagne)]">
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
                className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--champagne)] transition-colors duration-150 hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)]"
              >
                <span>{identitySpotlights[activeIdentity].chapterLabel}</span>
                <ArrowRight
                  className="size-3.5 transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            </div>
          )}

          {/* Purposeful CTAs: Solid Champagne Primary + Hairline Ghost + Whisper ⌘K Index */}
          <div className="hero-line-mask mt-[clamp(0.95rem,1.8vh,1.5rem)]">
            <div
              className="hero-line-inner flex flex-wrap items-center gap-3.5"
              style={{ transitionDelay: "195ms" }}
            >
              <a
                href="#about"
                data-cursor="EXPLORE"
                className="btn-gold-primary ripple magnetic group relative inline-flex min-h-11 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-[clamp(1.3rem,1.9vw,1.7rem)] text-sm font-semibold text-[var(--primary-foreground)] transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne-soft)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] sm:min-h-10"
              >
                <span>Explore My Work</span>
                <ArrowDown
                  className="size-3.5 transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
              <a
                href="#achievements"
                data-cursor="VIEW"
                className="ripple magnetic inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border border-white/[0.2] bg-transparent px-[clamp(1.3rem,1.9vw,1.7rem)] text-sm font-medium text-foreground transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[var(--champagne-soft)]/70 hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] sm:min-h-10"
              >
                View Achievements
              </a>
              <button
                type="button"
                aria-label="Open universal command index"
                onClick={() => window.dispatchEvent(new CustomEvent("sts:open-command-palette"))}
                data-cursor="OPEN"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground transition-colors duration-150 hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] sm:min-h-10"
              >
                <span>Index</span>
                <kbd className="font-mono text-[11px] tracking-[0.06em] text-[var(--faint)]">⌘K</kbd>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Unboxed Typographic Proof Ledger (border-t hairline only, zero card box wall) */}
      <div className="relative z-10 mx-auto mt-[clamp(0.75rem,1.5vh,1.35rem)] w-full max-w-[var(--container-max)] border-t border-[var(--border)] pt-3.5 lg:pr-36">
        <div
          className={`hero-stat-pop grid grid-cols-2 gap-x-8 gap-y-3 lg:grid-cols-4 ${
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
                className="stagger-child stat-cell group relative block cursor-pointer py-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-3.5 left-0 h-[1.5px] w-full origin-left bg-gradient-to-r from-[var(--champagne)]/90 via-[var(--champagne)]/45 to-transparent transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isSelected
                      ? "scale-x-100 opacity-100"
                      : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                  }`}
                />
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-serif text-[clamp(1.65rem,2.5vw,2.45rem)] font-semibold leading-none tracking-[-0.025em] tabular-nums text-[var(--champagne)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5">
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
                    className={`inline-flex items-center gap-0.5 font-mono text-[11px] tabular-nums uppercase tracking-[0.14em] text-[var(--champagne-soft)] transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isSelected
                        ? "translate-x-0 opacity-95"
                        : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-90"
                    }`}
                  >
                    <span>{s.chapterLabel.split(" · ")[0]}</span>
                    <ArrowUpRight className="size-3" />
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium leading-tight text-foreground transition-colors duration-150 group-hover:text-[var(--champagne-soft)]">
                  {s.label}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{s.detail}</p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
});
