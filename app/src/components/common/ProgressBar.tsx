import React from 'react';
import { EscrowCurrency } from '../../types/escrow';
import { useLanguage } from '../../i18n/LanguageContext';

interface ProgressBarProps {
  released: number;
  total: number;
  submitted?: number;
  currency?: EscrowCurrency;
  showLabels?: boolean;
  height?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  released,
  total,
  submitted = 0,
  currency = 'USDC',
  showLabels = false,
  height = 6,
}) => {
  const { t } = useLanguage();
  const approvedPct = total > 0 ? Math.min(100, (released / total) * 100) : 0;
  const submittedPct = total > 0 ? Math.min(100 - approvedPct, (submitted / total) * 100) : 0;
  const displayPct = Math.round(approvedPct);
  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div style={{ width: '100%' }}>
      {showLabels && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
            color: 'var(--text-secondary)',
            marginBottom: '5px',
          }}
        >
          <span>{t.progressBar.progress(displayPct)}</span>
          <span className="mono" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
            {fmt(released)} / {fmt(total)} {currency}
          </span>
        </div>
      )}
      <div
        style={{
          width: '100%',
          height: `${height}px`,
          backgroundColor: 'var(--track-bg)',
          borderRadius: '1px',
          overflow: 'hidden',
          display: 'flex',
          gap: '1px',
        }}
      >
        {approvedPct > 0 && (
          <div
            style={{
              width: `${approvedPct}%`,
              height: '100%',
              backgroundColor: 'var(--status-approved-text)',
              transition: 'width 300ms ease',
            }}
          />
        )}
        {submittedPct > 0 && (
          <div
            style={{
              width: `${submittedPct}%`,
              height: '100%',
              backgroundColor: 'var(--accent-gold)',
              transition: 'width 300ms ease',
            }}
          />
        )}
      </div>
    </div>
  );
};
