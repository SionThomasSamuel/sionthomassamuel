import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { About } from "@/components/portfolio/AboutSection";
import { Beyond, Footer } from "@/components/portfolio/BelowFoldSections";
import { ChessBoard } from "@/components/portfolio/ChessBoard";
import { Hero } from "@/components/portfolio/Hero";
import { Navigation } from "@/components/portfolio/Navigation";
import { ProjectShowcase } from "@/components/portfolio/ProjectShowcase";

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  if (typeof globalThis.ResizeObserver === "undefined") {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  }
  if (typeof window.PointerEvent === "undefined") {
    class MockPointerEvent extends MouseEvent {
      pointerId: number;
      pointerType: string;
      constructor(type: string, params: PointerEventInit = {}) {
        super(type, params);
        this.pointerId = params.pointerId ?? 1;
        this.pointerType = params.pointerType ?? "mouse";
      }
    }
    vi.stubGlobal("PointerEvent", MockPointerEvent);
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("SOTD interactive upgrades", () => {
  it("wires Hero identity chips to contextual focus summaries and stat cells to chapter anchors", () => {
    const { container } = render(<Hero />);

    const statLinks = Array.from(container.querySelectorAll<HTMLAnchorElement>(".stat-cell"));
    expect(statLinks).toHaveLength(4);
    expect(statLinks.map((el) => el.getAttribute("href"))).toEqual([
      "#achievements",
      "#leadership",
      "#chess",
      "#olympiads",
    ]);

    expect(screen.queryByRole("region", { name: /focus summary/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Competitive Chess" }));

    const spotlight = screen.getByRole("region", { name: "Competitive Chess focus summary" });
    expect(spotlight).toHaveTextContent(/FIDE Arena Candidate Master \(ACM\)/i);
    expect(spotlight).toHaveTextContent(/11,700\+ online games/i);
    expect(within(spotlight).getByRole("link", { name: /05 · Chess/i })).toHaveAttribute("href", "#chess");
  });

  it("updates the About 3-pillar evidence readout when switching Technology, Strategy, and Leadership", () => {
    render(<About />);

    expect(screen.getByText(/ClauseGuard \(1st Place, Microsoft & The Garage\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /02 Strategy/i }));
    expect(screen.getByText(/FIDE Arena Candidate Master \(ACM\), 11,700\+ competitive chess games/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /03 Leadership/i }));
    expect(screen.getByText(/Co-founded FTJL across 60\+ clubs/i)).toBeInTheDocument();
  });

  it("provides a resilient ClauseGuard preview defaulting to Capture with a Live toggle", () => {
    render(<ProjectShowcase />);

    const captureBtn = screen.getByRole("button", { name: "Capture" });
    expect(captureBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByAltText(/ClauseGuard website showing its contract/i)).toBeInTheDocument();

    const liveBtn = screen.getByRole("button", { name: "Live" });
    fireEvent.click(liveBtn);
    expect(liveBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Connecting to live workspace/i)).toBeInTheDocument();
    expect(screen.getByTitle("ClauseGuard live preview")).toBeInTheDocument();
  });

  it("supports horizontal touch/pointer swipe gestures on the Beyond Academics 3D card deck", () => {
    const { container } = render(<Beyond />);
    const stage = container.querySelector(".deck-stage")!;

    expect(screen.getByRole("tab", { name: "Diplomathon" })).toHaveAttribute("aria-selected", "true");

    fireEvent.pointerDown(stage, { clientX: 300, clientY: 200 });
    fireEvent.pointerUp(stage, { clientX: 180, clientY: 204 });
    expect(screen.getByRole("tab", { name: "Basketball" })).toHaveAttribute("aria-selected", "true");

    fireEvent.pointerDown(stage, { clientX: 160, clientY: 200 });
    fireEvent.pointerUp(stage, { clientX: 280, clientY: 198 });
    expect(screen.getByRole("tab", { name: "Diplomathon" })).toHaveAttribute("aria-selected", "true");
  });

  it("opens the Command Palette via Cmd/Ctrl+K, exposes PFP-sized favicon download, and filters chapters", async () => {
    render(<Navigation />);

    expect(screen.queryByPlaceholderText(/Jump to chapter/i)).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const input = await screen.findByPlaceholderText(/Jump to chapter/i);
    expect(input).toBeInTheDocument();

    expect(screen.getByText(/Download PFP-Sized Favicon/i)).toBeInTheDocument();
    expect(screen.getByText(/Download Full-Size Favicon/i)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Stockfish" } });
    expect(screen.getByText("Play Chess vs Stockfish Engine")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Anastasia" } });
    expect(screen.getByText("Anastasia's Mate")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "ISOCSEA" } });
    expect(screen.getByText("ISOCSEA · Silver Medal")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Gaudium Inter-arena" } });
    expect(screen.getByText("Gaudium Inter-arena")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
  });

  it("launches a specific tactical puzzle on ChessBoard when receiving sts:chess-puzzle", () => {
    render(<ChessBoard />);

    expect(screen.getByRole("heading", { name: "The Opera Game Finish" })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new CustomEvent("sts:chess-puzzle", { detail: { index: 1 } }));
    });

    expect(screen.getByRole("heading", { name: "Anastasia's Mate" })).toBeInTheDocument();
  });

  it("renders the Stockfish live evaluation bar and supports piece drag-and-drop", () => {
    const { container } = render(<ChessBoard />);

    const evalMeter = screen.getByRole("meter", { name: "Position evaluation" });
    expect(evalMeter).toHaveAttribute("aria-valuetext", "White M2");

    // Drag Qb3 -> b8 to play 1. Qb8+!
    const fromSq = container.querySelector('[data-square="b3"]')!;
    const toSq = container.querySelector('[data-square="b8"]')!;
    const origElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = vi.fn(() => toSq);

    try {
      fireEvent.pointerDown(fromSq, { button: 0, clientX: 100, clientY: 200 });
      act(() => {
        fireEvent.pointerMove(window, { clientX: 100, clientY: 80 });
      });
      act(() => {
        fireEvent.pointerUp(window, { clientX: 100, clientY: 80 });
      });
    } finally {
      document.elementFromPoint = origElementFromPoint;
    }

    expect(screen.getByText(/1\. Qb8\+! Black must capture/i)).toBeInTheDocument();
    expect(evalMeter).toHaveAttribute("aria-valuetext", "White M1");
  });

  it("renders a clean Footer with city, Index, Replay Intro, PFP favicon download, and no AI boilerplate", () => {
    const replaySpy = vi.fn();
    window.addEventListener("sts:replay-intro", replaySpy);

    render(<Footer />);
    expect(screen.getByText("Hyderabad, India")).toBeInTheDocument();
    expect(screen.queryByText(/TanStack Start/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/M Sound/i)).not.toBeInTheDocument();
    expect(screen.getByText("SION THOMAS SAMUEL")).toBeInTheDocument();

    const pfpDownload = screen.getByRole("link", { name: /Download Favicon PFP/i });
    expect(pfpDownload).toHaveAttribute("href", "/sion-favicon-pfp.png");
    expect(pfpDownload).toHaveAttribute("download", "sion-favicon-pfp.png");

    fireEvent.click(screen.getByRole("button", { name: /Replay Intro/i }));
    expect(replaySpy).toHaveBeenCalledOnce();
    window.removeEventListener("sts:replay-intro", replaySpy);
  });
});
