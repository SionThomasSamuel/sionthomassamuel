import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INTRO_DURATION_MS, INTRO_EXIT_MS } from "@/components/experience/motion";
import { Preloader, RevealFlash } from "./Preloader";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Initial portfolio loading", () => {
  it("runs the 6-second architectural counter sequence and curtains smoothly upward", () => {
    const revealStart = vi.fn();
    render(<Preloader onRevealStart={revealStart} />);
    expect(screen.getByRole("status")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(INTRO_DURATION_MS - 1);
    });
    expect(screen.getByRole("status")).not.toHaveClass("is-leaving");
    expect(revealStart).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole("status")).toHaveClass("is-leaving");
    expect(revealStart).toHaveBeenCalledOnce();

    act(() => {
      vi.advanceTimersByTime(INTRO_EXIT_MS);
    });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("lets visitors skip immediately and invokes onComplete once", () => {
    const complete = vi.fn();
    render(<Preloader onComplete={complete} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip to site" }));
    act(() => {
      vi.advanceTimersByTime(INTRO_EXIT_MS);
    });
    expect(screen.queryByRole("status")).toBeNull();
    expect(complete).toHaveBeenCalledOnce();
  });

  it("supports Escape without blocking body scrolling", () => {
    document.body.style.overflow = "auto";
    render(<Preloader />);
    expect(document.body.style.overflow).toBe("auto");
    fireEvent.keyDown(document, { key: "Escape" });
    act(() => {
      vi.advanceTimersByTime(INTRO_EXIT_MS);
    });
    expect(screen.queryByRole("status")).toBeNull();
    expect(document.body.style.overflow).toBe("auto");
  });

  it("notifies completion only once even when its callback changes", () => {
    const first = vi.fn();
    const second = vi.fn();
    const view = render(<Preloader onComplete={first} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip to site" }));
    act(() => {
      vi.advanceTimersByTime(INTRO_EXIT_MS);
    });
    view.rerender(<Preloader onComplete={second} />);
    expect(first).toHaveBeenCalledOnce();
    expect(second).not.toHaveBeenCalled();
  });

  it("removes exit delay for reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<Preloader />);
    act(() => {
      vi.advanceTimersByTime(INTRO_DURATION_MS - 1);
    });
    expect(screen.getByRole("status")).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(2);
    });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("snaps scroll back to page 01 (top) after the curtain completes", () => {
    const scrollSpy = vi.spyOn(window, "scrollTo");
    render(<Preloader />);
    fireEvent.click(screen.getByRole("button", { name: "Skip to site" }));
    act(() => {
      vi.advanceTimersByTime(INTRO_EXIT_MS);
    });
    expect(scrollSpy).toHaveBeenCalledWith(0, 0);
  });

  it("fires the post-preloader RevealFlash lighting burst and unmounts cleanly afterward", () => {
    const { container, rerender } = render(<RevealFlash active={false} />);
    expect(container.querySelector(".reveal-flash-layer")).toBeNull();

    rerender(<RevealFlash active={true} />);
    expect(container.querySelector(".reveal-flash-layer")).not.toBeNull();
    expect(container.querySelector(".reveal-flash-bolts")).not.toBeNull();
    expect(container.querySelector(".reveal-flash-ring")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect(container.querySelector(".reveal-flash-layer")).toBeNull();
  });

  it("renders the bare official BrandMark with zero circular gimbals, dials, shards, or medallions", () => {
    const { container } = render(<Preloader />);
    expect(container.querySelectorAll(".official-brand-mark")).toHaveLength(1);
    expect(container.querySelector(".preloader-gimbal")).toBeNull();
    expect(container.querySelector(".preloader-dial")).toBeNull();
    expect(container.querySelector(".preloader-shard")).toBeNull();
    expect(container.querySelector(".preloader-medallion")).toBeNull();
    expect(container.querySelector(".preloader-canvas-3d")).toBeNull();
  });
});