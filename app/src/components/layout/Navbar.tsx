import React from 'react';

export const Navbar: React.FC = () => {
  return (
    <nav className="tiershield-nav" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1.5rem', background: 'var(--color-bg-secondary)', borderBottom: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
      <div className="nav-brand" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <img src="/logo-dark.png" alt="TierShield Logo" style={{ height: '36px', width: 'auto', borderRadius: 'var(--radius-sm)' }} />
        <span style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '0.02em', color: 'var(--color-text-primary)' }}>TierShield</span>
      </div>
      <div className="nav-actions">
        {/* Stub: Wallet MultiButton / Connect Wallet */}
        <button
          type="button"
          style={{
            background: 'linear-gradient(135deg, var(--brand-bronze), var(--brand-bronze-dark))',
            color: '#fff',
            border: 'none',
            padding: '0.5rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: 'var(--shadow-glow)'
          }}
        >
          Cüzdan Bağla
        </button>
      </div>
    </nav>
  );
};
