import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Compass,
  Cpu,
  Crown,
  Download,
  Layers,
  RotateCcw,
  ScanLine,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  chessResults,
  futureProjects,
  leadership,
  navigation,
  olympiadGrades,
  olympiadTimeline,
  profile,
  showcaseProjects,
  socialLinks,
} from "@/data/portfolio";
import { CHESS_PUZZLES } from "@/lib/chess";
import { setActiveChapterImmediate } from "@/lib/chapterTracker";
import { inertialScrollToId } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";
import { sceneState, subscribeSceneState, toggleXrayMode, updateSceneState } from "@/types/sceneState";

type ExtendedSoundEngine = typeof soundEngine & {
  playMicroClick?: (pan?: number) => void;
  playXrayToggle?: (enabled: boolean) => void;
};
const sfx = soundEngine as ExtendedSoundEngine;

/**
 * Horological Universal Command Index (⌘K / Ctrl+K):
 * Instant architectural search across Chapters 01–08, live interactive tools
 * (Stockfish Free Play, all 5 Tactical Chess Puzzles, Thriller Novel Prologue,
 * SFX toggle, Intro replay), flagship projects, olympiad medals, tournament results,
 * and verified external links.
 */
export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [sfxEnabled, setSfxEnabled] = useState(() => soundEngine.getState().sfxEnabled);
  const [xrayMode, setXrayMode] = useState(() => sceneState.xrayMode);

  useEffect(() => {
    setSfxEnabled(soundEngine.getState().sfxEnabled);
    return soundEngine.subscribe((state) => setSfxEnabled(state.sfxEnabled));
  }, []);

  useEffect(() => {
    setXrayMode(sceneState.xrayMode);
    return subscribeSceneState((snapshot, changedKey) => {
      if (changedKey === "xrayMode") {
        setXrayMode(snapshot.xrayMode);
      }
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        soundEngine.playMechanicalSwitch();
        onOpenChange(!open);
      }
    };
    const onOpenEvent = () => {
      soundEngine.playDrawerChime();
      onOpenChange(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("sts:open-command-palette", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("sts:open-command-palette", onOpenEvent);
    };
  }, [open, onOpenChange]);

  const closeAndRun = useCallback(
    (action: () => void) => {
      onOpenChange(false);
      window.requestAnimationFrame(action);
    },
    [onOpenChange],
  );

  const jumpToChapter = useCallback(
    (id: string) => {
      closeAndRun(() => {
        soundEngine.playMechanicalSwitch();
        setActiveChapterImmediate(id);
        inertialScrollToId(id);
      });
    },
    [closeAndRun],
  );

  const jumpToLeadershipFace = useCallback(
    (index: number) => {
      closeAndRun(() => {
        soundEngine.playMechanicalSwitch();
        setActiveChapterImmediate("leadership");
        updateSceneState({ activeLeadershipIndex: index });
        inertialScrollToId("leadership");
        window.setTimeout(
          () => window.dispatchEvent(new CustomEvent("sts:leadership-face", { detail: { index } })),
          180,
        );
      });
    },
    [closeAndRun],
  );

  const launchChessPuzzle = useCallback(
    (index: number) => {
      closeAndRun(() => {
        soundEngine.playMechanicalSwitch();
        setActiveChapterImmediate("chess");
        inertialScrollToId("chess");
        window.setTimeout(
          () => window.dispatchEvent(new CustomEvent("sts:chess-puzzle", { detail: { index } })),
          220,
        );
      });
    },
    [closeAndRun],
  );

  const openExternalLink = useCallback(
    (href: string) => {
      closeAndRun(() => {
        soundEngine.playConfirmPulse();
        const anchor = document.createElement("a");
        anchor.href = href;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      });
    },
    [closeAndRun],
  );

  const triggerDownload = useCallback(
    (href: string, filename: string) => {
      closeAndRun(() => {
        soundEngine.playConfirmPulse();
        const link = document.createElement("a");
        link.href = href;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
      });
    },
    [closeAndRun],
  );

  const liveShowcaseLinks = useMemo(
    () =>
      showcaseProjects.flatMap((p) =>
        p.links.map((l) => ({ title: `${p.title} · ${l.label}`, href: l.href })),
      ),
    [],
  );

  const olympiadEntries = useMemo(() => {
    const entries: { id: string; title: string; meta: string; search: string }[] = [];
    const lq = olympiadTimeline.find((item) => item.title === "LogiQuids");
    if (lq) {
      entries.push({
        id: "logiquids-2024",
        title: `${lq.title} ${lq.when} — 89th of 75,467`,
        meta: "Top 0.12%",
        search: `${lq.title} ${lq.when} ${lq.medal} Top 0.12% Logic Olympiad Grade 6`,
      });
    }
    for (const gradeGroup of olympiadGrades) {
      for (const award of gradeGroup.awards) {
        entries.push({
          id: `grade-${gradeGroup.grade}-${award.name}-${award.medal}`,
          title: `${award.name} · ${award.medal}`,
          meta: `Grade ${gradeGroup.grade}`,
          search: `Grade ${gradeGroup.grade} ${gradeGroup.headline} ${award.name} ${award.full} ${award.medal} olympiad`,
        });
      }
    }
    return entries;
  }, []);

  const totalIndexedItems =
    navigation.length +
    7 +
    leadership.length +
    CHESS_PUZZLES.length +
    showcaseProjects.length +
    futureProjects.length +
    olympiadEntries.length +
    chessResults.length +
    liveShowcaseLinks.length +
    socialLinks.length;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) soundEngine.playDrawerChime();
        else soundEngine.playDrawerClose();
        onOpenChange(next);
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className={`max-w-xl overflow-hidden bg-[#08080D]/96 p-0 backdrop-blur-2xl ${
          xrayMode
            ? "border-[#38BDF8]/45 shadow-[0_36px_100px_-16px_rgba(0,0,0,0.95),0_0_40px_-12px_rgba(56,189,248,0.28)]"
            : "border-[#E2C07D]/30 shadow-[0_36px_100px_-16px_rgba(0,0,0,0.95),0_0_40px_-14px_rgba(226,192,125,0.28)]"
        }`}
      >
        <DialogTitle className="sr-only">{profile.name} Universal Command Index</DialogTitle>
        <Command className="bg-transparent text-foreground [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.22em] [&_[cmdk-group-heading]]:text-primary/85 [&_[cmdk-input-wrapper]]:border-white/[0.08] [&_[cmdk-input-wrapper]]:px-4 [&_[cmdk-input]]:h-12 [&_[cmdk-input]]:font-sans [&_[cmdk-input]]:text-sm [&_[cmdk-input]]:text-foreground [&_[cmdk-input]]:placeholder:text-muted-foreground">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] bg-[#06060A]/92 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em]">
            <span className="inline-flex items-center gap-2 text-muted-foreground">
              <span
                className={`size-1.5 rounded-full ${
                  xrayMode
                    ? "bg-[#67E8F9] shadow-[0_0_8px_rgba(103,232,249,0.95)]"
                    : "bg-[#E2C07D] shadow-[0_0_8px_rgba(226,192,125,0.85)]"
                }`}
                aria-hidden="true"
              />
              <span>INDEX // ⌘K</span>
            </span>
            <button
              type="button"
              onClick={() => {
                const next = toggleXrayMode();
                if (sfx.playXrayToggle) sfx.playXrayToggle(next);
                else if (sfx.playMicroClick) sfx.playMicroClick(0);
                else soundEngine.playMechanicalSwitch();
              }}
              aria-pressed={xrayMode}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold tracking-[0.16em] transition-colors ${
                xrayMode
                  ? "border-[#38BDF8]/65 bg-[#06131C] text-[#67E8F9] shadow-[0_0_12px_-3px_rgba(56,189,248,0.65)]"
                  : "border-white/[0.12] bg-white/[0.03] text-muted-foreground hover:border-[#38BDF8]/45 hover:text-[#67E8F9]"
              }`}
            >
              <ScanLine className="size-2.5" aria-hidden="true" />
              <span>{xrayMode ? "X-RAY: ON" : "X-RAY"}</span>
            </button>
          </div>
          <CommandInput placeholder="Jump to chapter, leadership face, chess puzzle, medal, or X-Ray mode…" />
          <CommandList className="max-h-[400px] p-2">
            <CommandEmpty className="py-8 text-center font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              No matching chapter, puzzle, medal, or tournament.
            </CommandEmpty>

            <CommandGroup heading="Chapters · 01-08 · Keys 1–8">
              {navigation.map((chapter, idx) => {
                const num = String(idx + 1).padStart(2, "0");
                return (
                  <CommandItem
                    key={chapter.id}
                    value={`${num} ${chapter.label} ${chapter.id}`}
                    onSelect={() => jumpToChapter(chapter.id)}
                    className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                  >
                    <Compass className="mr-2.5 size-4 shrink-0 text-primary/80" aria-hidden="true" />
                    <span className="mr-2 font-mono text-[11px] tabular-nums text-primary">{num}</span>
                    <span className="truncate">{chapter.label}</span>
                    <CommandShortcut className="rounded border border-white/[0.1] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-primary/85">
                      {idx + 1}
                    </CommandShortcut>
                  </CommandItem>
                );
              })}
            </CommandGroup>

            <CommandSeparator className="my-1.5 bg-white/[0.07]" />

            <CommandGroup heading="Instruments & Experiences">
              <CommandItem
                value="Play Chess vs Stockfish Free Play Engine"
                onSelect={() =>
                  closeAndRun(() => {
                    soundEngine.playMechanicalSwitch();
                    setActiveChapterImmediate("chess");
                    inertialScrollToId("chess");
                    window.setTimeout(() => window.dispatchEvent(new CustomEvent("sts:chess-freeplay")), 220);
                  })
                }
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                <Cpu className="mr-2.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">Play Chess vs Stockfish Engine</span>
                <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.16em] text-primary">
                  05 · Chess
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Read Thriller Novel Prologue Before the Silence Classified Dossier"
                onSelect={() =>
                  closeAndRun(() => {
                    setActiveChapterImmediate("projects");
                    inertialScrollToId("projects");
                    window.setTimeout(() => window.dispatchEvent(new CustomEvent("sts:open-prologue")), 220);
                  })
                }
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                <BookOpen className="mr-2.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">Read Original Thriller Novel Prologue</span>
                <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.16em] text-primary">
                  08 · Reader
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Toggle X-Ray Wireframe Telemetry Mode Cyan Blueprint Shader"
                onSelect={() => {
                  const next = toggleXrayMode();
                  if (sfx.playXrayToggle) sfx.playXrayToggle(next);
                  else if (sfx.playMicroClick) sfx.playMicroClick(0);
                  else soundEngine.playMechanicalSwitch();
                }}
                className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground ${
                  xrayMode
                    ? "bg-[#38BDF8]/10 text-[#67E8F9] data-[selected=true]:bg-[#38BDF8]/18 data-[selected=true]:text-[#E0F2FE]"
                    : "data-[selected=true]:bg-[#38BDF8]/14 data-[selected=true]:text-foreground"
                }`}
              >
                <ScanLine
                  className={`mr-2.5 size-4 shrink-0 ${xrayMode ? "text-[#67E8F9]" : "text-[#38BDF8]/85"}`}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {xrayMode ? "Disable X-Ray Wireframe Telemetry Mode" : "Enable X-Ray Wireframe Telemetry Mode"}
                </span>
                <CommandShortcut
                  className={`font-mono text-[10px] uppercase tracking-[0.16em] ${
                    xrayMode ? "text-[#67E8F9]" : "text-faint"
                  }`}
                >
                  {xrayMode ? "ON · X" : "X"}
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Toggle Web Audio Sound Effects Mute SFX"
                onSelect={() => {
                  soundEngine.toggleSfx();
                }}
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                {sfxEnabled ? (
                  <Volume2 className="mr-2.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <VolumeX className="mr-2.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <span className="truncate">
                  {sfxEnabled ? "Mute Interface Sound Effects" : "Enable Interface Sound Effects"}
                </span>
                <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                  M
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Replay Six Second Preloader Intro Sequence"
                onSelect={() =>
                  closeAndRun(() => {
                    window.dispatchEvent(new CustomEvent("sts:replay-intro"));
                  })
                }
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                <RotateCcw className="mr-2.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">Replay Cinematic Intro Sequence</span>
                <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.16em] text-faint">
                  6s
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Download PFP Sized Favicon GitHub Substack Avatar 512 PNG Logo"
                onSelect={() => triggerDownload("/sion-favicon-pfp.png", "sion-favicon-pfp.png")}
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                <Download className="mr-2.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">Download PFP-Sized Favicon (GitHub / Substack)</span>
                <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.16em] text-primary">
                  512px
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Download Favicon Image Full Size 1024 PNG Logo"
                onSelect={() => triggerDownload("/sion-favicon-full.png", "sion-favicon-full.png")}
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                <Download className="mr-2.5 size-4 shrink-0 text-primary/80" aria-hidden="true" />
                <span className="truncate">Download Full-Size Favicon (1024×1024)</span>
                <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.16em] text-faint">
                  1024px
                </CommandShortcut>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator className="my-1.5 bg-white/[0.07]" />

            <CommandGroup heading="Leadership Dossier · Faces 01–04">
              {leadership.map((item, idx) => (
                <CommandItem
                  key={`leadership-face-${item.no}-${item.name}`}
                  value={`leadership cube face ${item.no} ${item.name} ${item.role} ${item.metric} ${item.metricLabel}`}
                  onSelect={() => jumpToLeadershipFace(idx)}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                >
                  <Compass className="mr-2.5 size-4 shrink-0 text-primary/85" aria-hidden="true" />
                  <span className="mr-2 font-mono text-[11px] tabular-nums text-primary">{item.no}</span>
                  <span className="truncate">{item.name}</span>
                  <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.14em] text-faint">
                    {item.metric}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandSeparator className="my-1.5 bg-white/[0.07]" />

            <CommandGroup heading="Tactical Chess Puzzles">
              {CHESS_PUZZLES.map((puzzle, idx) => (
                <CommandItem
                  key={puzzle.id}
                  value={`chess puzzle mate in 2 ${puzzle.title} ${puzzle.motif} ${puzzle.difficulty} ${puzzle.source}`}
                  onSelect={() => launchChessPuzzle(idx)}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                >
                  <Crown className="mr-2.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="mr-2 font-mono text-[11px] tabular-nums text-primary">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="truncate">{puzzle.title}</span>
                  <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                    {puzzle.difficulty}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandSeparator className="my-1.5 bg-white/[0.07]" />

            <CommandGroup heading="Flagship Projects & Olympiads">
              {showcaseProjects.map((project) => (
                <CommandItem
                  key={`project-${project.id}`}
                  value={`project build ${project.title} ${project.subtitle} ${project.badge}`}
                  onSelect={() => jumpToChapter("about")}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                >
                  <Layers className="mr-2.5 size-4 shrink-0 text-primary/85" aria-hidden="true" />
                  <span className="truncate">{project.title}</span>
                  <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.16em] text-faint">
                    02 · Work
                  </CommandShortcut>
                </CommandItem>
              ))}

              {futureProjects.map((project) => (
                <CommandItem
                  key={`future-${project.id}`}
                  value={`future project ${project.title} ${project.status} ${project.latestUpdate ?? ""}`}
                  onSelect={() => jumpToChapter("projects")}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                >
                  <BookOpen className="mr-2.5 size-4 shrink-0 text-primary/85" aria-hidden="true" />
                  <span className="truncate">{project.title}</span>
                  <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                    {project.status}
                  </CommandShortcut>
                </CommandItem>
              ))}

              {olympiadEntries.map((entry) => (
                <CommandItem
                  key={entry.id}
                  value={entry.search}
                  onSelect={() => jumpToChapter("olympiads")}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                >
                  <Award className="mr-2.5 size-4 shrink-0 text-primary/85" aria-hidden="true" />
                  <span className="truncate">{entry.title}</span>
                  <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.16em] text-faint">
                    {entry.meta}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandSeparator className="my-1.5 bg-white/[0.07]" />

            <CommandGroup heading="Tournament Results">
              {chessResults.map((item, idx) => (
                <CommandItem
                  key={`chess-result-${idx}-${item.title}`}
                  value={`chess tournament result ${item.title} ${item.result} ${item.count}`}
                  onSelect={() => jumpToChapter("chess")}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                >
                  <Trophy className="mr-2.5 size-4 shrink-0 text-primary/80" aria-hidden="true" />
                  <span className="truncate">{item.title}</span>
                  <CommandShortcut className="font-mono text-[10px] tabular-nums uppercase tracking-[0.14em] text-primary">
                    {item.result} {item.count}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandSeparator className="my-1.5 bg-white/[0.07]" />

            <CommandGroup heading="Verified Profiles & Builds">
              {[...liveShowcaseLinks, ...socialLinks.map((s) => ({ title: `${s.label} Profile`, href: s.href }))].map(
                (item) => (
                  <CommandItem
                    key={`${item.title}-${item.href}`}
                    value={`${item.title} ${item.href}`}
                    onSelect={() => openExternalLink(item.href)}
                    className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                  >
                    <ArrowUpRight className="mr-2.5 size-4 shrink-0 text-primary/80" aria-hidden="true" />
                    <span className="truncate">{item.title}</span>
                    <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                      Open
                    </CommandShortcut>
                  </CommandItem>
                ),
              )}
            </CommandGroup>
          </CommandList>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#06060A]/95 px-4 py-2 font-mono text-[10px] tabular-nums uppercase tracking-[0.16em] text-faint">
            <span>↑↓ Select · ↵ Run · {totalIndexedItems} Indexed</span>
            <span>1–8 Jump · X X-Ray · M SFX · ESC Close</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
