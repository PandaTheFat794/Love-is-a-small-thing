import type { ReactNode } from "react";

export function WashiTape({
  tone = "sand",
  className = "",
}: {
  tone?: "sand" | "sage" | "terracotta";
  className?: string;
}) {
  const toneClasses = {
    sand: "bg-ochre-soft/90 border-paper-border-strong/65",
    sage: "bg-sage-soft/90 border-sage/25",
    terracotta: "bg-accent-soft/95 border-accent/25",
  }[tone];

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none block h-4 w-16 rounded-[2px] border-y backdrop-blur-[1px] ${toneClasses} ${className}`}
    />
  );
}

export function PostageStamp({
  topText,
  bottomText,
  variant = "paper",
}: {
  topText: string;
  bottomText: string;
  variant?: "paper" | "on-hero";
}) {
  const isHero = variant === "on-hero";

  return (
    <div
      aria-hidden="true"
      className={`relative flex h-[80px] w-[68px] shrink-0 flex-col items-center justify-between rounded-[3px] border border-dashed p-1.5 ${
        isHero
          ? "border-white/60 bg-white/15 shadow-[0_6px_16px_-8px_rgba(0,0,0,0.28)]"
          : "border-accent/55 bg-paper-bg shadow-[0_3px_10px_-6px_rgba(37,31,26,0.22)]"
      }`}
    >
      <div
        className={`flex h-full w-full flex-col items-center justify-between rounded-[2px] border px-1 py-1.5 text-center ${
          isHero
            ? "border-white/35 bg-white/10"
            : "border-accent/25 bg-accent-soft/55"
        }`}
      >
        <span
          className={`whitespace-nowrap text-[8.5px] font-semibold tracking-[0.06em] ${
            isHero ? "text-white" : "text-accent-ink"
          }`}
        >
          {topText}
        </span>
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 shrink-0 ${isHero ? "text-white" : "text-accent"}`}
          fill="currentColor"
        >
          <path d="M12 20.4s-7.4-4.5-7.4-9.8C4.6 7.7 6.8 5.6 9.4 5.6c1.6 0 3 .9 3.6 2.2.6-1.3 2-2.2 3.6-2.2 2.6 0 4.8 2.1 4.8 5 0 5.3-7.4 9.8-7.4 9.8z" />
        </svg>
        <span
          className={`tabular-nums whitespace-nowrap text-[9px] font-medium ${
            isHero ? "text-white/90" : "text-ink-secondary"
          }`}
        >
          {bottomText}
        </span>
      </div>
    </div>
  );
}

export function DemoPreviewStrip({
  label = "Bản xem trước giao diện mẫu — dữ liệu minh họa",
  rightSlot,
}: {
  label?: string;
  rightSlot?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl border border-paper-border bg-paper-soft/80 px-3.5 py-2 text-[11px] text-ink-secondary">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-ochre"
        />
        <span>{label}</span>
      </div>
      {rightSlot}
    </div>
  );
}

export function PolaroidArt({
  scene,
  aspect = "aspect-[4/3]",
}: {
  scene: "sunset-lake" | "coffee-table" | "rainy-window";
  aspect?: string;
}) {
  if (scene === "coffee-table") {
    return (
      <div
        aria-hidden="true"
        className={`relative overflow-hidden rounded-[2px] bg-[#E8D8C3] ${aspect}`}
      >
        <svg viewBox="0 0 320 240" className="h-full w-full">
          <rect width="320" height="240" fill="#EADAC6" />
          <rect y="148" width="320" height="92" fill="#C9A886" />
          <ellipse cx="118" cy="176" rx="46" ry="14" fill="#A68262" opacity="0.45" />
          <ellipse cx="212" cy="182" rx="40" ry="12" fill="#A68262" opacity="0.4" />
          <rect x="86" y="114" width="60" height="58" rx="12" fill="#FFFDF8" stroke="#9B7A5D" strokeWidth="2.5" />
          <path d="M146 126 C162 126 162 154 146 154" fill="none" stroke="#9B7A5D" strokeWidth="3.5" />
          <ellipse cx="116" cy="116" rx="26" ry="7" fill="#704B32" />
          <rect x="184" y="102" width="52" height="74" rx="8" fill="#F9F4EC" stroke="#8C6D53" strokeWidth="2.5" />
          <rect x="188" y="122" width="44" height="50" rx="5" fill="#B6764C" opacity="0.72" />
          <line x1="216" y1="74" x2="206" y2="146" stroke="#52705A" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="54" cy="52" r="28" fill="#F8E7CF" opacity="0.7" />
        </svg>
      </div>
    );
  }

  if (scene === "rainy-window") {
    return (
      <div
        aria-hidden="true"
        className={`relative overflow-hidden rounded-[2px] bg-[#DCE2DC] ${aspect}`}
      >
        <svg viewBox="0 0 320 240" className="h-full w-full">
          <rect width="320" height="240" fill="#CAD5CD" />
          <rect y="140" width="320" height="100" fill="#8C9E92" />
          <circle cx="238" cy="82" r="24" fill="#F4DFC0" opacity="0.85" />
          <rect x="24" y="20" width="272" height="200" fill="none" stroke="#534941" strokeWidth="6" />
          <line x1="160" y1="20" x2="160" y2="220" stroke="#534941" strokeWidth="4" />
          <line x1="24" y1="120" x2="296" y2="120" stroke="#534941" strokeWidth="4" />
          <path d="M74 64 L68 82 M112 86 L106 106 M210 52 L204 70 M246 138 L240 158" stroke="#FFFDF8" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          <circle cx="96" cy="186" r="18" fill="#BF5A44" opacity="0.78" />
          <circle cx="122" cy="190" r="14" fill="#D89A6C" opacity="0.82" />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden rounded-[2px] bg-[#EED6C4] ${aspect}`}
    >
      <svg viewBox="0 0 320 240" className="h-full w-full">
        <defs>
          <linearGradient id="warmSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F2D4BA" />
            <stop offset="55%" stopColor="#E4A383" />
            <stop offset="100%" stopColor="#C8755C" />
          </linearGradient>
        </defs>
        <rect width="320" height="156" fill="url(#warmSky)" />
        <circle cx="198" cy="118" r="30" fill="#FFF3DC" opacity="0.92" />
        <path d="M0 154 Q88 122 178 148 T320 142 L320 164 L0 164 Z" fill="#8A6154" opacity="0.65" />
        <rect y="156" width="320" height="84" fill="#6F5B53" />
        <ellipse cx="198" cy="184" rx="54" ry="5" fill="#F8DEC0" opacity="0.6" />
        <ellipse cx="198" cy="204" rx="34" ry="3.5" fill="#F8DEC0" opacity="0.42" />
        <path d="M84 226 C84 198 106 192 106 226" fill="#322823" />
        <circle cx="95" cy="184" r="8" fill="#322823" />
        <path d="M108 226 C108 200 128 196 128 226" fill="#3E322C" />
        <circle cx="118" cy="187" r="7.5" fill="#3E322C" />
      </svg>
    </div>
  );
}
