import { useId } from 'react';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Crisp inline vector brand badge ("TT" monogram merged with shopping bag, shield,
 * upward growth checkmark, and digital pixel spark) rendered directly in JSX with
 * unique gradient IDs per instance so it renders reliably across all viewports.
 */
export function BrandBadge({ className = 'h-10 w-10' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `ttLogoBg-${uid}`;
  const goldId = `ttLogoGold-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="56%" stopColor="#0F4C81" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id={goldId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="192" height="192" rx="44" fill={`url(#${bgId})`} />
      <rect
        x="13"
        y="13"
        width="174"
        height="174"
        rx="36"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="2.5"
      />
      {/* Shopping bag handle */}
      <path
        d="M70 59 C70 32, 130 32, 130 59"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="10.5"
        strokeLinecap="round"
      />
      {/* Bag body merged with protective shield silhouette */}
      <path
        d="M44 62 H156 V108 C156 138 130 158 100 170 C70 158 44 138 44 108 Z"
        fill="#FFFFFF"
        fillOpacity="0.14"
        stroke="#FFFFFF"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      {/* Stylized interlocking bold white TT monogram */}
      <rect x="59" y="79" width="50" height="12" rx="3.5" fill="#FFFFFF" />
      <rect x="78" y="79" width="12" height="58" rx="3.5" fill="#FFFFFF" />
      <rect x="93" y="93" width="48" height="12" rx="3.5" fill="#FFFFFF" />
      <rect x="111" y="93" width="12" height="44" rx="3.5" fill="#FFFFFF" />
      {/* Upward financial growth arrow / checkmark accent */}
      <path
        d="M63 141 L89 124 L106 134 L141 96"
        fill="none"
        stroke={`url(#${goldId})`}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M126 95 L143 94 L141 111"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Minimal digital pixel spark */}
      <rect x="148" y="38" width="9" height="9" rx="2" fill="#F59E0B" />
      <rect x="160" y="29" width="7" height="7" rx="1.5" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * Full inline horizontal brand logo for navbar, invoices, and headers.
 */
export function BrandLogo({ compact = false, className = '' }: BrandLogoProps) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-2.5 select-none ${className}`}>
      <BrandBadge className={compact ? 'h-9 w-9 shrink-0' : 'h-10 w-10 shrink-0 sm:h-11 sm:w-11'} />
      <span className="flex min-w-0 flex-col justify-center leading-none">
        <span
          className={`truncate font-black tracking-tight text-[#0F2557] ${
            compact ? 'text-sm' : 'text-sm sm:text-lg'
          }`}
        >
          <span className="text-[#1E3A8A]">TARAPUR</span> TRENDZ
        </span>
        {!compact && (
          <span className="mt-1 hidden items-center gap-1.5 sm:flex">
            <span className="h-[2px] w-4 rounded-full bg-[#F59E0B]" aria-hidden="true" />
            <span className="truncate text-[10px] font-bold tracking-wide text-[#059669]">
              Fashion, Finance &amp; Digital Seva Hub
            </span>
          </span>
        )}
      </span>
    </span>
  );
}
