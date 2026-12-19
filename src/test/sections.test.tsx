import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { About, Achievements, Beyond, Leadership, Olympiads, Projects } from "@/components/portfolio/Sections";
import { SocialDock } from "@/components/portfolio/SocialDock";

afterEach(() => {
  cleanup();
});

describe("Section 02 — Interactive 2-Tab Project Showcase", () => {
  it("renders ClauseGuard by default with live iframe, badge, summary, and external links", () => {
    render(<About />);

    const tablist = screen.getByRole("tablist", { name: "Flagship builds" });
    const clauseGuardTab = within(tablist).getByRole("tab", { name: "ClauseGuard" });
    const chessClubTab = within(tablist).getByRole("tab", { name: "Chess.com Club Software" });

    expect(clauseGuardTab).toHaveAttribute("aria-selected", "true");
    expect(chessClubTab).toHaveAttribute("aria-selected", "false");

    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByText("1st Place · Microsoft & The Garage")).toBeInTheDocument();
    expect(
      within(panel).getByText(
        "AI fine-print, lease, and cyber scam shield built with a FastAPI + SQLite RAG backend; ₹50,000 winning team prize"
      )
    ).toBeInTheDocument();

    expect(within(panel).getByAltText(/ClauseGuard website showing its contract/i)).toBeInTheDocument();

    fireEvent.click(within(panel).getByRole("button", { name: "Live" }));
    const iframe = within(panel).getByTitle("ClauseGuard live preview");
    expect(iframe.tagName).toBe("IFRAME");
    expect(iframe).toHaveAttribute("src", "https://tncscan.pages.dev/");

    const liveLink = within(panel).getByRole("link", { name: /Launch Live App/i });
    expect(liveLink).toHaveAttribute("href", "https://tncscan.pages.dev/");
    expect(liveLink).toHaveAttribute("target", "_blank");
    expect(liveLink).toHaveAttribute("rel", "noopener noreferrer");

    const githubLink = within(panel).getByRole("link", { name: /View GitHub/i });
    expect(githubLink).toHaveAttribute("href", "https://github.com/SionThomasSamuel/hackathon-2026");
    expect(githubLink).toHaveAttribute("target", "_blank");
    expect(githubLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("switches smoothly to Chess.com Club Software via click and keyboard", () => {
    render(<About />);

    const chessClubTab = screen.getByRole("tab", { name: "Chess.com Club Software" });
    fireEvent.click(chessClubTab);

    expect(chessClubTab).toHaveAttribute("aria-selected", "true");
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByText("18")).toBeInTheDocument();
    expect(within(panel).getByText("48h")).toBeInTheDocument();
    expect(within(panel).getByText(/Automated Club Features/i)).toBeInTheDocument();
    expect(within(panel).getByText(/Club Decoration Tooling/i)).toBeInTheDocument();

    const githubLink = within(panel).getByRole("link", { name: /View GitHub/i });
    expect(githubLink).toHaveAttribute("href", "https://github.com/Samuel-Thomas-Sion");
    expect(githubLink).toHaveAttribute("target", "_blank");
    expect(githubLink).toHaveAttribute("rel", "noopener noreferrer");

    fireEvent.keyDown(chessClubTab, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "ClauseGuard" })).toHaveAttribute("aria-selected", "true");
  });

  it("renders the bio copy and omits the removed Stack by real use card", () => {
    render(<About />);

    expect(
      screen.getByText(
        /building software with AI coding tools, playing competitive chess, and running communities/i,
      ),
    ).toBeInTheDocument();

    expect(screen.queryByText(/Stack · by real use/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Click any tool to inspect where it shipped/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "AI Orchestration" })).not.toBeInTheDocument();
  });

  it("renders the interactive 4-stage Multi-Agent Engineering Pipeline and updates the technical readout on click and hover", () => {
    render(<About />);

    const pipeline = screen.getByRole("region", { name: "Multi-Agent Engineering Pipeline" });
    const node01 = within(pipeline).getByRole("button", { name: /Architecture & Spec/i });
    const node02 = within(pipeline).getByRole("button", { name: /Multi-Agent Execution/i });
    const node03 = within(pipeline).getByRole("button", { name: /GitHub Repo & Diff Review/i });
    const node04 = within(pipeline).getByRole("button", { name: /Production Flagship/i });

    expect(node01).toHaveTextContent(/Gemini/i);
    expect(node01).toHaveTextContent(/ChatGPT/i);
    expect(node02).toHaveTextContent(/Bolt/i);
    expect(node02).toHaveTextContent(/Lovable/i);
    expect(node02).toHaveTextContent(/Kilo Code/i);
    expect(node02).toHaveTextContent(/Codex/i);
    expect(node02).toHaveTextContent(/Mai Code 2 Flash/i);
    expect(node02).toHaveTextContent(/Google AI Studio/i);
    expect(node03).toHaveTextContent(/GitHub Copilot/i);
    expect(node04).toHaveTextContent(/Verified Builds/i);
    expect(node04).not.toHaveTextContent(/Lighthouse/i);

    // Defaults to inspecting Node 02
    expect(node02).toHaveAttribute("aria-pressed", "true");
    expect(
      within(pipeline).getByText(/Bolt & Lovable prototype UI flows; Kilo Code \(17 models\), Codex & Mai Code 2 Flash/i),
    ).toBeInTheDocument();

    // Hovering Node 01 highlights it and updates the technical detail readout
    fireEvent.mouseEnter(node01);
    expect(node01).toHaveAttribute("aria-pressed", "true");
    expect(node02).toHaveAttribute("aria-pressed", "false");
    expect(
      within(pipeline).getByText(/Gemini & ChatGPT define system architecture, data contracts/i),
    ).toBeInTheDocument();

    // Clicking Node 04 highlights it and updates the readout
    fireEvent.click(node04);
    expect(node04).toHaveAttribute("aria-pressed", "true");
    expect(
      within(pipeline).getByText(/Lazy-loaded 3D scenes, smooth compositor motion, and automated test checks/i),
    ).toBeInTheDocument();
  });
});

describe("Section 04 — Interactive Grade Filter & LogiQuids Percentile Bar", () => {
  it("renders All Grades, Grade 5, Grade 6, and Grade 7 tabs, shows LogiQuids Top 0.12% percentile bar, and filters Olympiad cards accurately", () => {
    render(<Olympiads />);

    const tablist = screen.getByRole("tablist", { name: "Filter olympiads by grade" });
    const allTab = within(tablist).getByRole("tab", { name: /All Grades/i });
    const grade5Tab = within(tablist).getByRole("tab", { name: /Grade 5/i });
    const grade6Tab = within(tablist).getByRole("tab", { name: /Grade 6/i });
    const grade7Tab = within(tablist).getByRole("tab", { name: /Grade 7/i });

    expect(allTab).toHaveAttribute("aria-selected", "true");

    // LogiQuids flagship percentile card visible in All Grades
    expect(screen.getAllByText(/89th/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/75,467/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Top 0.12% Nationally")).toBeInTheDocument();
    const progressbar = screen.getByRole("progressbar", { name: /LogiQuids 2024 national percentile/i });
    expect(progressbar).toHaveAttribute("aria-valuenow", "99.88");

    // All 5 grade-level Olympiad entries visible under All Grades
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByText("NSO")).toBeInTheDocument();
    expect(within(panel).getByText("IEO")).toBeInTheDocument();
    expect(within(panel).getByText("ICSO")).toBeInTheDocument();
    expect(within(panel).getAllByText("ISOCSEA")).toHaveLength(2);

    // Filtering to Grade 5 shows NSO only
    fireEvent.click(grade5Tab);
    expect(grade5Tab).toHaveAttribute("aria-selected", "true");
    expect(within(panel).getByText("NSO")).toBeInTheDocument();
    expect(within(panel).queryByText("IEO")).not.toBeInTheDocument();
    expect(within(panel).queryByText("ICSO")).not.toBeInTheDocument();

    // Filtering to Grade 7 shows ICSO + ISOCSEA Silver
    fireEvent.click(grade7Tab);
    expect(grade7Tab).toHaveAttribute("aria-selected", "true");
    expect(within(panel).getByText("ICSO")).toBeInTheDocument();
    expect(within(panel).getByText("ISOCSEA")).toBeInTheDocument();
    expect(within(panel).queryByText("NSO")).not.toBeInTheDocument();

    // Filtering to Grade 6 shows IEO + ISOCSEA Bronze
    fireEvent.click(grade6Tab);
    expect(grade6Tab).toHaveAttribute("aria-selected", "true");
    expect(within(panel).getByText("IEO")).toBeInTheDocument();
    expect(within(panel).getByText("ISOCSEA")).toBeInTheDocument();
    expect(within(panel).queryByText("ICSO")).not.toBeInTheDocument();
  });
});

describe("SocialDock — Collapsible & Expandable Sidebar", () => {
  it("starts collapsed by default and expands/collapses the social links sidebar on toggle click", () => {
    render(<SocialDock />);

    const expandBtn = screen.getByRole("button", { name: "Expand social links" });
    expect(expandBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "GitHub profile" })).not.toBeInTheDocument();

    fireEvent.click(expandBtn);

    const collapseBtn = screen.getByRole("button", { name: "Collapse social links" });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "GitHub profile" })).toBeInTheDocument();

    fireEvent.click(collapseBtn);

    expect(screen.getByRole("button", { name: "Expand social links" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(screen.queryByRole("link", { name: "GitHub profile" })).not.toBeInTheDocument();
  });
});

describe("Section 03 — Top 5 Flagship Achievements (5-Card Luxury Bento Grid)", () => {
  it("renders a clean 5-card luxury Bento Grid displaying only the top 5 flagship achievements with zero duplicates", () => {
    const { container } = render(<Achievements />);
    const region = screen.getByRole("region", { name: "Top 5 flagship achievements" });
    const cards = within(region).getAllByRole("article");
    expect(cards).toHaveLength(5);

    for (const expected of [
      "HridhAi Hackathon 2026",
      "Chess.com Club Software",
      "The Codex",
      "ISOCSEA & LogiQuids",
      "Brilliant Trophy Junior",
    ]) {
      expect(screen.getByRole("heading", { level: 3, name: expected })).toBeInTheDocument();
    }

    expect(screen.getByText(/LogiQuids 2024: 89th of 75,467/i)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "LogiQuids 2024" })).not.toBeInTheDocument();

    for (const removed of [
      "SOF Olympiads",
      "Inter-house Chess",
      "TGS Model United Nations",
      "Community Basketball",
    ]) {
      expect(screen.queryByText(removed)).not.toBeInTheDocument();
    }

    expect(container.querySelector(".spine-blade")).toBeNull();
    expect(container.querySelector(".drum-stage")).toBeNull();
  });

  it("renders Section 06 Leadership as a synchronized 3D rotating cube + 4-Card Leadership Dossier with two-way sync", () => {
    const { container } = render(<Leadership />);
    expect(container.querySelectorAll("article")).toHaveLength(4);
    expect(container.querySelector(".scroll-runway-leadership")).not.toBeNull();

    const cube = screen.getByRole("region", { name: "Leadership 3D rotating cube" });
    const dossier = screen.getByRole("tablist", { name: "Leadership dossier" });
    const pillars = within(dossier).getAllByRole("tab");
    expect(pillars).toHaveLength(4);
    expect(pillars[0]).toHaveAttribute("aria-selected", "true");

    expect(screen.queryByRole("button", { name: /90°|180°|270°/i })).not.toBeInTheDocument();
    expect(screen.queryByText("90°")).not.toBeInTheDocument();
    expect(screen.queryByText("180°")).not.toBeInTheDocument();
    expect(screen.queryByText("270°")).not.toBeInTheDocument();

    const nextFaceBtn = screen.getByRole("button", { name: /Next Face/i });
    fireEvent.click(nextFaceBtn);
    expect(pillars[1]).toHaveAttribute("aria-selected", "true");

    fireEvent.click(nextFaceBtn);
    expect(pillars[2]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(cube, { key: "ArrowRight" });
    expect(pillars[3]).toHaveAttribute("aria-selected", "true");

    // Verify window-level ArrowLeft works on Section 06
    cube.focus();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(pillars[2]).toHaveAttribute("aria-selected", "true");

    // Two-way sync: clicking a Dossier card rotates the 3D cube to that face
    const firstPillar = pillars[0];
    expect(firstPillar).toBeDefined();
    if (firstPillar) fireEvent.click(firstPillar);
    expect(pillars[0]).toHaveAttribute("aria-selected", "true");
    expect(container.querySelector(".monolith-cube")).toHaveStyle({ "--cube-yaw": "0deg" });

    // Clicking the 3D cube advances to the next face and highlights the corresponding Dossier card
    fireEvent.click(cube);
    expect(pillars[1]).toHaveAttribute("aria-selected", "true");
    expect(pillars[1]).toHaveAttribute("tabindex", "0");
    expect(pillars[0]).toHaveAttribute("tabindex", "-1");
    expect(container.querySelector(".monolith-cube")).toHaveStyle({ "--cube-yaw": "-90deg" });

    // Arrow key navigation on dossier tab moves roving tabIndex + focus and updates aria-live status
    if (pillars[1]) {
      pillars[1].focus();
      fireEvent.keyDown(pillars[1], { key: "ArrowDown" });
    }
    expect(pillars[2]).toHaveAttribute("aria-selected", "true");
    expect(pillars[2]).toHaveAttribute("tabindex", "0");
    expect(document.activeElement).toBe(pillars[2]);
    const liveStatus = screen.getByRole("status");
    expect(liveStatus).toHaveAttribute("aria-live", "polite");
    expect(liveStatus).toHaveTextContent(/Leadership face 3 of 4/i);
  });

  it("renders Section 08 Future Projects with the Original Thriller Novel editorial spread and no Road to ACM card", () => {
    render(<Projects />);
    expect(screen.getByRole("heading", { level: 2, name: /What's next is still being built/i })).toBeInTheDocument();
    expect(screen.getByText("Active Builds & Milestones · In Progress")).toBeInTheDocument();
    expect(screen.queryByText("Coming soon")).not.toBeInTheDocument();
    expect(screen.queryByText(/Empty slot/i)).not.toBeInTheDocument();

    const region = screen.getByRole("region", { name: "Active builds and milestones in progress" });
    expect(within(region).getAllByRole("article")).toHaveLength(4);

    expect(within(region).getByText("IN WRITING")).toBeInTheDocument();
    expect(within(region).getByRole("heading", { level: 3, name: "Original Thriller Novel" })).toBeInTheDocument();
    expect(
      within(region).getByText(
        "Drafting a full-length suspense thriller focused on tight pacing, layered plotlines, and character arcs."
      )
    ).toBeInTheDocument();
    expect(within(region).getByText(/Update · 13 Dec 2026: Chapter 4 in writing/i)).toBeInTheDocument();
    expect(within(region).getByText("Near 2027 End")).toBeInTheDocument();
    expect(within(region).getByText(/Manuscript Dossier · Author Margin Notes/i)).toBeInTheDocument();

    expect(within(region).getByText("UPCOMING")).toBeInTheDocument();
    expect(
      within(region).getByRole("heading", {
        level: 3,
        name: "Chessable Course: 2000 Chess Tactics: The 0-2000 Compendium",
      }),
    ).toBeInTheDocument();
    expect(within(region).getByText(/Release date · May 20\.\./i)).toBeInTheDocument();
    expect(within(region).getByText("0–500")).toBeInTheDocument();
    expect(within(region).getByText("501–1000")).toBeInTheDocument();
    expect(within(region).getByText("1001–1500")).toBeInTheDocument();
    expect(within(region).getByText("1501–2000")).toBeInTheDocument();

    expect(within(region).getByText("IN PROGRESS")).toBeInTheDocument();
    expect(within(region).getByText("PAUSED TILL SUMMER HOLIDAYS")).toBeInTheDocument();
    expect(
      within(region).getByRole("heading", {
        level: 3,
        name: "Meta Full Stack Developer Professional Certificate",
      }),
    ).toBeInTheDocument();
    const progressbars = within(region).getAllByRole("progressbar");
    expect(progressbars).toHaveLength(2);
    expect(progressbars[0]).toHaveAttribute("aria-valuenow", "1");
    expect(progressbars[0]).toHaveAttribute("aria-valuemax", "10");
    expect(
      within(region).getByText(/Once all 10 courses are completed, the professional certificate will be completed\./i),
    ).toBeInTheDocument();

    expect(
      within(region).getByRole("heading", {
        level: 3,
        name: "Road to Arena FIDE Master (AFM)",
      }),
    ).toBeInTheDocument();
    expect(progressbars[1]).toHaveAttribute("aria-valuenow", "0");
    expect(progressbars[1]).toHaveAttribute("aria-valuemax", "2");
    expect(within(region).getByText("Reach 1400+ rating")).toBeInTheDocument();
    expect(within(region).getByText("Play 50 games above 1400 rating")).toBeInTheDocument();
    expect(within(region).getByText(/Expected completion · April 2027/i)).toBeInTheDocument();

    expect(within(region).queryByText("ACM TIER UNLOCKED")).not.toBeInTheDocument();
    expect(
      within(region).queryByRole("heading", {
        level: 3,
        name: /FIDE Online Arena — Arena Candidate Master/i,
      }),
    ).not.toBeInTheDocument();
    expect(within(region).queryByText(/50 GAMES · ACM TITLE/i)).not.toBeInTheDocument();

    const readBtn = within(region).getByRole("button", { name: /Read Prologue · ~4 min read/i });
    expect(readBtn).toHaveAttribute("data-cursor", "READ");
  });

  it("lazy-loads and opens the book-styled Prologue reader modal with full manuscript, scroll lock, and ESC/close dismissal", async () => {
    render(<Projects />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const readBtn = screen.getByRole("button", { name: /Read Prologue · ~4 min read/i });
    fireEvent.click(readBtn);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(document.body.style.overflow).toBe("hidden");

    expect(within(dialog).getByRole("heading", { level: 2, name: "PROLOGUE" })).toBeInTheDocument();
    expect(within(dialog).getByText("Before the Silence")).toBeInTheDocument();
    expect(within(dialog).getByText(/We built New Hyderabad to protect its people/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/The security administrator looked through the glass one final time/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/ORANGE ALERT — UNAUTHORIZED NETWORK ACTIVITY DETECTED/i)).toBeInTheDocument();
    expect(within(dialog).getByText("THE COMMAND CENTRE")).toBeInTheDocument();
    expect(within(dialog).getByText("More chapters in progress · Full manuscript underway")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");

    fireEvent.click(readBtn);
    const reopened = await screen.findByRole("dialog");

    // Typography scale control persists in localStorage
    const scaleGroup = within(reopened).getByRole("group", { name: "Typography scale" });
    const largeBtn = within(scaleGroup).getByRole("button", { name: "Large text size" });
    fireEvent.click(largeBtn);
    expect(largeBtn).toHaveAttribute("aria-pressed", "true");
    expect(reopened).toHaveAttribute("data-font-scale", "large");
    expect(window.localStorage.getItem("sts-prologue-font-scale")).toBe("large");

    // Focus Mode toggle dims chrome cleanly
    const focusBtn = within(reopened).getByRole("button", { name: /Focus/i });
    fireEvent.click(focusBtn);
    expect(focusBtn).toHaveAttribute("aria-pressed", "true");
    expect(reopened).toHaveAttribute("data-focus-mode", "on");

    // Classified Dossier drawer toggles open with structured world files & margin notes
    const dossierBtn = within(reopened).getByRole("button", { name: /^Dossier$/i });
    fireEvent.click(dossierBtn);
    expect(dossierBtn).toHaveAttribute("aria-expanded", "true");
    const dossier = within(reopened).getByRole("complementary", { name: "Classified world dossier" });
    expect(within(dossier).getByText("New Hyderabad")).toBeInTheDocument();
    expect(within(dossier).getByText("The Security Administrator")).toBeInTheDocument();
    expect(within(dossier).getByText("The Silver Tie Clip")).toBeInTheDocument();
    expect(within(dossier).getByText("The Command Centre")).toBeInTheDocument();

    // Confirm strictly Obsidian dark reading room with no light/paper theme toggle
    expect(within(reopened).queryByRole("button", { name: /Paper|Sepia|Light/i })).not.toBeInTheDocument();

    fireEvent.click(within(reopened).getByRole("button", { name: "Close prologue reader" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    window.localStorage.clear();
  });

  it("renders all five Beyond Academics cards with zero school or Gaudium references", () => {
    const { container } = render(<Beyond />);
    expect(container.querySelectorAll("article")).toHaveLength(5);

    for (const heading of [
      "Diplomathon",
      "Basketball",
      "Graphic Design Contest",
      "Kautuka",
      "Youth Parliament",
    ]) {
      expect(screen.getByRole("heading", { level: 3, name: heading })).toBeInTheDocument();
    }

    expect(screen.getByText(/capillary action/i)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/gaudium|\bschool\b|\btgs\b|interviews by teachers/i);

    expect(screen.queryByRole("button", { name: /^Grid$/i })).not.toBeInTheDocument();
    const deck = screen.getByRole("region", { name: "Beyond Academics 3D card deck" });
    const diplomathonTab = screen.getByRole("tab", { name: "Diplomathon" });
    const basketballTab = screen.getByRole("tab", { name: "Basketball" });
    expect(diplomathonTab).toHaveAttribute("aria-selected", "true");
    expect(diplomathonTab).toHaveAttribute("tabindex", "0");
    expect(basketballTab).toHaveAttribute("tabindex", "-1");

    fireEvent.keyDown(deck, { key: "ArrowRight" });
    expect(basketballTab).toHaveAttribute("aria-selected", "true");
    expect(basketballTab).toHaveAttribute("tabindex", "0");
    expect(diplomathonTab).toHaveAttribute("tabindex", "-1");
    const deckLive = screen.getByRole("status");
    expect(deckLive).toHaveAttribute("aria-live", "polite");
    expect(deckLive).toHaveTextContent(/Beyond Academics card 2 of 5: Basketball/i);

    fireEvent.keyDown(deck, { key: "ArrowLeft" });
    expect(diplomathonTab).toHaveAttribute("aria-selected", "true");
  });

  it("applies distinct directional chapter choreography and overflow-x-clip across Sections 02 through 08", () => {
    const { container } = render(
      <>
        <About />
        <Achievements />
        <Olympiads />
        <Beyond />
        <Projects />
      </>,
    );

    // Section 02: Right-to-Left Editorial Slide + Gold Hairline Wipe
    const aboutSection = container.querySelector("section#about");
    expect(aboutSection).toHaveAttribute("data-choreography", "editorial-rtl");
    expect(aboutSection?.className).toContain("overflow-x-clip");
    expect(aboutSection?.querySelector(".reveal-editorial-rtl")).toBeTruthy();
    expect(aboutSection?.querySelector(".heading-wipe-gold .chapter-editorial-wipe")).toBeTruthy();

    // Section 03: Left-to-Right Staggered Cascade (70ms card stagger)
    const achSection = container.querySelector("section#achievements");
    expect(achSection).toHaveAttribute("data-choreography", "cascade-ltr");
    const achCards = achSection?.querySelectorAll("[role='region'] > .reveal-cascade-ltr");
    expect(achCards?.length).toBe(5);
    expect((achCards?.[1] as HTMLElement | undefined)?.style.getPropertyValue("--d")).toBe("70ms");
    expect((achCards?.[2] as HTMLElement | undefined)?.style.getPropertyValue("--d")).toBe("140ms");

    // Section 04: Vertical Architectural Shutter Unfold
    const olySection = container.querySelector("section#olympiads");
    expect(olySection).toHaveAttribute("data-choreography", "shutter-unfold");
    expect(olySection?.querySelectorAll(".reveal-shutter-unfold").length).toBeGreaterThanOrEqual(4);

    // Section 07: Diagonal Mosaic Assembly (55ms rapid stagger)
    const beyondSection = container.querySelector("section#beyond");
    expect(beyondSection).toHaveAttribute("data-choreography", "mosaic-diagonal");
    const mosaicTiles = beyondSection?.querySelectorAll(".choreo-mosaic-tile");
    expect(mosaicTiles?.length).toBe(5);
    expect(mosaicTiles?.[0]).toHaveAttribute("data-mosaic-side", "left");
    expect(mosaicTiles?.[1]).toHaveAttribute("data-mosaic-side", "right");
    expect((mosaicTiles?.[1] as HTMLElement | undefined)?.style.getPropertyValue("--mosaic-delay")).toBe("55ms");

    // Section 08: Curtain Drop & Redline Reveal + Rise Below
    const projSection = container.querySelector("section#projects");
    expect(projSection).toHaveAttribute("data-choreography", "curtain-redline");
    expect(projSection?.querySelector(".reveal-curtain-drop")).toBeTruthy();
    expect(projSection?.querySelector(".heading-wipe-redline .chapter-editorial-wipe")).toBeTruthy();
    expect(projSection?.querySelectorAll(".reveal-rise-below").length).toBe(4);
  });
});
