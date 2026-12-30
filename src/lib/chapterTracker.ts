import { navigation } from "@/data/portfolio";
import { registerRafTask, type RafTaskHandle } from "@/lib/rafTicker";
import { CHAPTER_INDEX_MAP, isChapterId, updateSceneState } from "@/types/sceneState";

type ChapterListener = (chapterId: string) => void;

type SectionMetric = {
  id: string;
  el: HTMLElement;
  docTop: number;
  height: number;
};

const CHAPTER_IDS = navigation.map((item) => item.id);
const DEFAULT_CHAPTER: string = CHAPTER_IDS[0] ?? "home";

const listeners = new Set<ChapterListener>();
let observedElements = new WeakSet<HTMLElement>();

let activeChapter: string = DEFAULT_CHAPTER;
let cachedMetrics: SectionMetric[] = [];
let metricsDirty = true;
let cachedVh = 800;
let lastObservedScrollY = -1;

let mounted = false;
let rafTask: RafTaskHandle | null = null;
let io: IntersectionObserver | null = null;
let ro: ResizeObserver | null = null;

function measureSections() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  cachedVh = window.innerHeight || 800;
  const scrollY = window.scrollY || 0;
  const next: SectionMetric[] = [];

  for (let i = 0; i < CHAPTER_IDS.length; i += 1) {
    const id = CHAPTER_IDS[i];
    if (!id) continue;
    const el = document.getElementById(id);
    if (!el) continue;

    if (io && !observedElements.has(el)) {
      observedElements.add(el);
      io.observe(el);
      ro?.observe(el);
    }

    const rect = el.getBoundingClientRect();
    if (rect.height === 0 && rect.width === 0) continue;
    next.push({
      id,
      el,
      docTop: rect.top + scrollY,
      height: rect.height,
    });
  }

  cachedMetrics = next;
  metricsDirty = false;
}

function notify(nextChapter: string) {
  if (nextChapter === activeChapter) return;
  activeChapter = nextChapter;
  if (isChapterId(nextChapter)) {
    updateSceneState({ activeChapter: nextChapter });
  }
  listeners.forEach((fn) => fn(activeChapter));
}

function evaluateActiveChapter() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const scrollY = window.scrollY || 0;
  const hasDisconnected = cachedMetrics.some((m) => !m.el.isConnected);
  const missingLazySections = cachedMetrics.length < CHAPTER_IDS.length;
  const lastChapterId = CHAPTER_IDS[CHAPTER_IDS.length - 1];

  // Re-measure asynchronously when layout changed, new lazy sections mounted,
  // or in synthetic test environments where scrollY stays 0 across mocked scroll events.
  if (
    metricsDirty ||
    hasDisconnected ||
    (missingLazySections && lastChapterId !== undefined && document.getElementById(lastChapterId) !== null) ||
    (scrollY === 0 && lastObservedScrollY === 0)
  ) {
    measureSections();
  }
  lastObservedScrollY = scrollY;

  const probeY = cachedVh * 0.42;
  let current = DEFAULT_CHAPTER;

  for (let i = 0; i < cachedMetrics.length; i += 1) {
    const m = cachedMetrics[i];
    if (!m) continue;
    const viewportTop = m.docTop - scrollY;
    if (viewportTop <= probeY) {
      current = m.id;
    }
  }

  notify(current);
}

function scheduleEvaluate() {
  rafTask?.wake();
}

function handleResize() {
  metricsDirty = true;
  scheduleEvaluate();
}

function handleScroll() {
  scheduleEvaluate();
}

function mount() {
  if (mounted || typeof window === "undefined" || typeof document === "undefined") return;
  mounted = true;
  metricsDirty = true;
  lastObservedScrollY = -1;

  rafTask = registerRafTask(
    () => {
      evaluateActiveChapter();
      rafTask?.sleep();
    },
    { priority: 15, startActive: false },
  );

  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(
      () => {
        metricsDirty = true;
        scheduleEvaluate();
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: [0, 0.25],
      },
    );
  }

  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => {
      metricsDirty = true;
      scheduleEvaluate();
    });
    if (document.body) ro.observe(document.body);
  }

  measureSections();
  evaluateActiveChapter();
  if (isChapterId(activeChapter)) {
    updateSceneState({ activeChapter });
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", handleResize, { passive: true });
}

function unmount() {
  if (!mounted || typeof window === "undefined") return;
  mounted = false;
  rafTask?.dispose();
  rafTask = null;
  io?.disconnect();
  io = null;
  ro?.disconnect();
  ro = null;
  observedElements = new WeakSet<HTMLElement>();
  cachedMetrics = [];
  metricsDirty = true;
  lastObservedScrollY = -1;
  activeChapter = DEFAULT_CHAPTER;
  window.removeEventListener("scroll", handleScroll);
  window.removeEventListener("resize", handleResize);
}

export function getActiveChapter(): string {
  return activeChapter;
}

export function getActiveChapterIndex(): number {
  return isChapterId(activeChapter) ? CHAPTER_INDEX_MAP[activeChapter] : 0;
}

export function setActiveChapterImmediate(chapterId: string) {
  notify(chapterId);
}

/**
 * Subscribe to the single unified, zero-layout-thrashing chapter scroll tracker.
 * Automatically mounts on first subscriber and disposes cleanly when the last subscriber leaves.
 */
export function subscribeActiveChapter(listener: ChapterListener): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    mount();
  } else {
    listener(activeChapter);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      unmount();
    }
  };
}
