import React from 'react';
import { AlertTriangle, Link2 } from 'lucide-react';

interface WalletMismatchBannerProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const WalletMismatchBanner: React.FC<WalletMismatchBannerProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div
      role="status"
      className="animate-fade-in"
      style={{
        backgroundColor: 'var(--status-submitted-bg)',
        border: '1px solid rgba(230, 184, 106, 0.45)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 18px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: 1, minWidth: '240px' }}>
        <AlertTriangle
          size={18}
          color="var(--status-submitted-text)"
          style={{ marginTop: '2px', flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '2px' }}>
            {title}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {description}
          </div>
        </div>
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 14px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            color: 'var(--accent-copper)',
            fontSize: '12px',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            transition: 'var(--transition-fast)',
          }}
        >
          <Link2 size={14} />
          {actionLabel}
        </button>
      )}
    </div>
  );
};
