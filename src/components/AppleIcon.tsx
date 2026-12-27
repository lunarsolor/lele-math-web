import React from 'react';

interface AppleIconProps {
  size?: number;
  variant?: 'red' | 'gold' | 'ghost';
  glow?: boolean;
  className?: string;
}

export const AppleIcon: React.FC<AppleIconProps> = ({
  size = 38,
  variant = 'red',
  glow = false,
  className = '',
}) => {
  const isGhost = variant === 'ghost';
  const fillMain = variant === 'gold' ? '#f5b73b' : '#df4b43';
  const fillShade = variant === 'gold' ? '#d9891e' : '#b72f29';
  const fillHi = variant === 'gold' ? '#ffe08a' : '#ff8c7e';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`${glow ? 'apple-glow' : ''} ${className}`.trim()}
      aria-hidden="true"
    >
      {isGhost ? (
        <>
          <path
            d="M32 18c-8-6-21-2-21 15 0 13 9 23 16 23 2.5 0 4-1 5-1s2.5 1 5 1c7 0 16-10 16-23 0-17-13-21-21-15Z"
            fill="rgba(255, 244, 214, 0.45)"
            stroke="#c9a56b"
            strokeWidth="2.8"
            strokeDasharray="5 4"
          />
          <circle cx="32" cy="36" r="3" fill="#c9a56b" opacity="0.55" />
        </>
      ) : (
        <>
          {/* Stem */}
          <path
            d="M31 19c0-5 2-9 5-11"
            fill="none"
            stroke="#6e4727"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Leaf */}
          <path
            d="M34 15c5-6 13-6 14-2 0 5-7 8-14 2Z"
            fill="#68a856"
            stroke="#3f6e33"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Apple body */}
          <path
            d="M32 20c-8-5-21-1-21 15 0 12 8.5 22 15.5 22 2.7 0 4.3-1.2 5.5-1.2s2.8 1.2 5.5 1.2c7 0 15.5-10 15.5-22 0-16-13-20-21-15Z"
            fill={fillMain}
            stroke="#6b2620"
            strokeWidth="2.4"
          />
          {/* Warm shade */}
          <path
            d="M42 22c6 3 9 11 7 21-2 9-7 13-11 13 6-4 9-12 9-20 0-6-2-11-5-14Z"
            fill={fillShade}
            opacity="0.38"
          />
          {/* Specular highlight */}
          <ellipse cx="22" cy="31" rx="4.5" ry="7.5" transform="rotate(-18 22 31)" fill={fillHi} opacity="0.72" />
          {/* Tiny starlight sparkle */}
          <path
            d="M20 26l1.2 2.4 2.4 1.2-2.4 1.2L20 33.2l-1.2-2.4-2.4-1.2 2.4-1.2L20 26Z"
            fill="#fffbe8"
            opacity="0.92"
          />
        </>
      )}
    </svg>
  );
};

export const MedalBadgeSvg: React.FC<{ size?: number; unlocked?: boolean }> = ({
  size = 136,
  unlocked = true,
}) => (
  <svg width={size} height={size} viewBox="0 0 160 160" aria-hidden="true">
    <defs>
      <radialGradient id="medalGold" cx="40%" cy="32%" r="65%">
        <stop offset="0%" stopColor={unlocked ? '#fff3b8' : '#e5e0d4'} />
        <stop offset="55%" stopColor={unlocked ? '#f5c042' : '#c6beb0'} />
        <stop offset="100%" stopColor={unlocked ? '#cf881b' : '#9c9488'} />
      </radialGradient>
    </defs>
    {/* Ribbons */}
    <path d="M52 96L36 148l22-10 14 14 12-46Z" fill={unlocked ? '#d94b43' : '#aaa299'} stroke="#6a3022" strokeWidth="3" strokeLinejoin="round" />
    <path d="M108 96l16 52-22-10-14 14-12-46Z" fill={unlocked ? '#3e7d5e' : '#948d85'} stroke="#2c513e" strokeWidth="3" strokeLinejoin="round" />
    {/* Outer scallop ring */}
    <circle cx="80" cy="68" r="52" fill={unlocked ? '#e39e22' : '#b2aba0'} stroke="#6c4518" strokeWidth="3.5" />
    <circle cx="80" cy="68" r="44" fill="url(#medalGold)" stroke="#fff4cb" strokeWidth="3" />
    {/* Star and 10 */}
    <path
      d="M80 28l9 18 20 3-14.5 14 3.5 20L80 73l-18 10 3.5-20L51 49l20-3 9-18Z"
      fill={unlocked ? '#fff8d4' : '#e8e4dc'}
      stroke="#b77718"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <text
      x="80"
      y="69"
      textAnchor="middle"
      dominantBaseline="middle"
      fontSize="24"
      fontWeight="900"
      fill={unlocked ? '#a8362a' : '#6c665d'}
      fontFamily="system-ui, sans-serif"
    >
      10
    </text>
    {/* Little crown/sparkle dots */}
    <circle cx="42" cy="40" r="4" fill="#fff7c2" opacity={unlocked ? 0.95 : 0.3} />
    <circle cx="118" cy="36" r="3.5" fill="#fff7c2" opacity={unlocked ? 0.95 : 0.3} />
    <circle cx="122" cy="94" r="3" fill="#ffe17d" opacity={unlocked ? 0.95 : 0.3} />
  </svg>
);
