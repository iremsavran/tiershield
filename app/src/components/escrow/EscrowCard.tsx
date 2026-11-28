import React, { useState } from 'react';
import { Escrow, UserRole } from '../../types/escrow';
import { StatusBadge, ProgressBar } from '../common';
import { Copy, Check, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface EscrowCardProps {
  escrow: Escrow;
  viewerRole?: UserRole;
  onClick: () => void;
}

export const EscrowCard: React.FC<EscrowCardProps> = ({ escrow, viewerRole = 'Client', onClick }) => {
  const { t, dateLocale } = useLanguage();
  const [copied, setCopied] = useState(false);

  const completedMilestones = escrow.milestones.filter(m => m.status === 'Approved').length;
  const totalMilestones = escrow.milestones.length;
  const submittedSol = escrow.milestones
    .filter(m => m.status === 'Submitted')
    .reduce((sum, m) => sum + m.amountSol, 0);

  const formattedDate = new Date(escrow.createdAt).toLocaleDateString(dateLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const currency = escrow.currency || 'USDC';
  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const isClientView = viewerRole === 'Client';
  const counterpartyName = isClientView
    ? escrow.freelancerName || t.escrowCard.externalWallet || 'External Wallet'
    : escrow.clientName || t.escrowCard.externalWallet || 'External Wallet';
  const counterpartyWallet = isClientView ? escrow.freelancer : escrow.client;
  const truncatedCounterparty = `${counterpartyWallet.slice(0, 4)}...${counterpartyWallet.slice(-4)}`;

  const handleCopyCounterparty = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(counterpartyWallet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      onClick={onClick}
      className="contract-table-grid"
      style={{
        padding: '15px 18px',
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
        cursor: 'pointer',
        transition: 'background-color 140ms ease',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.backgroundColor = 'var(--bg-elevated)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.backgroundColor = 'var(--bg-surface)';
      }}
    >
      {/* Col 1: Contract ID */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span
          className="mono"
          style={{
            fontSize: '12px',
            fontWeight: 700,
            color: 'var(--accent-copper)',
          }}
        >
          #{escrow.escrowId}
        </span>
      </div>

      {/* Col 2: Agreement Title & Meta */}
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: '14px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            lineHeight: 1.3,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {escrow.title}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
          {formattedDate} • {t.escrowCard.milestonesApproved(completedMilestones, totalMilestones)}
        </div>
      </div>

      {/* Col 3: Counterparty Name + Truncated Wallet + Copy */}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.25 }}>
          {counterpartyName}
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
          <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {truncatedCounterparty}
          </span>
          <button
            type="button"
            onClick={handleCopyCounterparty}
            title={t.common.copy}
            aria-label={t.common.copy}
            style={{
              color: copied ? 'var(--status-approved-text)' : 'var(--text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              padding: '2px',
            }}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
          </button>
        </div>
      </div>

      {/* Col 4: Segmented Progress */}
      <div>
        <div
          className="mono"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '11px',
            color: 'var(--text-secondary)',
            marginBottom: '5px',
          }}
        >
          <span>{fmt(escrow.releasedAmountSol)} {currency}</span>
          <span style={{ color: 'var(--text-muted)' }}>
            {escrow.totalAmountSol > 0
              ? `${Math.round((escrow.releasedAmountSol / escrow.totalAmountSol) * 100)}%`
              : '0%'}
          </span>
        </div>
        <ProgressBar
          released={escrow.releasedAmountSol}
          submitted={submittedSol}
          total={escrow.totalAmountSol}
          currency={currency}
          height={5}
        />
      </div>

      {/* Col 5: Total Budget */}
      <div className="mono" style={{ textAlign: 'right', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
        {fmt(escrow.totalAmountSol)}{' '}
        <span style={{ fontSize: '10.5px', color: currency === 'EURC' ? 'var(--accent-gold)' : 'var(--accent-copper)', fontWeight: 700 }}>
          {currency}
        </span>
      </div>

      {/* Col 6: Status + Open Arrow */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
        <StatusBadge status={escrow.status} size="sm" />
        <ArrowUpRight size={14} color="var(--text-muted)" />
      </div>
    </div>
  );
};
