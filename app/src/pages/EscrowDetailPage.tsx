import React, { useState, useMemo } from 'react';
import { Escrow, UserRole } from '../types/escrow';
import { StatusBadge } from '../components/common';
import { ArrowLeft, Copy, Check, ExternalLink, Link2, RotateCcw, XCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { WalletMismatchBanner } from '../components/wallet/WalletMismatchBanner';
import { TxStatusBanner } from '../components/wallet/TxStatusBanner';
import { TxLifecycleState } from '../hooks/useEscrowProgram';
import { getExplorerAccountUrl } from '../config/solana';

interface EscrowDetailPageProps {
  escrow: Escrow;
  activeRole: UserRole;
  connectedWallet: string | null;
  isProgramLive?: boolean;
  txState?: TxLifecycleState;
  onResetTxState?: () => void;
  onBack: () => void;
  onSubmitMilestone: (escrowId: string, milestoneId: number, deliverableUri?: string) => Promise<void>;
  onRequestRevision?: (escrowId: string, milestoneId: number) => Promise<void>;
  onReleaseMilestone: (escrowId: string, milestoneId: number) => Promise<void>;
  onCancelEscrow?: (escrowId: string) => Promise<void>;
  isProcessing: boolean;
}

export const EscrowDetailPage: React.FC<EscrowDetailPageProps> = ({
  escrow,
  activeRole,
  connectedWallet,
  isProgramLive = false,
  txState = { status: 'idle' },
  onResetTxState,
  onBack,
  onSubmitMilestone,
  onRequestRevision,
  onReleaseMilestone,
  onCancelEscrow,
  isProcessing,
}) => {
  const { t, dateLocale } = useLanguage();
  const s = t.safeguards;
  const ed = t.editorial;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deliverableDrafts, setDeliverableDrafts] = useState<Record<number, string>>({});

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const currency = escrow.currency || 'USDC';
  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Exact live vault proportions: Paid (Approved) | Pending Approval (Submitted) | Locked (Pending)
  const liveTotalSol = Number(escrow.milestones.reduce((sum, m) => sum + m.amountSol, 0).toFixed(6));
  const paidSol = Number(
    escrow.milestones
      .filter(m => m.status === 'Approved')
      .reduce((sum, m) => sum + m.amountSol, 0)
      .toFixed(6)
  );
  const pendingApprovalSol = Number(
    escrow.milestones
      .filter(m => m.status === 'Submitted')
      .reduce((sum, m) => sum + m.amountSol, 0)
      .toFixed(6)
  );
  const lockedSol = Math.max(0, Number((liveTotalSol - paidSol - pendingApprovalSol).toFixed(6)));

  const paidPct = liveTotalSol > 0 ? (paidSol / liveTotalSol) * 100 : 0;
  const pendingApprovalPct = liveTotalSol > 0 ? (pendingApprovalSol / liveTotalSol) * 100 : 0;
  const lockedPct = Math.max(0, 100 - paidPct - pendingApprovalPct);

  const expectedRoleWallet = activeRole === 'Client' ? escrow.client : escrow.freelancer;
  const roleLabel = activeRole === 'Client' ? t.common.client : t.common.freelancer;
  const hasEscrowRoleMismatch = Boolean(connectedWallet && connectedWallet !== expectedRoleWallet);
  const walletActionBlocked = isProcessing || !connectedWallet || hasEscrowRoleMismatch;
  const shortAddr = (addr: string) => `${addr.slice(0, 4)}...${addr.slice(-4)}`;

  // Chronological monospace Audit & Tx Receipt Log
  const auditEntries = useMemo(() => {
    const entries: { ts: string; code: string; detail: string; explorerUrl?: string }[] = [
      {
        ts: escrow.createdAt,
        code: ed?.auditEventCreated || 'ESCROW_INIT',
        detail: `#${escrow.escrowId} • ${fmt(liveTotalSol)} ${currency} • PDA ${shortAddr(escrow.publicKey)}`,
      },
    ];

    escrow.milestones.forEach((m, idx) => {
      if (m.submittedAt) {
        entries.push({
          ts: m.submittedAt,
          code: `TIER_${idx + 1}_SUBMIT`,
          detail: ed?.auditEventSubmitted(idx + 1, m.title) || `Tier ${idx + 1} Submitted • ${m.title}`,
        });
      }
      if (m.approvedAt) {
        entries.push({
          ts: m.approvedAt,
          code: `TIER_${idx + 1}_RELEASE`,
          detail:
            ed?.auditEventApprovedCurrency(idx + 1, m.title, fmt(m.amountSol), currency) ||
            `Tier ${idx + 1} Released • ${fmt(m.amountSol)} ${currency}`,
        });
      }
    });

    if (txState.status === 'success' && txState.signature) {
      entries.push({
        ts: txState.updatedAt || new Date().toISOString(),
        code: ed?.auditLatestTx || 'LATEST_TX',
        detail: `${txState.signature.slice(0, 12)}...${txState.signature.slice(-8)}`,
        explorerUrl: txState.explorerUrl,
      });
    }

    return entries.sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  }, [escrow, liveTotalSol, ed, currency, txState]);

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '32px 24px 56px' }}>
      {hasEscrowRoleMismatch && connectedWallet && (
        <WalletMismatchBanner
          title={t.wallet.escrowRoleMismatchTitle}
          description={t.wallet.escrowRoleMismatchDesc(
            roleLabel,
            shortAddr(connectedWallet),
            shortAddr(expectedRoleWallet)
          )}
        />
      )}

      <TxStatusBanner txState={txState} onDismiss={onResetTxState} />

      <button
        onClick={onBack}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          color: 'var(--text-secondary)',
          fontSize: '12px',
          fontWeight: 600,
          marginBottom: '18px',
        }}
      >
        <ArrowLeft size={14} />
        {t.common.backToDashboard}
      </button>

      {/* TOP PROTOCOL GRID: Editorial Cream Vault Receipt (Left) + Shield Guardrails (Right) */}
      <div className="escrow-detail-top-grid" style={{ marginBottom: '28px' }}>
        {/* LEFT: EDITORIAL CREAM VAULT SUMMARY RECEIPT + SEGMENTED VAULT VISUALIZER */}
        <div
          style={{
            backgroundColor: 'var(--bg-receipt)',
            color: 'var(--text-on-receipt)',
            border: '1px solid var(--border-receipt)',
            borderRadius: '2px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '20px',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                paddingBottom: '12px',
                borderBottom: '1px solid var(--border-receipt)',
                marginBottom: '14px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  className="mono"
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    color: 'var(--text-on-receipt-muted)',
                  }}
                >
                  {ed?.vaultReceiptTitle || 'VAULT SUMMARY RECEIPT'}
                </span>
                <span className="mono" style={{ fontSize: '12px', fontWeight: 800, color: 'var(--accent-copper)' }}>
                  {t.escrowDetail.escrowNumber(escrow.escrowId)}
                </span>
              </div>
              <StatusBadge status={escrow.status} onReceipt={true} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
              <h1
                style={{
                  fontSize: '22px',
                  fontWeight: 800,
                  color: 'var(--text-on-receipt)',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.25,
                }}
              >
                {escrow.title}
              </h1>
              <div style={{ textAlign: 'right' }}>
                <div className="mono" style={{ fontSize: '10px', color: 'var(--text-on-receipt-muted)', textTransform: 'uppercase' }}>
                  {t.escrowCard.totalBudget}
                </div>
                <div className="mono" style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-on-receipt)' }}>
                  {fmt(liveTotalSol)}{' '}
                  <span style={{ fontSize: '12px', color: 'var(--accent-copper)' }}>{currency}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SEGMENTED VAULT VISUALIZER */}
          <div>
            <div
              style={{
                width: '100%',
                height: '14px',
                backgroundColor: 'var(--bg-receipt-muted)',
                border: '1px solid var(--border-receipt)',
                borderRadius: '1px',
                display: 'flex',
                overflow: 'hidden',
              }}
              aria-label="Segmented Vault Distribution"
            >
              {paidPct > 0 && (
                <div
                  style={{
                    width: `${paidPct}%`,
                    height: '100%',
                    backgroundColor: '#3D845B',
                    transition: 'width 320ms ease',
                  }}
                  title={`${ed?.segPaid || 'Paid'}: ${fmt(paidSol)} ${currency}`}
                />
              )}
              {pendingApprovalPct > 0 && (
                <div
                  style={{
                    width: `${pendingApprovalPct}%`,
                    height: '100%',
                    backgroundColor: '#D49A3A',
                    transition: 'width 320ms ease',
                  }}
                  title={`${ed?.segPendingApproval || 'Pending Approval'}: ${fmt(pendingApprovalSol)} ${currency}`}
                />
              )}
              {lockedPct > 0 && (
                <div
                  style={{
                    width: `${lockedPct}%`,
                    height: '100%',
                    backgroundColor: 'var(--accent-copper)',
                    opacity: 0.72,
                    transition: 'width 320ms ease',
                  }}
                  title={`${ed?.segLocked || 'Locked'}: ${fmt(lockedSol)} ${currency}`}
                />
              )}
            </div>

            {/* 3-Column Tabular Vault Breakdown */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                marginTop: '14px',
                borderTop: '1px solid var(--border-receipt)',
                paddingTop: '12px',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-on-receipt-muted)' }}>
                  <span style={{ width: '7px', height: '7px', backgroundColor: '#3D845B', display: 'inline-block' }} />
                  <span>{ed?.segPaid || 'Paid'}</span>
                </div>
                <div className="mono" style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-on-receipt)', marginTop: '3px' }}>
                  {fmt(paidSol)} {currency}
                </div>
              </div>

              <div style={{ borderLeft: '1px solid var(--border-receipt)', paddingLeft: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-on-receipt-muted)' }}>
                  <span style={{ width: '7px', height: '7px', backgroundColor: '#D49A3A', display: 'inline-block' }} />
                  <span>{ed?.segPendingApproval || 'Pending Approval'}</span>
                </div>
                <div className="mono" style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-on-receipt)', marginTop: '3px' }}>
                  {fmt(pendingApprovalSol)} {currency}
                </div>
              </div>

              <div style={{ borderLeft: '1px solid var(--border-receipt)', paddingLeft: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-on-receipt-muted)' }}>
                  <span style={{ width: '7px', height: '7px', backgroundColor: 'var(--accent-copper)', display: 'inline-block' }} />
                  <span>{ed?.segLocked || 'Locked'}</span>
                </div>
                <div className="mono" style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-on-receipt)', marginTop: '3px' }}>
                  {fmt(lockedSol)} {currency}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: SHIELD GUARDRAILS BOX */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '2px',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div
            className="mono"
            style={{
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: 'var(--accent-gold)',
              paddingBottom: '10px',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>{ed?.guardrailsTitle || 'SHIELD GUARDRAILS'}</span>
            <span style={{ color: 'var(--status-approved-text)' }}>{ed?.guardrailVerified || 'BOUND ON-CHAIN'}</span>
          </div>

          {/* Vault PDA */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)' }}>{ed?.guardrailPdaStatus || 'Vault PDA'}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span className="mono" style={{ color: 'var(--accent-copper)', fontWeight: 700 }}>
                {shortAddr(escrow.publicKey)}
              </span>
              <button onClick={() => copyToClipboard(escrow.publicKey, 'pda')} style={{ color: 'var(--text-muted)' }} title={t.common.copy}>
                {copiedKey === 'pda' ? <Check size={13} color="var(--status-approved-text)" /> : <Copy size={13} />}
              </button>
            </span>
          </div>

          {/* Client Counterparty */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)' }}>{t.escrowDetail.clientWallet}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {escrow.clientName && <strong style={{ color: 'var(--text-primary)' }}>{escrow.clientName}</strong>}
              <span className="mono" style={{ color: 'var(--text-secondary)' }}>{shortAddr(escrow.client)}</span>
              <button onClick={() => copyToClipboard(escrow.client, 'client')} style={{ color: 'var(--text-muted)' }} title={t.common.copy}>
                {copiedKey === 'client' ? <Check size={13} color="var(--status-approved-text)" /> : <Copy size={13} />}
              </button>
            </span>
          </div>

          {/* Freelancer Counterparty */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)' }}>{t.escrowDetail.freelancerWallet}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {escrow.freelancerName && <strong style={{ color: 'var(--accent-gold)' }}>{escrow.freelancerName}</strong>}
              <span className="mono" style={{ color: 'var(--text-secondary)' }}>{shortAddr(escrow.freelancer)}</span>
              <button onClick={() => copyToClipboard(escrow.freelancer, 'freelancer')} style={{ color: 'var(--text-muted)' }} title={t.common.copy}>
                {copiedKey === 'freelancer' ? <Check size={13} color="var(--status-approved-text)" /> : <Copy size={13} />}
              </button>
            </span>
          </div>

          {/* Signer Verification */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)' }}>{ed?.guardrailWalletCheck || 'Signer Check'}</span>
            <span
              className="mono"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: hasEscrowRoleMismatch
                  ? '#d9534f'
                  : connectedWallet
                  ? 'var(--status-approved-text)'
                  : 'var(--text-muted)',
              }}
            >
              {hasEscrowRoleMismatch
                ? ed?.guardrailWalletMismatch || 'Mismatch'
                : connectedWallet
                ? ed?.guardrailWalletAligned || 'Aligned'
                : ed?.guardrailWalletUnconnected || 'Not Connected'}
            </span>
          </div>

          {/* Network Gas Notice */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)' }}>{ed?.guardrailNetworkGas || 'Network Fees (Gas)'}</span>
            <span className="mono" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
              {ed?.guardrailGasValue || 'SOL (~0.00001 SOL)'}
            </span>
          </div>

          {/* Non-Custodial Rule Note + Optional Client Cancel & Refund (when 0 released) */}
          <div
            style={{
              marginTop: 'auto',
              paddingTop: '10px',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '11px',
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>{ed?.guardrailLockRule || 'Non-Custodial Rule'}:</strong>{' '}
              {ed?.guardrailLockRuleDesc}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <a
                href={getExplorerAccountUrl(escrow.publicKey)}
                target="_blank"
                rel="noopener noreferrer"
                className="mono"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '10px',
                  fontWeight: 700,
                  color: 'var(--accent-copper)',
                  letterSpacing: '0.04em',
                }}
              >
                {isProgramLive ? ed?.onChainLiveTag || 'SOLANA DEVNET SPL' : 'PDA EXPLORER'}
                <ExternalLink size={11} />
              </a>

              {activeRole === 'Client' &&
                escrow.status === 'Active' &&
                paidSol === 0 &&
                onCancelEscrow && (
                  <button
                    type="button"
                    disabled={walletActionBlocked}
                    onClick={() => {
                      const confirmMsg =
                        ed?.cancelEscrowConfirm ||
                        'Cancel this escrow and refund the full locked balance back to the Client?';
                      if (window.confirm(confirmMsg)) {
                        void onCancelEscrow(escrow.escrowId);
                      }
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 10px',
                      borderRadius: '2px',
                      border: '1px solid var(--status-danger-border)',
                      backgroundColor: 'var(--status-danger-bg)',
                      color: 'var(--status-danger-text)',
                      fontSize: '11px',
                      fontWeight: 700,
                      opacity: walletActionBlocked ? 0.55 : 1,
                      cursor: walletActionBlocked ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <XCircle size={12} />
                    {ed?.cancelEscrowBtn || 'Cancel & Refund Vault'}
                  </button>
                )}
            </div>
          </div>
        </div>
      </div>

      {/* MILESTONE SCHEDULE */}
      <div style={{ marginBottom: '32px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <h2 className="mono" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
            {t.escrowDetail.timelineTitle(escrow.milestones.length)}
          </h2>
          <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {t.escrowDetail.activeRoleLabel}{' '}
            <strong style={{ color: activeRole === 'Client' ? 'var(--accent-copper)' : 'var(--accent-gold)' }}>
              {roleLabel}
            </strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {escrow.milestones.map((milestone, idx) => {
            const isPending = milestone.status === 'Pending';
            const isSubmitted = milestone.status === 'Submitted';
            const isApproved = milestone.status === 'Approved';

            const canSubmit = escrow.status === 'Active' && isPending && activeRole === 'Freelancer';
            const canRelease = escrow.status === 'Active' && isSubmitted && activeRole === 'Client';
            const isActionBox = canSubmit || canRelease;

            // Active financial approval/submission block uses high-authority Editorial Cream contrast
            return (
              <div
                key={milestone.id}
                style={{
                  backgroundColor: isActionBox ? 'var(--bg-receipt)' : 'var(--bg-surface)',
                  color: isActionBox ? 'var(--text-on-receipt)' : 'var(--text-primary)',
                  borderRadius: '2px',
                  border: isActionBox
                    ? '1px solid var(--accent-copper)'
                    : '1px solid var(--border-subtle)',
                  padding: '20px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: '12px',
                        fontWeight: 800,
                        color: isActionBox ? 'var(--accent-copper)' : 'var(--text-muted)',
                        paddingTop: '2px',
                      }}
                    >
                      0{idx + 1}
                    </span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h3
                          style={{
                            fontSize: '15px',
                            fontWeight: 700,
                            color: isActionBox ? 'var(--text-on-receipt)' : 'var(--text-primary)',
                          }}
                        >
                          {milestone.title}
                        </h3>
                        {isActionBox && (
                          <span
                            className="mono"
                            style={{
                              fontSize: '9px',
                              fontWeight: 800,
                              letterSpacing: '0.08em',
                              padding: '2px 6px',
                              backgroundColor: 'var(--accent-copper)',
                              color: '#F4ECE1',
                              borderRadius: '2px',
                            }}
                          >
                            {ed?.actionRequiredTag || 'ACTION REQUIRED'}
                          </span>
                        )}
                      </div>
                      {milestone.description && (
                        <p
                          style={{
                            fontSize: '12px',
                            color: isActionBox ? 'var(--text-on-receipt-secondary)' : 'var(--text-secondary)',
                            marginTop: '3px',
                          }}
                        >
                          {milestone.description}
                        </p>
                      )}
                      {milestone.deliverableUri && (
                        <div
                          className="mono"
                          style={{
                            marginTop: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 9px',
                            borderRadius: '2px',
                            backgroundColor: isActionBox ? 'var(--bg-receipt-muted)' : 'var(--bg-canvas)',
                            border: '1px solid var(--border-subtle)',
                            fontSize: '11px',
                            color: 'var(--accent-copper)',
                            maxWidth: '100%',
                            wordBreak: 'break-all',
                          }}
                        >
                          <Link2 size={12} style={{ flexShrink: 0 }} />
                          <span style={{ color: 'var(--text-muted)' }}>
                            {ed?.deliverableLinkPrefix || 'Deliverable'}:
                          </span>
                          {/^https?:\/\//i.test(milestone.deliverableUri) ? (
                            <a
                              href={milestone.deliverableUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: 'var(--accent-copper)',
                                textDecoration: 'underline',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              {milestone.deliverableUri}
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span style={{ color: 'var(--text-primary)' }}>{milestone.deliverableUri}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: '15px',
                        fontWeight: 800,
                        color: isActionBox ? 'var(--text-on-receipt)' : 'var(--accent-gold)',
                      }}
                    >
                      {fmt(milestone.amountSol)} {currency}
                    </span>
                    <StatusBadge status={milestone.status} onReceipt={isActionBox} />
                  </div>
                </div>

                {/* Timestamp + Action Bar */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    paddingTop: '10px',
                    borderTop: `1px solid ${isActionBox ? 'var(--border-receipt)' : 'var(--surface-divider)'}`,
                    fontSize: '12px',
                  }}
                >
                  <div className="mono" style={{ fontSize: '11px', color: isActionBox ? 'var(--text-on-receipt-muted)' : 'var(--text-muted)' }}>
                    {isApproved && milestone.approvedAt && (
                      <span style={{ color: 'var(--status-approved-text)' }}>
                        {t.escrowDetail.approvedAndReleased(new Date(milestone.approvedAt).toLocaleDateString(dateLocale))}
                      </span>
                    )}
                    {isSubmitted && milestone.submittedAt && (
                      <span>
                        {t.escrowDetail.submittedByFreelancer(new Date(milestone.submittedAt).toLocaleDateString(dateLocale))}
                      </span>
                    )}
                    {isPending && <span>{t.escrowDetail.awaitingSubmission}</span>}
                  </div>

                  {canSubmit && (
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '4px' }}>
                      <label
                        className="mono"
                        style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-on-receipt-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}
                      >
                        {ed?.deliverableLabel || 'Deliverable Link or Note (Optional)'}
                      </label>
                      <input
                        type="text"
                        maxLength={128}
                        value={deliverableDrafts[milestone.id] ?? milestone.deliverableUri ?? ''}
                        onChange={e =>
                          setDeliverableDrafts(prev => ({
                            ...prev,
                            [milestone.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          ed?.deliverablePlaceholder ||
                          'https://github.com/... or Figma / Drive link (max 128 chars)'
                        }
                        style={{
                          width: '100%',
                          backgroundColor: 'var(--bg-receipt-muted)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '2px',
                          padding: '8px 11px',
                          color: 'var(--text-on-receipt)',
                          fontSize: '12px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  )}

                  {isActionBox && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginLeft: 'auto' }}>
                      {!connectedWallet && (
                        <span style={{ fontSize: '11px', color: 'var(--status-submitted-text)', fontWeight: 600 }}>
                          {ed?.walletRequiredToSign ||
                            'Connect your Phantom wallet first to sign this on-chain Solana Devnet transaction.'}
                        </span>
                      )}

                      {hasEscrowRoleMismatch && (
                        <span style={{ fontSize: '11px', color: 'var(--status-danger-text)', fontWeight: 600 }}>
                          {s?.walletRoleGuardMsg(roleLabel, shortAddr(expectedRoleWallet))}
                        </span>
                      )}

                      {canSubmit && (
                        <button
                          onClick={() =>
                            onSubmitMilestone(
                              escrow.escrowId,
                              milestone.id,
                              deliverableDrafts[milestone.id] ?? milestone.deliverableUri ?? ''
                            )
                          }
                          disabled={walletActionBlocked}
                          style={{
                            backgroundColor: walletActionBlocked ? 'var(--bg-receipt-muted)' : 'var(--accent-gold)',
                            color: walletActionBlocked ? 'var(--text-on-receipt-muted)' : 'var(--text-on-gold)',
                            padding: '9px 18px',
                            borderRadius: '2px',
                            fontSize: '12px',
                            fontWeight: 700,
                            letterSpacing: '0.02em',
                            cursor: walletActionBlocked ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {isProcessing ? t.common.processing : t.escrowDetail.submitMilestoneBtn}
                        </button>
                      )}

                      {canRelease && onRequestRevision && (
                        <button
                          type="button"
                          onClick={() => onRequestRevision(escrow.escrowId, milestone.id)}
                          disabled={walletActionBlocked}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: 'transparent',
                            color: walletActionBlocked ? 'var(--text-on-receipt-muted)' : 'var(--text-on-receipt)',
                            border: '1px solid var(--border-subtle)',
                            padding: '9px 14px',
                            borderRadius: '2px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: walletActionBlocked ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <RotateCcw size={13} />
                          {ed?.requestRevisionBtn || 'Request Revision'}
                        </button>
                      )}

                      {canRelease && (
                        <button
                          onClick={() => onReleaseMilestone(escrow.escrowId, milestone.id)}
                          disabled={walletActionBlocked}
                          style={{
                            backgroundColor: walletActionBlocked ? 'var(--bg-receipt-muted)' : 'var(--accent-copper)',
                            color: walletActionBlocked ? 'var(--text-on-receipt-muted)' : 'var(--text-on-copper)',
                            padding: '9px 18px',
                            borderRadius: '2px',
                            fontSize: '12px',
                            fontWeight: 700,
                            letterSpacing: '0.02em',
                            cursor: walletActionBlocked ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {isProcessing
                            ? t.common.processing
                            : ed?.approveReleaseCurrencyBtn(fmt(milestone.amountSol), currency) ||
                              t.escrowDetail.approveReleaseBtn(fmt(milestone.amountSol))}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MONOSPACE AUDIT & TX RECEIPT LOG */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '2px',
        }}
      >
        <div
          className="mono"
          style={{
            padding: '10px 18px',
            backgroundColor: 'var(--bg-canvas)',
            borderBottom: '1px solid var(--border-subtle)',
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: 'var(--text-muted)',
          }}
        >
          {ed?.auditLogTitle || 'AUDIT & TRANSACTION RECEIPT LOG'}
        </div>

        <div className="mono" style={{ fontSize: '11px' }}>
          {auditEntries.map((entry, idx) => (
            <div
              key={`${entry.code}-${idx}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 18px',
                borderTop: idx > 0 ? '1px solid var(--surface-divider)' : 'none',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-muted)' }}>
                  {new Date(entry.ts).toLocaleString(dateLocale, {
                    year: 'numeric',
                    month: 'short',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span
                  style={{
                    color: entry.code.includes('RELEASE') || entry.code === 'LATEST_TX'
                      ? 'var(--status-approved-text)'
                      : entry.code.includes('SUBMIT')
                      ? 'var(--accent-gold)'
                      : 'var(--accent-copper)',
                    fontWeight: 700,
                  }}
                >
                  [{entry.code}]
                </span>
                <span style={{ color: 'var(--text-primary)' }}>{entry.detail}</span>
              </div>

              {entry.explorerUrl && (
                <a
                  href={entry.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: 'var(--accent-copper)',
                    fontWeight: 700,
                  }}
                >
                  {s?.viewOnExplorer || 'Devnet Explorer'}
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EscrowDetailPage;
