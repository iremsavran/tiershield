import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

export const RuleEngineFlowGraphic: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        padding: '26px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        height: '100%',
      }}
    >
      <div>
        <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          {t.landing.shieldGraphic.title}
        </h3>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
          {t.landing.shieldGraphic.subtitle}
        </p>
      </div>

      {/* Sharp Architectural SVG Schematic */}
      <div
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderRadius: '2px',
          border: '1px solid var(--border-subtle)',
          padding: '16px 12px',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 500 242" width="100%" role="img" aria-label={t.landing.shieldGraphic.title} style={{ display: 'block', overflow: 'visible' }}>
          {/* Flow Lines */}
          <path d="M 118 118 L 182 118" stroke="var(--accent-copper)" strokeWidth="2" fill="none" className="animate-dash-flow" />
          <polygon points="184,118 176,113 176,123" fill="var(--accent-copper)" />

          <path d="M 318 96 L 348 96 L 348 58 L 376 58" stroke="var(--status-approved-text)" strokeWidth="2" fill="none" className="animate-dash-flow" />
          <polygon points="379,58 371,53 371,63" fill="var(--status-approved-text)" />

          <path d="M 318 140 L 348 140 L 348 184 L 376 184" stroke="var(--accent-gold)" strokeWidth="1.8" strokeDasharray="4 4" fill="none" opacity="0.85" />
          <polygon points="379,184 371,179 371,189" fill="var(--accent-gold)" />

          {/* LEFT NODE: Client Deposit */}
          <g>
            <rect x="8" y="78" width="110" height="80" rx="2" fill="var(--bg-surface)" stroke="var(--border-strong)" strokeWidth="1.2" />
            <text x="63" y="103" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--accent-copper)" fontFamily="var(--font-family-mono)">
              01 // INPUT
            </text>
            <text x="63" y="123" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-primary)" fontFamily="var(--font-family-sans)">
              {t.landing.shieldGraphic.clientDeposit}
            </text>
            <text x="63" y="140" textAnchor="middle" fontSize="9.2" fill="var(--text-muted)" fontFamily="var(--font-family-sans)">
              {t.landing.shieldGraphic.clientDepositSub}
            </text>
          </g>

          {/* CENTER NODE: Rule Engine & PDA Vault */}
          <g>
            <rect x="184" y="34" width="132" height="168" rx="2" fill="none" stroke="var(--accent-copper)" strokeWidth="1" className="animate-shield-ring" />
            <rect x="188" y="38" width="124" height="160" rx="2" fill="var(--bg-surface)" stroke="var(--accent-copper)" strokeWidth="1.5" />
            <text x="250" y="60" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--accent-gold)" fontFamily="var(--font-family-mono)">
              PDA VAULT
            </text>
            <text x="250" y="79" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--text-primary)" fontFamily="var(--font-family-sans)">
              {t.landing.shieldGraphic.ruleEngineCore}
            </text>
            <line x1="200" y1="92" x2="300" y2="92" stroke="var(--border-subtle)" strokeWidth="1" />

            <rect x="198" y="104" width="104" height="22" rx="2" fill="var(--bg-canvas)" stroke="var(--border-subtle)" strokeWidth="0.8" />
            <text x="250" y="118" textAnchor="middle" fontSize="8.8" fill="var(--text-secondary)" fontFamily="var(--font-family-mono)">
              ✓ {t.landing.shieldGraphic.check1}
            </text>

            <rect x="198" y="132" width="104" height="22" rx="2" fill="var(--bg-canvas)" stroke="var(--border-subtle)" strokeWidth="0.8" />
            <text x="250" y="146" textAnchor="middle" fontSize="8.8" fill="var(--text-secondary)" fontFamily="var(--font-family-mono)">
              ✓ {t.landing.shieldGraphic.check2}
            </text>

            <rect x="198" y="160" width="104" height="22" rx="2" fill="var(--bg-canvas)" stroke="var(--border-subtle)" strokeWidth="0.8" />
            <text x="250" y="174" textAnchor="middle" fontSize="8.8" fill="var(--text-secondary)" fontFamily="var(--font-family-mono)">
              ✓ {t.landing.shieldGraphic.check3}
            </text>
          </g>

          {/* TOP-RIGHT NODE: Approved Payout */}
          <g>
            <rect x="382" y="18" width="112" height="82" rx="2" fill="var(--bg-surface)" stroke="var(--status-approved-text)" strokeWidth="1.4" />
            <text x="438" y="38" textAnchor="middle" fontSize="8.6" fontWeight="700" fill="var(--status-approved-text)" fontFamily="var(--font-family-mono)">
              {t.landing.shieldGraphic.conditionMet}
            </text>
            <text x="438" y="61" textAnchor="middle" fontSize="10.8" fontWeight="700" fill="var(--text-primary)" fontFamily="var(--font-family-sans)">
              {t.landing.shieldGraphic.freelancerWallet}
            </text>
            <text x="438" y="79" textAnchor="middle" fontSize="9.2" fill="var(--status-approved-text)" fontFamily="var(--font-family-mono)">
              {t.landing.shieldGraphic.instantPayout}
            </text>
          </g>

          {/* BOTTOM-RIGHT NODE: Locked Hold */}
          <g>
            <rect x="382" y="142" width="112" height="82" rx="2" fill="var(--bg-surface)" stroke="var(--border-subtle)" strokeWidth="1.2" />
            <text x="438" y="162" textAnchor="middle" fontSize="8.3" fontWeight="700" fill="var(--accent-gold)" fontFamily="var(--font-family-mono)">
              {t.landing.shieldGraphic.conditionNotMet}
            </text>
            <text x="438" y="185" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--text-primary)" fontFamily="var(--font-family-sans)">
              {t.landing.shieldGraphic.vaultProtected}
            </text>
            <text x="438" y="203" textAnchor="middle" fontSize="9" fill="var(--text-muted)" fontFamily="var(--font-family-mono)">
              PDA_LOCKED
            </text>
          </g>
        </svg>
      </div>

      {/* Rule Check Strip */}
      <div
        className="mono"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          border: '1px solid var(--border-subtle)',
          borderRadius: '2px',
          backgroundColor: 'var(--bg-canvas)',
          fontSize: '10.5px',
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ padding: '9px 10px' }}>01. {t.landing.shieldGraphic.check1}</div>
        <div style={{ padding: '9px 10px', borderLeft: '1px solid var(--border-subtle)' }}>02. {t.landing.shieldGraphic.check2}</div>
        <div style={{ padding: '9px 10px', borderLeft: '1px solid var(--border-subtle)' }}>03. {t.landing.shieldGraphic.check3}</div>
      </div>
    </div>
  );
};
