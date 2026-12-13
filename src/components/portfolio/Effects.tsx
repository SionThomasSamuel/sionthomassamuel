import { useEffect, useRef, useState } from "react";
import { ArrowUp, Volume2, VolumeX } from "lucide-react";
import { usePortfolioMotion } from "@/components/experience/MotionProvider";
import { isLowEndOrAuditEnvironment } from "@/lib/idlePrefetch";
import { registerRafTask } from "@/lib/rafTicker";
import { inertialScrollTo, mountInertialScroll, scrollPhysics } from "@/lib/scrollPhysics";
import { soundEngine, type SoundState } from "@/lib/sound";

/** Every card surface across the site gets the kinetic tilt + spotlight wrapper. */
export const KINETIC_CARD_SELECTOR =
  ".tilt-specular, .glass-card:not(.fixed), .spatial-card, .lift, .bento-spotlight, .showcase-panel, .milestone-card, .tactile-surface, .kinetic-card";

/** Lazily injects the cursor-tracking champagne border + specular spotlight layer without forced layout reads. */
function ensureKinetic(el: HTMLElement) {
  if (el.dataset["kinetic"]) return;
  el.dataset["kinetic"] = "true";
  const spot = document.createElement("span");
  spot.className = "kinetic-spot";
  spot.setAttribute("aria-hidden", "true");
  el.appendChild(spot);
}

/**
 * Global pointer, horological precision magnetic cursor reticle, Web Audio cursor foley toggle,
 * cached-rect 3D specular card tilt, click shockwaves, and 1.5px champagne scroll progress hairline.
 * All animation loops run on the single unified rAF ticker with zero idle CPU and zero React re-renders.
 */
export function Effects() {
  const bar = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const topBtnRef = useRef<HTMLAnchorElement>(null);
  const sfxDockRef = useRef<HTMLButtonElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorRingRef = useRef<HTMLDivElement>(null);
  const cursorPillRef = useRef<HTMLDivElement>(null);
  const cursorLabelRef = useRef<HTMLSpanElement>(null);
  const [audioState, setAudioState] = useState<SoundState>({
    sfxEnabled: true,
    unlocked: false,
    enabled: true,
  });
  const { paused, reduced } = usePortfolioMotion();

  useEffect(() => {
    setAudioState(soundEngine.getState());
    const unsubscribe = soundEngine.subscribe(setAudioState);
    const detachDelegation = soundEngine.attachGlobalDelegation();
    return () => {
      detachDelegation();
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const isAudit = isLowEndOrAuditEnvironment();
    const reduce = paused || reduced || isAudit;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const fine =
      !isAudit &&
      !coarse &&
      (window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
        window.matchMedia("(pointer: fine)").matches);

    const teardownInertial = mountInertialScroll({ enabled: !reduce && fine });

    let lastTiltCard: HTMLElement | null = null;
    let lastMoveTime = 0;
    let lastMagnetic: HTMLElement | null = null;
    let pendingPointerEvent: PointerEvent | null = null;
    let scrollDirty = true;
    let topVisible = false;
    let dockHidden = false;

    // Cache element rects between scrolls/resizes so mousemove never triggers repeated layout reads
    let rectCacheVersion = 0;
    let cachedCardEl: HTMLElement | null = null;
    let cachedCardRect: DOMRect | null = null;
    let cachedCardVersion = -1;
    let cachedMagEl: HTMLElement | null = null;
    let cachedMagRect: DOMRect | null = null;
    let cachedMagVersion = -1;

    const invalidateRects = () => {
      rectCacheVersion += 1;
    };

    const getCardRect = (el: HTMLElement): DOMRect => {
      if (el === cachedCardEl && cachedCardRect && cachedCardVersion === rectCacheVersion) {
        return cachedCardRect;
      }
      cachedCardEl = el;
      cachedCardRect = el.getBoundingClientRect();
      cachedCardVersion = rectCacheVersion;
      return cachedCardRect;
    };

    const getMagRect = (el: HTMLElement): DOMRect => {
      if (el === cachedMagEl && cachedMagRect && cachedMagVersion === rectCacheVersion) {
        return cachedMagRect;
      }
      cachedMagEl = el;
      cachedMagRect = el.getBoundingClientRect();
      cachedMagVersion = rectCacheVersion;
      return cachedMagRect;
    };

    const cursor = {
      vx: 0,
      vy: 0,
      mx: 0,
      my: 0,
      tx: -120,
      ty: -120,
      rx: -120,
      ry: -120,
      rot: 0,
      locked: false,
      visible: false,
      label: "",
      pressed: false,
    };

    const resolveCursorLabel = (target: HTMLElement | null): string => {
      if (!target) return "";
      const explicit = target.closest<HTMLElement>("[data-cursor]");
      if (explicit?.dataset["cursor"]) return explicit.dataset["cursor"];
      if (target.closest(".chess-board-shell, .chess-board, [data-chess]")) return "PLAY";
      if (target.closest("[draggable='true'], .monogram-surface, .artifact-king, .artifact-medals, [data-drag]"))
        return "DRAG";
      if (target.closest('a[target="_blank"], a[href^="http"]')) return "OPEN";
      if (target.closest(`[role="tab"], ${KINETIC_CARD_SELECTOR}`)) return "VIEW";
      return "";
    };

    const syncCursorDOM = () => {
      const dot = cursorDotRef.current;
      const ring = cursorRingRef.current;
      const pill = cursorPillRef.current;
      const labelEl = cursorLabelRef.current;
      if (!dot || !ring || !pill || !labelEl) return;

      const scale = cursor.pressed ? 0.84 : cursor.locked ? 1.16 : 1;
      const hasLabel = cursor.label.length > 0;

      dot.style.transform = `translate3d(${cursor.tx}px, ${cursor.ty}px, 0) scale(${hasLabel ? 0 : cursor.pressed ? 0.72 : 1})`;
      dot.style.opacity = cursor.visible ? "1" : "0";

      const speed = Math.min(1, Math.hypot(cursor.vx, cursor.vy) / 2600);
      const moveAngle = speed > 0.08 ? Math.atan2(cursor.vy, cursor.vx) : cursor.rot;
      const stretch = hasLabel ? 0.62 : scale;
      const sx = stretch * (1 + speed * 0.58);
      const sy = stretch * (1 - speed * 0.26);

      ring.style.transform = `translate3d(${(cursor.rx + cursor.mx).toFixed(2)}px, ${(cursor.ry + cursor.my).toFixed(2)}px, 0) rotate(${moveAngle.toFixed(3)}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      ring.style.opacity = cursor.visible && !hasLabel ? "1" : "0";
      ring.dataset["locked"] = cursor.locked ? "true" : "false";

      pill.style.transform = `translate3d(${(cursor.rx + cursor.mx).toFixed(2)}px, ${(cursor.ry + cursor.my).toFixed(2)}px, 0) scale(${hasLabel ? (cursor.pressed ? 0.92 : 1) : 0.8})`;
      pill.style.opacity = cursor.visible && hasLabel ? "1" : "0";

      if (hasLabel && labelEl.textContent !== cursor.label) {
        labelEl.textContent = cursor.label;
      }
    };

    type TiltSpring = {
      rx: number;
      ry: number;
      vx: number;
      vy: number;
      targetRx: number;
      targetRy: number;
      sx: number;
      sy: number;
      targetSx: number;
      targetSy: number;
      sheen: number;
      targetSheen: number;
      active: boolean;
    };

    const springs = new Map<HTMLElement, TiltSpring>();
    const STIFFNESS = 220;
    const DAMPING = 24;

    const clearTiltProps = (el: HTMLElement) => {
      delete el.dataset["tilting"];
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
      el.style.removeProperty("--sx");
      el.style.removeProperty("--sy");
      el.style.removeProperty("--sheen");
    };

    let cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const updateScrollMetrics = () => {
      cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      invalidateRects();
      scrollDirty = true;
      frameTask.wake();
    };
    const scrollObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateScrollMetrics) : null;
    scrollObserver?.observe(document.documentElement);
    window.addEventListener("resize", updateScrollMetrics, { passive: true });

    const syncScrollHairline = () => {
      const sy = window.scrollY;
      const p = cachedMaxScroll > 0 ? Math.min(1, Math.max(0, sy / cachedMaxScroll)) : 0;
      if (bar.current) {
        bar.current.style.transform = `scaleX(${p})`;
        bar.current.style.setProperty("--scroll-glow", Math.min(1, scrollPhysics.absSpeed * 1.15).toFixed(3));
      }
      const nextDockHidden = sy > cachedMaxScroll - window.innerHeight * 0.85;
      if (nextDockHidden !== dockHidden && sfxDockRef.current) {
        dockHidden = nextDockHidden;
        sfxDockRef.current.dataset["docked"] = nextDockHidden ? "hidden" : "visible";
      }
      const nextTopVisible = sy > 800;
      if (nextTopVisible !== topVisible && topBtnRef.current) {
        topVisible = nextTopVisible;
        const btn = topBtnRef.current;
        btn.dataset["visible"] = nextTopVisible ? "true" : "false";
        btn.setAttribute("aria-hidden", nextTopVisible ? "false" : "true");
        btn.tabIndex = nextTopVisible ? 0 : -1;
      }
    };

    const processPointerEvent = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      const card =
        t?.closest<HTMLElement>(
          ".glass-card, .bento-spotlight, .lift, .showcase-panel, .chess-board-shell, .monolith-wall, .tactile-surface",
        ) ?? null;

      if (e.pointerType !== "mouse") {
        hideCursor();
        if (card) {
          const cardRect = getCardRect(card);
          card.style.setProperty("--mx", `${(e.clientX - cardRect.left).toFixed(1)}px`);
          card.style.setProperty("--my", `${(e.clientY - cardRect.top).toFixed(1)}px`);
        }
        return;
      }

      const tiltCard = !reduce && fine ? (t?.closest<HTMLElement>(KINETIC_CARD_SELECTOR) ?? null) : null;
      if (tiltCard) ensureKinetic(tiltCard);
      const mag = !reduce && fine ? (t?.closest<HTMLElement>(".magnetic") ?? null) : null;

      const cardRect = card ? getCardRect(card) : null;
      const tiltRect = tiltCard ? (tiltCard === card ? cardRect : getCardRect(tiltCard)) : null;
      const magRect = mag ? getMagRect(mag) : null;

      if (!reduce && fine) {
        const now = performance.now();
        if (!cursor.visible) {
          cursor.rx = e.clientX;
          cursor.ry = e.clientY;
          cursor.visible = true;
        } else if (lastMoveTime > 0) {
          const mdt = Math.max(8, now - lastMoveTime) / 1000;
          const stepDx = e.clientX - cursor.tx;
          const stepDy = e.clientY - cursor.ty;
          cursor.vx = cursor.vx * 0.48 + (stepDx / mdt) * 0.52;
          cursor.vy = cursor.vy * 0.48 + (stepDy / mdt) * 0.52;
        }
        lastMoveTime = now;
        cursor.tx = e.clientX;
        cursor.ty = e.clientY;

        const magTarget = t?.closest<HTMLElement>(".magnetic, button, [role='tab'], a") ?? null;
        if (magTarget) {
          const r = getMagRect(magTarget);
          if (r.width < 420 && r.height < 200) {
            cursor.mx = (r.left + r.width / 2 - e.clientX) * 0.34;
            cursor.my = (r.top + r.height / 2 - e.clientY) * 0.34;
            cursor.locked = true;
          } else {
            cursor.mx = 0;
            cursor.my = 0;
            cursor.locked = false;
          }
        } else {
          cursor.mx = 0;
          cursor.my = 0;
          cursor.locked = false;
        }

        cursor.label = resolveCursorLabel(t);
        syncCursorDOM();
      }

      if (glow.current && fine && !reduce) {
        glow.current.style.opacity = "1";
        glow.current.style.transform = `translate3d(${e.clientX - 340}px, ${e.clientY - 340}px, 0)`;
      }
      if (card && cardRect) {
        card.style.setProperty("--mx", `${(e.clientX - cardRect.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(e.clientY - cardRect.top).toFixed(1)}px`);
      }
      if (reduce) return;

      if (lastTiltCard && lastTiltCard !== tiltCard) {
        const prev = springs.get(lastTiltCard);
        if (prev) {
          prev.targetRx = 0;
          prev.targetRy = 0;
          prev.targetSheen = 0;
          prev.active = false;
        }
      }
      lastTiltCard = tiltCard;
      if (tiltCard && tiltRect && fine && tiltRect.width > 0 && tiltRect.height > 0) {
        const nx = Math.max(0, Math.min(1, (e.clientX - tiltRect.left) / tiltRect.width));
        const ny = Math.max(0, Math.min(1, (e.clientY - tiltRect.top) / tiltRect.height));
        const maxTilt = Number(tiltCard.dataset["tiltMax"] ?? 5);
        const targetRx = (0.5 - ny) * (maxTilt * 2);
        const targetRy = (nx - 0.5) * (maxTilt * 2);
        const existing = springs.get(tiltCard);
        if (existing) {
          existing.targetRx = targetRx;
          existing.targetRy = targetRy;
          existing.targetSx = nx * 100;
          existing.targetSy = ny * 100;
          existing.targetSheen = 1;
          existing.active = true;
        } else {
          springs.set(tiltCard, {
            rx: 0,
            ry: 0,
            vx: 0,
            vy: 0,
            targetRx,
            targetRy,
            sx: nx * 100,
            sy: ny * 100,
            targetSx: nx * 100,
            targetSy: ny * 100,
            sheen: 0,
            targetSheen: 1,
            active: true,
          });
        }
      }

      if (lastMagnetic && lastMagnetic !== mag) lastMagnetic.style.transform = "";
      lastMagnetic = mag;
      if (mag && magRect) {
        const pullX = (e.clientX - magRect.left - magRect.width / 2) * 0.22;
        const pullY = (e.clientY - magRect.top - magRect.height / 2) * 0.28;
        mag.style.transform = `translate3d(${pullX.toFixed(2)}px, ${pullY.toFixed(2)}px, 0)`;
      }
    };

    // Single unified rAF task handling pointer batching, scroll hairline, cursor comet trail, and 3D tilt springs
    const frameTask = registerRafTask(
      (dt) => {
        let keepRunning = false;

        if (pendingPointerEvent) {
          const ev = pendingPointerEvent;
          pendingPointerEvent = null;
          processPointerEvent(ev);
        }

        if (scrollDirty || scrollPhysics.absSpeed > 0.005) {
          scrollDirty = false;
          syncScrollHairline();
          if (scrollPhysics.absSpeed > 0.005) keepRunning = true;
        }

        if (!reduce && fine) {
          const alpha = 1 - Math.exp(-24 * dt);
          const dx = cursor.tx - cursor.rx;
          const dy = cursor.ty - cursor.ry;
          cursor.rx += dx * alpha;
          cursor.ry += dy * alpha;
          const decay = Math.exp(-9.5 * dt);
          cursor.vx *= decay;
          cursor.vy *= decay;
          cursor.rot += dt * (cursor.locked ? 1.45 : 0.42);
          syncCursorDOM();

          if (
            cursor.visible &&
            (Math.abs(dx) > 0.15 ||
              Math.abs(dy) > 0.15 ||
              Math.hypot(cursor.vx, cursor.vy) > 24)
          ) {
            keepRunning = true;
          } else if (cursor.visible) {
            cursor.rx = cursor.tx;
            cursor.ry = cursor.ty;
            syncCursorDOM();
          }
        }

        if (springs.size > 0) {
          const blend = 1 - Math.exp(-15 * dt);
          springs.forEach((s, el) => {
            if (!el.isConnected) {
              springs.delete(el);
              return;
            }
            const ax = (s.targetRx - s.rx) * STIFFNESS - s.vx * DAMPING;
            const ay = (s.targetRy - s.ry) * STIFFNESS - s.vy * DAMPING;
            s.vx += ax * dt;
            s.vy += ay * dt;
            s.rx += s.vx * dt;
            s.ry += s.vy * dt;
            s.sx += (s.targetSx - s.sx) * blend;
            s.sy += (s.targetSy - s.sy) * blend;
            s.sheen += (s.targetSheen - s.sheen) * blend;

            el.dataset["tilting"] = "true";
            el.style.setProperty("--rx", `${s.rx.toFixed(3)}deg`);
            el.style.setProperty("--ry", `${s.ry.toFixed(3)}deg`);
            el.style.setProperty("--sx", `${s.sx.toFixed(2)}%`);
            el.style.setProperty("--sy", `${s.sy.toFixed(2)}%`);
            el.style.setProperty("--sheen", s.sheen.toFixed(3));

            const settled =
              !s.active &&
              Math.abs(s.rx) < 0.02 &&
              Math.abs(s.ry) < 0.02 &&
              Math.abs(s.vx) < 0.02 &&
              Math.abs(s.vy) < 0.02 &&
              s.sheen < 0.01;

            if (settled) {
              clearTiltProps(el);
              springs.delete(el);
            }
          });
          if (springs.size > 0) keepRunning = true;
        }

        if (!keepRunning) {
          frameTask.sleep();
        }
      },
      { priority: 10, startActive: false },
    );

    const hideCursor = () => {
      cursor.visible = false;
      cursor.vx = 0;
      cursor.vy = 0;
      cursor.mx = 0;
      cursor.my = 0;
      cursor.locked = false;
      cursor.label = "";
      cursor.pressed = false;
      syncCursorDOM();
    };

    const releaseAllTilts = () => {
      springs.forEach((s) => {
        s.targetRx = 0;
        s.targetRy = 0;
        s.targetSheen = 0;
        s.active = false;
      });
      lastTiltCard = null;
      if (lastMagnetic) {
        lastMagnetic.style.transform = "";
        lastMagnetic = null;
      }
      hideCursor();
      if (springs.size > 0) frameTask.wake();
    };

    const animatedNodes = document.querySelectorAll<HTMLElement>(".grade-explorer, .milestone-flow");
    const visibility =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((entries) =>
            entries.forEach((entry) => {
              (entry.target as HTMLElement).dataset["visible"] = String(entry.isIntersecting);
            }),
          )
        : null;
    animatedNodes.forEach((node) => visibility?.observe(node));

    const hidden = () => {
      document.documentElement.dataset["tabHidden"] = String(document.hidden);
      if (document.hidden) {
        springs.forEach((_, el) => clearTiltProps(el));
        springs.clear();
        lastTiltCard = null;
        frameTask.sleep();
      }
    };
    hidden();
    document.addEventListener("visibilitychange", hidden);

    const onScroll = () => {
      invalidateRects();
      scrollDirty = true;
      frameTask.wake();
    };

    let activeTouchedEl: HTMLElement | null = null;
    let touchReleaseTimer = 0;

    const releaseTouchHighlight = () => {
      if (touchReleaseTimer) {
        window.clearTimeout(touchReleaseTimer);
        touchReleaseTimer = 0;
      }
      if (activeTouchedEl) {
        delete activeTouchedEl.dataset["touched"];
        activeTouchedEl = null;
      }
    };

    const spawnTapBurst = (x: number, y: number) => {
      const ring = document.createElement("span");
      ring.className = "click-shockwave-ring";
      ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      document.body.appendChild(ring);
      const removeRing = () => {
        if (ring.isConnected) ring.remove();
      };
      ring.addEventListener("animationend", removeRing, { once: true });
      window.setTimeout(removeRing, 600);

      const burst = document.createElement("span");
      burst.className = "tap-spark-burst";
      burst.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      for (let i = 0; i < 6; i += 1) {
        const spark = document.createElement("i");
        const angle = (i / 6) * 360 + (i % 2 === 0 ? 12 : -10);
        spark.style.setProperty("--sa", `${angle}deg`);
        burst.appendChild(spark);
      }
      document.body.appendChild(burst);
      window.setTimeout(() => {
        if (burst.isConnected) burst.remove();
      }, 500);
    };

    const onMove = (event: PointerEvent) => {
      pendingPointerEvent = event;
      frameTask.wake();
    };

    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (reduce) return;

      if (e.pointerType === "mouse" && fine && cursor.visible) {
        cursor.pressed = true;
        syncCursorDOM();
        frameTask.wake();
      }

      const touchCard =
        t?.closest<HTMLElement>(
          ".glass-card, .bento-spotlight, .lift, .showcase-panel, .chess-board-shell, .monolith-wall, .tactile-surface, .interactive-chip",
        ) ?? null;
      if (touchCard) {
        releaseTouchHighlight();
        const rect = touchCard.getBoundingClientRect();
        touchCard.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
        touchCard.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
        touchCard.dataset["touched"] = "true";
        activeTouchedEl = touchCard;
      }

      spawnTapBurst(e.clientX, e.clientY);

      const el = t?.closest<HTMLElement>(".ripple");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2;
      const dot = document.createElement("span");
      dot.className = "ripple-dot";
      dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      el.appendChild(dot);
      const removeDot = () => {
        if (dot.isConnected) dot.remove();
      };
      dot.addEventListener("animationend", removeDot, { once: true });
      window.setTimeout(removeDot, 700);
    };

    const onUp = () => {
      if (cursor.pressed) {
        cursor.pressed = false;
        syncCursorDOM();
      }
      if (activeTouchedEl) {
        if (touchReleaseTimer) window.clearTimeout(touchReleaseTimer);
        touchReleaseTimer = window.setTimeout(releaseTouchHighlight, 340);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
      if ((e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        soundEngine.toggleSfx();
      } else if (!soundEngine.unlocked) {
        soundEngine.unlockFromGesture();
      }
    };

    syncScrollHairline();
    window.addEventListener("scroll", onScroll, { passive: true });
    if (fine && !reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
    }
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerleave", releaseAllTilts, { passive: true });
    window.addEventListener("blur", releaseAllTilts);
    return () => {
      teardownInertial();
      frameTask.dispose();
      releaseTouchHighlight();
      visibility?.disconnect();
      scrollObserver?.disconnect();
      window.removeEventListener("resize", updateScrollMetrics);
      document.removeEventListener("visibilitychange", hidden);
      document.removeEventListener("pointerleave", releaseAllTilts);
      window.removeEventListener("blur", releaseAllTilts);
      delete document.documentElement.dataset["tabHidden"];
      springs.forEach((_, el) => clearTiltProps(el));
      springs.clear();
      if (lastMagnetic) lastMagnetic.style.transform = "";
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [paused, reduced]);

  const sfxActive = audioState.sfxEnabled;

  return (
    <>
      {/* 1.5px Brushed Champagne-Gold Scroll Progress Hairline */}
      <div
        ref={bar}
        className="scroll-hairline fixed inset-x-0 top-0 z-[70] h-[1.5px] origin-left scale-x-0"
        aria-hidden="true"
      />

      {/* Ambient Desktop Cursor Halo */}
      <div
        ref={glow}
        className="cursor-glow pointer-events-none fixed left-0 top-0 z-[1] hidden size-[680px] rounded-full opacity-0 lg:block"
        aria-hidden="true"
      />

      {/* Horological Precision Magnetic Cursor */}
      <div ref={cursorRingRef} className="magnetic-cursor-ring" aria-hidden="true">
        <span className="cursor-tick cursor-tick-n" />
        <span className="cursor-tick cursor-tick-s" />
        <span className="cursor-tick cursor-tick-e" />
        <span className="cursor-tick cursor-tick-w" />
      </div>
      <div ref={cursorPillRef} className="magnetic-cursor-pill" aria-hidden="true">
        <span className="magnetic-cursor-dot-mini" />
        <span ref={cursorLabelRef} className="magnetic-cursor-label" />
      </div>
      <div ref={cursorDotRef} className="magnetic-cursor-dot" aria-hidden="true" />

      {/* Cursor & Interface SFX Toggle */}
      <button
        ref={sfxDockRef}
        type="button"
        data-audio-dock
        data-docked="visible"
        onClick={() => soundEngine.toggleSfx()}
        aria-pressed={sfxActive}
        aria-label={sfxActive ? "Mute cursor sound effects" : "Enable cursor sound effects"}
        title={sfxActive ? "Sound effects on (click or press M to mute)" : "Sound effects off (click or press M to enable)"}
        data-cursor={sfxActive ? "MUTE" : "SFX"}
        className={`sfx-dock group ripple magnetic fixed bottom-[4.5rem] right-4 z-40 inline-flex size-10 cursor-pointer items-center justify-center gap-2 rounded-full border bg-[#08080C]/92 font-mono text-[10px] uppercase tracking-[0.16em] transition-[transform,color,border-color,opacity] duration-300 active:scale-95 sm:bottom-6 sm:left-6 sm:right-auto sm:size-11 ${
          sfxActive
            ? "border-primary/40 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_14px_32px_-12px_rgba(0,0,0,0.92),0_0_18px_-6px_rgba(226,192,125,0.45)] hover:border-primary/65"
            : "border-white/[0.11] text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_14px_32px_-12px_rgba(0,0,0,0.92)] hover:border-white/25 hover:text-foreground"
        }`}
      >
        {sfxActive ? <Volume2 className="size-3.5" aria-hidden="true" /> : <VolumeX className="size-3.5" aria-hidden="true" />}
        <span className="sfx-dock-label pointer-events-none absolute left-[calc(100%+0.6rem)] hidden -translate-x-1 whitespace-nowrap rounded-full border border-white/[0.1] bg-[#08080C]/92 px-2.5 py-1 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sm:block" aria-hidden="true">
          {sfxActive ? "SFX On · M" : "SFX Off · M"}
        </span>
      </button>

      {/* Back to Top Floating Button — toggled via ref (zero React re-renders on scroll) */}
      <a
        ref={topBtnRef}
        href="#home"
        aria-label="Back to top"
        aria-hidden="true"
        tabIndex={-1}
        data-visible="false"
        data-cursor="EXPLORE"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          inertialScrollTo(0);
        }}
        className="back-to-top-btn glass-card ripple magnetic fixed bottom-5 right-5 z-40 grid size-11 place-items-center rounded-full text-primary transition-[transform,opacity,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/60 sm:bottom-6 sm:right-6"
      >
        <ArrowUp className="size-4" aria-hidden="true" />
      </a>
    </>
  );
}
