function roundCoord(value: number): number {
  return Number(value.toFixed(2));
}

const PROTRACTOR_PIVOT_X = 36;
const PROTRACTOR_PIVOT_Y = 36;
const PROTRACTOR_RADIUS = 190;

const PROTRACTOR_TICKS = Array.from({ length: 19 }, (_, idx) => {
  const deg = idx * 5;
  const rad = (deg * Math.PI) / 180;
  const isMajor = deg % 15 === 0;
  const tickLen = isMajor ? 12 : 6;
  const innerR = PROTRACTOR_RADIUS - tickLen;
  const x1 = roundCoord(PROTRACTOR_PIVOT_X + innerR * Math.cos(rad));
  const y1 = roundCoord(PROTRACTOR_PIVOT_Y + innerR * Math.sin(rad));
  const x2 = roundCoord(PROTRACTOR_PIVOT_X + PROTRACTOR_RADIUS * Math.cos(rad));
  const y2 = roundCoord(PROTRACTOR_PIVOT_Y + PROTRACTOR_RADIUS * Math.sin(rad));
  const showLabel =
    deg === 0 || deg === 30 || deg === 45 || deg === 60 || deg === 90;
  const labelR = PROTRACTOR_RADIUS + 14;
  const lx = roundCoord(PROTRACTOR_PIVOT_X + labelR * Math.cos(rad));
  const ly = roundCoord(PROTRACTOR_PIVOT_Y + labelR * Math.sin(rad));

  return {
    deg,
    isMajor,
    x1,
    y1,
    x2,
    y2,
    showLabel,
    lx,
    ly,
  };
});

const PROTRACTOR_GRID_RAYS = [15, 30, 45, 60, 75].map((deg) => {
  const rad = (deg * Math.PI) / 180;
  return {
    deg,
    x: roundCoord(PROTRACTOR_PIVOT_X + PROTRACTOR_RADIUS * Math.cos(rad)),
    y: roundCoord(PROTRACTOR_PIVOT_Y + PROTRACTOR_RADIUS * Math.sin(rad)),
  };
});

const TAPE_TICKS = Array.from({ length: 19 }, (_, idx) => {
  const x = 42 + idx * 8;
  const isMajor = idx % 3 === 0;
  return {
    x,
    isMajor,
    y2: isMajor ? 145 : 141,
  };
});

function GoldFourPointStar({
  cx,
  cy,
  size = 11,
  delay = "0s",
  duration = "3.8s",
}: {
  readonly cx: number;
  readonly cy: number;
  readonly size?: number;
  readonly delay?: string;
  readonly duration?: string;
}) {
  const outer = roundCoord(size);
  const waist = roundCoord(size * 0.22);
  const inner = roundCoord(size * 0.54);
  const innerWaist = roundCoord(size * 0.12);
  const haloR = roundCoord(size * 1.18);
  const ringR = roundCoord(size * 0.72);
  const coreR = roundCoord(Math.max(1.5, size * 0.19));

  const outerPath = `M ${cx} ${roundCoord(cy - outer)} L ${roundCoord(cx + waist)} ${roundCoord(cy - waist)} L ${roundCoord(cx + outer)} ${cy} L ${roundCoord(cx + waist)} ${roundCoord(cy + waist)} L ${cx} ${roundCoord(cy + outer)} L ${roundCoord(cx - waist)} ${roundCoord(cy + waist)} L ${roundCoord(cx - outer)} ${cy} L ${roundCoord(cx - waist)} ${roundCoord(cy - waist)} Z`;
  const innerPath = `M ${cx} ${roundCoord(cy - inner)} L ${roundCoord(cx + innerWaist)} ${roundCoord(cy - innerWaist)} L ${roundCoord(cx + inner)} ${cy} L ${roundCoord(cx + innerWaist)} ${roundCoord(cy + innerWaist)} L ${cx} ${roundCoord(cy + inner)} L ${roundCoord(cx - innerWaist)} ${roundCoord(cy + innerWaist)} L ${roundCoord(cx - inner)} ${cy} L ${roundCoord(cx - innerWaist)} ${roundCoord(cy - innerWaist)} Z`;

  return (
    <g
      className="svg-star-twinkle"
      style={{
        transformOrigin: "center",
        transformBox: "fill-box",
        animationDelay: delay,
        animationDuration: duration,
      }}
    >
      <circle cx={cx} cy={cy} r={haloR} fill="#FACC15" fillOpacity="0.32" />
      <circle
        cx={cx}
        cy={cy}
        r={ringR}
        stroke="#FDE047"
        strokeWidth="0.9"
        strokeOpacity="0.65"
      />
      <path d={outerPath} fill="#FACC15" />
      <path d={innerPath} fill="#FFFFFF" />
      <circle cx={cx} cy={cy} r={coreR} fill="#FFFFFF" />
    </g>
  );
}

export function SurveyingBackdropDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-10 overflow-hidden"
    >
      {/* 1. Protractor Arc & Sweeping Sight Ray α (Top-Left) */}
      <svg
        viewBox="0 0 280 280"
        fill="none"
        className="svg-gold-glow absolute -top-3 -left-3 h-48 w-48 opacity-45 sm:h-60 sm:w-60 md:top-2 md:left-2 md:h-72 md:w-72 md:opacity-85 lg:h-80 lg:w-80"
      >
        {/* Horizontal & vertical quadrant axes */}
        <line
          x1="36"
          y1="36"
          x2="246"
          y2="36"
          stroke="#FACC15"
          strokeWidth="1.4"
          strokeOpacity="0.85"
        />
        <line
          x1="36"
          y1="36"
          x2="36"
          y2="246"
          stroke="#FACC15"
          strokeWidth="1.4"
          strokeOpacity="0.85"
        />

        {/* Subtle radial dashed grid */}
        {PROTRACTOR_GRID_RAYS.map((ray) => (
          <line
            key={ray.deg}
            x1="36"
            y1="36"
            x2={ray.x}
            y2={ray.y}
            stroke="#FDE047"
            strokeWidth="0.9"
            strokeDasharray="3 5"
            strokeOpacity="0.45"
          />
        ))}

        {/* Concentric quadrant arcs */}
        <path
          d="M 101 36 A 65 65 0 0 1 36 101"
          stroke="#FDE047"
          strokeWidth="1.2"
          strokeOpacity="0.6"
        />
        <path
          d="M 151 36 A 115 115 0 0 1 36 151"
          stroke="#FACC15"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          strokeOpacity="0.55"
        />
        <path
          d="M 191 36 A 155 155 0 0 1 36 191"
          stroke="#FDE047"
          strokeWidth="1.2"
          strokeOpacity="0.6"
        />
        <path
          d="M 226 36 A 190 190 0 0 1 36 226"
          stroke="#FDE047"
          strokeWidth="1.8"
          strokeOpacity="0.95"
        />

        {/* Degree ticks (0° to 90°) */}
        {PROTRACTOR_TICKS.map((tick) => (
          <g key={tick.deg}>
            <line
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke="#FDE047"
              strokeWidth={tick.isMajor ? "1.5" : "1"}
              strokeOpacity={tick.isMajor ? "0.95" : "0.65"}
            />
            {tick.showLabel ? (
              <text
                x={tick.lx}
                y={tick.ly}
                fill="#FEF08A"
                fillOpacity="0.95"
                fontSize="9.5"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
                fontWeight="700"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {tick.deg}°
              </text>
            ) : null}
          </g>
        ))}

        {/* Dynamic angle arc α matching sweeping ray */}
        <path
          d="M 132 36 A 96 96 0 0 1 92.43 113.67"
          stroke="#FACC15"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="90.48 120"
          className="svg-protractor-arc-sweep"
        />

        {/* Sweeping sight ray at base 38° */}
        <g
          className="svg-protractor-sweep"
          style={{ transformOrigin: "36px 36px", transformBox: "view-box" }}
        >
          <line
            x1="36"
            y1="36"
            x2="201.48"
            y2="165.29"
            stroke="#FDE047"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="181.27"
            y1="158.66"
            x2="190.17"
            y2="147.3"
            stroke="#FEF08A"
            strokeWidth="1.3"
          />
          <GoldFourPointStar
            cx={185.72}
            cy={152.98}
            size={10}
            delay="0.4s"
            duration="3.4s"
          />
          <text
            x="124.25"
            y="104.95"
            fill="#FEF08A"
            fontSize="12.5"
            fontStyle="italic"
            fontWeight="700"
            textAnchor="middle"
            dominantBaseline="central"
          >
            α
          </text>
        </g>

        {/* Center pivot ring */}
        <circle
          cx="36"
          cy="36"
          r="7.5"
          stroke="#FDE047"
          strokeWidth="1.4"
          strokeOpacity="0.95"
        />
        <circle cx="36" cy="36" r="3" fill="#FFFFFF" />
      </svg>

      {/* 2. Geometric Triangle & Sparkling Vertices (Top-Right) */}
      <svg
        viewBox="0 0 280 280"
        fill="none"
        className="svg-gold-glow hidden md:block absolute top-2 right-2 h-64 w-64 opacity-75 lg:h-76 lg:w-76"
      >
        <defs>
          <linearGradient
            id="backdrop-tri-gold"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#FDE047" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g className="svg-float-slow">
          {/* Very slow rotating dashed circumcircle & compass ring */}
          <g
            className="svg-orbit-spin-slow"
            style={{ transformOrigin: "152px 128px", transformBox: "view-box" }}
          >
            <circle
              cx="152"
              cy="128"
              r="96"
              stroke="#FACC15"
              strokeWidth="1.2"
              strokeDasharray="5 7"
              strokeOpacity="0.7"
            />
            <path
              d="M 152 14 A 114 114 0 0 1 258 84"
              stroke="#FDE047"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
            <path
              d="M 152 242 A 114 114 0 0 1 46 172"
              stroke="#FACC15"
              strokeWidth="1.2"
              strokeDasharray="2 6"
              strokeOpacity="0.65"
            />
            <circle cx="152" cy="32" r="2.2" fill="#FEF08A" />
            <circle cx="248" cy="128" r="2.2" fill="#FACC15" />
          </g>

          {/* Surveying triangle ABC */}
          <polygon
            points="168,38 74,178 232,166"
            fill="url(#backdrop-tri-gold)"
            stroke="#FDE047"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Faint dashed interior construction / altitude line */}
          <line
            x1="168"
            y1="38"
            x2="160"
            y2="171.5"
            stroke="#FACC15"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            strokeOpacity="0.75"
          />
          <polyline
            points="152,172.1 151.4,164.1 159.4,163.5"
            stroke="#FACC15"
            strokeWidth="1.2"
            strokeOpacity="0.75"
          />

          {/* Subtle vertex angle arcs */}
          <path
            d="M 154.6 57.9 A 24 24 0 0 0 178.9 59.3"
            stroke="#FACC15"
            strokeWidth="1.4"
          />
          <path
            d="M 97.9 176.2 A 24 24 0 0 0 87.4 158.1"
            stroke="#FDE047"
            strokeWidth="1.3"
            strokeOpacity="0.9"
          />

          {/* Vertex labels */}
          <text
            x="181"
            y="28"
            fill="#FEF08A"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            A
          </text>
          <text
            x="55"
            y="190"
            fill="#FEF08A"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            B
          </text>
          <text
            x="244"
            y="176"
            fill="#FEF08A"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            C
          </text>

          {/* 3 Staggered 4-point twinkling star vertices */}
          <GoldFourPointStar
            cx={168}
            cy={38}
            size={11}
            delay="0s"
            duration="3.4s"
          />
          <GoldFourPointStar
            cx={74}
            cy={178}
            size={9.5}
            delay="1.2s"
            duration="4.2s"
          />
          <GoldFourPointStar
            cx={232}
            cy={166}
            size={9.5}
            delay="2.3s"
            duration="4.8s"
          />
        </g>
      </svg>

      {/* 3. Extending Measuring Tape Reel (Bottom-Right) */}
      <svg
        viewBox="0 0 320 200"
        fill="none"
        className="svg-gold-glow hidden md:block absolute right-3 bottom-2 h-44 w-72 opacity-80 lg:right-6 lg:bottom-4 lg:h-48 lg:w-80"
      >
        {/* Extending / retracting graduated tape blade */}
        <g
          className="svg-tape-extend"
          style={{ transformOrigin: "188px 147px", transformBox: "view-box" }}
        >
          <rect
            x="34"
            y="136"
            width="154"
            height="22"
            rx="1.5"
            fill="#FACC15"
            fillOpacity="0.1"
          />
          <line
            x1="34"
            y1="136"
            x2="198"
            y2="136"
            stroke="#FDE047"
            strokeWidth="1.6"
          />
          <line
            x1="34"
            y1="158"
            x2="218"
            y2="158"
            stroke="#FDE047"
            strokeWidth="1.6"
          />

          {/* Millimeter / centimeter tick marks */}
          {TAPE_TICKS.map((tick) => (
            <line
              key={tick.x}
              x1={tick.x}
              y1="136"
              x2={tick.x}
              y2={tick.y2}
              stroke="#FDE047"
              strokeWidth={tick.isMajor ? "1.4" : "0.95"}
              strokeOpacity={tick.isMajor ? "0.95" : "0.75"}
            />
          ))}

          {/* Right-angle metal end-hook + subtle end glint */}
          <path
            d="M 34 134 L 27 134 L 27 161 L 34 161"
            stroke="#FACC15"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <GoldFourPointStar
            cx={31}
            cy={147}
            size={7.5}
            delay="0.8s"
            duration="4.4s"
          />
        </g>

        {/* Tape reel housing */}
        <path
          d="M 218 158 L 266 158 C 280 158 290 144 290 124 C 290 92 268 66 238 66 C 208 66 186 90 186 120 C 186 135 191 149 201 158"
          stroke="#FDE047"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        {/* Top lock latch */}
        <path
          d="M 224 66 L 228 57 L 248 57 L 252 66"
          stroke="#FACC15"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Inner coiled tape rings */}
        <circle
          cx="238"
          cy="116"
          r="35"
          stroke="#FACC15"
          strokeWidth="1.2"
          strokeOpacity="0.8"
        />
        <circle
          cx="238"
          cy="116"
          r="25"
          stroke="#FDE047"
          strokeWidth="1.1"
          strokeDasharray="6 4"
          strokeOpacity="0.65"
        />
        <circle
          cx="238"
          cy="116"
          r="15"
          stroke="#FACC15"
          strokeWidth="1.1"
          strokeOpacity="0.75"
        />
        {/* Center hub */}
        <circle
          cx="238"
          cy="116"
          r="9"
          stroke="#FDE047"
          strokeWidth="1.6"
        />
        <line
          x1="234"
          y1="112"
          x2="242"
          y2="120"
          stroke="#FEF08A"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Flowing baseline dimension underneath */}
        <line
          x1="34"
          y1="175"
          x2="188"
          y2="175"
          stroke="#FACC15"
          strokeWidth="1.2"
          strokeDasharray="5 5"
          strokeOpacity="0.85"
          className="svg-dash-flow-slow"
        />
        <line
          x1="34"
          y1="170"
          x2="34"
          y2="180"
          stroke="#FDE047"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
        <line
          x1="188"
          y1="170"
          x2="188"
          y2="180"
          stroke="#FDE047"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
        <text
          x="111"
          y="190"
          fill="#FEF08A"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="ui-monospace, SFMono-Regular, monospace"
          textAnchor="middle"
        >
          BC (m)
        </text>
      </svg>

      {/* 4. Elevation Right Triangle & Sparkling 4-Point Apex Star (Bottom-Left) */}
      <svg
        viewBox="0 0 300 240"
        fill="none"
        className="svg-gold-glow hidden md:block absolute bottom-2 left-3 h-52 w-64 opacity-80 lg:bottom-4 lg:left-6 lg:h-60 lg:w-72"
      >
        {/* Ground / eye-level reference line */}
        <line
          x1="18"
          y1="200"
          x2="274"
          y2="200"
          stroke="#FACC15"
          strokeWidth="1.1"
          strokeDasharray="4 6"
          strokeOpacity="0.55"
        />

        {/* Triangle base C-B-D & vertical elevation segment D-A */}
        <line
          x1="34"
          y1="200"
          x2="238"
          y2="200"
          stroke="#FDE047"
          strokeWidth="1.6"
          strokeOpacity="0.9"
        />
        <line
          x1="238"
          y1="200"
          x2="238"
          y2="48"
          stroke="#FDE047"
          strokeWidth="1.7"
        />

        {/* Secondary sight line B -> A */}
        <line
          x1="128"
          y1="200"
          x2="238"
          y2="48"
          stroke="#FACC15"
          strokeWidth="1.3"
          strokeOpacity="0.7"
        />

        {/* Animated dashed hypotenuse C -> A */}
        <line
          x1="34"
          y1="200"
          x2="238"
          y2="48"
          stroke="#FDE047"
          strokeWidth="1.8"
          strokeDasharray="7 6"
          className="svg-dash-flow-slow"
        />

        {/* Right-angle square marker at D */}
        <polyline
          points="222,200 222,184 238,184"
          stroke="#FACC15"
          strokeWidth="1.6"
        />

        {/* Elevation angle arcs β (at C) and α (at B) */}
        <path
          d="M 74 200 A 40 40 0 0 0 66.1 176.1"
          stroke="#FACC15"
          strokeWidth="1.6"
        />
        <path
          d="M 156 200 A 28 28 0 0 0 144.4 177.3"
          stroke="#FDE047"
          strokeWidth="1.4"
          strokeOpacity="0.9"
        />

        {/* Base station dots */}
        <circle cx="34" cy="200" r="3" fill="#FEF08A" />
        <circle cx="128" cy="200" r="2.8" fill="#FDE047" />
        <circle cx="238" cy="200" r="3" fill="#FEF08A" />

        {/* Angle & height labels */}
        <text
          x="83"
          y="189"
          fill="#FEF08A"
          fontSize="11.5"
          fontStyle="italic"
          fontWeight="700"
        >
          β
        </text>
        <text
          x="161"
          y="189"
          fill="#FEF08A"
          fontSize="11.5"
          fontStyle="italic"
          fontWeight="700"
        >
          α
        </text>
        <text
          x="251"
          y="128"
          fill="#FEF08A"
          fontSize="12.5"
          fontStyle="italic"
          fontWeight="700"
        >
          H
        </text>

        {/* Sparkling 4-point star at apex A(238, 48) */}
        <GoldFourPointStar
          cx={238}
          cy={48}
          size={14}
          delay="0.2s"
          duration="3.6s"
        />
      </svg>
    </div>
  );
}

export function SurveyingForegroundOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none hidden md:block absolute -inset-8 z-30 overflow-visible lg:-inset-12"
    >
      {/* Top-Left card rim overlay: delicate protractor quadrant & gliding sight ray */}
      <svg
        viewBox="0 0 200 200"
        fill="none"
        className="svg-gold-glow-soft absolute -top-2 -left-2 h-44 w-44 opacity-45"
      >
        <path
          d="M 156 32 A 124 124 0 0 1 32 156"
          stroke="#FDE047"
          strokeWidth="1.2"
          strokeDasharray="6 5"
        />
        <path
          d="M 118 32 A 86 86 0 0 1 32 118"
          stroke="#FACC15"
          strokeWidth="1"
          strokeOpacity="0.7"
        />
        <line x1="32" y1="20" x2="32" y2="162" stroke="#FACC15" strokeWidth="1" strokeOpacity="0.55" />
        <line x1="20" y1="32" x2="162" y2="32" stroke="#FACC15" strokeWidth="1" strokeOpacity="0.55" />

        {/* Subtle tick notches along outer arc */}
        <line x1="150" y1="32" x2="156" y2="32" stroke="#FEF08A" strokeWidth="1.3" />
        <line x1="133.9" y1="88" x2="139.4" y2="94" stroke="#FEF08A" strokeWidth="1.3" />
        <line x1="88" y1="133.9" x2="94" y2="139.4" stroke="#FEF08A" strokeWidth="1.3" />
        <line x1="32" y1="150" x2="32" y2="156" stroke="#FEF08A" strokeWidth="1.3" />

        {/* Gliding foreground sight ray brushing across top-left glass corner */}
        <g
          className="svg-foreground-ray-glide"
          style={{ transformOrigin: "32px 32px", transformBox: "view-box" }}
        >
          <line
            x1="32"
            y1="32"
            x2="136.5"
            y2="136.5"
            stroke="#FDE047"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <GoldFourPointStar
            cx={119.68}
            cy={119.68}
            size={8.5}
            delay="0.5s"
            duration="4s"
          />
        </g>

        <circle cx="32" cy="32" r="2.2" fill="#FEF08A" />
      </svg>

      {/* Bottom-Left card rim overlay: delicate flowing dashed elevation line */}
      <svg
        viewBox="0 0 240 150"
        fill="none"
        className="svg-gold-glow-soft absolute -bottom-3 left-4 h-36 w-56 opacity-40"
      >
        <line
          x1="18"
          y1="122"
          x2="206"
          y2="122"
          stroke="#FACC15"
          strokeWidth="1"
          strokeDasharray="4 6"
          strokeOpacity="0.6"
        />
        <line
          x1="28"
          y1="122"
          x2="184"
          y2="26"
          stroke="#FDE047"
          strokeWidth="1.3"
          strokeDasharray="6 5"
          className="svg-dash-flow-slow"
        />
        <path
          d="M 66 122 A 38 38 0 0 0 60.4 102"
          stroke="#FACC15"
          strokeWidth="1.2"
        />
        <text
          x="74"
          y="112"
          fill="#FEF08A"
          fontSize="11"
          fontStyle="italic"
          fontWeight="600"
        >
          α
        </text>
        <GoldFourPointStar
          cx={184}
          cy={26}
          size={7.5}
          delay="1.5s"
          duration="4.6s"
        />
      </svg>

      {/* Top-Right corner rim overlay: delicate compass arc & tangents avoiding LanguageSwitcher */}
      <svg
        viewBox="0 0 180 160"
        fill="none"
        className="svg-gold-glow-soft absolute -top-3 -right-3 h-36 w-40 opacity-35"
      >
        <path
          d="M 62 24 A 92 92 0 0 1 154 116"
          stroke="#FACC15"
          strokeWidth="1.2"
          strokeDasharray="5 6"
        />
        <line
          x1="142"
          y1="22"
          x2="96"
          y2="92"
          stroke="#FDE047"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        <line
          x1="142"
          y1="22"
          x2="164"
          y2="110"
          stroke="#FACC15"
          strokeWidth="1"
          strokeOpacity="0.55"
        />
        <GoldFourPointStar
          cx={142}
          cy={22}
          size={8}
          delay="0.9s"
          duration="3.8s"
        />
      </svg>
    </div>
  );
}

export function LeftCardCornerWatermark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 220"
      fill="none"
      className="svg-gold-glow-soft pointer-events-none select-none absolute -right-4 -bottom-4 z-0 h-44 w-44 opacity-25 sm:h-52 sm:w-52"
    >
      {/* Minimalist elevation right-triangle & angle arc watermark */}
      <line
        x1="20"
        y1="184"
        x2="188"
        y2="184"
        stroke="#FACC15"
        strokeWidth="1.2"
      />
      <line
        x1="188"
        y1="184"
        x2="188"
        y2="34"
        stroke="#FACC15"
        strokeWidth="1.2"
      />
      <line
        x1="36"
        y1="184"
        x2="188"
        y2="34"
        stroke="#FDE047"
        strokeWidth="1.3"
        strokeDasharray="5 5"
      />
      <polyline
        points="174,184 174,170 188,170"
        stroke="#FACC15"
        strokeWidth="1.2"
      />
      <path
        d="M 88 184 A 52 52 0 0 0 73.1 147.5"
        stroke="#FDE047"
        strokeWidth="1.2"
      />
      <path
        d="M 108 184 A 72 72 0 0 0 87.4 133.5"
        stroke="#FACC15"
        strokeWidth="1"
        strokeDasharray="3 4"
      />
      <circle cx="36" cy="184" r="3" fill="#FEF08A" />
      <circle cx="188" cy="184" r="3" fill="#FEF08A" />
      <circle cx="188" cy="34" r="3.5" fill="#FACC15" />
    </svg>
  );
}
