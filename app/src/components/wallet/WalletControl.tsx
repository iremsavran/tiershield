import React, { useState, useRef, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { WalletReadyState } from '@solana/wallet-adapter-base';
import {
  Wallet,
  Copy,
  Check,
  LogOut,
  ChevronDown,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface WalletControlProps {
  balanceSol?: number | null;
  isBalanceLoading?: boolean;
  onAddressCopied?: (address: string) => void;
  onDisconnected?: () => void;
}

export const WalletControl: React.FC<WalletControlProps> = ({
  balanceSol = null,
  isBalanceLoading = false,
  onAddressCopied,
  onDisconnected,
}) => {
  const { publicKey, connected, connecting, wallets, disconnect, wallet, connect, select } = useWallet();
  const { setVisible } = useWalletModal();
  const { t } = useLanguage();

  const [menuOpen, setMenuOpen] = useState(false);
  const [installPromptOpen, setInstallPromptOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const address = publicKey ? publicKey.toBase58() : null;
  const truncatedAddress = address ? `${address.slice(0, 4)}...${address.slice(-4)}` : null;

  // Detect Phantom via Wallet Standard registry or injected browser provider
  const isPhantomInstalled = (() => {
    const phantomAdapter = wallets.find(
      w => w.adapter.name.toLowerCase().includes('phantom') && w.readyState === WalletReadyState.Installed
    );
    if (phantomAdapter) return true;
    if (typeof window !== 'undefined') {
      const w = window as any;
      return Boolean(w.phantom?.solana?.isPhantom || w.solana?.isPhantom);
    }
    return false;
  })();

  // Close menus on outside click or Escape key
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
        setInstallPromptOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setInstallPromptOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleConnectClick = async () => {
    if (!isPhantomInstalled) {
      setInstallPromptOpen(prev => !prev);
      return;
    }
    setInstallPromptOpen(false);

    // Fix: If a wallet (e.g. Phantom) is already selected in localStorage/adapter state
    // (for example after unlocking Phantom or signing in from Landing Page),
    // WalletModal's select(sameName) is a silent no-op — call connect() directly.
    if (wallet && !connected) {
      try {
        await connect();
        return;
      } catch {
        // If direct connect fails or user cancelled, allow picking via modal
      }
    }

    const phantomAdapter = wallets.find(
      w => w.adapter.name.toLowerCase().includes('phantom') && w.readyState === WalletReadyState.Installed
    );
    if (phantomAdapter && (!wallet || wallet.adapter.name !== phantomAdapter.adapter.name)) {
      select(phantomAdapter.adapter.name);
      return;
    }

    setVisible(true);
  };

  const handleCopyAddress = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      onAddressCopied?.(address);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDisconnect = async () => {
    setMenuOpen(false);
    try {
      await disconnect();
      onDisconnected?.();
    } catch {
      // Ignore disconnect errors
    }
  };

  const handleChangeWallet = () => {
    setMenuOpen(false);
    setVisible(true);
  };

  if (connected && truncatedAddress && address) {
    return (
      <div ref={containerRef} style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => setMenuOpen(prev => !prev)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--bg-surface)',
            border: menuOpen ? '1px solid var(--border-strong)' : '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
            padding: '0 10px',
            height: '34px',
            borderRadius: '2px',
            fontSize: '12px',
            fontWeight: 600,
            transition: 'var(--transition-fast)',
          }}
        >
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '1px',
              backgroundColor: 'var(--status-approved-text)',
              flexShrink: 0,
            }}
          />
          <span className="mono">{truncatedAddress}</span>
          {balanceSol !== null && (
            <span
              className="mono"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--accent-gold)',
                backgroundColor: 'var(--accent-gold-soft)',
                padding: '2px 6px',
                borderRadius: 'var(--radius-xs)',
              }}
            >
              {balanceSol.toFixed(2)} {t.common.sol}
            </span>
          )}
          <ChevronDown
            size={14}
            color="var(--text-muted)"
            style={{
              transform: menuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 150ms ease',
            }}
          />
        </button>

        {menuOpen && (
          <div
            className="animate-fade-in"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              width: '232px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-lg)',
              padding: '8px',
              zIndex: 300,
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            {/* Wallet Status Header */}
            <div
              style={{
                padding: '8px 10px',
                borderBottom: '1px solid var(--surface-divider)',
                marginBottom: '4px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--status-approved-text)' }}>
                  {wallet?.adapter.name || 'Solana'} • {t.wallet.connected}
                </span>
              </div>
              <div className="mono" style={{ fontSize: '12px', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                {address.slice(0, 10)}...{address.slice(-8)}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', justifyContent: 'space-between' }}>
                <span>{t.safeguards?.walletBalanceLabel || 'Balance:'}</span>
                <span className="mono" style={{ color: 'var(--accent-gold)', fontWeight: 700 }}>
                  {isBalanceLoading
                    ? t.safeguards?.balanceLoading || '...'
                    : balanceSol !== null
                    ? `${balanceSol.toFixed(4)} ${t.common.sol}`
                    : t.safeguards?.balanceUnavailable || '—'}
                </span>
              </div>
            </div>

            {/* Copy Address */}
            <button
              type="button"
              onClick={handleCopyAddress}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontWeight: 600,
                color: copied ? 'var(--status-approved-text)' : 'var(--text-primary)',
                backgroundColor: copied ? 'var(--status-approved-bg)' : 'transparent',
                textAlign: 'left',
                transition: 'var(--transition-fast)',
              }}
            >
              {copied ? <Check size={15} /> : <Copy size={15} color="var(--text-muted)" />}
              {copied ? t.wallet.copied : t.wallet.copyAddress}
            </button>

            {/* Change Wallet */}
            <button
              type="button"
              onClick={handleChangeWallet}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                textAlign: 'left',
                transition: 'var(--transition-fast)',
              }}
            >
              <RefreshCw size={15} color="var(--text-muted)" />
              {t.wallet.changeWallet}
            </button>

            {/* Disconnect */}
            <button
              type="button"
              onClick={handleDisconnect}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                width: '100%',
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontWeight: 600,
                color: '#d9534f',
                textAlign: 'left',
                transition: 'var(--transition-fast)',
              }}
            >
              <LogOut size={15} />
              {t.wallet.disconnect}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={handleConnectClick}
        disabled={connecting}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text-primary)',
          padding: '0 12px',
          height: '34px',
          borderRadius: '2px',
          fontSize: '12px',
          fontWeight: 700,
          cursor: connecting ? 'wait' : 'pointer',
          transition: 'var(--transition-fast)',
        }}
      >
        <Wallet size={15} color="var(--accent-copper)" />
        {connecting ? t.wallet.connecting : t.wallet.connectPhantom}
      </button>

      {/* Clear Prompt if Phantom Is Not Installed */}
      {installPromptOpen && !isPhantomInstalled && (
        <div
          className="animate-fade-in"
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            right: 0,
            width: '290px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            padding: '16px',
            zIndex: 300,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={17} color="var(--accent-gold)" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {t.wallet.phantomNotInstalledTitle}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setInstallPromptOpen(false)}
              style={{ color: 'var(--text-muted)', padding: '2px' }}
              aria-label="Close"
            >
              <X size={14} />
            </button>
          </div>

          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {t.wallet.phantomNotInstalledDesc}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <a
              href="https://phantom.app/"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'linear-gradient(135deg, var(--accent-copper), #b85a1b)',
                color: 'var(--text-on-copper)',
                fontSize: '12px',
                fontWeight: 700,
                boxShadow: 'var(--shadow-glow)',
              }}
            >
              {t.wallet.installPhantom}
              <ExternalLink size={13} />
            </a>

            <button
              type="button"
              onClick={() => {
                setInstallPromptOpen(false);
                setVisible(true);
              }}
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              {t.wallet.otherWallets}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
