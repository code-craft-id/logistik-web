import { useId } from "react";

/** Decorative brand illustration. Replace with an approved fleet or warehouse photo when available. */
export default function DeliveryIllustration({
  className = "",
}: {
  className?: string;
}) {
  // Each copy needs its own mask id: the page renders one copy for desktop and one for phones.
  const maskId = `rl-route-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ink = "var(--redlogistik-ink)";
  const red = "var(--redlogistik-red)";
  const green = "var(--redlogistik-green)";
  const line = "var(--redlogistik-line)";

  return (
    <svg
      className={className}
      viewBox="0 0 560 400"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="560" height="400" fill="var(--redlogistik-tint)" />

      {/* Route across the map: drawn once on load, static when reduced motion is on */}
      <style>{`
        .rl-route-reveal { stroke-dasharray: 560; stroke-dashoffset: 0; }
        @keyframes rl-route { from { stroke-dashoffset: 560; } to { stroke-dashoffset: 0; } }
        @media (prefers-reduced-motion: no-preference) { .rl-route-reveal { animation: rl-route 1.4s cubic-bezier(0.16, 1, 0.3, 1) 0.2s backwards; } }
      `}</style>
      <mask
        id={maskId}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="560"
        height="400"
      >
        <path
          className="rl-route-reveal"
          d="M58 104 C150 26 262 132 352 70 S470 40 500 86"
          fill="none"
          stroke="#fff"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </mask>
      <path
        mask={`url(#${maskId})`}
        d="M58 104 C150 26 262 132 352 70 S470 40 500 86"
        fill="none"
        stroke={red}
        strokeWidth="3"
        strokeDasharray="10 10"
        strokeLinecap="round"
      />
      <circle cx="58" cy="104" r="9" fill={red} />
      <circle cx="58" cy="104" r="3.5" fill="#fff" />
      <path
        d="M500 52 a18 18 0 0 1 18 18 c0 14-18 32-18 32 s-18-18-18-32 a18 18 0 0 1 18-18z"
        fill={green}
      />
      <circle cx="500" cy="70" r="6.5" fill="#fff" />

      {/* Small plane for export & import */}
      <g transform="translate(250 64) rotate(-14)" fill={ink}>
        <path d="M0 8 L34 6 L48 0 L52 4 L42 10 L52 16 L48 20 L34 14 L0 12 Z" />
        <path d="M18 7 L10 -6 L16 -6 L28 7 Z M18 13 L10 26 L16 26 L28 13 Z" />
      </g>

      {/* Warehouse */}
      <path
        d="M24 196 L104 158 L184 196 V300 H24 Z"
        fill="#fff"
        stroke={ink}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect
        x="62"
        y="232"
        width="84"
        height="68"
        fill={line}
        stroke={ink}
        strokeWidth="3"
      />
      <path
        d="M62 250 H146 M62 268 H146 M62 286 H146"
        stroke={ink}
        strokeWidth="2"
      />

      {/* Road */}
      <rect x="0" y="330" width="560" height="70" fill={ink} />
      <path
        d="M0 366 H560"
        stroke="#fff"
        strokeOpacity="0.55"
        strokeWidth="4"
        strokeDasharray="34 22"
      />

      {/* Truck */}
      <rect
        x="168"
        y="186"
        width="228"
        height="124"
        fill="#fff"
        stroke={ink}
        strokeWidth="3"
      />
      <rect x="168" y="278" width="228" height="14" fill={green} />
      <text
        x="190"
        y="248"
        fontFamily="var(--font-geist-sans), Arial, sans-serif"
        fontWeight="900"
        fontSize="38"
        letterSpacing="-2"
        fill={red}
      >
        RED»
      </text>
      <text
        x="292"
        y="248"
        fontFamily="var(--font-geist-sans), Arial, sans-serif"
        fontWeight="800"
        fontSize="22"
        letterSpacing="-1"
        fill={ink}
      >
        Logistik
      </text>
      <path
        d="M396 214 H462 L500 258 V310 H396 Z"
        fill={red}
        stroke={ink}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M410 226 H456 L484 260 H410 Z"
        fill="#dbe9e1"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="490" y="290" width="20" height="16" fill={ink} />
      <rect x="156" y="308" width="356" height="14" fill={ink} />
      {[222, 338, 456].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="328" r="27" fill={ink} />
          <circle cx={cx} cy="328" r="11" fill={line} />
        </g>
      ))}

      {/* Parcels */}
      <rect
        x="40"
        y="300"
        width="58"
        height="30"
        fill="#e8d3b0"
        stroke={ink}
        strokeWidth="2.5"
      />
      <rect
        x="100"
        y="282"
        width="48"
        height="48"
        fill="#e8d3b0"
        stroke={ink}
        strokeWidth="2.5"
      />
      <path d="M124 282 V300 M69 300 V312" stroke={ink} strokeWidth="2.5" />
    </svg>
  );
}
