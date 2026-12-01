import React, { useId } from 'react';

/**
 * Hanami Lab brand mark — 越語學習通
 * Lotus (Vietnam) + sound wave (listening tech) + sparkle (joy of learning)
 * on a sakura → lavender squircle.
 */
export function BrandMark({ size = 38, title }) {
  const uid = useId().replace(/:/g, '');
  const bg = `bm-bg-${uid}`;
  const shine = `bm-shine-${uid}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title}
    >
      <defs>
        <linearGradient id={bg} x1="6" y1="4" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffb39c" />
          <stop offset="0.48" stopColor="#ee7fa6" />
          <stop offset="1" stopColor="#8f86f0" />
        </linearGradient>
        <linearGradient id={shine} x1="32" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="19" fill={`url(#${bg})`} />
      <path d="M8 21C8 10 14 4 25 4h14c11 0 17 6 17 15v2c-8-5-16-7-24-7S16 16 8 21z" fill={`url(#${shine})`} />
      {/* lotus petals */}
      <path d="M32 15c5 5 7 10 7 15s-3 10-7 12c-4-2-7-7-7-12s2-10 7-15z" fill="#fff" />
      <path d="M17 24c6 0 11 3 13 8 2 4 1 8 0 10-5 0-10-2-12-7-2-4-2-8-1-11z" fill="#fff" fillOpacity="0.82" />
      <path d="M47 24c-6 0-11 3-13 8-2 4-1 8 0 10 5 0 10-2 12-7 2-4 2-8 1-11z" fill="#fff" fillOpacity="0.82" />
      {/* sound wave */}
      <path d="M15 50c4-3 7-3 10 0s7 3 10 0 7-3 10 0 5 2 5 2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeOpacity="0.92" />
      {/* sparkle */}
      <path d="M51 7l1.6 4.4L57 13l-4.4 1.6L51 19l-1.6-4.4L45 13l4.4-1.6z" fill="#ffe29a" />
    </svg>
  );
}

export default BrandMark;
