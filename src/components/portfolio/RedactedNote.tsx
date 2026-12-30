import { memo, useState } from "react";
import { Lock, Unlock } from "lucide-react";
import type { RedactedAuthorNote } from "@/data/manuscriptNotes";
import { soundEngine } from "@/lib/sound";

interface RedactedNoteProps {
  note: RedactedAuthorNote;
  compact?: boolean;
}

/**
 * Interactive classified margin annotation styled like blacked-out redline text.
 * Smoothly un-redacts on hover, focus, or click/tap to reveal structural notes
 * about the novel's pacing and plot architecture.
 */
export const RedactedNote = memo(function RedactedNote({ note, compact = false }: RedactedNoteProps) {
  const [pinnedOpen, setPinnedOpen] = useState(false);

  const handleToggle = () => {
    setPinnedOpen((prev) => !prev);
    soundEngine.playMechanicalSwitch();
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-expanded={pinnedOpen}
      data-revealed={pinnedOpen ? "true" : "false"}
      data-cursor="INSPECT"
      data-sound-own="true"
      className={`redacted-note-bar group/redacted relative block min-h-11 w-full cursor-pointer overflow-hidden rounded-lg border border-primary/25 bg-primary/[0.045] text-left transition-colors duration-200 hover:border-primary/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 ${
        compact ? "px-3.5 py-2.5" : "px-4 py-3"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
        <span className="inline-flex items-center gap-1.5 text-foreground">
          {pinnedOpen ? (
            <Unlock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          ) : (
            <Lock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          )}
          <span>{note.label}</span>
        </span>
        <span className="tabular-nums text-primary">{note.code}</span>
      </div>

      <div className="relative mt-2">
        {/* Clean obsidian redaction ink veil that parts smoothly on hover/focus/tap */}
        <span
          aria-hidden="true"
          className="redacted-ink-veil pointer-events-none absolute inset-0 origin-left rounded bg-[var(--surface)]"
        >
          <span className="flex h-full items-center justify-between gap-3 px-2.5">
            <span className="h-1.5 flex-1 rounded-sm bg-foreground/[0.12]" />
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-primary/90">
              Un-redact
            </span>
          </span>
        </span>

        <p
          className={`redacted-copy font-sans leading-relaxed text-foreground/90 ${
            compact ? "text-[13px]" : "text-[13px] sm:text-sm"
          }`}
        >
          {note.note}
        </p>
      </div>
    </button>
  );
});
