import React from 'react';
import { User } from '../../types/escrow';
import { Plus, LogOut, Sun, Moon } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { LanguageSelector } from '../common/LanguageSelector';
import { WalletControl } from '../wallet/WalletControl';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../i18n/LanguageContext';

interface HeaderProps {
  activeTab: 'landing' | 'dashboard' | 'create' | 'detail';
  setActiveTab: (tab: 'landing' | 'dashboard' | 'create' | 'detail') => void;
  currentUser: User | null;
  walletBalanceSol?: number | null;
  isBalanceLoading?: boolean;
  onOpenAuth: () => void;
  onLogout: () => void;
  onAddressCopied?: (address: string) => void;
  onWalletDisconnected?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  walletBalanceSol = null,
  isBalanceLoading = false,
  onOpenAuth,
  onLogout,
  onAddressCopied,
  onWalletDisconnected,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();

  const isClient = currentUser?.role === 'Client';

  const scrollToSection = (id: string) => {
    if (activeTab !== 'landing') {
      setActiveTab('landing');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      style={{
        backgroundColor: 'var(--header-bg)',
        borderBottom: '1px solid var(--border-subtle)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(8px)',
      }}
    >
      <div
        style={{
          maxWidth: '1240px',
          margin: '0 auto',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        {/* LEFT: Brand Mark */}
        <div
          onClick={() => setActiveTab('landing')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: 'pointer',
          }}
        >
          <BrandLogo variant="icon" size={38} />
          <div>
            <div
              style={{
                fontSize: '16px',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                lineHeight: 1.15,
              }}
            >
              TierShield
              <span
                className="mono"
                style={{
                  fontSize: '9px',
                  padding: '2px 5px',
                  borderRadius: '2px',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--accent-copper)',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                }}
              >
                SOLANA
              </span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '0.01em' }}>
              {t.common.brandSubtitle}
            </div>
          </div>
        </div>

        {/* MIDDLE: Minimal Editorial Nav */}
        {currentUser ? (
          <nav style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <button
              onClick={() => setActiveTab('dashboard')}
              style={{
                padding: '7px 14px',
                borderRadius: '2px',
                fontSize: '13px',
                fontWeight: 600,
                color: activeTab === 'dashboard' ? 'var(--text-primary)' : 'var(--text-secondary)',
                backgroundColor: activeTab === 'dashboard' ? 'var(--bg-surface)' : 'transparent',
                border: activeTab === 'dashboard' ? '1px solid var(--border-subtle)' : '1px solid transparent',
                transition: 'var(--transition-fast)',
              }}
            >
              {t.header.dashboard}
            </button>

            {isClient && (
              <button
                onClick={() => setActiveTab('create')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '2px',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: activeTab === 'create' ? 'var(--text-on-copper)' : 'var(--accent-copper)',
                  backgroundColor: activeTab === 'create' ? 'var(--accent-copper)' : 'transparent',
                  border: '1px solid var(--border-strong)',
                  transition: 'var(--transition-fast)',
                }}
              >
                <Plus size={14} />
                {t.header.newEscrow}
              </button>
            )}
          </nav>
        ) : (
          <nav className="header-nav-links" style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
            <button
              onClick={() => scrollToSection('visual-flow')}
              style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600 }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
            >
              {t.header.analytics}
            </button>
            <button
              onClick={() => scrollToSection('how-it-works')}
              style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600 }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
            >
              {t.header.howItWorks}
            </button>
            <button
              onClick={() => scrollToSection('security')}
              style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600 }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
            >
              {t.header.security}
            </button>
          </nav>
        )}

        {/* RIGHT: Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <LanguageSelector />

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? t.common.switchToLight : t.common.switchToDark}
            aria-label={theme === 'dark' ? t.common.switchToLight : t.common.switchToDark}
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '2px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: theme === 'dark' ? 'var(--accent-gold)' : 'var(--accent-copper)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'var(--transition-fast)',
            }}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {currentUser ? (
            <>
              <WalletControl
                balanceSol={walletBalanceSol}
                isBalanceLoading={isBalanceLoading}
                onAddressCopied={onAddressCopied}
                onDisconnected={onWalletDisconnected}
              />

              {/* Compact Editorial Profile Indicator */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  backgroundColor: 'var(--bg-surface)',
                  padding: '5px 10px',
                  borderRadius: '2px',
                  border: '1px solid var(--border-subtle)',
                  height: '34px',
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '1px',
                    backgroundColor: isClient ? 'var(--accent-copper)' : 'var(--accent-gold)',
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {currentUser.name}
                </span>
                <span
                  className="mono"
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: isClient ? 'var(--accent-copper)' : 'var(--accent-gold)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    paddingLeft: '8px',
                    borderLeft: '1px solid var(--border-subtle)',
                  }}
                >
                  {isClient ? t.common.client : t.common.freelancer}
                </span>
                <button
                  onClick={onLogout}
                  style={{
                    color: 'var(--text-muted)',
                    padding: '2px',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                  title={t.header.signOut}
                  aria-label={t.header.signOut}
                >
                  <LogOut size={14} />
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              style={{
                backgroundColor: 'var(--accent-copper)',
                color: 'var(--text-on-copper)',
                padding: '0 16px',
                height: '34px',
                borderRadius: '2px',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.02em',
                border: '1px solid var(--accent-copper)',
                transition: 'var(--transition-fast)',
              }}
            >
              {t.header.signInSignUp}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
