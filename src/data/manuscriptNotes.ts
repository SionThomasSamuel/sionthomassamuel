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

export interface DossierEntry {
  readonly id: string;
  readonly index: string;
  readonly category: "Location" | "Figure" | "Artifact" | "Hardware" | "Protocol";
  readonly title: string;
  readonly subtitle: string;
  readonly summary: string;
  readonly timestamp?: string;
}

export const manuscriptDossierEntries: readonly DossierEntry[] = [
  {
    id: "new-hyderabad",
    index: "FILE 01",
    category: "Location",
    title: "New Hyderabad",
    subtitle: "2056 Security Doctrine",
    timestamp: "12:27 A.M.",
    summary:
      "A moonlit lattice of towers, transit lines, and artificial islands governed by autonomous traffic streams and hovering intersection drones. Built so nothing enters or leaves unnoticed.",
  },
  {
    id: "security-administrator",
    index: "FILE 02",
    category: "Figure",
    title: "The Security Administrator",
    subtitle: "Twelve-Year Architect",
    timestamp: "12:27 A.M.",
    summary:
      "Chief custodian of New Hyderabad's perimeter for twelve years. Convinced that protecting the city now requires committing the exact breach he swore never to allow.",
  },
  {
    id: "silver-tie-clip",
    index: "FILE 03",
    category: "Artifact",
    title: "The Silver Tie Clip",
    subtitle: "Personal Oath · Recurring Motif",
    summary:
      "Given by his mother on the day he assumed office with the charge to protect them. Brushed at each decisive threshold between institutional duty and conscience.",
  },
  {
    id: "firewall-device",
    index: "FILE 04",
    category: "Hardware",
    title: "Isolated Rack & Matte-Black Device",
    subtitle: "Server Room Core · Orange Alert",
    summary:
      "A standalone corner rack inspecting billions of network requests every second, compromised by a palm-sized unmarked unit bearing one recessed port and a single red indicator.",
  },
  {
    id: "command-centre",
    index: "FILE 05",
    category: "Protocol",
    title: "The Command Centre",
    subtitle: "Synchronized Covert Dispatch",
    timestamp: "12:45 A.M.",
    summary:
      "Eighteen minutes after the blackout and gunshot, selected phones across the city vibrate simultaneously with five lines: COMMAND CENTRE. 12:45 A.M. IT'S TIME. COME ALONE. TRUST NO ONE.",
  },
] as const;
