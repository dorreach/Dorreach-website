import React from 'react';

interface DorReachLogoProps {
  variant?: 'light' | 'dark';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const DorReachLogo: React.FC<DorReachLogoProps> = ({
  variant = 'light',
  size = 'md',
  showTagline = true,
}) => {
  const isDark = variant === 'dark';

  const circleDim =
    size === 'xs'
      ? 'w-8 h-8'
      : size === 'sm'
        ? 'w-9 h-9'
        : size === 'lg'
          ? 'w-11 h-11 sm:w-12 sm:h-12'
          : 'w-10 h-10 sm:w-11 sm:h-11';
  const svgDim =
    size === 'xs' ? 'w-5 h-5' : size === 'sm' ? 'w-6 h-6' : 'w-6 h-6 sm:w-7 sm:h-7';
  const titleSize =
    size === 'xs'
      ? 'text-[17px]'
      : size === 'sm'
        ? 'text-lg'
        : size === 'lg'
          ? 'text-2xl sm:text-[26px]'
          : 'text-xl sm:text-[22px]';

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none min-w-0">
      {/* Clean circular leaf emblem matching the DorReach brand identity */}
      <span
        className={`${circleDim} rounded-full flex items-center justify-center shrink-0 shadow-xs transition-transform group-hover:scale-[1.03] ${
          isDark
            ? 'bg-[#FAF8EF] text-[#123F27] ring-2 ring-[#D9B65D]/40'
            : 'bg-[#123F27] text-white ring-2 ring-[#EAF3DF]'
        }`}
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={svgDim}
          aria-hidden="true"
        >
          {/* Left sprout leaf */}
          <path
            d="M20 29V15C20 15 12 14 9 8C14 8 19 10.5 20 15Z"
            fill={isDark ? '#4D8B38' : '#8CCB66'}
          />
          {/* Right sprout leaf */}
          <path
            d="M20 29V13C20 13 28 11.5 31 6C26 6 21 8.8 20 13Z"
            fill={isDark ? '#123F27' : '#FFFFFF'}
          />
          {/* Horizon field arc */}
          <path
            d="M8.5 28.5C12.2 26 16 25 20 25C24 25 27.8 26 31.5 28.5"
            stroke={isDark ? '#123F27' : '#D9B65D'}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M12 32C14.8 30.6 17.4 30 20 30C22.6 30 25.2 30.6 28 32"
            stroke={isDark ? '#4D8B38' : '#8CCB66'}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>

      <span className="flex flex-col leading-none min-w-0">
        <span
          className={`font-serif-display font-bold tracking-tight truncate ${titleSize} ${
            isDark ? 'text-white' : 'text-[#123F27]'
          }`}
        >
          DorReach
        </span>
        {showTagline && (
          <span
            className={`${
              size === 'xs' ? 'text-[9px]' : 'text-[10px] sm:text-[11px]'
            } font-medium tracking-wide mt-0.5 truncate ${
              isDark ? 'text-[#EAF3DF]/85' : 'text-[#687269]'
            }`}
          >
            From Farm. For You.
          </span>
        )}
      </span>
    </span>
  );
};
