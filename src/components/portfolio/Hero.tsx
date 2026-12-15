import { memo, useState, type CSSProperties } from "react";
import { ArrowDown, ArrowRight, Command } from "lucide-react";
import { heroStats, identitySpotlights, profile } from "@/data/portfolio";
import { inertialScrollToId } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";
import { CountUp, Scramble } from "./shared";

export const Hero = memo(function Hero({ revealed = true }: { revealed?: boolean }) {
  const [first, ...rest] = profile.name.split(" ");
  const words = [first ?? "", rest[0] ?? "", rest.slice(1).join(" ")];
  const heroEyebrow = profile.city;
  const [activeStat, setActiveStat] = useState<number | null>(null);
  const [activeIdentity, setActiveIdentity] = useState<string | null>(null);

  return (
    <section
      id="home"
      aria-labelledby="home-h"
      className={`hero-stage relative flex min-h-[min(100svh,880px)] scroll-mt-0 flex-col justify-center overflow-hidden px-[var(--gutter-x)] pb-[clamp(3rem,6vh,5.25rem)] pt-[clamp(6.25rem,10.5vh,8.25rem)] ${
        revealed ? "hero-revealed" : ""
      }`}
    >
      <div className="hero-spotlight pointer-events-none absolute inset-0 z-0" aria-hidden="true" />
      <div className="hero-horizon-glow pointer-events-none absolute inset-x-0 top-[44%] z-0 h-px" aria-hidden="true" />

      <div className="relative z-10 mx-auto w-full max-w-[var(--container-max)]">
        <div className="max-w-[min(100%,54rem)]">
          <div className="hero-line-mask mb-5">
            <p
              className="hero-line-inner inline-flex items-center gap-3 font-mono text-[clamp(0.65rem,0.9vw,0.75rem)] uppercase tracking-[0.26em] text-muted-foreground"
              style={{ transitionDelay: "20ms" }}
            >
              <Scramble text="01" active={revealed} className="font-semibold tabular-nums text-primary" />
              <span className="h-px w-8 bg-primary/55" aria-hidden="true" />
              <span>{heroEyebrow}</span>
            </p>
          </div>

          <h1
            id="home-h"
            tabIndex={-1}
            aria-label={profile.name}
            className="hero-display-title font-serif text-[clamp(3.1rem,8vw,7.1rem)] font-semibold leading-[0.94] tracking-[-0.02em] text-foreground [text-wrap:balance]"
          >
            <span className="sr-only">{profile.name}</span>
            {words.map((word, wi) => (
              <span key={wi} aria-hidden="true" className="hero-line-mask block pb-[0.06em]">
                <span
                  aria-hidden="true"
                  className={`hero-line-inner block ${wi === 1 ? "italic text-stroke" : ""}`}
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

          <div className="hero-line-mask mt-[clamp(1.25rem,2.4vw,1.85rem)]">
            <div
              className="hero-line-inner gold-hairline h-px w-full max-w-md"
              style={{ transitionDelay: "120ms" }}
              aria-hidden="true"
            />
          </div>

          <div className="hero-line-mask mt-[clamp(1.1rem,2vw,1.5rem)]">
            <p
              className="hero-line-inner max-w-2xl font-sans text-[clamp(1.06rem,1.65vw,1.38rem)] font-medium leading-snug text-foreground [text-wrap:balance]"
              style={{ transitionDelay: "145ms" }}
            >
              {profile.statement}
            </p>
          </div>

          <div className="hero-line-mask mt-3">
            <p
              className="hero-line-inner max-w-2xl text-[clamp(0.92rem,1.1vw,1.05rem)] font-light leading-relaxed text-muted-foreground"
              style={{ transitionDelay: "165ms" }}
            >
              {profile.description}
            </p>
          </div>

          <div className="hero-line-mask mt-5">
            <ul
              className="hero-line-inner flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[clamp(0.65rem,0.85vw,0.72rem)] uppercase tracking-[0.18em] text-muted-foreground"
              style={{ transitionDelay: "180ms" }}
              aria-label="Areas of focus"
            >
              {profile.identities.map((t, idx) => {
                const isSelected = activeIdentity === t;
                return (
                  <li
                    key={t}
                    className="stagger-child inline-flex items-center gap-3"
                    style={{ "--i": idx, "--stagger-base": "180ms", "--stagger-step": "35ms" } as CSSProperties}
                  >
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-white/25">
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
                      className={`inline-flex min-h-9 cursor-pointer items-center border-b pb-0.5 whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
                        isSelected
                          ? "border-primary text-primary"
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
              className="prologue-sheet mt-3 flex flex-col justify-between gap-2.5 border-y border-[#E2C07D]/30 bg-[#0A0A0F]/72 px-4 py-3 backdrop-blur-md sm:flex-row sm:items-center"
            >
              <p className="text-xs font-light leading-relaxed text-[#E4E4E7] sm:text-[13px]">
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

          <div className="hero-line-mask mt-[clamp(1.6rem,2.8vw,2.2rem)]">
            <div
              className="hero-line-inner flex flex-wrap items-center gap-3.5 sm:gap-4"
              style={{ transitionDelay: "195ms" }}
            >
              <a
                href="#about"
                data-cursor="EXPLORE"
                className="btn-gold-primary ripple magnetic group relative inline-flex min-h-12 items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full px-[clamp(1.45rem,2.4vw,1.9rem)] text-sm font-semibold"
              >
                <span className="btn-shine" aria-hidden="true" />
                Explore My Work
                <ArrowDown
                  className="size-4 transition-transform duration-150 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
              <a
                href="#achievements"
                data-cursor="VIEW"
                className="btn-gold-glass ripple magnetic inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full px-[clamp(1.45rem,2.4vw,1.9rem)] text-sm font-medium"
              >
                View Achievements
              </a>
              <button
                type="button"
                aria-label="Open universal command index"
                onClick={() => window.dispatchEvent(new CustomEvent("sts:open-command-palette"))}
                data-cursor="OPEN"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap px-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80"
              >
                <Command className="size-3.5 text-primary" aria-hidden="true" />
                <span>Index</span>
                <kbd className="font-mono text-[10px] text-faint">⌘K</kbd>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-[clamp(2.25rem,4.5vh,3.75rem)]">
          <div
            data-tilt-max="3.5"
            style={{ transitionDelay: "200ms" }}
            className={`hero-stat-pop glass-card bento-spotlight luxury-frame tilt-specular relative grid grid-cols-1 overflow-hidden rounded-2xl min-[420px]:grid-cols-2 lg:grid-cols-4 ${
              revealed ? "is-in" : ""
            }`}
          >
            <span className="flash-sweep" aria-hidden="true" />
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
                  style={{ "--i": i, "--stagger-base": "220ms", "--stagger-step": "55ms" } as CSSProperties}
                  className={`stagger-child stat-cell tactile-surface ripple group relative block cursor-pointer p-[clamp(1.1rem,1.9vw,1.85rem)] transition-[transform,background-color] duration-150 hover:bg-[#E2C07D]/[0.05] active:scale-[0.985] ${
                    isSelected ? "bg-[#E2C07D]/[0.07]" : ""
                  } ${i > 0 ? "border-t min-[420px]:border-t-0" : ""} ${
                    i % 2 === 1 ? "min-[420px]:border-l" : ""
                  } ${i >= 2 ? "min-[420px]:border-t lg:border-t-0" : ""} ${
                    i === 2 ? "lg:border-l" : ""
                  } border-border`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-primary to-transparent transition-opacity duration-150 ${
                      isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-serif text-[clamp(2.15rem,3.6vw,3.25rem)] font-semibold leading-none tracking-[-0.02em] tabular-nums text-primary transition-transform duration-150 ease-out group-hover:-translate-y-0.5">
                      <CountUp value={s.value} prefix={s.prefix} suffix={s.suffix} active={revealed} delay={i * 60} />
                    </p>
                    <span
                      aria-hidden="true"
                      className={`mt-1 inline-flex items-center gap-1 font-mono text-[9px] tabular-nums uppercase tracking-[0.16em] text-primary transition-[opacity,transform] duration-150 ${
                        isSelected
                          ? "translate-x-0 opacity-95"
                          : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-90"
                      }`}
                    >
                      <span>{s.chapterLabel.split(" · ")[0]}</span>
                      <ArrowRight className="size-2.5" />
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-medium text-foreground transition-colors duration-150 group-hover:text-primary/95">
                    {s.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.detail}</p>
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtle Bottom Scroll-to-Explore Architectural Hairline Cue */}
      <a
        href="#about"
        aria-label="Scroll to About section"
        data-cursor="EXPLORE"
        className="hero-scroll-cue magnetic ripple absolute bottom-5 right-[var(--gutter-x)] z-10 hidden items-center gap-3 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.26em] text-faint transition-colors duration-150 hover:text-primary md:inline-flex"
      >
        <span>Scroll</span>
        <span className="hero-scroll-track" aria-hidden="true">
          <span className="hero-scroll-bead" />
        </span>
      </a>
    </section>
  );
});
