import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  Cpu,
  Download,
  RotateCcw,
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
import { navigation, profile, showcaseProjects, socialLinks } from "@/data/portfolio";
import { setActiveChapterImmediate } from "@/lib/chapterTracker";
import { inertialScrollToId } from "@/lib/scrollPhysics";
import { soundEngine } from "@/lib/sound";

/**
 * Horological Command Palette (⌘K / Ctrl+K):
 * Instant architectural index across Chapters 01–08, live interactive tools
 * (Stockfish Free Play, Thriller Novel Prologue, SFX toggle, Intro replay),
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

  useEffect(() => {
    setSfxEnabled(soundEngine.getState().sfxEnabled);
    return soundEngine.subscribe((state) => setSfxEnabled(state.sfxEnabled));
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

  const liveShowcaseLinks = showcaseProjects.flatMap((p) =>
    p.links.map((l) => ({ title: `${p.title} · ${l.label}`, href: l.href })),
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
        className="max-w-xl overflow-hidden border-[#E2C07D]/30 bg-[#08080D]/96 p-0 shadow-[0_36px_100px_-16px_rgba(0,0,0,0.95),0_0_40px_-14px_rgba(226,192,125,0.28)] backdrop-blur-2xl"
      >
        <DialogTitle className="sr-only">{profile.name} Command Index</DialogTitle>
        <Command className="bg-transparent text-foreground [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.22em] [&_[cmdk-group-heading]]:text-primary/85 [&_[cmdk-input-wrapper]]:border-white/[0.08] [&_[cmdk-input-wrapper]]:px-4 [&_[cmdk-input]]:h-12 [&_[cmdk-input]]:font-sans [&_[cmdk-input]]:text-sm [&_[cmdk-input]]:text-foreground [&_[cmdk-input]]:placeholder:text-muted-foreground">
          <CommandInput placeholder="Jump to chapter, launch Stockfish, open Prologue, or search links…" />
          <CommandList className="max-h-[380px] p-2">
            <CommandEmpty className="py-8 text-center font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              No matching chapter or action.
            </CommandEmpty>

            <CommandGroup heading="Chapters · 01-08">
              {navigation.map((chapter, idx) => {
                const num = String(idx + 1).padStart(2, "0");
                return (
                  <CommandItem
                    key={chapter.id}
                    value={`${num} ${chapter.label} ${chapter.id}`}
                    onSelect={() => jumpToChapter(chapter.id)}
                    className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                  >
                    <Compass className="mr-2.5 size-4 text-primary/80" aria-hidden="true" />
                    <span className="mr-2 font-mono text-[11px] tabular-nums text-primary">{num}</span>
                    <span>{chapter.label}</span>
                    <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                      Jump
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
                <Cpu className="mr-2.5 size-4 text-primary" aria-hidden="true" />
                <span>Play Chess vs Stockfish Engine</span>
                <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                  05 · Chess
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Read Thriller Novel Prologue Before the Silence"
                onSelect={() =>
                  closeAndRun(() => {
                    setActiveChapterImmediate("projects");
                    inertialScrollToId("projects");
                    window.setTimeout(() => window.dispatchEvent(new CustomEvent("sts:open-prologue")), 220);
                  })
                }
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                <BookOpen className="mr-2.5 size-4 text-primary" aria-hidden="true" />
                <span>Read Original Thriller Novel Prologue</span>
                <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                  08 · Reader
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
                  <Volume2 className="mr-2.5 size-4 text-primary" aria-hidden="true" />
                ) : (
                  <VolumeX className="mr-2.5 size-4 text-muted-foreground" aria-hidden="true" />
                )}
                <span>{sfxEnabled ? "Mute Interface Sound Effects" : "Enable Interface Sound Effects"}</span>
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
                <RotateCcw className="mr-2.5 size-4 text-primary" aria-hidden="true" />
                <span>Replay Cinematic Intro Sequence</span>
                <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                  6s
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Download PFP Sized Favicon GitHub Substack Avatar 512 PNG Logo"
                onSelect={() => triggerDownload("/sion-favicon-pfp.png", "sion-favicon-pfp.png")}
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                <Download className="mr-2.5 size-4 text-primary" aria-hidden="true" />
                <span>Download PFP-Sized Favicon (GitHub / Substack)</span>
                <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                  512px
                </CommandShortcut>
              </CommandItem>

              <CommandItem
                value="Download Favicon Image Full Size 1024 PNG Logo"
                onSelect={() => triggerDownload("/sion-favicon-full.png", "sion-favicon-full.png")}
                className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
              >
                <Download className="mr-2.5 size-4 text-primary/80" aria-hidden="true" />
                <span>Download Full-Size Favicon (1024×1024)</span>
                <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                  1024px
                </CommandShortcut>
              </CommandItem>
            </CommandGroup>

            <CommandSeparator className="my-1.5 bg-white/[0.07]" />

            <CommandGroup heading="Verified Profiles & Builds">
              {[...liveShowcaseLinks, ...socialLinks.map((s) => ({ title: `${s.label} Profile`, href: s.href }))].map(
                (item) => (
                  <CommandItem
                    key={`${item.title}-${item.href}`}
                    value={`${item.title} ${item.href}`}
                    onSelect={() =>
                      closeAndRun(() => {
                        soundEngine.playConfirmPulse();
                        window.open(item.href, "_blank", "noopener,noreferrer");
                      })
                    }
                    className="cursor-pointer rounded-lg px-3 py-2.5 text-sm text-muted-foreground data-[selected=true]:bg-[#E2C07D]/14 data-[selected=true]:text-foreground"
                  >
                    <ArrowUpRight className="mr-2.5 size-4 text-primary/80" aria-hidden="true" />
                    <span>{item.title}</span>
                    <CommandShortcut className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                      Open
                    </CommandShortcut>
                  </CommandItem>
                ),
              )}
            </CommandGroup>
          </CommandList>

          <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#06060A]/95 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
            <span>↑↓ Select · ↵ Execute</span>
            <span>ESC Close</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
