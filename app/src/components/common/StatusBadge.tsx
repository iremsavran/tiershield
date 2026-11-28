import React from 'react';
import { MilestoneStatus, EscrowStatus } from '../../types/escrow';
import { useLanguage } from '../../i18n/LanguageContext';

interface StatusBadgeProps {
  status: MilestoneStatus | EscrowStatus;
  size?: 'sm' | 'md';
  onReceipt?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', onReceipt = false }) => {
  const { t } = useLanguage();

  let bg = 'var(--status-pending-bg)';
  let text = 'var(--status-pending-text)';
  let dotColor = 'var(--text-muted)';
  const label: string = t.status[status] || status;

  switch (status) {
    case 'Pending':
      bg = 'var(--status-pending-bg)';
      text = 'var(--status-pending-text)';
      dotColor = 'var(--text-muted)';
      break;
    case 'Submitted':
      bg = 'var(--status-submitted-bg)';
      text = 'var(--status-submitted-text)';
      dotColor = 'var(--accent-gold)';
      break;
    case 'Approved':
      bg = 'var(--status-approved-bg)';
      text = 'var(--status-approved-text)';
      dotColor = 'var(--status-approved-text)';
      break;
    case 'Active':
      bg = 'var(--accent-copper-soft)';
      text = 'var(--accent-copper)';
      dotColor = 'var(--accent-copper)';
      break;
    case 'Completed':
      bg = 'var(--status-approved-bg)';
      text = 'var(--status-approved-text)';
      dotColor = 'var(--status-approved-text)';
      break;
    case 'Cancelled':
      bg = 'var(--status-danger-bg)';
      text = 'var(--status-danger-text)';
      dotColor = 'var(--status-danger-text)';
      break;
  }

  const isSm = size === 'sm';

  return (
    <span
      className="mono"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: isSm ? '2px 7px' : '3px 9px',
        fontSize: isSm ? '10px' : '11px',
        fontWeight: 700,
        borderRadius: '2px',
        backgroundColor: bg,
        color: text,
        border: `1px solid ${onReceipt ? 'var(--border-subtle)' : 'var(--border-subtle)'}`,
        whiteSpace: 'nowrap',
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '1px',
          backgroundColor: dotColor,
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
      {label}
    </span>
  );
};
