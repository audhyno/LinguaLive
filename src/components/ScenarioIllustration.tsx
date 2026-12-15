import React, { memo } from "react";
import { RoleplayScenario } from "../data/scenarios";

interface ScenarioIllustrationProps {
  motif: RoleplayScenario["motifType"];
  cityLabel: string;
  language: string;
  className?: string;
}

export const ScenarioIllustration: React.FC<ScenarioIllustrationProps> = memo(({
  motif,
  cityLabel,
  language,
  className = "w-full h-44",
}) => {
  const paletteByMotif: Record<
    RoleplayScenario["motifType"],
    { bg: string; stroke: string; accent: string; surface: string }
  > = {
    izakaya: {
      bg: "from-[#0F172A] via-[#1E293B] to-[#0F172A]",
      stroke: "#38BDF8",
      accent: "#F59E0B",
      surface: "#1E293B",
    },
    bistro: {
      bg: "from-[#0F172A] via-[#172554] to-[#0F172A]",
      stroke: "#60A5FA",
      accent: "#38BDF8",
      surface: "#1E293B",
    },
    apartment: {
      bg: "from-[#1E293B] via-[#0F172A] to-[#1E293B]",
      stroke: "#FBBF24",
      accent: "#38BDF8",
      surface: "#0F172A",
    },
    studio: {
      bg: "from-[#0F172A] via-[#1E293B] to-[#0B1120]",
      stroke: "#34D399",
      accent: "#0284C7",
      surface: "#1E293B",
    },
    market: {
      bg: "from-[#0F172A] via-[#1E293B] to-[#111827]",
      stroke: "#F59E0B",
      accent: "#38BDF8",
      surface: "#1E293B",
    },
    trattoria: {
      bg: "from-[#1E293B] via-[#0F172A] to-[#172554]",
      stroke: "#38BDF8",
      accent: "#10B981",
      surface: "#0F172A",
    },
  };

  const theme = paletteByMotif[motif] || paletteByMotif.izakaya;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${theme.bg} select-none ${className}`}
      role="img"
      aria-label={`${cityLabel} ${language} cultural scenario illustration`}
    >
      {/* Subtle architectural coordinate grid */}
      <svg
        viewBox="0 0 400 220"
        className="w-full h-full object-cover"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`grid-${motif}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="400" height="220" fill={`url(#grid-${motif})`} />

        {motif === "izakaya" && (
          <g>
            {/* Cedar counter & hanging paper lanterns */}
            <line
              x1="30"
              y1="38"
              x2="370"
              y2="38"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.5"
            />
            {[95, 200, 305].map((cx, i) => (
              <g key={i}>
                <line
                  x1={cx}
                  y1="38"
                  x2={cx}
                  y2="56"
                  stroke="rgba(255,255,255,0.4)"
                  strokeWidth="1.5"
                />
                <rect
                  x={cx - 22}
                  y="56"
                  width="44"
                  height="54"
                  rx="20"
                  fill="rgba(245, 158, 11, 0.14)"
                  stroke={theme.accent}
                  strokeWidth="1.5"
                />
                <line
                  x1={cx - 18}
                  y1="74"
                  x2={cx + 18}
                  y2="74"
                  stroke="rgba(245, 158, 11, 0.35)"
                  strokeWidth="1"
                />
                <line
                  x1={cx - 18}
                  y1="92"
                  x2={cx + 18}
                  y2="92"
                  stroke="rgba(245, 158, 11, 0.35)"
                  strokeWidth="1"
                />
              </g>
            ))}
            {/* Wooden counter bar */}
            <path
              d="M25 162 H375 L390 184 H10 Z"
              fill="rgba(56, 189, 248, 0.08)"
              stroke={theme.stroke}
              strokeWidth="1.5"
            />
            {/* Sake carafe & cups */}
            <path
              d="M155 162 V136 C155 128 165 124 165 116 H177 C177 124 187 128 187 136 V162"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <rect
              x="202"
              y="146"
              width="18"
              height="16"
              rx="2"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <rect
              x="228"
              y="146"
              width="18"
              height="16"
              rx="2"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
          </g>
        )}

        {motif === "bistro" && (
          <g>
            {/* Haussmann awning & bistro table */}
            <path
              d="M40 32 H360 L380 68 H20 Z"
              fill="rgba(56, 189, 248, 0.12)"
              stroke={theme.stroke}
              strokeWidth="1.5"
            />
            {[60, 110, 160, 210, 260, 310, 350].map((x, idx) => (
              <line
                key={idx}
                x1={x}
                y1="32"
                x2={x}
                y2="68"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1"
              />
            ))}
            {/* Round marble table & espresso cup */}
            <ellipse
              cx="200"
              cy="152"
              rx="92"
              ry="18"
              fill="rgba(255,255,255,0.06)"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <line
              x1="200"
              y1="170"
              x2="200"
              y2="210"
              stroke="#E2E8F0"
              strokeWidth="2"
            />
            <path
              d="M182 128 H212 V142 C212 148 206 151 197 151 C188 151 182 148 182 142 Z"
              fill="rgba(56, 189, 248, 0.2)"
              stroke={theme.accent}
              strokeWidth="1.5"
            />
            <path
              d="M212 132 H219 C222 132 222 141 219 141 H212"
              stroke={theme.accent}
              strokeWidth="1.5"
            />
          </g>
        )}

        {motif === "apartment" && (
          <g>
            {/* Tall French balcony windows in Madrid */}
            {[115, 235].map((x, idx) => (
              <g key={idx}>
                <rect
                  x={x - 38}
                  y="32"
                  width="76"
                  height="144"
                  rx="38"
                  fill="rgba(251, 191, 36, 0.08)"
                  stroke={theme.stroke}
                  strokeWidth="1.5"
                />
                <line
                  x1={x}
                  y1="32"
                  x2={x}
                  y2="176"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1.2"
                />
                <line
                  x1={x - 38}
                  y1="104"
                  x2={x + 38}
                  y2="104"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1.2"
                />
              </g>
            ))}
            {/* Wrought iron railing */}
            <rect
              x="54"
              y="142"
              width="242"
              height="36"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            {[74, 98, 122, 146, 170, 194, 218, 242, 266].map((rx) => (
              <line
                key={rx}
                x1={rx}
                y1="142"
                x2={rx}
                y2="178"
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="1"
              />
            ))}
          </g>
        )}

        {motif === "studio" && (
          <g>
            {/* Industrial loft grid & prototype display frame */}
            <rect
              x="64"
              y="36"
              width="272"
              height="136"
              rx="8"
              fill="rgba(52, 211, 153, 0.06)"
              stroke={theme.stroke}
              strokeWidth="1.5"
            />
            <circle
              cx="148"
              cy="104"
              r="36"
              stroke="#E2E8F0"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle cx="148" cy="104" r="20" stroke={theme.accent} strokeWidth="2" />
            <line
              x1="212"
              y1="78"
              x2="306"
              y2="78"
              stroke="#E2E8F0"
              strokeWidth="2"
            />
            <line
              x1="212"
              y1="102"
              x2="288"
              y2="102"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.5"
            />
            <line
              x1="212"
              y1="126"
              x2="296"
              y2="126"
              stroke={theme.stroke}
              strokeWidth="1.5"
            />
          </g>
        )}

        {motif === "market" && (
          <g>
            {/* Market stall canopy & griddle */}
            <path
              d="M45 44 H355 L372 82 H28 Z"
              fill="rgba(245, 158, 11, 0.14)"
              stroke={theme.stroke}
              strokeWidth="1.5"
            />
            <rect
              x="75"
              y="138"
              width="250"
              height="42"
              rx="4"
              fill="rgba(56, 189, 248, 0.08)"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            {[135, 200, 265].map((cx, i) => (
              <circle
                key={i}
                cx={cx}
                cy="122"
                r="16"
                fill="rgba(245, 158, 11, 0.22)"
                stroke={theme.stroke}
                strokeWidth="1.5"
              />
            ))}
          </g>
        )}

        {motif === "trattoria" && (
          <g>
            {/* Bologna portico arches & wine glass */}
            {[100, 200, 300].map((cx, i) => (
              <path
                key={i}
                d={`M ${cx - 42} 176 V 92 A 42 42 0 0 1 ${cx + 42} 92 V 176`}
                stroke="rgba(255,255,255,0.26)"
                strokeWidth="1.5"
                fill="rgba(56, 189, 248, 0.05)"
              />
            ))}
            <path
              d="M184 114 H216 L212 138 C210 148 190 148 188 138 Z"
              fill="rgba(16, 185, 129, 0.18)"
              stroke={theme.accent}
              strokeWidth="1.5"
            />
            <line
              x1="200"
              y1="146"
              x2="200"
              y2="174"
              stroke={theme.accent}
              strokeWidth="1.5"
            />
            <line
              x1="186"
              y1="174"
              x2="214"
              y2="174"
              stroke={theme.accent}
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>

      {/* Measured contrast scrim for crisp caption readability */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
        <span className="font-medium tracking-wide">{cityLabel}</span>
        <span className="font-mono text-slate-300 tabular-nums">{language}</span>
      </div>
    </div>
  );
});
