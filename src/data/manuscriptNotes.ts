export interface RedactedAuthorNote {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly note: string;
  readonly placement: "card-and-modal" | "modal-only";
}

export const manuscriptAuthorNotes: readonly RedactedAuthorNote[] = [
  {
    id: "pacing-clock",
    code: "NOTE 01 · PACING",
    label: "[REDACTED · AUTHOR NOTE]",
    note: "Eighteen-minute compression: the prologue locks the city's fate between 12:27 a.m. and the 12:45 a.m. Command Centre summons, setting a tight countdown for Act I.",
    placement: "card-and-modal",
  },
  {
    id: "silver-tie-clip",
    code: "NOTE 02 · MOTIF",
    label: "[REDACTED · AUTHOR NOTE]",
    note: "The silver tie clip is never decorative: every time the administrator touches it, he crosses a line between duty and personal loyalty.",
    placement: "card-and-modal",
  },
  {
    id: "firewall-breach",
    code: "NOTE 03 · ARCHITECTURE",
    label: "[REDACTED · AUTHOR NOTE]",
    note: "New Hyderabad's surveillance lattice is engineered to flag outside intrusion instantly, which is why the only fatal vulnerability had to be planted by its own chief architect.",
    placement: "modal-only",
  },
] as const;
