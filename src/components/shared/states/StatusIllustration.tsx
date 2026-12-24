export type StatusKind = 'notFound' | 'forbidden' | 'error' | 'offline' | 'serverDown';

/** Crisp Red & Black vector illustrations for error, guard, and offline pages. */
export function StatusIllustration({ kind, className = 'h-36 w-auto sm:h-44' }: { kind: StatusKind; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 240 160" fill="none" className={className}>
      {/* Ground shadow ellipse (flat graphic shape, no CSS blur/shadow) */}
      <ellipse cx="120" cy="144" rx="88" ry="8" fill="#F4F4F5" />

      {kind === 'serverDown' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* Left: Cloud / API Server Stack */}
          <rect x="30" y="34" width="66" height="84" rx="6" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.5" />
          <path d="M30 48h66M30 76h66M30 104h66" stroke="#E4E4E7" strokeWidth="2" />
          <circle cx="42" cy="41" r="2.5" fill="#DC2626" />
          <circle cx="51" cy="41" r="2.5" fill="#09090B" />
          <rect x="40" y="59" width="32" height="6" rx="2" fill="#F4F4F5" />
          <circle cx="82" cy="62" r="3" fill="#DC2626" />
          <rect x="40" y="87" width="32" height="6" rx="2" fill="#F4F4F5" />
          <circle cx="82" cy="90" r="3" fill="#D4D4D8" />

          {/* Broken connection line */}
          <path d="M96 76h14M130 76h14" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="4 4" />

          {/* Center Disconnected Badge */}
          <circle cx="120" cy="76" r="16" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2.5" />
          <path d="M114 70l12 12M126 70l-12 12" stroke="#DC2626" strokeWidth="2.5" />

          {/* Right: POS Terminal / Browser */}
          <rect x="144" y="42" width="66" height="76" rx="6" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.5" />
          <path d="M144 56h66" stroke="#E4E4E7" strokeWidth="2" />
          <circle cx="155" cy="49" r="2" fill="#09090B" />
          <circle cx="163" cy="49" r="2" fill="#DC2626" />
          <rect x="156" y="68" width="42" height="14" rx="3" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1.5" />
          <rect x="156" y="90" width="18" height="16" rx="2" fill="#F4F4F5" />
          <rect x="180" y="90" width="18" height="16" rx="2" fill="#09090B" fillOpacity="0.1" />
        </g>
      )}

      {kind === 'notFound' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="38" y="24" width="164" height="108" rx="8" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.5" />
          <path d="M38 42h164" stroke="#E4E4E7" strokeWidth="2" />
          <circle cx="52" cy="33" r="3" fill="#DC2626" />
          <circle cx="62" cy="33" r="3" fill="#09090B" />
          <circle cx="72" cy="33" r="3" fill="#D4D4D8" />
          <rect x="56" y="58" width="58" height="8" rx="2" fill="#F4F4F5" />
          <rect x="56" y="74" width="40" height="8" rx="2" fill="#F4F4F5" />
          <rect x="56" y="90" width="50" height="8" rx="2" fill="#FEF2F2" />
          {/* Magnifier */}
          <circle cx="148" cy="82" r="22" fill="#FEF2F2" stroke="#DC2626" strokeWidth="4" />
          <path d="M164 98l18 18" stroke="#09090B" strokeWidth="5.5" />
          <path d="M142 76a6 6 0 1 1 7 6v4" stroke="#09090B" strokeWidth="2.8" />
          <circle cx="149" cy="93" r="2" fill="#DC2626" />
        </g>
      )}

      {kind === 'forbidden' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="44" y="24" width="152" height="108" rx="8" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.5" />
          <path d="M44 42h152" stroke="#E4E4E7" strokeWidth="2" />
          <circle cx="58" cy="33" r="3" fill="#DC2626" />
          <circle cx="68" cy="33" r="3" fill="#09090B" />
          {/* Lock shackle */}
          <path d="M104 72V60a16 16 0 0 1 32 0v12" stroke="#09090B" strokeWidth="4.5" />
          {/* Lock body */}
          <rect x="92" y="70" width="56" height="42" rx="6" fill="#09090B" />
          <circle cx="120" cy="88" r="5" fill="#DC2626" />
          <path d="M120 92v9" stroke="#DC2626" strokeWidth="3.5" />
        </g>
      )}

      {kind === 'error' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="40" y="24" width="160" height="108" rx="8" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.5" />
          <path d="M40 42h160" stroke="#E4E4E7" strokeWidth="2" />
          <circle cx="54" cy="33" r="3" fill="#DC2626" />
          <circle cx="64" cy="33" r="3" fill="#09090B" />
          <path d="M120 56L154 112H86L120 56Z" fill="#FEF2F2" stroke="#DC2626" strokeWidth="3.5" />
          <path d="M120 75v16" stroke="#09090B" strokeWidth="3.5" />
          <circle cx="120" cy="100" r="2.8" fill="#DC2626" />
          <path d="M60 64h14M60 76h8M164 92h14M170 104h8" stroke="#E4E4E7" strokeWidth="3" />
        </g>
      )}

      {kind === 'offline' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="44" y="24" width="152" height="108" rx="8" fill="#FFFFFF" stroke="#09090B" strokeWidth="2.5" />
          <path d="M82 76a54 54 0 0 1 76 0" stroke="#D4D4D8" strokeWidth="4.5" />
          <path d="M96 90a35 35 0 0 1 48 0" stroke="#09090B" strokeWidth="4.5" />
          <circle cx="120" cy="106" r="4.5" fill="#DC2626" />
          <path d="M82 56l76 58" stroke="#DC2626" strokeWidth="4.5" />
        </g>
      )}
    </svg>
  );
}
