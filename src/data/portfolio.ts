import clauseGuardImage from '@/assets/clauseguard-workspace.png.asset.json';
import { chessTelemetry } from './chessTelemetry';

export type Tone = "green" | "purple" | "cyan" | "gold" | "orange";

export type ShowcaseLink = {
  label: string;
  href: string;
  variant: "primary" | "secondary";
};

export type ShowcaseProject = {
  id: "clauseguard" | "chess-club-software";
  tabLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  summary: string;
  tone: Tone;
  embedUrl?: string;
  image?: { url: string; alt: string; width: number; height: number };
  metrics?: { value: string; label: string }[];
  features?: { title: string; detail: string }[];
  links: ShowcaseLink[];
};

export const aboutShowcase = { title: 'ClauseGuard', image: clauseGuardImage, alt: 'ClauseGuard website showing its contract and scam protection workspace' };

const validShowcaseLinks = (links: ShowcaseLink[]) =>
  links.filter((link) => link.href.trim() !== "");

export const showcaseProjects: ShowcaseProject[] = [
  {
    id: "clauseguard",
    tabLabel: "ClauseGuard",
    title: "ClauseGuard",
    subtitle: "hridhAI Hackathon 2026 · 1st Place",
    badge: "1st Place · Microsoft & The Garage",
    summary:
      "AI fine-print, lease, and cyber scam shield built with a FastAPI + SQLite RAG backend; ₹50,000 winning team prize",
    tone: "green",
    embedUrl: "https://tncscan.pages.dev/",
    image: {
      url: "/clauseguard-preview.svg",
      alt: aboutShowcase.alt,
      width: 1200,
      height: 720,
    },
    links: validShowcaseLinks([
      { label: "Launch Live App", href: "https://tncscan.pages.dev/", variant: "primary" },
      { label: "View GitHub", href: "https://github.com/SionThomasSamuel/hackathon-2026", variant: "secondary" },
    ]),
  },
  {
    id: "chess-club-software",
    tabLabel: "Chess.com Club Software",
    title: "Chess.com Club Software",
    subtitle: "Independent Build · Community Automation",
    badge: "18 Clubs Adopted · First 48 Hours",
    summary:
      "Custom club management and decoration automation built for Chess.com club admins, adopted by 18 clubs within the first 48 hours of launch.",
    tone: "orange",
    metrics: [
      { value: "18", label: "Club clients signed" },
      { value: "48h", label: "Initial adoption window" },
      { value: "2", label: "Core automation suites" },
    ],
    features: [
      {
        title: "Automated Club Features",
        detail: "Automatic member counts, shared club calendars, and tournament reminders built to keep active clubs running smoothly.",
      },
      {
        title: "Club Decoration Tooling",
        detail: "Custom layout templates and visual formatting utilities built to help club organisers publish polished pages quickly.",
      },
    ],
    links: validShowcaseLinks([
      { label: "View GitHub", href: "https://github.com/Samuel-Thomas-Sion", variant: "secondary" },
    ]),
  },
];

export const profile = {
  name: "Sion Thomas Samuel",
  firstName: "Sion",
  city: "Hyderabad, India",
  statement: "Building with technology. Thinking through strategy. Leading communities.",
  description:
    "Developer and FIDE Arena Candidate Master (ACM) working on AI software, competitive chess, and community projects.",
  identities: [
    "AI & Software Development",
    "Competitive Chess",
    "Community Leadership",
    "Academic Competitions",
  ],
};

/** Only links with a real URL are shown. Leave empty to hide. */
export const socialLinks: { label: string; href: string }[] = [
  { label: "Chess.com", href: "https://www.chess.com/member/codex-ss" },
  { label: "GitHub", href: "https://github.com/Samuel-Thomas-Sion" },
  { label: "Lichess", href: "https://lichess.org/@/Sion_Thomas" },
  { label: "World Chess", href: "https://worldchess.com/@sionthomassamuel" },
  { label: "Chessable", href: "https://www.chessable.com/profile/TheMysticalAvenger" },
].filter((l) => l.href.trim() !== "");

export const navigation = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "achievements", label: "Achievements" },
  { id: "olympiads", label: "Olympiads" },
  { id: "chess", label: "Chess" },
  { id: "leadership", label: "Leadership" },
  { id: "beyond", label: "Beyond Academics" },
  { id: "projects", label: "Future Projects" },
] as const;

export const heroStats = [
  {
    value: 50,
    prefix: "₹",
    suffix: "K",
    label: "Hackathon prize",
    detail: "Awarded to the 4-member winning team, HridhAi 2026",
    target: "achievements",
    chapterLabel: "03 · Achievements",
  },
  {
    value: 208,
    suffix: "",
    label: "Codex members",
    detail: "Grown from zero in under three months",
    target: "leadership",
    chapterLabel: "06 · Leadership",
  },
  {
    value: 11700,
    suffix: "+",
    label: "Online games",
    detail: "Combined across Chess.com & Lichess",
    target: "chess",
    chapterLabel: "05 · Chess",
  },
  {
    value: 89,
    suffix: "th",
    label: "LogiQuids rank",
    detail: "Among 75,467 final-round students, 2024",
    target: "olympiads",
    chapterLabel: "04 · Olympiads",
  },
];

export type IdentitySpotlight = {
  target: string;
  chapterLabel: string;
  summary: string;
};

export const identitySpotlights: Record<string, IdentitySpotlight> = {
  "AI & Software Development": {
    target: "about",
    chapterLabel: "02 · Featured Work",
    summary: "FastAPI + SQLite RAG backend for ClauseGuard and multi-agent engineering orchestration.",
  },
  "Competitive Chess": {
    target: "chess",
    chapterLabel: "05 · Chess",
    summary:
      "Official FIDE Arena Candidate Master (ACM), 11,700+ online games, 60+ Chess.com tournament podiums, and over-the-board wins.",
  },
  "Community Leadership": {
    target: "leadership",
    chapterLabel: "06 · Leadership",
    summary:
      "Co-founded FTJL (60+ clubs), led 19 Chess.com clubs, scaled to 208 members, and placed 9th/72 at Model UN.",
  },
  "Academic Competitions": {
    target: "olympiads",
    chapterLabel: "04 · Olympiads",
    summary: "LogiQuids 89th of 75,467 finalists (Top 0.12%), ISOCSEA Silver & Bronze, and SOF Class Topper.",
  },
};

export type AboutPillar = {
  num: string;
  label: string;
  detail: string;
  tone: Tone;
  evidence: string;
  target: string;
  targetLabel: string;
};

export const aboutPillars: AboutPillar[] = [
  {
    num: "01",
    label: "Technology",
    detail: "Building software",
    tone: "gold",
    evidence: "ClauseGuard (1st Place, Microsoft & The Garage) and Chess.com club automation adopted by 18 clubs in 48h.",
    target: "achievements",
    targetLabel: "03 · Achievements",
  },
  {
    num: "02",
    label: "Strategy",
    detail: "Chess & olympiads",
    tone: "purple",
    evidence:
      "FIDE Arena Candidate Master (ACM), 11,700+ competitive chess games paired with Top 0.12% national LogiQuids and ISOCSEA Silver finishes.",
    target: "chess",
    targetLabel: "05 · Chess",
  },
  {
    num: "03",
    label: "Leadership",
    detail: "Clubs & leagues",
    tone: "cyan",
    evidence: "Co-founded FTJL across 60+ clubs, coordinated 19 Chess.com clubs, and led a Model UN WHO bloc.",
    target: "leadership",
    targetLabel: "06 · Leadership",
  },
];

export const featured = [
  { tone: "green" as Tone, kicker: "Technology · 2026", title: "HridhAi Hackathon", result: "First Place", target: "achievements" },
  { tone: "cyan" as Tone, kicker: "Olympiad · 2024", title: "LogiQuids", result: "89th, Final Round", target: "olympiads" },
  { tone: "purple" as Tone, kicker: "Olympiad · 2025", title: "ISOCSEA", result: "Silver Medal", target: "olympiads" },
  { tone: "gold" as Tone, kicker: "Community", title: "The Codex", result: "208 Members", target: "leadership" },
];

export const aboutBio = {
  lead: "My work sits where three interests meet: building software with AI coding tools, playing competitive chess, and running communities. Instead of writing boilerplate by hand, I coordinate multiple coding agents (Bolt, Lovable, Kilo Code, and Google AI Studio) in a single GitHub repository to ship fast while keeping the codebase clean.",
};

export type PipelineStage = {
  id: string;
  step: string;
  title: string;
  summary: string;
  tools: string[];
  detail: string;
};

export const multiAgentPipeline: PipelineStage[] = [
  {
    id: "architecture-spec",
    step: "01",
    title: "Architecture & Spec",
    summary: "Prompt engineering, system design, and constraint mapping via Gemini and ChatGPT.",
    tools: ["Gemini", "ChatGPT"],
    detail:
      "Gemini & ChatGPT define system architecture, data contracts, edge cases, and performance budgets before implementation begins.",
  },
  {
    id: "multi-agent-execution",
    step: "02",
    title: "Multi-Agent Execution",
    summary:
      "Coordinated implementation across Bolt, Lovable, Kilo Code (Assortment of 17 AI models), Codex, Mai Code 2 Flash, and Google AI Studio.",
    tools: [
      "Bolt",
      "Lovable",
      "Kilo Code (17 AI models)",
      "Codex",
      "Mai Code 2 Flash",
      "Google AI Studio",
    ],
    detail:
      "Bolt & Lovable prototype UI flows; Kilo Code (17 models), Codex & Mai Code 2 Flash drive deep code edits; Google AI Studio handles full-stack & WebGL polish.",
  },
  {
    id: "github-diff-review",
    step: "03",
    title: "GitHub Repo & Diff Review",
    summary:
      "Branch isolation, pull request inspection, and clean TypeScript/AST verification via GitHub Copilot.",
    tools: ["GitHub", "GitHub Copilot", "TypeScript / AST"],
    detail:
      "Every agent ships through isolated GitHub branches gated by GitHub Copilot diff review, automated tests, and strict TypeScript/AST checks.",
  },
  {
    id: "production-flagship",
    step: "04",
    title: "Production Flagship",
    summary: "Live deployment with verified builds and fast load times.",
    tools: ["Verified Builds", "Live Deployment"],
    detail:
      "Lazy-loaded 3D scenes, smooth compositor motion, and automated test checks ship cleanly to live production.",
  },
];

export const techStack = [
  { group: "Developed with", tone: "green" as Tone, items: ["Python", "FastAPI", "SQLite", "JavaScript"] },
  { group: "Used in projects", tone: "purple" as Tone, items: ["Retrieval-Augmented Generation", "AI integration"] },
  { group: "This portfolio", tone: "cyan" as Tone, items: ["React", "TypeScript", "Tailwind CSS", "Three.js"] },
  {
    group: "AI Orchestration",
    tone: "gold" as Tone,
    items: [
      "Multi-Agent Workflows (Bolt, Lovable, Kilo Code, Google AI Studio)",
      "GitHub Repo Coordination & Diff Review",
    ],
  },
];

export type StackProof = {
  project: string;
  outcome: string;
};

export const stackProofs: Record<string, StackProof> = {
  Python: {
    project: "ClauseGuard · hridhAI Hackathon 2026",
    outcome:
      "Engineered the core contract-parsing backend and RAG retrieval logic powering ClauseGuard (1st Place, hridhAI Hackathon 2026).",
  },
  FastAPI: {
    project: "ClauseGuard · hridhAI Hackathon 2026",
    outcome:
      "Built the async REST API powering ClauseGuard's legal clause scanner (1st Place, hridhAI Hackathon 2026).",
  },
  SQLite: {
    project: "ClauseGuard · hridhAI Hackathon 2026",
    outcome:
      "Designed the embedded SQLite knowledge store indexing legal clauses, risk flags, and retrieval metadata for sub-second lookups.",
  },
  JavaScript: {
    project: "Chess.com Club Software",
    outcome:
      "Built custom club management, calendar, and decoration automation adopted by 18 Chess.com clubs within the first 48 hours.",
  },
  "Retrieval-Augmented Generation": {
    project: "ClauseGuard · hridhAI Hackathon 2026",
    outcome:
      "Grounded lease, fine-print, and cyber-scam analysis in retrieved clause context to surface verifiable contract risks.",
  },
  "AI integration": {
    project: "ClauseGuard · hridhAI Hackathon 2026",
    outcome:
      "Connected structured LLM inference with legal document scoring to highlight predatory terms in real time.",
  },
  React: {
    project: "This Portfolio",
    outcome:
      "Architected the interactive monograph with lazy-loaded sections, an interactive Stockfish chessboard, and zero-rerender motion loops.",
  },
  TypeScript: {
    project: "This Portfolio",
    outcome:
      "Enforced strict end-to-end typing across chess move validation, live rating API clients, WebGL scenes, and UI components.",
  },
  "Tailwind CSS": {
    project: "This Portfolio",
    outcome:
      "Crafted the Obsidian & Champagne Gold design system with responsive bento layouts, hairline framing, and compositor-only animations.",
  },
  "Three.js": {
    project: "This Portfolio",
    outcome:
      "Built the Retina-sharp WebGL monogram, floating champagne prisms, and terrain canvas with adaptive DPR and offscreen pausing.",
  },
  "Multi-Agent Workflows (Bolt, Lovable, Kilo Code, Google AI Studio)": {
    project: "Multi-Agent Engineering Pipeline",
    outcome:
      "Coordinated specialized AI coding agents across UI prototyping, targeted code refactors, and full-stack WebGL optimization.",
  },
  "GitHub Repo Coordination & Diff Review": {
    project: "Single-Repo Engineering Workflow",
    outcome:
      "Enforced branch isolation, pull request inspection, automated unit tests, and clean TypeScript/AST verification across every commit.",
  },
};

export type Achievement = {
  category: string;
  tone: Tone;
  title: string;
  org: string;
  when?: string;
  result: string;
  points: string[];
};

export const achievements: Achievement[] = [
  {
    category: "Technology", tone: "green", title: "HridhAi Hackathon 2026", org: "Partnered with Microsoft and The Garage", when: "2026",
    result: "1st Place, AI Makes Life Better",
    points: ["Led a four-member team", "Engineered the complete website backend", "Built a RAG-SQLite knowledge base", "₹50,000 prize awarded to the winning team"],
  },
  {
    category: "Technology", tone: "green", title: "Chess.com Club Software", org: "Independent project",
    result: "18 club clients in 48 hours",
    points: ["Custom club management and decoration software", "Received substantial non-cash benefits", "Paused to prioritise academics"],
  },
  {
    category: "Leadership",
    tone: "gold",
    title: "The Codex",
    org: "Chess.com Community Club",
    result: "0 → 208 members in < 3 months",
    points: [
      "Founded and scaled the club from scratch",
      "Organised recruitment, tournaments, and community events",
      "Built an active competitive chess community on Chess.com",
    ],
  },
  {
    category: "Academic",
    tone: "purple",
    title: "ISOCSEA & LogiQuids",
    org: "International Science & National Logic Olympiads",
    when: "2024 · 2025",
    result: "Silver Medal · 89th Nationally",
    points: [
      "ISOCSEA Bronze Medal (2024) & Silver Medal (2025)",
      "LogiQuids 2024: 89th of 75,467 in the final round (Top 0.12%)",
      "Advanced from 240,724 first-round participants",
    ],
  },
  { category: "Chess", tone: "orange", title: "Brilliant Trophy Junior", org: "Over-the-board tournament", result: "2× Winner, 1× Runner-up", points: ["Won the tournament twice", "Finished runner-up once"] },
];

export const olympiadTimeline = [
  {
    when: "Grades 5–7", title: "SOF Olympiads", tone: "gold" as Tone, medal: "Class Topper",
    body: "Class Topper and Medal of Excellence in each of three olympiads.",
    chips: ["NSO · Science", "IEO · English", "ICSO · Cyber Science"],
  },
  {
    when: "2024", title: "LogiQuids", tone: "cyan" as Tone, medal: "89th",
    body: "Cleared round one, then ranked 89th in the final round.",
    rounds: [
      { label: "Round 1 participants", value: "240,724" },
      { label: "Final round participants", value: "75,467" },
      { label: "Final-round rank", value: "89th" },
    ],
  },
  { when: "2024", title: "ISOCSEA", tone: "orange" as Tone, medal: "Bronze", body: "Bronze Medal at the International Science Olympiad Competition of Southeast Asia." },
  { when: "2025", title: "ISOCSEA", tone: "purple" as Tone, medal: "Silver", body: "Returned a year later and improved to a Silver Medal." },
];

export const olympiadGrades = [
  { grade: 5, tone: "green" as Tone, headline: "The first spark",
    awards: [{ name: "NSO", full: "National Science Olympiad", medal: "Class Topper · Medal of Excellence" }] },
  { grade: 6, tone: "orange" as Tone, headline: "Going international",
    awards: [
      { name: "IEO", full: "International English Olympiad", medal: "Class Topper · Medal of Excellence" },
      { name: "ISOCSEA", full: "International Science Olympiad Competition of Southeast Asia", medal: "Bronze Medal" },
    ] },
  { grade: 7, tone: "purple" as Tone, headline: "Levelling up",
    awards: [
      { name: "ICSO", full: "International Cyber Science Olympiad", medal: "Class Topper · Medal of Excellence" },
      { name: "ISOCSEA", full: "International Science Olympiad Competition of Southeast Asia", medal: "Silver Medal" },
    ] },
];

export type ChessStat = {
  value: number;
  suffix: string;
  display?: string;
  label: string;
  note: string;
};

export const chessStats: ChessStat[] = [
  { value: 11700, suffix: "+", label: "Online games played", note: "Chess.com & Lichess combined" },
  { value: 60, suffix: "+", label: "Tournament podiums", note: "Online, on Chess.com" },
  { value: 2450, suffix: "+", label: "Lichess Arena points", note: "Accumulated online" },
  {
    value: 1305,
    display: "ACM",
    suffix: "",
    label: "FIDE Arena Title",
    note: "Arena Candidate Master · World Chess",
  },
];

export type ChessRating = {
  platform: string;
  timeControl: string;
  rating: number;
  href: string;
};

export const chessRatings: ChessRating[] = [
  {
    platform: chessTelemetry.fideOnlineArena.network,
    timeControl: "Rapid",
    rating: chessTelemetry.fideOnlineArena.rapid,
    href: chessTelemetry.fideOnlineArena.profileUrl,
  },
  {
    platform: chessTelemetry.chessCom.platform,
    timeControl: "Rapid",
    rating: chessTelemetry.chessCom.fallbackRapid,
    href: chessTelemetry.chessCom.profileUrl,
  },
  {
    platform: chessTelemetry.lichess.platform,
    timeControl: "Rapid",
    rating: chessTelemetry.lichess.fallbackRapid,
    href: chessTelemetry.lichess.profileUrl,
  },
];

export type ChessTournamentPlatform = {
  platform: string;
  count: number;
  label: string;
};

export const chessTournamentParticipation = {
  eyebrow: "Tournament Participation",
  total: 917,
  summary:
    "Participated in 134 chess tournaments on Chess.com, 766 tournaments on Lichess, and 17 tournaments on World Chess.",
  platforms: [
    { platform: "World Chess", count: 17, label: "Tournaments" },
    { platform: "Chess.com", count: 134, label: "Chess tournaments" },
    { platform: "Lichess", count: 766, label: "Tournaments" },
  ] satisfies ChessTournamentPlatform[],
};

export type ChessResult = {
  title: string;
  result: string;
  count: string;
};

export const chessResults: ChessResult[] = [
  { title: "FOA Rapid 15+10 Preliminary Round", result: "1st Place", count: "×1" },
  { title: "1st & 4th Sportopia Tournaments", result: "1st Place", count: "×2" },
  { title: "Brilliant Trophy Junior", result: "Winner", count: "×2" },
  { title: "Brilliant Trophy Junior", result: "Runner-up", count: "×1" },
  { title: "Inter-house Chess", result: "Runner-up", count: "×1" },
  { title: "LWS Championship Nov", result: "3rd Place", count: "×1" },
  { title: "3rd Sportopia Tournament", result: "3rd Place", count: "×1" },
  { title: "Gaudium Inter-arena", result: "1st Place", count: "×1" },
  { title: "Grand Gaudium Sportopia Arena", result: "1st Place", count: "×1" },
  { title: "1/0 Chess.com Bullet Arena", result: "1st Place", count: "×1" },
  { title: "Chess.com Swiss Blitz Tournament", result: "1st Place", count: "×1" },
  { title: "Chess.com Swiss Bullet Tournament", result: "1st Place", count: "×2" },
  { title: "102 Member Celebration Arena", result: "1st Place", count: "×1" },
  { title: "3 Check Fun Blitz Arena", result: "1st Place", count: "×1" },
  { title: "Chess.com Swiss Rapid Tournament", result: "2nd Place", count: "×1" },
  { title: "Chess.com Bullet Arena", result: "3rd Place", count: "×1" },
  { title: "UCN Community Blitz Arena", result: "2nd Place", count: "×1" },
  { title: "Chess.com Blitz Arena", result: "2nd Place", count: "×1" },
  { title: "Chess.com Blitz Arena", result: "3rd Place", count: "×1" },
];

export type TournamentFilterId = "all" | "first" | "arena" | "swiss";

export const tournamentFilters: readonly { id: TournamentFilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "first", label: "1st Place" },
  { id: "arena", label: "Arena" },
  { id: "swiss", label: "Swiss" },
] as const;

export function matchesTournamentFilter(entry: ChessResult, filter: TournamentFilterId): boolean {
  if (filter === "all") return true;
  if (filter === "first") return /1st place|winner/i.test(entry.result);
  if (filter === "arena") return /arena|foa/i.test(entry.title);
  return /swiss/i.test(entry.title);
}

export const chessComAwardsUrl = "https://www.chess.com/member/codex-ss/awards";

export const leadership = [
  {
    no: "01", role: "Co-founder", name: "Four Trials of June League", tone: "gold" as Tone,
    metric: "60+", metricLabel: "participating clubs",
    body: "Co-founded FTJL on Chess.com, an inter-club league bringing together more than 60 clubs.",
  },
  {
    no: "02", role: "Leader & Coordinator", name: "Chess.com Clubs", tone: "purple" as Tone,
    metric: "19", metricLabel: "clubs, ~50 to 1,404 members each",
    body: "Served as a major leader or coordinator across 19 student and community clubs, working on recruitment, leadership and large-scale events.",
  },
  {
    no: "03", role: "Founder", name: "The Codex", tone: "green" as Tone,
    metric: "0 → 208", metricLabel: "members in under three months",
    body: "Built a chess community from scratch, handling recruitment, organisation, tournaments and community activities.",
  },
  {
    no: "04", role: "Bloc Leader", name: "Model United Nations", tone: "cyan" as Tone,
    metric: "9th", metricLabel: "of 72 delegates",
    body: "Represented South Africa in the WHO committee, leading a bloc through negotiation, resolution drafting and debate.",
  },
];

export type BeyondActivity = {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  tone: Tone;
  icon: "users" | "trophy" | "palette" | "flask" | "landmark";
  tags?: string[];
};

export const beyondActivities: BeyondActivity[] = [
  {
    id: "diplomathon",
    title: "Diplomathon",
    subtitle: "2 inter-delegation conferences",
    body: "Took part in two Diplomathon conferences, building experience in negotiation and diplomacy.",
    tone: "purple",
    icon: "users",
    tags: ["Negotiation", "Diplomacy", "Discussion", "Collaborative problem-solving"],
  },
  {
    id: "basketball",
    title: "Basketball",
    subtitle: "My Home Vihanga",
    body: "Played as a member of the championship-winning team in the My Home Vihanga community-level competition.",
    tone: "orange",
    icon: "trophy",
  },
  {
    id: "graphic-design",
    title: "Graphic Design Contest",
    subtitle: "2nd Place · Team Award",
    body: "Part of the team that won second place in a competitive graphic design contest.",
    tone: "gold",
    icon: "palette",
  },
  {
    id: "kautuka",
    title: "Kautuka",
    subtitle: "Science Exhibition",
    body: "Participated in Kautuka, a science exhibition, and explained the principle of capillary action.",
    tone: "cyan",
    icon: "flask",
  },
  {
    id: "youth-parliament",
    title: "Youth Parliament",
    subtitle: "Debate Competition · Selected via Interviews",
    body: "Selected through competitive interviews and participated in the Youth Parliament competition.",
    tone: "green",
    icon: "landmark",
  },
];

export type FutureProject = {
  id: string;
  status: string;
  title: string;
  description?: string;
  latestUpdate?: string;
  metrics?: { label: string; value: string }[];
  dossierHeading?: string;
  breakdown?: { label: string; value: string; code?: string }[];
  progress?: {
    current: number;
    total: number;
    unit: string;
    caption?: string;
    milestones?: { code: string; label: string; done: boolean }[];
  };
  milestone?: string;
  prologueCta?: string;
  tone: Tone;
};

export const futureProjects: FutureProject[] = [
  {
    id: "original-thriller-novel",
    status: "IN WRITING",
    title: "Original Thriller Novel",
    description:
      "Drafting a full-length suspense thriller focused on tight pacing, layered plotlines, and character arcs.",
    latestUpdate: "Update · 13 Dec 2026: Chapter 4 in writing",
    metrics: [{ label: "Expected Completion", value: "Near 2027 End" }],
    dossierHeading: "Manuscript Dossier · Author Margin Notes",
    prologueCta: "Read Prologue · ~4 min read",
    tone: "gold",
  },
  {
    id: "chessable-2000-chess-tactics-compendium",
    status: "UPCOMING",
    title: "Chessable Course: 2000 Chess Tactics: The 0-2000 Compendium",
    description:
      "Curated puzzles organized across four rating categories, progressing systematically from 0 to 2000 with equal volume in every band.",
    latestUpdate: "Release date · May 20..",
    metrics: [
      { label: "Platform", value: "Chessable" },
      { label: "Volume", value: "2,000 tactics" },
    ],
    dossierHeading: "Course Architecture · 4 Rating Tiers",
    breakdown: [
      { code: "Tier 01", label: "0–500", value: "500 puzzles" },
      { code: "Tier 02", label: "501–1000", value: "500 puzzles" },
      { code: "Tier 03", label: "1001–1500", value: "500 puzzles" },
      { code: "Tier 04", label: "1501–2000", value: "500 puzzles" },
    ],
    tone: "gold",
  },
  {
    id: "meta-full-stack-developer-certificate",
    status: "PAUSED TILL SUMMER HOLIDAYS",
    title: "Meta Full Stack Developer Professional Certificate",
    description:
      "Completing the Meta Full Stack Developer Professional Certificate on Coursera across ten sequential courses.",
    latestUpdate: "Progress · 1 / 10 courses completed",
    metrics: [
      { label: "Platform", value: "Coursera" },
      { label: "Issuer", value: "Meta" },
    ],
    dossierHeading: "Curriculum Tracker · Coursera × Meta",
    progress: {
      current: 1,
      total: 10,
      unit: "courses completed",
      caption: "Certificate awarded upon finishing all 10 courses",
    },
    milestone: "Once all 10 courses are completed, the professional certificate will be completed.",
    tone: "gold",
  },
  {
    id: "road-to-afm",
    status: "IN PROGRESS",
    title: "Road to Arena FIDE Master (AFM)",
    description:
      "Official title by FIDE for online play, obtainable on the FIDE Online Arena upon meeting both rating and game prerequisites.",
    latestUpdate: "Expected completion · April 2027",
    metrics: [
      { label: "Platform", value: "FIDE Online Arena" },
      { label: "Title", value: "AFM (Online)" },
    ],
    dossierHeading: "Title Prerequisites · FIDE Online Arena",
    progress: {
      current: 0,
      total: 2,
      unit: "prerequisites completed",
      caption: "Expected completion · April 2027",
      milestones: [
        { code: "01", label: "Reach 1400+ rating", done: false },
        { code: "02", label: "Play 50 games above 1400 rating", done: false },
      ],
    },
    tone: "gold",
  },
];
