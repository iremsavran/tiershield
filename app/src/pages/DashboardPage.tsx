import React, { useState, useMemo } from 'react';
import { Escrow, EscrowCurrency, User } from '../types/escrow';
import { EscrowCard } from '../components/escrow';
import { Plus, ExternalLink, RefreshCw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { WalletMismatchBanner } from '../components/wallet/WalletMismatchBanner';
import { DEVNET_FAUCET_URLS, SOLANA_NETWORK } from '../config/solana';

interface DashboardPageProps {
  escrows: Escrow[];
  stats: {
    totalLocked: number;
    totalReleased: number;
    lockedByCurrency: Record<EscrowCurrency, number>;
    releasedByCurrency: Record<EscrowCurrency, number>;
    activeCount: number;
  };
  currentUser: User | null;
  connectedWallet: string | null;
  isSyncingEscrows?: boolean;
  onRefreshEscrows?: () => Promise<void> | void;
  accountWalletMismatch?: boolean;
  onSyncWallet?: () => void;
  onSelectEscrow: (escrow: Escrow) => void;
  onCreateNew: () => void;
  onOpenAuth: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  escrows,
  stats,
  currentUser,
  connectedWallet,
  isSyncingEscrows = false,
  onRefreshEscrows,
  accountWalletMismatch = false,
  onSyncWallet,
  onSelectEscrow,
  onCreateNew,
  onOpenAuth,
}) => {
  const { t } = useLanguage();
  const ed = t.editorial;
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const isClient = currentUser?.role === 'Client';

  const filteredEscrows = useMemo(() => {
    if (filter === 'active') return escrows.filter(e => e.status === 'Active');
    if (filter === 'completed') return escrows.filter(e => e.status === 'Completed');
    return escrows;
  }, [escrows, filter]);

  const shortAddr = (addr: string) => `${addr.slice(0, 4)}...${addr.slice(-4)}`;
  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const renderCurrencyBreakdown = (
    byCurrency: Record<EscrowCurrency, number>,
    accentColor: string
  ) => {
    const activeCurrencies: EscrowCurrency[] = (['USDC', 'EURC'] as EscrowCurrency[]).filter(
      c => byCurrency[c] > 0 || escrows.some(e => (e.currency || 'USDC') === c)
    );
    const list: EscrowCurrency[] = activeCurrencies.length > 0 ? activeCurrencies : ['USDC'];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {list.map((curr, idx) => (
          <div
            key={curr}
            className="mono"
            style={{
              fontSize: idx === 0 ? '22px' : '15px',
              fontWeight: 800,
              color: idx === 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
              lineHeight: 1.15,
            }}
          >
            {fmt(byCurrency[curr])}{' '}
            <span
              style={{
                fontSize: idx === 0 ? '12px' : '11px',
                fontWeight: 700,
                color: curr === 'EURC' ? 'var(--accent-gold)' : accentColor,
              }}
            >
              {curr}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '32px 24px 56px' }}>
      {/* Non-blocking Phantom vs Account Wallet Alignment Notice */}
      {accountWalletMismatch && connectedWallet && currentUser?.walletAddress && (
        <WalletMismatchBanner
          title={t.wallet.accountMismatchTitle}
          description={t.wallet.accountMismatchDesc(
            shortAddr(connectedWallet),
            shortAddr(currentUser.walletAddress)
          )}
          actionLabel={t.wallet.syncAccountWallet}
          onAction={onSyncWallet}
        />
      )}

      {/* Editorial Workspace Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: '24px',
          paddingBottom: '18px',
          borderBottom: '1px solid var(--border-subtle)',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div
            className="mono"
            style={{
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: isClient ? 'var(--accent-copper)' : 'var(--accent-gold)',
              marginBottom: '6px',
            }}
          >
            {currentUser
              ? `${isClient ? t.common.client : t.common.freelancer} // ${t.header.dashboard}`
              : t.header.dashboard}
          </div>
          <h1
            style={{
              fontSize: '26px',
              fontWeight: 800,
              color: 'var(--text-primary)',
              letterSpacing: '-0.025em',
              lineHeight: 1.2,
            }}
          >
            {currentUser ? t.dashboard.welcomeBack(currentUser.name) : t.dashboard.defaultTitle}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
            {currentUser
              ? isClient
                ? t.dashboard.clientSubtitle
                : t.dashboard.freelancerSubtitle
              : t.dashboard.guestSubtitle}
          </p>
        </div>

        {/* Client-Only Primary Action */}
        {isClient ? (
          <button
            onClick={onCreateNew}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              backgroundColor: 'var(--accent-copper)',
              color: 'var(--text-on-copper)',
              padding: '10px 18px',
              borderRadius: '2px',
              fontSize: '13px',
              fontWeight: 700,
              border: '1px solid var(--accent-copper)',
              transition: 'var(--transition-fast)',
            }}
          >
            <Plus size={15} />
            {t.dashboard.createNewEscrow}
          </button>
        ) : !currentUser ? (
          <button
            onClick={onOpenAuth}
            style={{
              backgroundColor: 'var(--accent-copper)',
              color: 'var(--text-on-copper)',
              padding: '10px 18px',
              borderRadius: '2px',
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            {t.dashboard.signInToContinue}
          </button>
        ) : null}
      </div>

      {/* UNIFIED HORIZONTAL PROTOCOL LEDGER BAR (Hairline Divided) */}
      <div
        className="ledger-bar-grid"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '2px',
          marginBottom: '28px',
        }}
      >
        {/* Ledger Cell 1: Locked in Vault */}
        <div className="ledger-bar-cell" style={{ padding: '18px 22px' }}>
          <div
            className="mono"
            style={{
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.09em',
              color: 'var(--text-muted)',
              marginBottom: '6px',
            }}
          >
            {ed?.ledgerLocked || 'LOCKED IN VAULT'}
          </div>
          {renderCurrencyBreakdown(stats.lockedByCurrency, 'var(--accent-copper)')}
        </div>

        {/* Ledger Cell 2: Released Payouts */}
        <div className="ledger-bar-cell" style={{ padding: '18px 22px' }}>
          <div
            className="mono"
            style={{
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.09em',
              color: 'var(--text-muted)',
              marginBottom: '6px',
            }}
          >
            {ed?.ledgerReleased || 'RELEASED PAYOUTS'}
          </div>
          {renderCurrencyBreakdown(stats.releasedByCurrency, 'var(--status-approved-text)')}
        </div>

        {/* Ledger Cell 3: Active Contracts + Gas Note */}
        <div className="ledger-bar-cell" style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div
              className="mono"
              style={{
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.09em',
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              {ed?.ledgerActive || 'ACTIVE CONTRACTS'}
            </div>
            <div className="mono" style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.15 }}>
              {stats.activeCount}{' '}
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-gold)' }}>{t.dashboard.agreements}</span>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
            {ed?.gasFeeNoticeShort || 'SOL is used only for network fees (gas, ~0.00001 SOL)'}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'inline-flex', border: '1px solid var(--border-subtle)', borderRadius: '2px' }}>
          {(['all', 'active', 'completed'] as const).map((tab, idx) => {
            const active = filter === tab;
            const label =
              tab === 'all'
                ? t.dashboard.allEscrows(escrows.length)
                : tab === 'active'
                ? t.status.Active
                : t.status.Completed;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                style={{
                  padding: '6px 14px',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 600,
                  backgroundColor: active ? 'var(--accent-copper)' : 'var(--bg-surface)',
                  color: active ? 'var(--text-on-copper)' : 'var(--text-secondary)',
                  borderLeft: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
                  transition: 'var(--transition-fast)',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {currentUser && (
          <div
            className="mono"
            style={{
              fontSize: '11px',
              color: 'var(--text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span>{currentUser.name}</span>
            <span>•</span>
            <span style={{ color: isClient ? 'var(--accent-copper)' : 'var(--accent-gold)', fontWeight: 700, textTransform: 'uppercase' }}>
              {isClient ? t.common.client : t.common.freelancer}
            </span>
          </div>
        )}
      </div>

      {/* HIGH-DENSITY CONTRACT TABLE / ROW LIST */}
      {filteredEscrows.length > 0 ? (
        <div
          style={{
            border: '1px solid var(--border-subtle)',
            borderRadius: '2px',
            overflow: 'hidden',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {/* Table Header Row */}
          <div
            className="contract-table-grid contract-table-header mono"
            style={{
              padding: '10px 18px',
              backgroundColor: 'var(--bg-canvas)',
              borderBottom: '1px solid var(--border-subtle)',
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: 'var(--text-muted)',
            }}
          >
            <div>{ed?.colContractId || 'CONTRACT ID'}</div>
            <div>{ed?.colTitle || 'AGREEMENT'}</div>
            <div>{ed?.colCounterparty || 'COUNTERPARTY'}</div>
            <div>{ed?.colProgress || 'PROGRESS'}</div>
            <div style={{ textAlign: 'right' }}>{ed?.colBudget || 'BUDGET'}</div>
            <div style={{ textAlign: 'right' }}>{ed?.colStatus || 'STATUS'}</div>
          </div>

          {/* Contract Rows */}
          <div>
            {filteredEscrows.map(escrow => (
              <EscrowCard
                key={escrow.publicKey}
                escrow={escrow}
                viewerRole={currentUser?.role}
                onClick={() => onSelectEscrow(escrow)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '2px',
            border: '1px solid var(--border-subtle)',
            padding: '44px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {escrows.length === 0 ? (
            <>
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {ed?.emptyOnChainTitle || 'No on-chain escrows on Solana Devnet yet'}
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '500px', lineHeight: 1.5 }}>
                {isClient
                  ? ed?.emptyOnChainClientDesc ||
                    'Connect your Phantom wallet and create your first USDC or EURC milestone vault directly on Solana Devnet.'
                  : ed?.emptyOnChainFreelancerDesc ||
                    'Connect the Phantom wallet assigned to your contracts to load your live Solana Devnet escrows automatically.'}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                {isClient && (
                  <button
                    type="button"
                    onClick={onCreateNew}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '9px 18px',
                      borderRadius: '2px',
                      backgroundColor: 'var(--accent-copper)',
                      color: 'var(--text-on-copper)',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  >
                    <Plus size={14} />
                    {ed?.createFirstEscrowBtn || 'Create First On-Chain Escrow'}
                  </button>
                )}
                {onRefreshEscrows && (
                  <button
                    type="button"
                    onClick={() => onRefreshEscrows()}
                    disabled={isSyncingEscrows}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '9px 14px',
                      borderRadius: '2px',
                      backgroundColor: 'transparent',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: isSyncingEscrows ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <RefreshCw size={13} />
                    {isSyncingEscrows ? t.common.processing : ed?.refreshOnChainBtn || 'Sync On-Chain'}
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                {t.dashboard.emptyState}
              </div>
              <button
                onClick={() => setFilter('all')}
                style={{
                  color: 'var(--accent-copper)',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                {t.dashboard.resetFilter}
              </button>
            </>
          )}
        </div>
      )}

      {/* Subtle Devnet Faucet Helper Strip (Authenticated Devnet Testing Only) */}
      {SOLANA_NETWORK === 'devnet' && (
        <div
          style={{
            marginTop: '20px',
            padding: '12px 16px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '2px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '12px',
          }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>
            {ed?.devnetFaucetNote || 'Testing on Solana Devnet? Get free test funds:'}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <a
              href={DEVNET_FAUCET_URLS.sol}
              target="_blank"
              rel="noopener noreferrer"
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--accent-gold)',
              }}
            >
              {ed?.getDevnetSol || 'Devnet SOL Faucet'}
              <ExternalLink size={12} />
            </a>
            <a
              href={DEVNET_FAUCET_URLS.usdc}
              target="_blank"
              rel="noopener noreferrer"
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--accent-copper)',
              }}
            >
              {ed?.getDevnetUsdc || 'Circle USDC / EURC Faucet'}
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
