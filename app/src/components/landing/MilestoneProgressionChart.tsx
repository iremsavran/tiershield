import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

interface StageData {
  key: 'lock' | 't1' | 't2' | 't3';
  lockedPct: number;
  releasedPct: number;
}

const STAGES: StageData[] = [
  { key: 'lock', lockedPct: 100, releasedPct: 0 },
  { key: 't1', lockedPct: 75, releasedPct: 25 },
  { key: 't2', lockedPct: 40, releasedPct: 60 },
  { key: 't3', lockedPct: 0, releasedPct: 100 },
];

export const MilestoneProgressionChart: React.FC = () => {
  const { t } = useLanguage();
  const [activeStage, setActiveStage] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = setInterval(() => {
      setActiveStage(prev => (prev + 1) % STAGES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [isAutoPlaying]);

  const stageLabels: Record<StageData['key'], string> = {
    lock: t.landing.chart.stageLock,
    t1: t.landing.chart.stageT1,
    t2: t.landing.chart.stageT2,
    t3: t.landing.chart.stageT3,
  };

  const stageCaptions: Record<StageData['key'], string> = {
    lock: t.landing.chart.stageCaptionLock,
    t1: t.landing.chart.stageCaptionT1,
    t2: t.landing.chart.stageCaptionT2,
    t3: t.landing.chart.stageCaptionT3,
  };

  const current = STAGES[activeStage];

  const chartHeight = 144;
  const baseY = 162;
  const barWidth = 30;
  const stageCenters = [78, 194, 310, 426];

  const releaseLinePoints = STAGES.map((s, idx) => {
    const x = stageCenters[idx];
    const y = baseY - (s.releasedPct / 100) * chartHeight;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        padding: '26px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        height: '100%',
        borderRight: '1px solid var(--border-subtle)',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            {t.landing.chart.title}
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {t.landing.chart.subtitle}
          </p>
        </div>
        <span
          className="mono"
          style={{
            fontSize: '10px',
            fontWeight: 700,
            padding: '3px 8px',
            borderRadius: '2px',
            backgroundColor: 'var(--accent-gold-soft)',
            color: 'var(--accent-gold)',
            border: '1px solid rgba(230, 184, 106, 0.35)',
            whiteSpace: 'nowrap',
            textTransform: 'uppercase',
          }}
        >
          {t.landing.chart.settlementTiming}
        </span>
      </div>

      {/* Legend */}
      <div className="mono" style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', fontSize: '11px', color: 'var(--text-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', backgroundColor: 'var(--accent-copper)', display: 'inline-block' }} />
          <span>{t.landing.chart.lockedLabel}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', backgroundColor: 'var(--status-approved-text)', display: 'inline-block' }} />
          <span>{t.landing.chart.releasedLabel}</span>
        </div>
      </div>

      {/* Sharp SVG Chart */}
      <div
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderRadius: '2px',
          border: '1px solid var(--border-subtle)',
          padding: '14px 10px 8px',
        }}
      >
        <svg viewBox="0 0 504 202" width="100%" role="img" aria-label={t.landing.chart.title} style={{ display: 'block', overflow: 'visible' }}>
          {[0, 25, 50, 75, 100].map(pct => {
            const y = baseY - (pct / 100) * chartHeight;
            return (
              <g key={pct}>
                <line
                  x1="36"
                  y1={y}
                  x2="486"
                  y2={y}
                  stroke="var(--chart-grid)"
                  strokeWidth="1"
                  strokeDasharray={pct === 0 ? undefined : '2 4'}
                />
                <text x="28" y={y + 4} textAnchor="end" fontSize="9.5" fill="var(--text-muted)" fontFamily="var(--font-family-mono)">
                  {pct}%
                </text>
              </g>
            );
          })}

          <polyline
            fill="none"
            stroke="var(--accent-gold)"
            strokeWidth="2"
            points={releaseLinePoints}
            opacity="0.9"
          />

          {STAGES.map((stage, idx) => {
            const cx = stageCenters[idx];
            const isSelected = idx === activeStage;
            const lockedH = (stage.lockedPct / 100) * chartHeight;
            const releasedH = (stage.releasedPct / 100) * chartHeight;
            const pointY = baseY - releasedH;

            return (
              <g
                key={stage.key}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setActiveStage(idx);
                  setIsAutoPlaying(false);
                }}
              >
                {isSelected && (
                  <rect
                    x={cx - 44}
                    y={12}
                    width={88}
                    height={180}
                    rx={2}
                    fill="var(--accent-copper-soft)"
                    opacity={0.4}
                  />
                )}

                <rect
                  x={cx - barWidth - 2}
                  y={baseY - lockedH}
                  width={barWidth}
                  height={Math.max(lockedH, 2)}
                  rx={1}
                  fill="var(--accent-copper)"
                  opacity={isSelected ? 1 : 0.5}
                  style={{ transition: 'all 320ms ease' }}
                />

                <rect
                  x={cx + 2}
                  y={baseY - releasedH}
                  width={barWidth}
                  height={Math.max(releasedH, 2)}
                  rx={1}
                  fill="var(--status-approved-text)"
                  opacity={isSelected ? 1 : 0.5}
                  style={{ transition: 'all 320ms ease' }}
                />

                <rect
                  x={cx - 4}
                  y={pointY - 4}
                  width={8}
                  height={8}
                  fill="var(--bg-surface)"
                  stroke="var(--accent-gold)"
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />

                <text
                  x={cx}
                  y={184}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isSelected ? 700 : 500}
                  fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}
                  fontFamily="var(--font-family-mono)"
                >
                  {stageLabels[stage.key]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Segmented Stage Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', border: '1px solid var(--border-subtle)', borderRadius: '2px' }}>
        {STAGES.map((stage, idx) => {
          const isSelected = idx === activeStage;
          return (
            <button
              key={stage.key}
              type="button"
              onClick={() => {
                setActiveStage(idx);
                setIsAutoPlaying(false);
              }}
              className="mono"
              style={{
                padding: '7px 4px',
                fontSize: '10.5px',
                fontWeight: 700,
                backgroundColor: isSelected ? 'var(--accent-copper)' : 'var(--bg-canvas)',
                color: isSelected ? 'var(--text-on-copper)' : 'var(--text-secondary)',
                borderLeft: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
                transition: 'var(--transition-fast)',
              }}
            >
              {stageLabels[stage.key]}
            </button>
          );
        })}
      </div>

      {/* Hairline Allocation Readout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          border: '1px solid var(--border-subtle)',
          borderRadius: '2px',
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        <div style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{t.landing.chart.vaultRemaining}</span>
          <span className="mono" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent-copper)' }}>
            {current.lockedPct}%
          </span>
        </div>
        <div
          style={{
            padding: '10px 12px',
            borderLeft: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{t.landing.chart.payoutReleased}</span>
          <span className="mono" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--status-approved-text)' }}>
            {current.releasedPct}%
          </span>
        </div>
      </div>

      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5, minHeight: '36px' }}>
        {stageCaptions[current.key]}
      </p>
    </div>
  );
};
