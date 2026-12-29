import { useId } from 'react';

/** Crisp optic-yellow padel ball icon used for Padel Points (PP) currency. */
export function PadelBallIcon({ size = 16, className }: { size?: number; className?: string }) {
  const gradId = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className ? `cn-padel-ball ${className}` : 'cn-padel-ball'}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f7ff7a" />
          <stop offset="62%" stopColor="#d6e82b" />
          <stop offset="100%" stopColor="#8ca614" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="10" fill={`url(#${gradId})`} stroke="#2a3512" strokeWidth="1.4" />
      <path d="M5.6 5.8C8.9 9 8.9 15 5.6 18.2" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" opacity="0.92" />
      <path d="M18.4 5.8C15.1 9 15.1 15 18.4 18.2" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" opacity="0.92" />
      <ellipse cx="9.2" cy="7.2" rx="2.6" ry="1.4" transform="rotate(-24 9.2 7.2)" fill="#ffffff" opacity="0.38" />
    </svg>
  );
}
