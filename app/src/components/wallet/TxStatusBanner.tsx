import React from 'react';
import { CheckCircle2, AlertCircle, Loader2, ExternalLink, X } from 'lucide-react';
import { TxLifecycleState } from '../../hooks/useEscrowProgram';
import { useLanguage } from '../../i18n/LanguageContext';

interface TxStatusBannerProps {
  txState: TxLifecycleState;
  onDismiss?: () => void;
}

export const TxStatusBanner: React.FC<TxStatusBannerProps> = ({ txState, onDismiss }) => {
  const { t } = useLanguage();
  const s = t.safeguards;

  if (txState.status === 'idle') return null;

  const isPending = txState.status === 'pending';
  const isSuccess = txState.status === 'success';
  const isError = txState.status === 'error';

  const bg = isSuccess
    ? 'var(--status-approved-bg)'
    : isError
    ? 'rgba(220, 90, 90, 0.14)'
    : 'var(--accent-gold-soft)';

  const border = isSuccess
    ? 'rgba(156, 199, 172, 0.45)'
    : isError
    ? 'rgba(220, 90, 90, 0.4)'
    : 'rgba(230, 184, 106, 0.4)';

  const accentColor = isSuccess
    ? 'var(--status-approved-text)'
    : isError
    ? '#d9534f'
    : 'var(--accent-gold)';

  const title = isSuccess
    ? s?.txSuccess || 'Transaction Confirmed'
    : isError
    ? s?.txError || 'Transaction Failed'
    : s?.txPending || 'Transaction Pending';

  const shortSig = txState.signature
    ? `${txState.signature.slice(0, 8)}...${txState.signature.slice(-8)}`
    : null;

  return (
    <div
      role="status"
      className="animate-fade-in"
      style={{
        backgroundColor: bg,
        border: `1px solid ${border}`,
        borderRadius: 'var(--radius-md)',
        padding: '12px 16px',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '220px' }}>
        {isPending && <Loader2 size={17} color={accentColor} style={{ flexShrink: 0 }} />}
        {isSuccess && <CheckCircle2 size={17} color={accentColor} style={{ flexShrink: 0 }} />}
        {isError && <AlertCircle size={17} color={accentColor} style={{ flexShrink: 0 }} />}

        <div style={{ fontSize: '12px', lineHeight: 1.45 }}>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            {title}
            {txState.message ? (
              <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}> — {txState.message}</span>
            ) : null}
          </div>

          {isSuccess && shortSig && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '3px', flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                {s?.txSignatureLabel || 'Signature:'}{' '}
                <span className="mono" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  {shortSig}
                </span>
              </span>
              {txState.explorerUrl && (
                <a
                  href={txState.explorerUrl}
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
          )}
        </div>
      </div>

      {onDismiss && !isPending && (
        <button
          type="button"
          onClick={onDismiss}
          style={{ color: 'var(--text-muted)', padding: '4px', display: 'inline-flex' }}
          title={t.common.dismiss}
          aria-label={t.common.dismiss}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};
