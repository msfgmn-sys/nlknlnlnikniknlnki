import React from 'react';

export function MoodyLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="10" fill="#18181B" />
      <path
        d="M10.5 23.5V12.5L15.2 18.2L18 14.4L20.8 18.2L25.5 12.5V23.5"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="10.2" r="1.6" fill="#3B82F6" />
    </svg>
  );
}
