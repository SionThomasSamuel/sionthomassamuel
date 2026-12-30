import { useId } from 'react';
import { branding } from '@/data/branding';

/**
 * Production identity using the exact traced official STS monogram contours
 * from `src/data/monogram.ts`. Rendered inline as a crisp metallic vector so it
 * appears on the very first paint with zero network latency or broken image frames.
 */
export function BrandMark({ className = '', decorative = false }: { className?: string; decorative?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const goldId = `sts-gold-${uid}`;
  const platId = `sts-plat-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-1.55 -1.65 3.14 3.30"
      width={131}
      height={138}
      fill="none"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `${branding.name} brand mark`}
      aria-hidden={decorative || undefined}
      className={`official-brand-mark ${className}`}
    >
      <defs>
        <linearGradient id={goldId} x1="-1.4" y1="-1.5" x2="0.6" y2="1.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2DDB1" />
          <stop offset="48%" stopColor="#E2C07D" />
          <stop offset="100%" stopColor="#BFA05F" />
        </linearGradient>
        <linearGradient id={platId} x1="0.2" y1="-1.1" x2="1.45" y2="1.1" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6F4EF" />
          <stop offset="55%" stopColor="#D8DFE8" />
          <stop offset="100%" stopColor="#B6B3AC" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${goldId})`}
        fillRule="evenodd"
        d="M -1.38043 -1.08696 L -0.16304 -1.08696 L -0.16304 -1.13043 L -0.55435 -1.13043 L -0.55435 -1.5 L 0.59783 -1.5 L 0.59783 -1.13043 L 0.20652 -1.13043 L 0.20652 1.5 L -0.16304 1.5 L -0.16304 1.08696 L -1.38043 1.08696 L -1.38043 0.67391 L -0.48913 0.67391 L -0.48913 0.15217 L -1.38043 0.15217 Z M -0.94565 -0.67391 L -0.94565 -0.28261 L -0.16304 -0.28261 L -0.16304 -0.67391 Z"
      />
      <path
        fill={`url(#${platId})`}
        d="M 1.42391 1.08696 L 0.20652 1.08696 L 0.20652 0.67391 L 0.98913 0.67391 L 0.98913 0.15217 L 0.20652 0.15217 L 0.20652 -1.08696 L 1.42391 -1.08696 L 1.42391 -0.67391 L 0.53261 -0.67391 L 0.53261 -0.28261 L 1.42391 -0.28261 Z"
      />
    </svg>
  );
}