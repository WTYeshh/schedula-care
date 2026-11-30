"use client";

import React from "react";

/**
 * High-precision, minimalist medical line-art vectors.
 * Rendered with faint opacity in empty side margins to give a calm,
 * clinical hospital & healthcare aesthetic without compromising legibility.
 */

export function StethoscopeArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Binaural earpieces */}
      <circle cx="36" cy="22" r="3" />
      <circle cx="84" cy="22" r="3" />
      <path d="M 36 25 C 36 40, 50 48, 60 48 C 70 48, 84 40, 84 25" />
      {/* Spring connector */}
      <line x1="42" y1="36" x2="78" y2="36" strokeDasharray="2,2" />
      {/* Flexible stem and loop */}
      <path d="M 60 48 L 60 62 C 60 82, 35 90, 35 72 C 35 55, 75 60, 75 88 L 75 96" />
      {/* Chestpiece diaphragm & bell */}
      <circle cx="75" cy="104" r="8" />
      <circle cx="75" cy="104" r="4" strokeDasharray="1,2" />
    </svg>
  );
}

export function HeartPulseArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Cardiac outline */}
      <path d="M 60 98 C 60 98, 22 75, 22 45 C 22 30, 34 20, 48 20 C 54 20, 60 25, 60 25 C 60 25, 66 20, 72 20 C 86 20, 98 30, 98 45 C 98 75, 60 98, 60 98 Z" />
      {/* Transverse ECG pulse waveform */}
      <path d="M 12 55 L 42 55 L 47 42 L 53 68 L 60 32 L 67 76 L 73 50 L 78 58 L 82 55 L 108 55" />
    </svg>
  );
}

export function DnaHelixArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 140"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* DNA double helix intertwined strands */}
      <path d="M 20 10 Q 60 35 20 60 Q -20 85 20 110 Q 60 135 20 160" />
      <path d="M 60 10 Q 20 35 60 60 Q 100 85 60 110 Q 20 135 60 160" />
      {/* Base pairs ladder rungs */}
      <line x1="28" y1="20" x2="52" y2="20" />
      <line x1="38" y1="35" x2="42" y2="35" />
      <line x1="28" y1="50" x2="52" y2="50" />
      <line x1="22" y1="65" x2="58" y2="65" />
      <line x1="28" y1="80" x2="52" y2="80" />
      <line x1="38" y1="95" x2="42" y2="95" />
      <line x1="28" y1="110" x2="52" y2="110" />
      <line x1="22" y1="125" x2="58" y2="125" />
    </svg>
  );
}

export function CapsulePillArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Angled pharmaceutical capsule */}
      <g transform="rotate(-35 60 60)">
        <rect x="36" y="25" width="48" height="70" rx="24" />
        <line x1="36" y1="60" x2="84" y2="60" />
        {/* Micro-pellets inside lower half */}
        <circle cx="48" cy="72" r="1.5" />
        <circle cx="62" cy="76" r="1.5" />
        <circle cx="70" cy="70" r="1.5" />
        <circle cx="54" cy="82" r="1.5" />
      </g>
      {/* Circular scored tablet beside it */}
      <circle cx="28" cy="94" r="14" />
      <line x1="28" y1="82" x2="28" y2="106" strokeDasharray="3,2" />
    </svg>
  );
}

export function SyringeArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <g transform="rotate(45 60 60)">
        {/* Needle tip */}
        <line x1="60" y1="5" x2="60" y2="28" />
        <line x1="57" y1="28" x2="63" y2="28" />
        {/* Syringe barrel */}
        <rect x="52" y="28" width="16" height="55" />
        {/* Milliliter tick markings */}
        <line x1="60" y1="36" x2="68" y2="36" />
        <line x1="62" y1="44" x2="68" y2="44" />
        <line x1="60" y1="52" x2="68" y2="52" />
        <line x1="62" y1="60" x2="68" y2="60" />
        <line x1="60" y1="68" x2="68" y2="68" />
        {/* Plunger & thumb ring */}
        <rect x="46" y="83" width="28" height="4" />
        <line x1="60" y1="87" x2="60" y2="104" />
        <line x1="50" y1="104" x2="70" y2="104" />
      </g>
    </svg>
  );
}

export function ThermometerArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 140"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Upper glass tube */}
      <path d="M 34 20 C 34 14, 46 14, 46 20 L 46 95 C 52 98, 56 104, 56 112 C 56 122, 48 130, 40 130 C 32 130, 24 122, 24 112 C 24 104, 28 98, 34 95 Z" />
      {/* Mercury bulb & stem */}
      <circle cx="40" cy="112" r="8" fill="currentColor" fillOpacity="0.2" />
      <line x1="40" y1="55" x2="40" y2="104" strokeWidth="2" />
      {/* Graduation ticks */}
      <line x1="46" y1="35" x2="52" y2="35" />
      <line x1="46" y1="45" x2="55" y2="45" />
      <line x1="46" y1="55" x2="52" y2="55" />
      <line x1="46" y1="65" x2="55" y2="65" />
      <line x1="46" y1="75" x2="52" y2="75" />
      <line x1="46" y1="85" x2="55" y2="85" />
    </svg>
  );
}

export function MedicalCrossCaduceusArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Greek clinical cross */}
      <rect x="52" y="30" width="16" height="60" />
      <rect x="30" y="52" width="60" height="16" />
      {/* Outer concentric minimal circle */}
      <circle cx="60" cy="60" r="48" strokeDasharray="4,4" />
      <circle cx="60" cy="60" r="54" strokeWidth="0.75" />
    </svg>
  );
}

export function MedicalClipboardArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Board outline */}
      <rect x="25" y="20" width="70" height="90" rx="2" />
      {/* Top mechanical clip */}
      <rect x="42" y="14" width="36" height="12" rx="1" />
      <circle cx="60" cy="18" r="2.5" />
      {/* Medical intake checklist lines */}
      <line x1="35" y1="40" x2="42" y2="40" strokeWidth="2" />
      <line x1="48" y1="40" x2="85" y2="40" />
      <line x1="35" y1="54" x2="42" y2="54" strokeWidth="2" />
      <line x1="48" y1="54" x2="80" y2="54" />
      <line x1="35" y1="68" x2="42" y2="68" strokeWidth="2" />
      <line x1="48" y1="68" x2="85" y2="68" />
      {/* Vital signs mini waveform on chart */}
      <path d="M 35 88 L 48 88 L 52 82 L 56 94 L 60 84 L 63 90 L 66 88 L 85 88" strokeWidth="1" />
    </svg>
  );
}
