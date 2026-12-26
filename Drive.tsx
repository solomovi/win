export default function Drive() {
  const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
  return (
    <svg
      className="drive"
      viewBox="0 0 720 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern id="grid" patternUnits="userSpaceOnUse" width="30" height="30">
          <path
            d="M0 30V0H30"
            stroke="#54cfdf"
            opacity=".12"
            strokeWidth=".7"
          />
        </pattern>
        <linearGradient id="speed">
          <stop stopColor="#1cbfcb" stopOpacity="0" />
          <stop offset=".58" stopColor="#23dfea" />
          <stop offset="1" stopColor="#2be7df" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="edge" x2=".75" y2="1">
          <stop stopColor="#0b597b" />
          <stop offset=".35" stopColor="#57fff0" />
          <stop offset=".55" stopColor="#1c9caa" />
          <stop offset="1" stopColor="#116083" />
        </linearGradient>
        <linearGradient id="metal" x2=".23" y2="1">
          <stop stopColor="#238396" />
          <stop offset=".18" stopColor="#0b3a54" />
          <stop offset=".5" stopColor="#0e2b40" />
          <stop offset=".9" stopColor="#04192b" />
          <stop offset="1" stopColor="#137e8c" />
        </linearGradient>
        <radialGradient id="bloom">
          <stop stopColor="#01e3cf" stopOpacity=".23" />
          <stop offset="1" stopColor="#0397b7" stopOpacity="0" />
        </radialGradient>
        <filter id="shine" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <g id="bolt">
          <circle r="8" fill="#062338" stroke="#25c7c4" />
          <circle r="6" stroke="#147888" />
          <path d="M-2 -3H2L4 0L2 3H-2L-4 0Z" stroke="#71e6d8" />
        </g>
        <g id="arm">
          <path
            d="M-20 -8Q-13 -29 17 -22L194 -12 Q212 -9 206 7Q204 15 194 15L16 25Q-17 30 -20 -8Z"
            fill="#071525"
            stroke="#148691"
            strokeWidth="2"
          />
          <path
            d="M-21 -10Q-14 -29 16 -24L193 -16Q209 -15 209 -1Q209 12 195 12L16 21Q-22 26 -21 -10Z"
            fill="url(#metal)"
            stroke="url(#edge)"
            strokeWidth="2"
          />
          <path
            d="M24 -16L173 -10L156 -6L26 -1Z"
            fill="#11bbbf"
            opacity=".18"
          />
          <path
            d="M17 -21L187 -14M24 17L178 9"
            stroke="#4fe2df"
            opacity=".65"
          />
          <use href="#bolt" x="194" y="-2" />
        </g>
      </defs>
      <path fill="url(#grid)" d="M0 0h720v320H0Z" />
      <ellipse cx="261" cy="150" rx="347" ry="236" fill="url(#bloom)" />
      {seq(38).map((i) => (
        <path
          key={i}
          d={
            "M" +
            (-270 + ((i * 101) % 345)) +
            " " +
            ((i * 67) % 320) +
            "h" +
            (230 + ((i * 271) % 405))
          }
          stroke="url(#speed)"
          opacity={0.13 + (i % 5) * 0.085}
          strokeWidth={i % 7 === 0 ? 2 : 0.8}
        />
      ))}
      <g transform="translate(272 170) rotate(-8)">
        {seq(8).map((i) => (
          <circle
            key={i}
            r={132 + i * 11}
            stroke={i % 2 ? "#1da0b2" : "#18f8e1"}
            opacity={0.12 + (i % 3) * 0.1}
            strokeDasharray={i === 2 ? "5 5" : i === 5 ? "2 7" : ""}
          />
        ))}
        {seq(120).map((i) => (
          <path
            key={i}
            transform={"rotate(" + i * 3 + ")"}
            d={"M0 -145v" + (i % 5 === 0 ? -10 : -4)}
            stroke="#54eddf"
            opacity={i % 5 === 0 ? 0.85 : 0.45}
            strokeWidth={i % 5 === 0 ? 1.7 : 1}
          />
        ))}
        <g stroke="#25f7da" strokeLinecap="round">
          <path
            d="M-176 -50A183 183 0 0 1 92 -158M160 -88A183 183 0 0 1 135 124M-118 140A183 183 0 0 1 -174 56"
            opacity=".65"
            strokeWidth="1.4"
          />
          <path
            d="M-141 -22A143 143 0 0 1 -65 -127M95 107A143 143 0 0 1 -34 139"
            strokeWidth="3"
          />
          <circle
            r="164"
            strokeDasharray="32 201 100 166 118 105"
            strokeWidth="2"
            opacity=".5"
          />
        </g>
        <use href="#arm" transform="rotate(152)" opacity=".58" />
        <circle r="113" stroke="#062335" strokeWidth="13" />
        {seq(54).map((i) => (
          <path
            key={i}
            transform={"rotate(" + (i * 360) / 54 + ")"}
            d="M-7 -115L-4 -116L-2 -121H2L4 -116L7 -115"
            stroke="#4de3da"
            fill="#0c3a4d"
            strokeWidth="1.35"
          />
        ))}
        <circle r="112" stroke="#149fa9" strokeWidth="1.5" />
        <circle r="106" stroke="#44d8cd" />
        <circle r="102" stroke="#24afbd" strokeDasharray="2 5" />
        <circle r="94" stroke="url(#edge)" strokeWidth="2" />
        {seq(5).map((i) => (
          <g key={i} transform={"rotate(" + (i * 72 + 16) + ")"}>
            <path
              d="M-16 -14Q-21 -43 -36 -69L-50 -79Q0 -96 50 -79L36 -69Q21 -43 16 -14Z"
              stroke="#23a6b4"
              strokeWidth="1.4"
              fill="url(#metal)"
            />
            <path
              d="M-13 -32L-23 -67Q0 -75 23 -67L13 -32L0 -44Z"
              fill="#0c4055"
              stroke="#148b94"
            />
            <use href="#bolt" y="-62" />
            <path d="M-40 -89Q0 -103 40 -89" stroke="#54ddd3" opacity=".8" />
          </g>
        ))}
        <circle r="38" stroke="#1ba7ac" strokeWidth="2" fill="url(#metal)" />
        <circle r="32" stroke="#3fffdc" />
        <g transform="rotate(-28)">
          <use href="#arm" />
          <g transform="translate(194 -2) rotate(36)">
            <path d="M-41 -9H47L41 5H-35Z" stroke="#1ac4bc" fill="#091f33" />
            <rect
              x="-43"
              y="-11"
              width="93"
              height="8"
              stroke="#44dbd6"
              rx="2"
              fill="url(#metal)"
            />
            {seq(11).map((i) => (
              <path
                key={i}
                d={"M" + (i * 8 - 37) + " -11v7"}
                stroke="#27a6a6"
              />
            ))}
          </g>
        </g>
        <circle r="19" fill="#072335" stroke="url(#edge)" strokeWidth="3" />
        <circle r="13" stroke="#28bfc2" />
        <circle r="7" fill="#19b9ba" opacity=".4" />
        {[
          [0, 0],
          [160, -88],
          [-141, -22],
          [95, 107],
          [170, -94],
          [-174, 56],
        ].map(([x, y], i) => (
          <g key={i} transform={"translate(" + x + " " + y + ")"}>
            <circle r={i ? 8 : 12} fill="#02ffdc" filter="url(#shine)" />
            <circle r={i ? 3 : 5} fill="#c1fff8" />
          </g>
        ))}
      </g>
      <path
        d="M411 166H478L512 132H624M422 247H518L552 213H665M101 84H23"
        stroke="#21adbd"
        opacity=".5"
        strokeDasharray="3 3"
      />
      {[
        [478, 166],
        [518, 247],
        [101, 84],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" stroke="#19d7cb" />
      ))}
    </svg>
  );
}
