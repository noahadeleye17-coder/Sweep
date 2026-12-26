import React from "react";

const CloudShape: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg viewBox="0 0 240 90" className={className} aria-hidden="true" fill="currentColor">
    <path d="M38 78C17 78 6 64 14 51c7-11 22-13 32-7 6-22 33-33 57-20 12-20 47-23 65-3 23-9 49 4 51 25 16 2 24 15 19 26-3 6-9 6-15 6H38Z" />
  </svg>
);

interface CloudsProps {
  variant?: "hero" | "light" | "navy";
  className?: string;
}

export const Clouds: React.FC<CloudsProps> = ({ variant = "hero", className = "" }) => {
  const tone = {
    hero: {
      back: "text-white/15",
      mid: "text-white/25",
      front: "text-white/15",
    },
    light: {
      back: "text-sky-light/30",
      mid: "text-white/80",
      front: "text-white/70",
    },
    navy: {
      back: "text-sky-light/10",
      mid: "text-white/[0.06]",
      front: "text-white/[0.05]",
    },
  }[variant];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className={`cloud-drift-b absolute -left-16 top-10 w-[260px] blur-[1px] sm:w-[380px] ${tone.back}`}
      >
        <CloudShape className="w-full" />
      </div>
      <div
        className={`cloud-drift-a absolute -right-20 top-24 w-[260px] blur-[0.5px] sm:top-16 sm:w-[420px] ${tone.mid}`}
      >
        <CloudShape className="w-full" />
      </div>
      <div
        className={`cloud-drift-b absolute bottom-4 left-[30%] w-[220px] blur-[1px] sm:w-[340px] ${tone.front}`}
        style={{ animationDuration: "64s" }}
      >
        <CloudShape className="w-full" />
      </div>
      {variant === "hero" && (
        <div
          className={`cloud-drift-a absolute -bottom-8 right-[8%] hidden w-[300px] sm:block ${tone.back}`}
          style={{ animationDuration: "70s" }}
        >
          <CloudShape className="w-full" />
        </div>
      )}
    </div>
  );
};

interface WaveTransitionProps {
  from: string;
  to: string;
  flip?: boolean;
  className?: string;
}

export const WaveTransition: React.FC<WaveTransitionProps> = ({
  from,
  to,
  flip = false,
  className = "",
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none leading-none ${className}`}
    style={{ backgroundColor: from }}
  >
    <svg
      viewBox="0 0 1440 88"
      preserveAspectRatio="none"
      className="block h-10 w-full sm:h-16"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <path
        d="M0,46 C170,88 340,8 550,32 C770,58 900,90 1100,52 C1250,23 1350,22 1440,42 L1440,88 L0,88 Z"
        fill={to}
      />
    </svg>
  </div>
);
