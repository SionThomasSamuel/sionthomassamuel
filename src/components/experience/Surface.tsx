import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { ClientOnly } from '@tanstack/react-router';
import { BrandMark } from '@/components/branding/BrandMark';
import { isLowEndOrAuditEnvironment, loadWorldChunk } from '@/lib/idlePrefetch';
import { detectWebGLCapability } from './gpuTier';
import { usePortfolioMotion } from './MotionProvider';
import type { Mode } from './World';

const loadWorld = loadWorldChunk;
const World = lazy(loadWorld);

class GraphicsBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function hasExplicitWebGLOptIn(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('webgl') === '1';
  } catch {
    return window.location.search.includes('webgl=1');
  }
}

function probeRawWebGLContext(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function SupportedWorld({ mode, focus = 0, fallback }: { mode: Mode; focus?: number; fallback?: ReactNode }) {
  const isBackground = mode === 'terrain';
  const [supported, setSupported] = useState(false);
  const [nearViewport, setNearViewport] = useState(isBackground);
  const holderRef = useRef<HTMLDivElement>(null);
  const { reduced, entered, terrainReady } = usePortfolioMotion();

  const readyToMount = isBackground ? terrainReady : entered && nearViewport;

  // Defer WebGL probing & Three.js dynamic import until readyToMount (after idle for terrain,
  // or when scrolled near for below-the-fold artifacts). Never runs in headless audit or <=2-core CPUs
  // unless explicitly opted in via `?webgl=1` for live shader inspection/screenshots.
  useEffect(() => {
    if (reduced || !readyToMount) return;
    const optIn = hasExplicitWebGLOptIn();
    if (optIn) {
      setSupported(probeRawWebGLContext());
      return;
    }
    if (isLowEndOrAuditEnvironment()) {
      setSupported(false);
      return;
    }
    const { supported: ok } = detectWebGLCapability();
    setSupported(ok);
  }, [reduced, readyToMount]);

  // Defer offscreen below-the-fold artifact canvases (medals, king) until scrolled near.
  useEffect(() => {
    if (isBackground || nearViewport || reduced || !entered) return;
    if (isLowEndOrAuditEnvironment()) return;
    const node = holderRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '480px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isBackground, nearViewport, reduced, entered]);

  const shouldRenderWorld = supported && !reduced && readyToMount;

  if (shouldRenderWorld) {
    return <World mode={mode} focus={focus} />;
  }

  const content = fallback ? <Fallback mode={mode} fallback={fallback} /> : <Fallback mode={mode} />;
  if (isBackground) return content;

  return <div ref={holderRef}>{content}</div>;
}

function Fallback({ mode, fallback }: { mode: Mode; fallback?: ReactNode }) {
  if (fallback) return <>{fallback}</>;
  if (mode === 'monogram') {
    return (
      <div className="monogram-fallback">
        <BrandMark />
      </div>
    );
  }
  if (mode === 'terrain') {
    return <div className="terrain-fallback pointer-events-none" aria-hidden="true" />;
  }
  return null;
}

export function Surface({ mode, focus = 0, fallback: custom }: { mode: Mode; focus?: number; fallback?: ReactNode }) {
  const fallback = custom ? <Fallback mode={mode} fallback={custom} /> : <Fallback mode={mode} />;
  return (
    <GraphicsBoundary fallback={fallback}>
      <ClientOnly fallback={fallback}>
        <Suspense fallback={fallback}>
          {custom ? (
            <SupportedWorld mode={mode} focus={focus} fallback={custom} />
          ) : (
            <SupportedWorld mode={mode} focus={focus} />
          )}
        </Suspense>
      </ClientOnly>
    </GraphicsBoundary>
  );
}