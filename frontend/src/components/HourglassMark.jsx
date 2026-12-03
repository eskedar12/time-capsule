export default function HourglassMark({ size = 180, animated = false }) {
  return (
    <svg
      width={size}
      height={size * 1.18}
      viewBox="0 0 180 212"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="glassBody" x1="36" y1="16" x2="144" y2="196" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.86" />
          <stop offset="50%" stopColor="#F3ECFD" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#D5C4F3" stopOpacity="0.58" />
        </linearGradient>
        <linearGradient id="violetSand" x1="90" y1="90" x2="90" y2="192" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#322354" />
          <stop offset="100%" stopColor="#1A112E" />
        </linearGradient>
      </defs>

      {/* Subtle shadow */}
      <ellipse cx="90" cy="197" rx="48" ry="6" fill="#1F1635" fillOpacity="0.14" />

      {/* Glass outer bulb */}
      <path
        d="M42 18C42 13 46 10 52 10H128C134 10 138 13 138 18C138 56 122 83 98 101C95 103.5 95 108.5 98 111C122 129 138 156 138 190C138 195 134 198 128 198H52C46 198 42 195 42 190C42 156 58 129 82 111C85 108.5 85 103.5 82 101C58 83 42 56 42 18Z"
        fill="url(#glassBody)"
        stroke="#1F1635"
        strokeOpacity="0.28"
        strokeWidth="2"
      />

      {/* Clock dial resting in upper bulb */}
      <circle cx="90" cy="54" r="24" fill="#FCF9FF" stroke="#1F1635" strokeWidth="2.2" />
      <circle cx="90" cy="54" r="20" stroke="#1F1635" strokeOpacity="0.14" strokeWidth="1" />
      {/* Dial ticks */}
      <line x1="90" y1="33" x2="90" y2="37" stroke="#1F1635" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="111" y1="54" x2="107" y2="54" stroke="#1F1635" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="69" y1="54" x2="73" y2="54" stroke="#1F1635" strokeWidth="1.5" strokeLinecap="round" />
      {/* Clock hands */}
      <line x1="90" y1="54" x2="80" y2="45" stroke="#1F1635" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="90" y1="54" x2="103" y2="49" stroke="#734AE8" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="90" cy="54" r="2.2" fill="#1F1635" />

      {/* Upper sand cradle */}
      <path
        d="M52 72C66 78 114 78 128 72C120 85 107 95 94 103C91 105 89 105 86 103C73 95 60 85 52 72Z"
        fill="url(#violetSand)"
      />

      {/* Falling sand stream */}
      <line x1="90" y1="108" x2="90" y2="152" stroke="#1F1635" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="2 4" />
      {animated && (
        <>
          <circle className="sand-grain-1" cx="90" cy="112" r="1.6" fill="#1F1635" />
          <circle className="sand-grain-2" cx="90" cy="116" r="1.4" fill="#734AE8" />
        </>
      )}

      {/* Bottom sand mound */}
      <path
        d="M47 190C58 175 78 153 90 148C102 153 122 175 133 190C133 193 130 194 126 194H54C50 194 47 193 47 190Z"
        fill="url(#violetSand)"
      />

      {/* Glass specular highlights */}
      <path
        d="M53 26C52 46 58 64 70 79"
        stroke="#FFFFFF"
        strokeOpacity="0.9"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M53 178C54 159 60 143 71 129"
        stroke="#FFFFFF"
        strokeOpacity="0.75"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
