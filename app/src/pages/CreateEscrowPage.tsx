import React, { useState, useEffect } from 'react';
import { PublicKey } from '@solana/web3.js';
import { CreateEscrowInput, Escrow, EscrowCurrency, User } from '../types/escrow';
import { Plus, Trash2, ArrowLeft, AlertTriangle, RefreshCw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { WalletMismatchBanner } from '../components/wallet/WalletMismatchBanner';
import { TxStatusBanner } from '../components/wallet/TxStatusBanner';
import { TxLifecycleState } from '../hooks/useEscrowProgram';

interface CreateEscrowPageProps {
  currentUser: User | null;
  connectedWallet?: string | null;
  walletBalanceSol?: number | null;
  splBalances?: Record<EscrowCurrency, number | null>;
  isProgramLive?: boolean;
  isBalanceLoading?: boolean;
  accountWalletMismatch?: boolean;
  onSyncWallet?: () => void;
  txState?: TxLifecycleState;
  onResetTxState?: () => void;
  onBack: () => void;
  onSubmit: (input: CreateEscrowInput) => Promise<Escrow>;
  isProcessing: boolean;
}

interface MilestoneDraft {
  title: string;
  description: string;
  amountSol: string;
}

export const CreateEscrowPage: React.FC<CreateEscrowPageProps> = ({
  currentUser,
  connectedWallet = null,
  walletBalanceSol = null,
  splBalances = { USDC: null, EURC: null },
  isProgramLive = false,
  isBalanceLoading = false,
  accountWalletMismatch = false,
  onSyncWallet,
  txState = { status: 'idle' },
  onResetTxState,
  onBack,
  onSubmit,
  isProcessing,
}) => {
  const { t } = useLanguage();
  const s = t.safeguards;
  const ed = t.editorial;
  const [title, setTitle] = useState('');
  const [currency, setCurrency] = useState<EscrowCurrency>('USDC');
  const [freelancer, setFreelancer] = useState('');
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    { title: t.createEscrow.defaultM1Title, description: t.createEscrow.defaultM1Desc, amountSol: '1500' },
    { title: t.createEscrow.defaultM2Title, description: t.createEscrow.defaultM2Desc, amountSol: '2500' },
  ]);
  const [intendedBudget, setIntendedBudget] = useState('4000.00');
  const [isBudgetManual, setIsBudgetManual] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const totalAmountSol = Number(
    milestones
      .reduce((sum, m) => {
        const val = parseFloat(m.amountSol);
        return sum + (Number.isFinite(val) && val > 0 ? val : 0);
      }, 0)
      .toFixed(6)
  );

  useEffect(() => {
    if (!isBudgetManual) {
      setIntendedBudget(totalAmountSol.toFixed(2));
    }
  }, [totalAmountSol, isBudgetManual]);

  // Role Gate: Only Client role can create escrow
  if (!currentUser || currentUser.role !== 'Client') {
    return (
      <div style={{ maxWidth: '580px', margin: '60px auto', padding: '0 20px' }}>
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '2px',
            border: '1px solid rgba(220, 90, 90, 0.4)',
            padding: '28px 24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#d9534f', marginBottom: '10px' }}>
            <AlertTriangle size={16} />
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {t.createEscrow.unauthorizedTitle}
            </h2>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '20px' }}>
            {currentUser ? t.createEscrow.unauthorizedFreelancerDesc : t.createEscrow.unauthorizedGuestDesc}
          </p>
          <button
            onClick={onBack}
            style={{
              padding: '9px 18px',
              borderRadius: '2px',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            {t.common.backToDashboard}
          </button>
        </div>
      </div>
    );
  }

  const isValidSolanaAddress = (addr: string): boolean => {
    const trimmed = addr.trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed)) return false;
    try {
      new PublicKey(trimmed);
      return true;
    } catch {
      return false;
    }
  };

  const estimatedFee = 0.00001;
  const parsedIntendedBudget = parseFloat(intendedBudget);
  const hasInvalidMilestoneAmounts =
    milestones.length === 0 ||
    milestones.some(m => {
      const val = parseFloat(m.amountSol);
      return !Number.isFinite(val) || val <= 0;
    });
  const hasBudgetMismatch =
    !Number.isFinite(parsedIntendedBudget) ||
    parsedIntendedBudget <= 0 ||
    Math.abs(totalAmountSol - parsedIntendedBudget) > 0.0001;
  const hasInvalidWalletLive = freelancer.trim().length > 0 && !isValidSolanaAddress(freelancer);
  // SOL is used strictly for network gas fees; check connected Phantom SOL against gas requirement
  const hasInsufficientGas =
    connectedWallet !== null && walletBalanceSol !== null && walletBalanceSol < estimatedFee;
  const activeSplBalance = splBalances?.[currency] ?? null;
  const hasInsufficientSpl =
    isProgramLive &&
    connectedWallet !== null &&
    activeSplBalance !== null &&
    totalAmountSol > 0 &&
    activeSplBalance < totalAmountSol;
  const requiresWalletConnection = connectedWallet === null;
  const canSubmitForm =
    !isProcessing &&
    !requiresWalletConnection &&
    !hasInvalidMilestoneAmounts &&
    !hasBudgetMismatch &&
    !hasInvalidWalletLive &&
    !hasInsufficientGas &&
    !hasInsufficientSpl;

  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const addMilestone = () => {
    if (milestones.length >= 5) return;
    setMilestones(prev => [
      ...prev,
      {
        title: t.createEscrow.defaultPhasePrefix(prev.length + 1),
        description: '',
        amountSol: '1000',
      },
    ]);
  };

  const removeMilestone = (index: number) => {
    if (milestones.length <= 1) return;
    setMilestones(prev => prev.filter((_, idx) => idx !== index));
  };

  const updateMilestone = (index: number, field: keyof MilestoneDraft, value: string) => {
    setMilestones(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!title.trim()) {
      errs.title = t.createEscrow.errTitleRequired;
    } else if (title.length > 50) {
      errs.title = t.createEscrow.errTitleMax;
    }

    if (!freelancer.trim()) {
      errs.freelancer = t.createEscrow.errWalletRequired;
    } else if (!isValidSolanaAddress(freelancer)) {
      errs.freelancer = t.createEscrow.errWalletInvalid;
    }

    if (milestones.length < 1 || milestones.length > 5) {
      errs.milestones = t.createEscrow.errMilestonesRange;
    }

    milestones.forEach((m, idx) => {
      if (!m.title.trim()) {
        errs[`m_title_${idx}`] = t.createEscrow.errMilestoneTitleEmpty;
      } else if (m.title.length > 50) {
        errs[`m_title_${idx}`] = t.createEscrow.errMilestoneTitleMax;
      }

      const val = parseFloat(m.amountSol);
      if (!Number.isFinite(val) || val <= 0) {
        errs[`m_amount_${idx}`] = ed?.errPositiveAmountCurrency(currency) || t.createEscrow.errAmountPositive;
      }
    });

    if (hasBudgetMismatch) {
      errs.intendedBudget =
        ed?.errBudgetMismatchCurrency(
          fmt(totalAmountSol),
          Number.isFinite(parsedIntendedBudget) ? fmt(parsedIntendedBudget) : '0.00',
          currency
        ) || 'Milestone sum must match intended total budget.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    await onSubmit({
      title: title.trim(),
      currency,
      freelancer: freelancer.trim(),
      milestones: milestones.map(m => ({
        title: m.title.trim(),
        description: m.description.trim(),
        amountSol: parseFloat(m.amountSol),
      })),
    });
  };

  const shortAddr = (addr: string) => `${addr.slice(0, 4)}...${addr.slice(-4)}`;

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '32px 24px 56px' }}>
      {accountWalletMismatch && connectedWallet && currentUser.walletAddress && (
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

      <div style={{ marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
        <h1
          style={{
            fontSize: '24px',
            fontWeight: 800,
            color: 'var(--text-primary)',
            letterSpacing: '-0.02em',
            marginBottom: '4px',
          }}
        >
          {t.createEscrow.pageTitle}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
          {t.createEscrow.pageSubtitle}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="create-escrow-grid">
          {/* LEFT: Sharp Hairline Form Sections */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Section 1 */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '2px',
                border: '1px solid var(--border-subtle)',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
              }}
            >
              <h2
                className="mono"
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'var(--accent-copper)',
                  paddingBottom: '10px',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                {t.createEscrow.section1Title}
              </h2>

              {/* Title */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  {t.createEscrow.projectTitleLabel}
                </label>
                <input
                  type="text"
                  placeholder={t.createEscrow.projectTitlePlaceholder}
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  maxLength={50}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: 'var(--bg-canvas)',
                    border: errors.title ? '1px solid #d9534f' : '1px solid var(--border-subtle)',
                    borderRadius: '2px',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                  {errors.title && <span style={{ fontSize: '12px', color: '#d9534f' }}>{errors.title}</span>}
                  <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                    {title.length}/50
                  </span>
                </div>
              </div>

              {/* Freelancer Address */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  {t.createEscrow.freelancerWalletLabel}
                </label>
                <input
                  type="text"
                  placeholder={t.createEscrow.freelancerWalletPlaceholder}
                  value={freelancer}
                  onChange={e => setFreelancer(e.target.value)}
                  className="mono"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: 'var(--bg-canvas)',
                    border: errors.freelancer || hasInvalidWalletLive ? '1px solid #d9534f' : '1px solid var(--border-subtle)',
                    borderRadius: '2px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    outline: 'none',
                  }}
                />
                {(errors.freelancer || hasInvalidWalletLive) && (
                  <div style={{ fontSize: '12px', color: '#d9534f', marginTop: '4px' }}>
                    {errors.freelancer || t.createEscrow.errWalletInvalid}
                  </div>
                )}
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  {t.createEscrow.freelancerWalletHint}
                </div>
              </div>

              {/* Settlement Currency Selector (USDC / EURC) */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  {ed?.currencyLabel || 'Settlement Currency'}
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1px solid var(--border-subtle)', borderRadius: '2px' }}>
                  {(['USDC', 'EURC'] as EscrowCurrency[]).map((curr, idx) => {
                    const selected = currency === curr;
                    return (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => setCurrency(curr)}
                        style={{
                          padding: '10px 12px',
                          backgroundColor: selected ? 'var(--accent-copper-soft)' : 'var(--bg-canvas)',
                          borderLeft: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
                          borderBottom: selected ? '2px solid var(--accent-copper)' : '2px solid transparent',
                          textAlign: 'left',
                          transition: 'var(--transition-fast)',
                        }}
                      >
                        <div className="mono" style={{ fontSize: '13px', fontWeight: 800, color: selected ? 'var(--accent-copper)' : 'var(--text-primary)' }}>
                          {curr}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {curr === 'USDC' ? ed?.usdcDesc || 'USD-pegged stablecoin' : ed?.eurcDesc || 'EUR-pegged stablecoin'}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px', lineHeight: 1.45 }}>
                  {ed?.stablecoinGasNote}
                </div>
              </div>

              {/* Intended Total Budget */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {ed?.targetBudgetCurrencyLabel(currency) || `Intended Total Budget (${currency})`}
                  </label>
                  {hasBudgetMismatch && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsBudgetManual(false);
                        setIntendedBudget(totalAmountSol.toFixed(2));
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--accent-copper)',
                      }}
                    >
                      <RefreshCw size={12} />
                      {s?.syncBudgetBtn || 'Match Sum'} ({fmt(totalAmountSol)} {currency})
                    </button>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={intendedBudget}
                    onChange={e => {
                      setIsBudgetManual(true);
                      setIntendedBudget(e.target.value);
                    }}
                    className="mono"
                    style={{
                      width: '100%',
                      padding: '10px 56px 10px 12px',
                      backgroundColor: 'var(--bg-canvas)',
                      border: hasBudgetMismatch ? '1px solid #d9534f' : '1px solid var(--border-subtle)',
                      borderRadius: '2px',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                  />
                  <span
                    className="mono"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: currency === 'EURC' ? 'var(--accent-gold)' : 'var(--accent-copper)',
                    }}
                  >
                    {currency}
                  </span>
                </div>
                {hasBudgetMismatch ? (
                  <div style={{ fontSize: '12px', color: '#d9534f', marginTop: '4px' }}>
                    {ed?.errBudgetMismatchCurrency(
                      fmt(totalAmountSol),
                      Number.isFinite(parsedIntendedBudget) ? fmt(parsedIntendedBudget) : '0.00',
                      currency
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {s?.targetBudgetHint}
                  </div>
                )}
              </div>
            </div>

            {/* Section 2: Milestones */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: '2px',
                border: '1px solid var(--border-subtle)',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  paddingBottom: '10px',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <h2
                    className="mono"
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'var(--accent-copper)',
                    }}
                  >
                    {t.createEscrow.section2Title}
                  </h2>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {t.createEscrow.milestonesLimit(milestones.length)}
                  </div>
                </div>
                {milestones.length < 5 && (
                  <button
                    type="button"
                    onClick={addMilestone}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '2px',
                      backgroundColor: 'transparent',
                      color: 'var(--accent-copper)',
                      fontSize: '12px',
                      fontWeight: 700,
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    <Plus size={14} />
                    {t.createEscrow.addMilestone}
                  </button>
                )}
              </div>

              {errors.milestones && <div style={{ fontSize: '12px', color: '#d9534f' }}>{errors.milestones}</div>}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {milestones.map((m, idx) => {
                  const parsedAmount = parseFloat(m.amountSol);
                  const isAmountInvalid = !Number.isFinite(parsedAmount) || parsedAmount <= 0;
                  const amountErrorMsg =
                    errors[`m_amount_${idx}`] ||
                    (isAmountInvalid ? ed?.errPositiveAmountCurrency(currency) || t.createEscrow.errAmountPositive : '');

                  return (
                    <div
                      key={idx}
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderRadius: '2px',
                        border: '1px solid var(--border-subtle)',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mono" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-gold)' }}>
                          {t.createEscrow.milestoneNumber(idx + 1)}
                        </span>
                        {milestones.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeMilestone(idx)}
                            style={{
                              color: 'var(--text-muted)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '11px',
                            }}
                            title={t.createEscrow.removeMilestoneTitle}
                          >
                            <Trash2 size={13} />
                            {t.createEscrow.remove}
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 136px', gap: '10px' }}>
                        <div>
                          <input
                            type="text"
                            placeholder={t.createEscrow.milestoneTitlePlaceholder}
                            value={m.title}
                            onChange={e => updateMilestone(idx, 'title', e.target.value)}
                            maxLength={50}
                            style={{
                              width: '100%',
                              padding: '9px 10px',
                              backgroundColor: 'var(--bg-surface)',
                              border: errors[`m_title_${idx}`] ? '1px solid #d9534f' : '1px solid var(--border-subtle)',
                              borderRadius: '2px',
                              color: 'var(--text-primary)',
                              fontSize: '13px',
                              outline: 'none',
                            }}
                          />
                          {errors[`m_title_${idx}`] && (
                            <div style={{ fontSize: '11px', color: '#d9534f', marginTop: '2px' }}>
                              {errors[`m_title_${idx}`]}
                            </div>
                          )}
                        </div>

                        <div>
                          <div style={{ position: 'relative' }}>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              placeholder={t.createEscrow.amountPlaceholder}
                              value={m.amountSol}
                              onChange={e => updateMilestone(idx, 'amountSol', e.target.value)}
                              className="mono"
                              style={{
                                width: '100%',
                                padding: '9px 48px 9px 10px',
                                backgroundColor: 'var(--bg-surface)',
                                border: amountErrorMsg ? '1px solid #d9534f' : '1px solid var(--border-subtle)',
                                borderRadius: '2px',
                                color: 'var(--text-primary)',
                                fontSize: '13px',
                                outline: 'none',
                              }}
                            />
                            <span
                              className="mono"
                              style={{
                                position: 'absolute',
                                right: '10px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                fontSize: '10px',
                                fontWeight: 700,
                                color: currency === 'EURC' ? 'var(--accent-gold)' : 'var(--accent-copper)',
                              }}
                            >
                              {currency}
                            </span>
                          </div>
                          {amountErrorMsg && (
                            <div style={{ fontSize: '11px', color: '#d9534f', marginTop: '2px' }}>
                              {amountErrorMsg}
                            </div>
                          )}
                        </div>
                      </div>

                      <input
                        type="text"
                        placeholder={t.createEscrow.descriptionPlaceholder}
                        value={m.description}
                        onChange={e => updateMilestone(idx, 'description', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '2px',
                          color: 'var(--text-secondary)',
                          fontSize: '12px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: EDITORIAL WARM CREAM ESCROW CREATION RECEIPT */}
          <div
            style={{
              backgroundColor: 'var(--bg-receipt)',
              color: 'var(--text-on-receipt)',
              borderRadius: '2px',
              border: '1px solid var(--border-receipt)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              position: 'sticky',
              top: '84px',
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: 'var(--text-on-receipt-muted)',
                paddingBottom: '10px',
                borderBottom: '1px solid var(--border-receipt)',
              }}
            >
              {t.createEscrow.summaryTitle}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-on-receipt-secondary)' }}>
                <span>{t.createEscrow.milestonesCountLabel}</span>
                <span className="mono" style={{ color: 'var(--text-on-receipt)', fontWeight: 700 }}>
                  {t.createEscrow.milestonesUnit(milestones.length)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-on-receipt-secondary)' }}>
                <span>{ed?.currencyLabel || 'Settlement Currency'}:</span>
                <span className="mono" style={{ color: 'var(--text-on-receipt)', fontWeight: 700 }}>
                  {currency}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-on-receipt-secondary)' }}>
                <span>{t.createEscrow.estimatedFeeLabel}</span>
                <span className="mono" style={{ color: 'var(--text-on-receipt-muted)' }}>
                  ~{estimatedFee} {t.common.sol}
                </span>
              </div>
              {connectedWallet && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-on-receipt-secondary)' }}>
                    <span>{ed?.splBalanceLabel ? ed.splBalanceLabel(currency) : `Phantom ${currency} Balance:`}</span>
                    <span
                      className="mono"
                      style={{
                        color: hasInsufficientSpl ? 'var(--status-danger-text)' : 'var(--text-on-receipt)',
                        fontWeight: 700,
                      }}
                    >
                      {isBalanceLoading
                        ? s?.balanceLoading || '...'
                        : activeSplBalance !== null
                        ? `${fmt(activeSplBalance)} ${currency}`
                        : s?.balanceUnavailable || '—'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-on-receipt-secondary)' }}>
                    <span>{ed?.gasBalanceLabel || 'Phantom Gas Balance (SOL):'}</span>
                    <span
                      className="mono"
                      style={{
                        color: hasInsufficientGas ? 'var(--status-danger-text)' : 'var(--text-on-receipt)',
                        fontWeight: 700,
                      }}
                    >
                      {isBalanceLoading
                        ? s?.balanceLoading || '...'
                        : walletBalanceSol !== null
                        ? `${walletBalanceSol.toFixed(4)} ${t.common.sol}`
                        : s?.balanceUnavailable || '—'}
                    </span>
                  </div>
                </>
              )}

              <div style={{ height: '1px', backgroundColor: 'var(--border-receipt)', margin: '4px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-on-receipt)' }}>
                  {t.createEscrow.totalToLockLabel}
                </span>
                <span className="mono" style={{ fontSize: '22px', fontWeight: 800, color: 'var(--accent-copper)' }}>
                  {fmt(totalAmountSol)} {currency}
                </span>
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-receipt-muted)',
                border: '1px solid var(--border-receipt)',
                borderRadius: '2px',
                padding: '10px 12px',
                fontSize: '11px',
                color: 'var(--text-on-receipt-secondary)',
                lineHeight: 1.5,
              }}
            >
              <strong>{t.createEscrow.securedPrefix}</strong> {ed?.gasFeeNoticeShort || t.createEscrow.securedBody}
            </div>

            {requiresWalletConnection && (
              <div
                style={{
                  backgroundColor: 'var(--status-submitted-bg)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '2px',
                  padding: '10px 12px',
                  fontSize: '11px',
                  color: 'var(--status-submitted-text)',
                  lineHeight: 1.45,
                }}
              >
                {ed?.walletRequiredToSign ||
                  'Connect your Phantom wallet first to sign this on-chain Solana Devnet transaction.'}
              </div>
            )}

            {hasInsufficientSpl && activeSplBalance !== null && (
              <div
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  border: '1px solid var(--status-danger-border)',
                  borderRadius: '2px',
                  padding: '10px 12px',
                  fontSize: '11px',
                  color: 'var(--status-danger-text)',
                  lineHeight: 1.45,
                }}
              >
                <strong>{ed?.insufficientSplTitle ? ed.insufficientSplTitle(currency) : `Insufficient ${currency} Balance`}:</strong>{' '}
                {ed?.insufficientSplDesc
                  ? ed.insufficientSplDesc(fmt(activeSplBalance), fmt(totalAmountSol), currency)
                  : `Wallet holds ${fmt(activeSplBalance)} ${currency}, required ${fmt(totalAmountSol)} ${currency}.`}
              </div>
            )}

            {hasInsufficientGas && walletBalanceSol !== null && (
              <div
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  border: '1px solid var(--status-danger-border)',
                  borderRadius: '2px',
                  padding: '10px 12px',
                  fontSize: '11px',
                  color: 'var(--status-danger-text)',
                  lineHeight: 1.45,
                }}
              >
                <strong>{ed?.insufficientGasTitle || 'Insufficient SOL for Gas'}:</strong>{' '}
                {ed?.insufficientGasDesc(walletBalanceSol.toFixed(4), estimatedFee.toFixed(5))}
              </div>
            )}

            <button
              type="submit"
              disabled={!canSubmitForm}
              style={{
                width: '100%',
                backgroundColor: !canSubmitForm ? 'var(--bg-receipt-muted)' : 'var(--accent-copper)',
                color: !canSubmitForm ? 'var(--text-on-receipt-muted)' : '#F4ECE1',
                border: !canSubmitForm ? '1px solid var(--border-receipt)' : '1px solid var(--accent-copper)',
                padding: '13px',
                borderRadius: '2px',
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '0.02em',
                transition: 'var(--transition-fast)',
                cursor: !canSubmitForm ? 'not-allowed' : 'pointer',
              }}
            >
              {isProcessing ? t.createEscrow.signingBtn : t.createEscrow.submitBtn}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreateEscrowPage;
