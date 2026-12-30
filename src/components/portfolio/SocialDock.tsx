import { memo, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { socialLinks } from "@/data/portfolio";

export const SocialDock = memo(function SocialDock() {
  const [expanded, setExpanded] = useState(false);

  if (socialLinks.length === 0) return null;

  return (
    <nav
      aria-label="Social accounts"
      className="fixed bottom-32 right-4 z-30 hidden lg:block"
    >
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/92 p-1.5 shadow-[0_20px_44px_-20px_rgba(0,0,0,0.88)] transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]">
        {expanded ? (
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-expanded={true}
              aria-controls="social-dock-list"
              aria-label="Collapse social links"
              title="Collapse social links"
              className="flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-b border-[var(--border)] px-2.5 pb-1.5 pt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--faint)] transition-colors duration-150 hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)]"
            >
              <span>Links</span>
              <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
            </button>

            <ul id="social-dock-list" className="flex flex-col gap-0.5 pt-0.5">
              {socialLinks.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer me"
                    data-cursor="OPEN"
                    aria-label={`${s.label} profile`}
                    className="group flex min-h-10 items-center justify-end gap-1.5 whitespace-nowrap rounded-lg px-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:bg-white/[0.04] hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)]"
                  >
                    <span>{s.label}</span>
                    <ArrowUpRight
                      className="size-3.5 shrink-0 transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <button
            type="button"
            data-cursor="EXPLORE"
            onClick={() => setExpanded(true)}
            aria-expanded={false}
            aria-controls="social-dock-list"
            aria-label="Expand social links"
            title="Expand social links"
            className="flex min-h-24 w-9 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl px-1 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:bg-white/[0.04] hover:text-[var(--champagne-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--champagne)]"
          >
            <ChevronLeft className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="rotate-180 [writing-mode:vertical-rl]">Links</span>
          </button>
        )}
      </div>
    </nav>
  );
});
