function Desk({ mode }) {
  const warning = mode === "warning";
  const listening = mode === "listening";

  return (
    <svg
      viewBox="0 0 320 150"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-sm"
    >
      <rect x="0" y="136" width="320" height="6" rx="3" fill="#d2d2d7" />

      <rect x="22" y="128" width="156" height="8" rx="4" fill="#86868b" />
      <rect x="36" y="52" width="128" height="76" rx="8" fill="#1d1d1f" />
      <rect x="50" y="68" width="72" height="5" rx="2.5" fill="#6e6e73" />
      <rect x="50" y="82" width="92" height="5" rx="2.5" fill="#6e6e73" />
      <rect
        x="50"
        y="96"
        width="56"
        height="5"
        rx="2.5"
        fill={warning ? "#e5675d" : "#6e6e73"}
      />

      {listening && (
        <g fill="none" stroke="#0a5bd3" strokeWidth="3" strokeLinecap="round">
          <path className="wave-a" d="M200 86 q-7 9 0 18" />
          <path className="wave-b" d="M190 78 q-12 17 0 34" />
          <path className="wave-c" d="M180 70 q-17 25 0 50" />
        </g>
      )}

      <g transform="rotate(-8 246 136)">
        <g className={warning ? "phone-buzz" : undefined}>
          <rect x="218" y="64" width="56" height="72" rx="10" fill="#1d1d1f" />
          <rect
            x="223"
            y="70"
            width="46"
            height="58"
            rx="6"
            fill={warning ? "#b3261e" : "#3a3a3c"}
          />
          {warning && (
            <text
              x="246"
              y="108"
              textAnchor="middle"
              fontSize="30"
              fontWeight="700"
              fill="#ffffff"
            >
              !
            </text>
          )}
        </g>
      </g>
    </svg>
  );
}

export default Desk;
