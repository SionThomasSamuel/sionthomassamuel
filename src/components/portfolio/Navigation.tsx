import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Command, Menu, X } from "lucide-react";
import { BrandMark } from "@/components/branding/BrandMark";
import { Button } from "@/components/ui/button";
import { branding } from "@/data/branding";
import { navigation, profile, socialLinks } from "@/data/portfolio";
import {
  getActiveChapter,
  setActiveChapterImmediate,
  subscribeActiveChapter,
} from "@/lib/chapterTracker";
import { inertialScrollToId } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";
import { sceneState, subscribeSceneState, toggleXrayMode } from "@/types/sceneState";
import { CommandPalette } from "./CommandPalette";

const WAYPOINT_SHORT_LABELS: Record<(typeof navigation)[number]["id"], string> = {
  home: "HOME",
  about: "WORK",
  achievements: "WINS",
  olympiads: "MEDALS",
  chess: "CHESS",
  leadership: "LEAD",
  beyond: "BEYOND",
  projects: "NEXT",
};

/**
 * Quiet editorial Chapter Waypoint Rail pinned to the right edge on desktop.
 * Uses direct DOM `data-active` + `aria-current` updates driven by the shared zero-layout-thrashing
 * chapter tracker so scrolling through all 8 chapters incurs zero React re-renders.
 */
const ChapterWaypointRail = memo(function ChapterWaypointRail() {
  const railRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const activeIdRef = useRef<string>(navigation[0]?.id ?? "home");

  const applyActiveDom = useCallback((nextId: string) => {
    activeIdRef.current = nextId;
    if (railRef.current) {
      railRef.current.dataset["onHome"] = nextId === "home" ? "true" : "false";
    }
    navigation.forEach((item, idx) => {
      const anchor = itemRefs.current[idx];
      if (!anchor) return;
      const isActive = item.id === nextId;
      anchor.dataset["active"] = isActive ? "true" : "false";
      if (isActive) {
        anchor.setAttribute("aria-current", "location");
      } else {
        anchor.removeAttribute("aria-current");
      }
    });
  }, []);

  useEffect(() => {
    applyActiveDom(getActiveChapter());
    return subscribeActiveChapter((nextId) => {
      if (nextId !== activeIdRef.current) {
        applyActiveDom(nextId);
      }
    });
  }, [applyActiveDom]);

  return (
    <aside
      ref={railRef}
      data-on-home="true"
      aria-label="Chapter scroll waypoint rail"
      className="chapter-rail pointer-events-none fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex 2xl:right-6"
    >
      {navigation.map((n, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        const shortLabel = WAYPOINT_SHORT_LABELS[n.id];
        const initialActive = idx === 0;
        return (
          <a
            key={n.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            href={`#${n.id}`}
            data-active={initialActive ? "true" : "false"}
            aria-current={initialActive ? "location" : undefined}
            aria-label={`Jump to chapter ${num}: ${n.label}`}
            data-cursor="VIEW"
            data-sound-own="true"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              soundEngine.playMechanicalSwitch();
              applyActiveDom(n.id);
              setActiveChapterImmediate(n.id);
              const target = document.getElementById(n.id);
              if (target) {
                const prefersReduced =
                  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
                target.scrollIntoView({
                  behavior: prefersReduced ? "auto" : "smooth",
                  block: "start",
                });
              } else {
                inertialScrollToId(n.id);
              }
            }}
            style={{ "--i": idx } as CSSProperties}
            className="chapter-waypoint pointer-events-auto group relative flex h-7 items-center justify-end rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
          >
            {/* Hover/Focus Preview Pill (delayed slightly on hover to avoid flicker) */}
            <span
              aria-hidden="true"
              className="chapter-waypoint-preview waypoint-glass pointer-events-none mr-2.5 translate-x-1.5 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--champagne-soft)] opacity-0 transition-[opacity,transform,border-color,color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0 group-hover:opacity-100 group-hover:delay-75 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 2xl:group-data-[active=true]:pointer-events-none 2xl:group-data-[active=true]:mr-0 2xl:group-data-[active=true]:max-w-0 2xl:group-data-[active=true]:overflow-hidden 2xl:group-data-[active=true]:border-0 2xl:group-data-[active=true]:px-0 2xl:group-data-[active=true]:opacity-0"
            >
              {num} · {shortLabel}
            </span>

            {/* Minimalist Hairline Tick (elongates crisply when active; collapses into pill at 2xl+) */}
            <span
              aria-hidden="true"
              className="chapter-waypoint-tick block h-[1.5px] w-3 rounded-full bg-white/25 transition-[width,opacity,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:w-5 group-hover:bg-[var(--champagne)]/75 group-focus-visible:w-5 group-focus-visible:bg-[var(--champagne)] group-data-[active=true]:h-[2px] group-data-[active=true]:w-6 group-data-[active=true]:bg-[var(--champagne)] 2xl:group-data-[active=true]:w-0 2xl:group-data-[active=true]:opacity-0"
            />

            {/* Active Morphing Obsidian Pill (persistent on wide 2xl+ screens, zero outer glow) */}
            <span className="chapter-waypoint-pill waypoint-glass hidden max-w-0 origin-right scale-x-75 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full border border-transparent bg-[var(--surface)]/92 px-0 py-0 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--champagne-soft)] opacity-0 transition-[max-width,transform,opacity,border-color,padding,color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] 2xl:inline-flex 2xl:group-data-[active=true]:max-w-[156px] 2xl:group-data-[active=true]:scale-x-100 2xl:group-data-[active=true]:border-[var(--champagne)]/40 2xl:group-data-[active=true]:px-3 2xl:group-data-[active=true]:py-1 2xl:group-data-[active=true]:opacity-100">
              <span
                aria-hidden="true"
                className="chapter-waypoint-dot size-1.5 shrink-0 rounded-full bg-[var(--champagne)]"
              />
              <span className="tabular-nums">
                {num} · {shortLabel}
              </span>
            </span>
          </a>
        );
      })}
    </aside>
  );
});

function useActiveSection() {
  const [active, setActive] = useState<string>(() => getActiveChapter());

  useEffect(() => {
    return subscribeActiveChapter((nextId) => {
      setActive((prev) => (prev === nextId ? prev : nextId));
    });
  }, []);

  return active;
}

function useXrayMode() {
  const [xray, setXray] = useState<boolean>(() => sceneState.xrayMode);

  useEffect(() => {
    setXray(sceneState.xrayMode);
    return subscribeSceneState((snapshot, changedKey) => {
      if (changedKey === "xrayMode") {
        setXray(snapshot.xrayMode);
      }
    });
  }, []);

  return xray;
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function ChessComIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
      <path d="M12 2.5a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5Zm-3.1 7.6a1.1 1.1 0 0 0-.9 1.72l.88 1.28-.92 4.15h8.08l-.92-4.15.88-1.28a1.1 1.1 0 0 0-.9-1.72H8.9ZM6.5 18.6a1 1 0 0 0-1 1v1.2a.7.7 0 0 0 .7.7h11.6a.7.7 0 0 0 .7-.7v-1.2a1 1 0 0 0-1-1h-11Z" />
    </svg>
  );
}

function LichessIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18.2 5.4A8.5 8.5 0 1 0 19.6 16" />
      <path d="M14.8 4.4c.5 1.8.2 3.7-1.1 5.1l-3.6 3.2c-.9.8-1.2 2-.8 3.2l.6 1.6h6.4" />
      <path d="M10.4 9.2 13.6 7" />
    </svg>
  );
}

function WorldChessIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8.5" />
      <ellipse cx="12" cy="12" rx="3.8" ry="8.5" />
      <path d="M4.2 9.2h15.6" />
      <path d="M4.2 14.8h15.6" />
    </svg>
  );
}

const COMPACT_NAV_SOCIALS = ["GitHub", "Chess.com", "Lichess", "World Chess"] as const;

function NavSocialIcon({ label }: { label: (typeof COMPACT_NAV_SOCIALS)[number] }) {
  if (label === "GitHub") return <GitHubIcon />;
  if (label === "Chess.com") return <ChessComIcon />;
  if (label === "World Chess") return <WorldChessIcon />;
  return <LichessIcon />;
}

function MobileNavList({ active, onNavigate }: { active: string; onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {navigation.map((n, i) => {
        const isActive = active === n.id;
        return (
          <li key={n.id}>
            <a
              href={`#${n.id}`}
              onClick={onNavigate}
              aria-current={isActive ? "location" : undefined}
              className={`ripple group relative flex min-h-11 items-center gap-4 rounded-xl px-3.5 text-sm transition-[color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] ${
                isActive
                  ? "bg-[var(--champagne)]/12 text-foreground ring-1 ring-[var(--champagne)]/35"
                  : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
              }`}
            >
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive ? "text-[var(--champagne)]" : "text-[var(--faint)]"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-medium transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1">
                {n.label}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function MobileSocials() {
  if (socialLinks.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {socialLinks.map((s) => (
        <li key={s.label}>
          <a
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="OPEN"
            className="btn-champagne inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)]/90 px-3.5 py-2 font-mono text-[11px] text-muted-foreground transition-colors duration-150 hover:border-[var(--champagne)]/45 hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)]"
          >
            <span>{s.label}</span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

export const Navigation = memo(function Navigation() {
  const active = useActiveSection();
  const xrayMode = useXrayMode();
  const [open, setOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const compactSocials = COMPACT_NAV_SOCIALS.map((label) => {
    const match = socialLinks.find((s) => s.label === label);
    return match ? { label, href: match.href } : null;
  }).filter((item): item is { label: (typeof COMPACT_NAV_SOCIALS)[number]; href: string } => item !== null);

  useEffect(() => {
    if (!open) return;
    const toggleEl = toggleRef.current;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab") return;
      const controls = document.getElementById("mobile-nav")?.querySelectorAll<HTMLElement>("button, a[href]");
      const first = controls?.[0];
      const last = controls?.[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      toggleEl?.focus();
    };
  }, [open]);

  const currentIndex = Math.max(
    0,
    navigation.findIndex((n) => n.id === active),
  );
  const current = navigation[currentIndex];

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-40 px-2.5 sm:top-4 sm:px-6">
        <div className="nav-pill-enter nav-glass-pill pointer-events-auto mx-auto flex h-12 w-full max-w-5xl items-center justify-between gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/92 px-2 shadow-[0_20px_48px_-22px_rgba(0,0,0,0.88)] sm:h-13 sm:gap-4 sm:px-4">
          {/* Left Zone: Monogram (rendered strictly once in the navbar) */}
          <a
            href="#home"
            data-cursor="EXPLORE"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              inertialScrollToId("home");
            }}
            className="magnetic ripple group flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] sm:size-9"
            aria-label={`${profile.name}, back to top`}
          >
            <BrandMark
              decorative
              className="w-7 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-active:scale-95"
            />
          </a>

          {/* Center Zone: Clean Chapter Links (01-08) */}
          <nav aria-label="Chapters" className="hidden items-center gap-0.5 md:flex">
            {navigation.map((n, idx) => {
              const isActive = active === n.id;
              const num = String(idx + 1).padStart(2, "0");
              return (
                <a
                  key={n.id}
                  href={`#${n.id}`}
                  aria-current={isActive ? "location" : undefined}
                  aria-label={`${num} ${n.label}`}
                  title={`${num} · ${n.label} (Key ${idx + 1})`}
                  data-cursor="VIEW"
                  data-sound-own="true"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    soundEngine.playMechanicalSwitch();
                    inertialScrollToId(n.id);
                  }}
                  className={`magnetic ripple group relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-mono text-[11px] tabular-nums tracking-[0.14em] transition-[color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] lg:px-3 ${
                    isActive
                      ? "nav-chapter-active bg-[var(--champagne)]/12 text-[var(--champagne-soft)] ring-1 ring-[var(--champagne)]/38"
                      : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
                  }`}
                >
                  <span
                    className={
                      isActive
                        ? "font-medium text-[var(--champagne)]"
                        : "text-[var(--faint)] group-hover:text-[var(--champagne-soft)]"
                    }
                  >
                    {num}
                  </span>
                  {isActive && (
                    <span className="hidden font-sans text-[11.5px] font-medium tracking-normal text-foreground lg:inline">
                      {n.label}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 -translate-y-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1 font-sans text-[11px] font-medium tracking-normal text-foreground opacity-0 shadow-[0_12px_28px_-10px_rgba(0,0,0,0.9)] transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 group-hover:opacity-100 group-hover:delay-75 ${
                      isActive ? "lg:hidden" : ""
                    }`}
                  >
                    {n.label}
                    <span className="ml-1.5 font-mono text-[11px] text-[var(--champagne)]">
                      [{idx + 1}]
                    </span>
                  </span>
                </a>
              );
            })}
          </nav>

          {/* Right Zone: Optional X-Ray Badge + Command Index + Compact Socials + Mobile Menu */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {xrayMode && (
              <button
                type="button"
                onClick={() => {
                  toggleXrayMode();
                  soundEngine.playMechanicalSwitch();
                }}
                aria-label="Disable X-Ray telemetry mode"
                title="X-Ray Telemetry active (click or press X to toggle)"
                data-cursor="X-RAY"
                data-sound-own="true"
                className="xray-chip inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--xray-edge)]/55 bg-[#06131C]/90 px-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--xray-cyan)] transition-colors duration-150 hover:border-[var(--xray-cyan)] hover:bg-[#081C28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--xray-edge)]"
              >
                <span className="size-1.5 shrink-0 rounded-full bg-[var(--xray-cyan)]" aria-hidden="true" />
                <span className="hidden sm:inline">X-RAY</span>
                <span className="sm:hidden">X</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playDrawerChime();
                setPaletteOpen(true);
              }}
              aria-label="Open command palette"
              title="Command Index (⌘K / Ctrl+K)"
              data-cursor="OPEN"
              data-sound-own="true"
              className="btn-champagne magnetic ripple hidden h-8.5 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)]/90 px-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground transition-colors duration-150 hover:border-[var(--champagne)]/50 hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] sm:inline-flex"
            >
              <Command className="size-3.5 text-[var(--champagne)]" aria-hidden="true" />
              <span>K</span>
            </button>

            {compactSocials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="OPEN"
                aria-label={`${s.label} profile`}
                title={s.label}
                className="btn-champagne magnetic ripple group grid min-h-10 min-w-9 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)]/90 text-muted-foreground transition-colors duration-150 hover:border-[var(--champagne)]/50 hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] sm:min-h-0 sm:min-w-0 sm:size-8.5"
              >
                <span className="transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-active:scale-95">
                  <NavSocialIcon label={s.label} />
                </span>
              </a>
            ))}

            <div className="ml-0.5 flex items-center gap-2 md:hidden">
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--champagne)] sm:inline">
                {String(currentIndex + 1).padStart(2, "0")} · {current?.label}
              </span>
              <Button
                ref={toggleRef}
                variant="outline"
                size="icon"
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                aria-expanded={open}
                aria-controls="mobile-nav"
                className="btn-champagne grid size-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)]/90 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)] sm:size-11"
              >
                <Menu className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Quiet Editorial Chapter Waypoint Rail (Desktop Right Edge, Zero-Rerender) */}
      <ChapterWaypointRail />

      <div
        className={`fixed inset-0 z-50 md:hidden ${open ? "" : "pointer-events-none"}`}
        aria-hidden={!open}
        inert={!open}
      >
        <div
          className={`absolute inset-0 bg-background/80 backdrop-blur-md transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            open ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setOpen(false)}
        />
        <div
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className={`mobile-nav-glass absolute inset-y-0 right-0 flex w-[min(340px,90vw)] flex-col justify-between overflow-y-auto border-l border-[var(--border)] bg-[var(--surface)]/95 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-6 ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="space-y-6 sm:space-y-8">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--champagne)]">
                  Chapters · 01–08
                </span>
                {xrayMode && (
                  <span className="rounded-full border border-[var(--xray-edge)]/50 bg-[#06131C]/90 px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--xray-cyan)]">
                    X-RAY
                  </span>
                )}
              </div>
              <Button
                ref={closeRef}
                variant="outline"
                size="icon"
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                tabIndex={open ? 0 : -1}
                className="btn-champagne grid size-11 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)]"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>
            <nav aria-label="Mobile chapters" inert={!open}>
              <MobileNavList active={active} onNavigate={() => setOpen(false)} />
            </nav>
          </div>
          <div className="mt-6 space-y-4 border-t border-[var(--border)] pt-5" inert={!open}>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                soundEngine.playDrawerChime();
                setPaletteOpen(true);
              }}
              data-sound-own="true"
              className="btn-gold-glass flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl px-3.5 font-mono text-[11px] uppercase tracking-[0.16em] text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)]"
            >
              <span className="inline-flex items-center gap-2">
                <Command className="size-3.5 text-[var(--champagne)]" aria-hidden="true" />
                Command Index
              </span>
              <span className="text-[var(--champagne)]">⌘K</span>
            </button>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--champagne)]">
              {branding.tagline}
            </p>
            <MobileSocials />
          </div>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  );
});
