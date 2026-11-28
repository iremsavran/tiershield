import React, { useState, useEffect } from 'react';
import { getBrandLogo, BrandLogoVariant } from '../../assets/logo';
import { useTheme } from '../../contexts/ThemeContext';

interface BrandLogoProps {
  /** 'icon' renders the crisp transparent shield mark; 'full' renders the full transparent shield + wordmark lockup */
  variant?: BrandLogoVariant;
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'icon',
  size = 42,
  className = '',
}) => {
  const { theme } = useTheme();
  const [hasError, setHasError] = useState(false);

  const logoSrc = getBrandLogo(theme, variant);

  // Reset error flag whenever active theme / logo path changes
  useEffect(() => {
    setHasError(false);
  }, [logoSrc]);

  if (hasError) {
    return (
      <div
        className={className}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: 'var(--radius-md)',
          background: theme === 'dark'
            ? 'linear-gradient(145deg, #2D3945, #1D252D)'
            : 'linear-gradient(145deg, #F4ECE1, #E6D9C5)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid var(--border-strong)',
          flexShrink: 0,
        }}
        aria-label="TierShield Logo"
      >
        <svg width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2L4 5.5V11.5C4 16.5 7.5 21 12 22C16.5 21 20 16.5 20 11.5V5.5L12 2Z"
            fill="rgba(212, 134, 92, 0.25)"
            stroke="var(--accent-copper)"
            strokeWidth="1.7"
          />
          <path
            d="M9 13L12 10L15 13"
            stroke="var(--accent-gold)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 16L12 11L17 16"
            stroke="var(--accent-copper)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'full') {
    return (
      <div
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <img
          src={logoSrc}
          alt="TierShield"
          onError={() => setHasError(true)}
          style={{
            height: `${size}px`,
            width: 'auto',
            objectFit: 'contain',
            display: 'block',
            filter: theme === 'dark'
              ? 'drop-shadow(0 8px 20px rgba(0, 0, 0, 0.35))'
              : 'drop-shadow(0 6px 16px rgba(36, 46, 56, 0.14))',
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: 'var(--radius-md)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <img
        src={logoSrc}
        alt="TierShield Logo"
        onError={() => setHasError(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
          filter: theme === 'dark'
            ? 'drop-shadow(0 4px 12px rgba(212, 134, 92, 0.26))'
            : 'drop-shadow(0 4px 10px rgba(36, 46, 56, 0.15))',
        }}
      />
    </div>
  );
};
