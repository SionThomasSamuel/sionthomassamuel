/**
 * Zero-dependency inertial scroll-wheel drive & shared 3D scroll physics store.
 * - Converts discrete desktop mouse-wheel notches into silky, damped momentum
 *   while transparently respecting iframes, scrollable panels, keyboard/scrollbar
 *   navigation, mobile touch, calm mode, and prefers-reduced-motion.
 * - Runs on the single unified rAF ticker (`rafTicker`) with automatic sleep at rest.
 * - Publishes live normalized progress, velocity, and warp energy to a shared
 *   mutable singleton (`scrollPhysics`) so Three.js, post-processing, and 2D
 *   atmosphere layers react at 60–120fps with zero React re-renders.
 */

import { registerRafTask } from "./rafTicker";
import { writeSceneMotion } from "@/types/sceneState";

export interface ScrollPhysicsState {
  scrollY: number;
  targetY: number;
  maxScroll: number;
  progress: number;
  /** Signed instantaneous/damped velocity normalized roughly to [-1.8, 1.8]. */
  normVelocity: number;
  /** Smooth magnitude of scroll speed [0..1.8] for 3D warp, FOV, and bloom. */
  absSpeed: number;
  /** Raw velocity in pixels per second. */
  velocityPx: number;
  direction: 1 | -1;
  isWheelDriving: boolean;
}

export const scrollPhysics: ScrollPhysicsState = {
  scrollY: 0,
  targetY: 0,
  maxScroll: 1,
  progress: 0,
  normVelocity: 0,
  absSpeed: 0,
  velocityPx: 0,
  direction: 1,
  isWheelDriving: false,
};

let activeController: {
  scrollToY: (y: number) => void;
  syncFromNative: () => void;
} | null = null;

/** Programmatically glide to a vertical coordinate through the inertial engine. */
export function inertialScrollTo(y: number) {
  if (typeof window === "undefined") return;
  if (activeController) {
    activeController.scrollToY(y);
  } else {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
  }
}

/** Programmatically glide to an anchor element id (e.g. "about", "chess"). */
export function inertialScrollToId(id: string) {
  if (typeof document === "undefined") return;
  const clean = id.replace(/^#/, "");
  if (clean === "home") {
    inertialScrollTo(0);
    return;
  }
  const el = document.getElementById(clean);
  if (!el) return;
  const top = window.scrollY + el.getBoundingClientRect().top;
  inertialScrollTo(Math.max(0, top));
}

function isInsideScrollableContainer(start: EventTarget | null, deltaY: number): boolean {
  let node = start instanceof HTMLElement ? start : null;
  while (node && node !== document.body && node !== document.documentElement) {
    if (
      node.dataset["nativeScroll"] === "true" ||
      node.tagName === "IFRAME" ||
      node.getAttribute("role") === "dialog"
    ) {
      return true;
    }
    const style = window.getComputedStyle(node);
    const oy = style.overflowY;
    if ((oy === "auto" || oy === "scroll") && node.scrollHeight > node.clientHeight + 2) {
      const canScrollDown = deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1;
      const canScrollUp = deltaY < 0 && node.scrollTop > 1;
      if (canScrollDown || canScrollUp) return true;
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Mounts the inertial scroll-wheel drive engine and live scroll-physics updater
 * on the unified rAF ticker. Returns a clean teardown function.
 */
export function mountInertialScroll(opts: { enabled: boolean }): () => void {
  if (typeof window === "undefined" || import.meta.env.MODE === "test") {
    return () => {};
  }

  let lastNativeTime = 0;
  let currentY = window.scrollY;
  let targetY = window.scrollY;
  let lastWrittenY = window.scrollY;
  let animating = false;
  let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  const measure = () => {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollPhysics.maxScroll = maxScroll;
    targetY = Math.max(0, Math.min(maxScroll, targetY));
    scrollPhysics.targetY = targetY;
    scrollPhysics.progress = maxScroll > 0 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;
    writeSceneMotion(scrollPhysics.progress, scrollPhysics.normVelocity);
  };
  measure();

  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
  ro?.observe(document.documentElement);
  window.addEventListener("resize", measure, { passive: true });

  const syncPhysics = (nextY: number, dt: number, driving: boolean) => {
    const dy = nextY - scrollPhysics.scrollY;
    const rawVelPx = dt > 0 ? dy / dt : 0;
    const rawNorm = Math.max(-1.8, Math.min(1.8, rawVelPx / 2100));
    const blend = 1 - Math.exp(-8.5 * Math.max(dt, 0.008));

    scrollPhysics.scrollY = nextY;
    scrollPhysics.targetY = targetY;
    scrollPhysics.maxScroll = maxScroll;
    scrollPhysics.progress = maxScroll > 0 ? Math.max(0, Math.min(1, nextY / maxScroll)) : 0;
    scrollPhysics.velocityPx += (rawVelPx - scrollPhysics.velocityPx) * blend;
    scrollPhysics.normVelocity += (rawNorm - scrollPhysics.normVelocity) * blend;
    scrollPhysics.absSpeed += (Math.abs(scrollPhysics.normVelocity) - scrollPhysics.absSpeed) * blend;
    if (Math.abs(dy) > 0.2) scrollPhysics.direction = dy > 0 ? 1 : -1;
    scrollPhysics.isWheelDriving = driving;
    writeSceneMotion(scrollPhysics.progress, scrollPhysics.normVelocity);
  };

  const task = registerRafTask(
    (dt) => {
      if (animating && opts.enabled) {
        const ease = 1 - Math.exp(-10.5 * dt);
        const diff = targetY - currentY;
        currentY += diff * ease;

        if (Math.abs(diff) < 0.45) {
          currentY = targetY;
          animating = false;
        }

        lastWrittenY = currentY;
        window.scrollTo({ top: currentY, behavior: "instant" as ScrollBehavior });
        syncPhysics(currentY, dt, animating);
      } else {
        const decay = Math.exp(-7.5 * dt);
        scrollPhysics.velocityPx *= decay;
        scrollPhysics.normVelocity *= decay;
        scrollPhysics.absSpeed *= decay;
        scrollPhysics.isWheelDriving = false;
        writeSceneMotion(scrollPhysics.progress, scrollPhysics.normVelocity);
      }

      if (!animating && scrollPhysics.absSpeed <= 0.004) {
        scrollPhysics.velocityPx = 0;
        scrollPhysics.normVelocity = 0;
        scrollPhysics.absSpeed = 0;
        writeSceneMotion(scrollPhysics.progress, 0);
        task.sleep();
      }
    },
    { priority: 0, startActive: false },
  );

  const onWheel = (e: WheelEvent) => {
    if (!opts.enabled) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.body.style.overflow === "hidden") return;
    if (isInsideScrollableContainer(e.target, e.deltaY)) return;

    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 34;
    else if (e.deltaMode === 2) dy *= window.innerHeight * 0.85;
    if (Math.abs(dy) < 0.5) return;

    e.preventDefault();
    if (!animating) {
      currentY = window.scrollY;
      targetY = currentY;
    }
    const multiplier = e.deltaMode === 1 ? 1.18 : 1.05;
    targetY = Math.max(0, Math.min(maxScroll, targetY + dy * multiplier));
    animating = true;
    task.wake();
  };

  const onNativeScroll = () => {
    const sy = window.scrollY;
    if (Math.abs(sy - lastWrittenY) > 2.5) {
      const now = performance.now();
      const dt =
        lastNativeTime > 0 ? Math.min(0.05, Math.max(0.008, (now - lastNativeTime) / 1000)) : 0.016;
      lastNativeTime = now;
      currentY = sy;
      targetY = sy;
      lastWrittenY = sy;
      animating = false;
      syncPhysics(sy, dt, false);
      task.wake();
    }
  };

  const onKeyCancel = (e: KeyboardEvent) => {
    if (
      e.key === "ArrowDown" ||
      e.key === "ArrowUp" ||
      e.key === "PageDown" ||
      e.key === "PageUp" ||
      e.key === "Home" ||
      e.key === "End" ||
      e.key === " "
    ) {
      animating = false;
      currentY = window.scrollY;
      targetY = window.scrollY;
    }
  };

  activeController = {
    scrollToY: (y: number) => {
      measure();
      const clamped = Math.max(0, Math.min(maxScroll, y));
      if (!opts.enabled) {
        window.scrollTo({ top: clamped, behavior: "auto" });
        currentY = clamped;
        targetY = clamped;
        lastWrittenY = clamped;
        scrollPhysics.scrollY = clamped;
        scrollPhysics.targetY = clamped;
        scrollPhysics.progress = maxScroll > 0 ? Math.max(0, Math.min(1, clamped / maxScroll)) : 0;
        writeSceneMotion(scrollPhysics.progress, 0);
        return;
      }
      currentY = window.scrollY;
      targetY = clamped;
      animating = true;
      task.wake();
    },
    syncFromNative: () => {
      const sy = window.scrollY;
      currentY = sy;
      targetY = sy;
      lastWrittenY = sy;
      animating = false;
      scrollPhysics.scrollY = sy;
      scrollPhysics.targetY = sy;
      scrollPhysics.progress = maxScroll > 0 ? Math.max(0, Math.min(1, sy / maxScroll)) : 0;
      writeSceneMotion(scrollPhysics.progress, scrollPhysics.normVelocity);
    },
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("scroll", onNativeScroll, { passive: true });
  window.addEventListener("keydown", onKeyCancel, { passive: true });

  return () => {
    task.dispose();
    scrollPhysics.isWheelDriving = false;
    activeController = null;
    ro?.disconnect();
    window.removeEventListener("resize", measure);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("scroll", onNativeScroll);
    window.removeEventListener("keydown", onKeyCancel);
  };
}
