'use client';

import { useEffect, useRef, useState } from 'react';

function RickshawIcon({ size, className }: { size: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label="Auto-Rickshaw Garage"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* canopy roof + pillars */}
      <path d="M8 14 H42" />
      <path d="M12 14 V28 M38 14 V28" />
      {/* windshield */}
      <path d="M42 14 L50 30" />
      {/* body */}
      <path d="M6 28 H48 L58 36 V44 H6 Z" />
      {/* wheels */}
      <circle cx="18" cy="48" r="6" fill="currentColor" />
      <circle cx="48" cy="48" r="6" fill="currentColor" />
    </svg>
  );
}

export default function Logo({
  size = 48,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Catches images that failed before React hydrated (onError would be missed)
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) return <RickshawIcon size={size} className={className} />;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src="/logo.png"
      alt="Auto-Rickshaw Garage"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="object-contain"
      onError={() => setFailed(true)}
    />
  );
}