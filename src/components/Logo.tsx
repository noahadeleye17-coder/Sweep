import React from "react";

interface LogoMarkProps {
  dark?: boolean;
  className?: string;
  animated?: boolean;
}

export const LogoMark: React.FC<LogoMarkProps> = ({
  dark = false,
  className = "",
  animated = true,
}) => {
  const bottom = dark ? "#FFFFFF" : "#0C1B2A";
  const middle = dark ? "#7CC4F0" : "#0B4F8A";

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" fill="none">
      <rect x="4" y="26" width="32" height="9" rx="4.5" fill={bottom} />
      <rect x="4" y="14.5" width="26" height="9" rx="4.5" fill={middle} />
      <g className={animated ? "logo-lift" : undefined}>
        <rect
          x="11"
          y="3.5"
          width="22"
          height="9"
          rx="4.5"
          fill="#F4B860"
          transform="rotate(-8 22 8)"
        />
      </g>
    </svg>
  );
};
