import React from 'react';

export default function VictoryLogo({ size = 'md', className = '' }) {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-11 h-11',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20'
  };

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${sizeClasses[size] || sizeClasses.md} ${className}`}>
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-[0_2px_8px_rgba(205,162,80,0.4)]"
      >
        <defs>
          {/* Gold Luxury Gradients */}
          <linearGradient id="vbGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF1C5" />
            <stop offset="25%" stopColor="#E2B755" />
            <stop offset="60%" stopColor="#C49126" />
            <stop offset="85%" stopColor="#E8C368" />
            <stop offset="100%" stopColor="#8C6314" />
          </linearGradient>

          <linearGradient id="vbDarkBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E1C1A" />
            <stop offset="50%" stopColor="#121110" />
            <stop offset="100%" stopColor="#080807" />
          </linearGradient>

          <filter id="goldGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer Medallion Crest */}
        <circle cx="50" cy="50" r="47" fill="url(#vbDarkBg)" stroke="url(#vbGoldGrad)" strokeWidth="2.5" />
        <circle cx="50" cy="50" r="42" stroke="url(#vbGoldGrad)" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.8" />

        {/* Top Royal Crown / Tiara Emblem */}
        <path
          d="M39 31 L44 26 L50 32 L56 26 L61 31 L60 34 L40 34 Z"
          fill="url(#vbGoldGrad)"
        />
        <circle cx="44" cy="25" r="1.2" fill="#FFF8E0" />
        <circle cx="50" cy="22.5" r="1.5" fill="#FFF8E0" />
        <circle cx="56" cy="25" r="1.2" fill="#FFF8E0" />

        {/* Interlocking Luxury 'V' and 'B' Monogram */}
        {/* Monogram letter V */}
        <path
          d="M34 38 H44 L50 67 L56 38 H66 L54 75 H46 L34 38 Z"
          fill="url(#vbGoldGrad)"
          filter="url(#goldGlow)"
        />

        {/* Monogram letter B (intertwined behind/through V) */}
        <path
          d="M48 42 H56 C60 42 63 44 63 47 C63 49.5 61.5 51.5 58.5 52 C62 52.5 64 55 64 58 C64 61.5 60.5 64 56 64 H48 V42 Z"
          stroke="url(#vbGoldGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity="0.95"
        />
        
        {/* Diamond Accent in center */}
        <polygon points="50,47 52,50 50,53 48,50" fill="#FFF4D0" />

        {/* Lower Laurel / Wing Arc */}
        <path
          d="M26 50 C26 66 36 76 50 78 C64 76 74 66 74 50"
          stroke="url(#vbGoldGrad)"
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.5"
        />
        <circle cx="50" cy="78" r="1.5" fill="url(#vbGoldGrad)" />
      </svg>
    </div>
  );
}
