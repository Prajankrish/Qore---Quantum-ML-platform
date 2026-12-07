import React, { useId } from 'react';

interface QoreLogoProps {
  markOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  theme?: 'auto' | 'dark' | 'light';
  showTagline?: boolean;
  onClick?: () => void;
  className?: string;
}

export const QoreLogo: React.FC<QoreLogoProps> = ({
  markOnly = false,
  size = 'md',
  theme = 'auto',
  showTagline = true,
  onClick,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const ringGradId = `qore-ring-${uid}`;
  const coreGradId = `qore-core-${uid}`;
  const accentGradId = `qore-accent-${uid}`;

  const iconSizes = {
    sm: 32,
    md: 40,
    lg: 48,
  };

  const textSizes = {
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-3xl',
  };

  const wordmarkClass =
    theme === 'dark'
      ? 'text-white'
      : theme === 'light'
      ? 'text-slate-900'
      : 'text-slate-900 dark:text-white';

  const taglineClass =
    theme === 'dark'
      ? 'text-violet-300/90'
      : theme === 'light'
      ? 'text-violet-600'
      : 'text-violet-600 dark:text-violet-400';

  const px = iconSizes[size];

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-3 select-none group ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {/* Bespoke Q-Core Emblem */}
      <div
        className="relative flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105"
        style={{ width: px, height: px }}
      >
        <svg
          width={px}
          height={px}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="Qore Emblem"
        >
          <defs>
            <linearGradient id={ringGradId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="55%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
            <radialGradient id={coreGradId} cx="0.38" cy="0.35" r="0.7">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#4F46E5" />
            </radialGradient>
            <linearGradient id={accentGradId} x1="14" y1="48" x2="54" y2="16" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>

          {/* Precision dark squircle badge */}
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill="#0F172A"
            stroke={`url(#${ringGradId})`}
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

          {/* Subtle quantum orbital ellipse 1 */}
          <ellipse
            cx="31"
            cy="31"
            rx="19"
            ry="8.5"
            transform="rotate(-32 31 31)"
            stroke={`url(#${accentGradId})`}
            strokeOpacity="0.65"
            strokeWidth="1.75"
          />

          {/* Subtle quantum orbital ellipse 2 */}
          <ellipse
            cx="31"
            cy="31"
            rx="19"
            ry="8.5"
            transform="rotate(32 31 31)"
            stroke="#A78BFA"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

          {/* Outer "Q" open-arc ring */}
          <path
            d="M46.5 41.5C43.2 46.6 37.5 50 31 50C20.5 50 12 41.5 12 31C12 20.5 20.5 12 31 12C41.5 12 50 20.5 50 31C50 34.4 49.1 37.5 47.5 40.2"
            stroke={`url(#${ringGradId})`}
            strokeWidth="4.25"
            strokeLinecap="round"
          />

          {/* Ket-inspired "Q" tail vector */}
          <path
            d="M37.5 37.5L51 51"
            stroke={`url(#${accentGradId})`}
            strokeWidth="4.25"
            strokeLinecap="round"
          />

          {/* Luminous central Qubit Core */}
          <circle cx="31" cy="31" r="6" fill={`url(#${coreGradId})`} />

          {/* Entangled phase node */}
          <circle cx="48" cy="21" r="2.75" fill="#34D399" />
        </svg>
      </div>

      {/* Brand Wordmark */}
      {!markOnly && (
        <div className="flex flex-col justify-center">
          <div className="flex items-baseline gap-0.5 leading-none">
            <span className={`font-black tracking-tight ${textSizes[size]} ${wordmarkClass}`}>
              Qore
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block ml-0.5 mb-0.5" />
          </div>
          {showTagline && (
            <span
              className={`text-[9px] font-extrabold tracking-[0.22em] uppercase mt-1 leading-none ${taglineClass}`}
            >
              Quantum ML
            </span>
          )}
        </div>
      )}
    </div>
  );
};
