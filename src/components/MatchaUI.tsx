import { ReactNode } from 'react';

/**
 * Tiny signature hand-drawn wavy squiggle accent positioned above section titles.
 */
export function Squiggle({ className = '' }: { className?: string }) {
  return (
    <svg
      width="28"
      height="7"
      viewBox="0 0 28 7"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M1.5 5C3.5 1.5 5.5 1.5 7.5 5C9.5 1.5 11.5 1.5 13.5 5C15.5 1.5 17.5 1.5 19.5 5C21.5 1.5 23.5 1.5 25.5 5"
        stroke="#332724"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Soft scalloped verified checkmark badge next to the main title.
 * Glows sky-blue when today's habit is completed; quiet outlined cream while in progress.
 */
export function VerifiedBadge({ done }: { done: boolean }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-label={done ? 'Today completed' : 'Today in progress'}
      className="shrink-0"
    >
      <path
        d="M14 2.2l2.3 2 3-.3 1.4 2.7 2.9.9.2 3 2.2 2-.9 2.9 1.2 2.8-2 2.3.1 3-2.8 1.2-1.1 2.8-3 .2-2.1 2.2-2.9-1-2.9 1-2.1-2.2-3-.2-1.1-2.8-2.8-1.2.1-3-2-2.3 1.2-2.8-.9-2.9 2.2-2 .2-3 2.9-.9 1.4-2.7 3 .3L14 2.2z"
        fill={done ? '#95C3F3' : '#EFE7DA'}
        stroke={done ? '#95C3F3' : '#D5C7B6'}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <path
        d="M9.8 14.3l2.9 2.9 5.8-6.1"
        stroke={done ? '#FFFFFF' : '#9B8C82'}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Iconic double-ring emerald circular score/status badge from the inspiration design.
 */
interface ScoreRingProps {
  value: ReactNode;
  tone?: 'emerald' | 'honey' | 'cream' | 'ink';
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
}

export function ScoreRing({
  value,
  tone = 'emerald',
  size = 'md',
  ariaLabel,
}: ScoreRingProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-[13px]'
      : size === 'lg'
      ? 'w-14 h-14 text-[20px]'
      : 'w-[42px] h-[42px] text-[15px]';

  const bgClass =
    tone === 'emerald'
      ? 'bg-club text-[#182920]'
      : tone === 'honey'
      ? 'bg-[#F3C86A] text-[#332724]'
      : tone === 'ink'
      ? 'bg-ink text-canvas'
      : 'bg-[#FDF6EA] text-ink';

  const innerRingClass =
    tone === 'emerald'
      ? 'border-[#1B3B2D]'
      : tone === 'ink'
      ? 'border-canvas/35'
      : 'border-ink/25';

  return (
    <span
      aria-label={ariaLabel}
      className={`relative inline-flex items-center justify-center rounded-full border-[2px] border-ink font-display font-extrabold leading-none tabular-nums shrink-0 ${sizeClass} ${bgClass}`}
    >
      <span
        className={`absolute inset-[3px] rounded-full border-[1.25px] pointer-events-none ${innerRingClass}`}
        aria-hidden="true"
      />
      <span className="relative z-10 flex items-center justify-center">{value}</span>
    </span>
  );
}

/**
 * Rounded cream icon container matching the 52×52 bordered squares in the reference card.
 */
export function IconTile({
  children,
  done = false,
}: {
  children: ReactNode;
  done?: boolean;
}) {
  return (
    <div
      className={`w-[50px] h-[50px] rounded-[14px] border-[1.75px] border-ink flex items-center justify-center shrink-0 transition-colors ${
        done ? 'bg-club-soft text-club-ink' : 'bg-[#FDF6EA] text-ink'
      }`}
      aria-hidden="true"
    >
      {children}
    </div>
  );
}

/**
 * Cute scalloped circular stamp icon for the quick lesson / confidence rating row
 * inspired by the 5 circular icons inside the "Had it? Rate it:" card.
 */
export function StampCircle({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`w-11 h-11 rounded-full border-[1.75px] border-ink flex items-center justify-center transition-all active:scale-95 ${
        active ? 'bg-club text-club-ink shadow-[0_2px_0_#332724]' : 'bg-white text-ink hover:bg-[#FDF6EA]'
      }`}
    >
      {children}
    </button>
  );
}
