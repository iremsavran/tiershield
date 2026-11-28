import React, { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { MilestoneProgressionChart } from '../components/landing/MilestoneProgressionChart';
import { RuleEngineFlowGraphic } from '../components/landing/RuleEngineFlowGraphic';
import { useLanguage } from '../i18n/LanguageContext';

interface LandingPageProps {
  onOpenAuth: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth }) => {
  const { t } = useLanguage();
  const ed = t.editorial;

  // Interactive Tier Settlement Simulator state (0 = Lock, 1 = Submit, 2 = Release)
  const [simStep, setSimStep] = useState(0);
  const [simAuto, setSimAuto] = useState(true);

  useEffect(() => {
    if (!simAuto) return;
    const timer = setInterval(() => {
      setSimStep(prev => (prev + 1) % 3);
    }, 3000);
    return () => clearInterval(timer);
  }, [simAuto]);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Segmented Vault Simulator proportions (illustrative protocol mechanics only)
  const simAlloc =
    simStep === 0
      ? { paid: 0, pending: 0, locked: 100 }
      : simStep === 1
      ? { paid: 0, pending: 35, locked: 65 }
      : { paid: 35, pending: 0, locked: 65 };

  return (
    <div style={{ color: 'var(--text-primary)', overflowX: 'hidden' }}>
      {/* ======================================================== */}
      {/* ARCHITECTURAL ASYMMETRIC HERO                            */}
      {/* ======================================================== */}
      <section
        className="arch-grid-bg"
        style={{
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="landing-hero-grid"
          style={{
            maxWidth: '1240px',
            margin: '0 auto',
            padding: '68px 24px 72px',
          }}
        >
          {/* Left Editorial Column */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '10.5px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: 'var(--accent-copper)',
                marginBottom: '18px',
              }}
            >
              <span style={{ width: '8px', height: '8px', backgroundColor: 'var(--accent-copper)', display: 'inline-block' }} />
              {t.landing.badge}
            </div>

            <h1
              style={{
                fontSize: 'clamp(32px, 4.6vw, 48px)',
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
                marginBottom: '18px',
              }}
            >
              {t.landing.headlinePrefix}{' '}
              <span style={{ color: 'var(--accent-copper)' }}>{t.landing.headlineAccent}</span>
            </h1>

            <p
              style={{
                fontSize: '15px',
                lineHeight: 1.65,
                color: 'var(--text-secondary)',
                marginBottom: '28px',
                maxWidth: '540px',
              }}
            >
              {t.landing.subtitle}
            </p>

            {/* Flat Editorial CTAs */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '36px' }}>
              <button
                onClick={onOpenAuth}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: 'var(--accent-copper)',
                  color: 'var(--text-on-copper)',
                  border: '1px solid var(--accent-copper)',
                  padding: '12px 24px',
                  borderRadius: '2px',
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                }}
              >
                {t.landing.primaryCta}
                <ArrowRight size={15} />
              </button>

              <button
                onClick={() => scrollToSection('how-it-works')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                  padding: '12px 20px',
                  borderRadius: '2px',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {t.landing.secondaryCta}
                <ChevronDown size={14} />
              </button>
            </div>

            {/* Hairline Protocol Spec Strip (Non-User Protocol Specs) */}
            <div
              className="mono"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                borderTop: '1px solid var(--border-subtle)',
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>FINALITY</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>~400ms</div>
              </div>
              <div style={{ padding: '12px 14px', borderLeft: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>SETTLEMENT FEE</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--accent-gold)', marginTop: '2px' }}>&lt;$0.001</div>
              </div>
              <div style={{ padding: '12px 14px', borderLeft: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>CUSTODY</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--status-approved-text)', marginTop: '2px' }}>PDA Vault</div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Tier Settlement Simulator */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: '2px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Editorial Cream Simulator Header */}
            <div
              style={{
                backgroundColor: 'var(--bg-receipt)',
                color: 'var(--text-on-receipt)',
                padding: '18px 20px',
                borderBottom: '1px solid var(--border-receipt)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <BrandLogo variant="icon" size={34} />
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 800, lineHeight: 1.2 }}>
                    {t.landing.lifecycleTitle}
                  </div>
                  <div className="mono" style={{ fontSize: '10px', color: 'var(--text-on-receipt-muted)', marginTop: '2px' }}>
                    {t.landing.lifecycleSubtitle}
                  </div>
                </div>
              </div>
              <span
                className="mono"
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '3px 7px',
                  border: '1px solid var(--border-receipt)',
                  color: 'var(--accent-copper)',
                }}
              >
                {t.landing.ruleEngineTag}
              </span>
            </div>

            {/* Interactive Step List */}
            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { idx: 0, code: '01', step: t.landing.stepA, accent: 'var(--accent-copper)' },
                { idx: 1, code: '02', step: t.landing.stepB, accent: 'var(--accent-gold)' },
                { idx: 2, code: '03', step: t.landing.stepC, accent: 'var(--status-approved-text)' },
              ].map(item => {
                const active = simStep === item.idx;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setSimStep(item.idx);
                      setSimAuto(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '12px 14px',
                      borderRadius: '2px',
                      backgroundColor: active ? 'var(--bg-canvas)' : 'transparent',
                      border: active ? `1px solid ${item.accent}` : '1px solid var(--border-subtle)',
                      transition: 'var(--transition-fast)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                      <span className="mono" style={{ fontSize: '11px', fontWeight: 800, color: active ? item.accent : 'var(--text-muted)', paddingTop: '1px' }}>
                        {item.code}
                      </span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {item.step.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {item.step.desc}
                        </div>
                      </div>
                    </div>
                    <span className="mono" style={{ fontSize: '10px', fontWeight: 700, color: active ? item.accent : 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {item.step.tag}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live Segmented Vault Bar Preview */}
            <div style={{ padding: '14px 20px 18px', borderTop: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}>
              <div
                style={{
                  width: '100%',
                  height: '10px',
                  backgroundColor: 'var(--track-bg)',
                  display: 'flex',
                  overflow: 'hidden',
                  marginBottom: '10px',
                }}
              >
                {simAlloc.paid > 0 && (
                  <div style={{ width: `${simAlloc.paid}%`, backgroundColor: 'var(--status-approved-text)', transition: 'width 300ms ease' }} />
                )}
                {simAlloc.pending > 0 && (
                  <div style={{ width: `${simAlloc.pending}%`, backgroundColor: 'var(--accent-gold)', transition: 'width 300ms ease' }} />
                )}
                {simAlloc.locked > 0 && (
                  <div style={{ width: `${simAlloc.locked}%`, backgroundColor: 'var(--accent-copper)', opacity: 0.72, transition: 'width 300ms ease' }} />
                )}
              </div>
              <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: 'var(--text-muted)', gap: '8px', flexWrap: 'wrap' }}>
                <span>
                  {ed?.segPaid || 'Paid'}: <strong style={{ color: 'var(--status-approved-text)' }}>{simAlloc.paid}%</strong>
                </span>
                <span>
                  {ed?.segPendingApproval || 'Pending'}: <strong style={{ color: 'var(--accent-gold)' }}>{simAlloc.pending}%</strong>
                </span>
                <span>
                  {ed?.segLocked || 'Locked'}: <strong style={{ color: 'var(--accent-copper)' }}>{simAlloc.locked}%</strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* INTERACTIVE VISUAL CHARTS & RULE ENGINE FLOW             */}
      {/* ======================================================== */}
      <section id="visual-flow" style={{ maxWidth: '1240px', margin: '0 auto', padding: '72px 24px' }}>
        <div style={{ marginBottom: '32px' }}>
          <div className="mono" style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--accent-gold)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>
            {t.landing.visualsEyebrow}
          </div>
          <h2 style={{ fontSize: 'clamp(22px, 3.5vw, 30px)', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {t.landing.visualsTitle}
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', maxWidth: '640px', marginTop: '6px' }}>
            {t.landing.visualsSubtitle}
          </p>
        </div>

        <div className="landing-visuals-grid">
          <MilestoneProgressionChart />
          <RuleEngineFlowGraphic />
        </div>
      </section>

      {/* ======================================================== */}
      {/* PROTOCOL COMPARISON: TRADITIONAL VS. TIERSHIELD          */}
      {/* ======================================================== */}
      {ed && (
        <section
          style={{
            borderTop: '1px solid var(--border-subtle)',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            padding: '72px 24px',
          }}
        >
          <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
            <div style={{ marginBottom: '32px' }}>
              <div className="mono" style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--accent-copper)', letterSpacing: '0.1em', marginBottom: '6px' }}>
                {ed.compareEyebrow}
              </div>
              <h2 style={{ fontSize: 'clamp(22px, 3.5vw, 30px)', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {ed.compareTitle}
              </h2>
            </div>

            <div className="landing-compare-grid">
              {/* Column 1: Traditional Freelance Risk */}
              <div style={{ backgroundColor: 'var(--bg-canvas)', padding: '24px' }}>
                <div
                  className="mono"
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                    paddingBottom: '12px',
                    borderBottom: '1px solid var(--border-subtle)',
                    marginBottom: '14px',
                  }}
                >
                  {ed.compareTraditionalHeader}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {ed.compareRows.map(row => (
                    <div key={row.label} style={{ paddingBottom: '14px', borderBottom: '1px solid var(--surface-divider)' }}>
                      <div className="mono" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                        {row.label}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        {row.traditional}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 2: TierShield Editorial Cream Highlight */}
              <div
                style={{
                  backgroundColor: 'var(--bg-receipt)',
                  color: 'var(--text-on-receipt)',
                  padding: '24px',
                  borderLeft: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  className="mono"
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'var(--accent-copper)',
                    paddingBottom: '12px',
                    borderBottom: '1px solid var(--border-receipt)',
                    marginBottom: '14px',
                  }}
                >
                  {ed.compareTierShieldHeader}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {ed.compareRows.map(row => (
                    <div key={row.label} style={{ paddingBottom: '14px', borderBottom: '1px solid var(--border-receipt)' }}>
                      <div className="mono" style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-on-receipt)', marginBottom: '4px' }}>
                        {row.label}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-on-receipt-secondary)', lineHeight: 1.5 }}>
                        {row.tiershield}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* HOW IT WORKS (3-Column Hairline Architectural Strip)     */}
      {/* ======================================================== */}
      <section id="how-it-works" style={{ maxWidth: '1240px', margin: '0 auto', padding: '72px 24px' }}>
        <div style={{ marginBottom: '32px' }}>
          <div className="mono" style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--accent-copper)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>
            {t.landing.howEyebrow}
          </div>
          <h2 style={{ fontSize: 'clamp(22px, 3.5vw, 30px)', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {t.landing.howTitle}
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', maxWidth: '600px', marginTop: '6px' }}>
            {t.landing.howSubtitle}
          </p>
        </div>

        <div className="landing-steps-grid" style={{ backgroundColor: 'var(--bg-surface)' }}>
          {[
            { num: '01', title: t.landing.howStep1Title, desc: t.landing.howStep1Desc, accent: 'var(--accent-copper)' },
            { num: '02', title: t.landing.howStep2Title, desc: t.landing.howStep2Desc, accent: 'var(--accent-gold)' },
            { num: '03', title: t.landing.howStep3Title, desc: t.landing.howStep3Desc, accent: 'var(--status-approved-text)' },
          ].map((item, idx) => (
            <div
              key={item.num}
              style={{
                padding: '28px 24px',
                borderLeft: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <span className="mono" style={{ fontSize: '12px', fontWeight: 800, color: item.accent }}>
                STEP // {item.num}
              </span>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {item.title}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECURITY & PROTOCOL SAFEGUARDS (2x2 Hairline Grid)       */}
      {/* ======================================================== */}
      <section
        id="security"
        style={{
          borderTop: '1px solid var(--border-subtle)',
          padding: '72px 24px',
        }}
      >
        <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ marginBottom: '32px' }}>
            <div className="mono" style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--accent-gold)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>
              {t.landing.securityEyebrow}
            </div>
            <h2 style={{ fontSize: 'clamp(22px, 3.5vw, 30px)', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              {t.landing.securityTitle}
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '6px' }}>
              {t.landing.securitySubtitle}
            </p>
          </div>

          <div className="landing-security-grid" style={{ backgroundColor: 'var(--bg-surface)' }}>
            {[
              { code: 'S-01', title: t.landing.sec1Title, desc: t.landing.sec1Desc, accent: 'var(--accent-copper)' },
              { code: 'S-02', title: t.landing.sec2Title, desc: t.landing.sec2Desc, accent: 'var(--accent-gold)' },
              { code: 'S-03', title: t.landing.sec3Title, desc: t.landing.sec3Desc, accent: 'var(--status-approved-text)' },
              { code: 'S-04', title: t.landing.sec4Title, desc: t.landing.sec4Desc, accent: 'var(--accent-copper)' },
            ].map(item => (
              <div
                key={item.code}
                style={{
                  padding: '26px',
                  borderRight: '1px solid var(--border-subtle)',
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <span className="mono" style={{ fontSize: '11px', fontWeight: 700, color: item.accent }}>
                  {item.code}
                </span>
                <h4 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {item.title}
                </h4>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* EDITORIAL CREAM CALL-TO-ACTION BANNER                    */}
      {/* ======================================================== */}
      <section style={{ maxWidth: '1240px', margin: '0 auto 72px', padding: '0 24px' }}>
        <div
          style={{
            backgroundColor: 'var(--bg-receipt)',
            color: 'var(--text-on-receipt)',
            border: '1px solid var(--border-receipt)',
            borderRadius: '2px',
            padding: '44px 32px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <BrandLogo variant="icon" size={58} />
            <div>
              <h2 style={{ fontSize: 'clamp(20px, 3vw, 28px)', fontWeight: 800, color: 'var(--text-on-receipt)', letterSpacing: '-0.02em' }}>
                {t.landing.ctaTitle}
              </h2>
              <p style={{ fontSize: '14px', color: 'var(--text-on-receipt-secondary)', marginTop: '4px', maxWidth: '560px' }}>
                {t.landing.ctaSubtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenAuth}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'var(--accent-copper)',
              color: '#F4ECE1',
              border: '1px solid var(--accent-copper)',
              padding: '13px 26px',
              borderRadius: '2px',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
            }}
          >
            {t.landing.primaryCta}
            <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* Footer without theme labels or stack tags */}
      <footer
        style={{
          borderTop: '1px solid var(--border-subtle)',
          padding: '22px 24px',
          fontSize: '12px',
          color: 'var(--text-muted)',
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BrandLogo variant="icon" size={24} />
            <span>
              <strong style={{ color: 'var(--text-primary)' }}>TierShield</strong> • {t.common.brandSubtitle}
            </span>
          </div>
          <div className="mono" style={{ fontSize: '11px' }}>{t.landing.footerRight}</div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
