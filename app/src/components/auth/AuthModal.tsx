import React, { useState } from 'react';
import { UserRole, User } from '../../types/escrow';
import { authService } from '../../services/authService';
import { Lock, Mail, User as UserIcon, Wallet, ArrowRight, X, Sparkles } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useLanguage } from '../../i18n/LanguageContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onSuccess: (user: User) => void;
  defaultMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultMode = 'login',
}) => {
  const { t } = useLanguage();
  const ed = t.editorial;
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('Client');
  const [siwsRole, setSiwsRole] = useState<UserRole>('Client');
  const [walletAddress, setWalletAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSiwsLoading, setIsSiwsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (mode === 'login') {
        const user = await authService.login({ email, password });
        onSuccess(user);
      } else {
        if (!name.trim()) throw new Error(t.auth.fullNameRequired);
        const user = await authService.register({
          name,
          email,
          password,
          role,
          walletAddress: walletAddress.trim() || undefined,
        });
        onSuccess(user);
      }
    } catch (err: any) {
      setError(err.message || t.auth.genericError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSolanaWalletSignIn = async () => {
    setError(null);
    setIsSiwsLoading(true);
    try {
      const win = window as unknown as {
        phantom?: { solana?: any };
        solana?: any;
      };
      const provider = win.phantom?.solana || win.solana;
      if (!provider || !provider.isPhantom) {
        throw new Error(
          ed?.siwsNoPhantom || 'Phantom wallet not detected. Install Phantom or use email sign-in.'
        );
      }

      const resp = await provider.connect();
      const pubkeyStr: string = resp?.publicKey?.toBase58?.() || provider.publicKey?.toBase58?.();
      if (!pubkeyStr) {
        throw new Error('Could not read Phantom public key.');
      }

      const nonce = Array.from(crypto.getRandomValues(new Uint8Array(12)))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      const challenge = [
        'TierShield — Sign-In With Solana',
        `Wallet: ${pubkeyStr}`,
        `Role: ${siwsRole}`,
        `Nonce: ${nonce}`,
        `Issued At: ${new Date().toISOString()}`,
      ].join('\n');

      const encoded = new TextEncoder().encode(challenge);
      const signed = await provider.signMessage(encoded, 'utf8');
      const sigBytes: Uint8Array = signed?.signature || signed;
      const sigHex = Array.from(sigBytes)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');

      const user = await authService.loginWithSolanaWallet(pubkeyStr, siwsRole, sigHex);
      onSuccess(user);
    } catch (err: any) {
      setError(err?.message || t.auth.genericError);
    } finally {
      setIsSiwsLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--modal-backdrop)',
        backdropFilter: 'blur(8px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        className="animate-fade-in"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-lg)',
          width: '100%',
          maxWidth: '460px',
          padding: '32px',
          position: 'relative',
          maxHeight: '92vh',
          overflowY: 'auto',
        }}
      >
        {onClose && (
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              color: 'var(--text-muted)',
              padding: '6px',
            }}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        )}

        {/* Brand Icon & Heading */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'inline-flex', marginBottom: '12px' }}>
            <BrandLogo variant="icon" size={52} />
          </div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {mode === 'login' ? t.auth.signInTitle : t.auth.signUpTitle}
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {mode === 'login' ? t.auth.signInSubtitle : t.auth.signUpSubtitle}
          </p>
        </div>

        {/* Tab Switcher */}
        <div
          style={{
            display: 'flex',
            backgroundColor: 'var(--bg-canvas)',
            borderRadius: 'var(--radius-md)',
            padding: '4px',
            marginBottom: '20px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            style={{
              flex: 1,
              padding: '8px',
              fontSize: '13px',
              fontWeight: 600,
              borderRadius: 'var(--radius-sm)',
              color: mode === 'login' ? 'var(--text-primary)' : 'var(--text-secondary)',
              backgroundColor: mode === 'login' ? 'var(--bg-elevated)' : 'transparent',
              transition: 'var(--transition-fast)',
            }}
          >
            {t.auth.signInTab}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            style={{
              flex: 1,
              padding: '8px',
              fontSize: '13px',
              fontWeight: 600,
              borderRadius: 'var(--radius-sm)',
              color: mode === 'register' ? 'var(--text-primary)' : 'var(--text-secondary)',
              backgroundColor: mode === 'register' ? 'var(--bg-elevated)' : 'transparent',
              transition: 'var(--transition-fast)',
            }}
          >
            {t.auth.signUpTab}
          </button>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: 'rgba(220, 90, 90, 0.12)',
              border: '1px solid rgba(220, 90, 90, 0.35)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
              fontSize: '12px',
              color: '#d9534f',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {mode === 'register' && (
            <>
              {/* Name */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  {t.auth.fullName}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    placeholder={t.auth.fullNamePlaceholder}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 36px',
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                  />
                  <UserIcon size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                </div>
              </div>

              {/* Role Selection */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  {t.auth.selectRole}
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div
                    onClick={() => setRole('Client')}
                    style={{
                      padding: '10px',
                      borderRadius: 'var(--radius-sm)',
                      border: role === 'Client' ? '1px solid var(--accent-copper)' : '1px solid var(--border-subtle)',
                      backgroundColor: role === 'Client' ? 'var(--accent-copper-soft)' : 'var(--bg-elevated)',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'var(--transition-fast)',
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 700, color: role === 'Client' ? 'var(--accent-copper)' : 'var(--text-primary)' }}>
                      {t.common.client}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {t.auth.clientRoleDesc}
                    </div>
                  </div>

                  <div
                    onClick={() => setRole('Freelancer')}
                    style={{
                      padding: '10px',
                      borderRadius: 'var(--radius-sm)',
                      border: role === 'Freelancer' ? '1px solid var(--accent-gold)' : '1px solid var(--border-subtle)',
                      backgroundColor: role === 'Freelancer' ? 'var(--accent-gold-soft)' : 'var(--bg-elevated)',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'var(--transition-fast)',
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 700, color: role === 'Freelancer' ? 'var(--accent-gold)' : 'var(--text-primary)' }}>
                      {t.common.freelancer}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {t.auth.freelancerRoleDesc}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Email */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t.auth.emailAddress}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                required
                placeholder={t.auth.emailPlaceholder}
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
              <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            </div>
          </div>

          {/* Password */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t.auth.password}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
              <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                {t.auth.walletOptional}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder={t.auth.walletPlaceholder}
                  value={walletAddress}
                  onChange={e => setWalletAddress(e.target.value)}
                  className="mono"
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 36px',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    outline: 'none',
                  }}
                />
                <Wallet size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '2px',
              backgroundColor: 'var(--accent-copper)',
              color: 'var(--text-on-copper)',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.02em',
              marginTop: '8px',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            {isLoading ? t.common.processing : mode === 'login' ? t.auth.signInButton : t.auth.createAccountButton}
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Passwordless Sign-In With Solana (Phantom Cryptographic Signature) */}
        <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px solid var(--border-subtle)' }}>
          <div
            className="mono"
            style={{
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.07em',
              color: 'var(--text-muted)',
              textAlign: 'center',
              marginBottom: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
            }}
          >
            <Sparkles size={12} color="var(--accent-gold)" />
            {ed?.siwsDivider || 'OR SIGN IN WITH SOLANA WALLET (PASSWORDLESS)'}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
            {(['Client', 'Freelancer'] as const).map(r => {
              const active = siwsRole === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSiwsRole(r)}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '2px',
                    fontSize: '12px',
                    fontWeight: 700,
                    backgroundColor: active
                      ? r === 'Client'
                        ? 'var(--accent-copper-soft)'
                        : 'var(--accent-gold-soft)'
                      : 'var(--bg-canvas)',
                    border: active
                      ? `1px solid ${r === 'Client' ? 'var(--accent-copper)' : 'var(--accent-gold)'}`
                      : '1px solid var(--border-subtle)',
                    color: active
                      ? r === 'Client'
                        ? 'var(--accent-copper)'
                        : 'var(--accent-gold)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {r === 'Client' ? t.common.client : t.common.freelancer}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isLoading || isSiwsLoading}
            onClick={handleSolanaWalletSignIn}
            style={{
              width: '100%',
              padding: '11px 14px',
              borderRadius: '2px',
              backgroundColor: 'var(--bg-canvas)',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
              fontSize: '13px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: isLoading || isSiwsLoading ? 'not-allowed' : 'pointer',
            }}
          >
            <Wallet size={15} color="var(--accent-gold)" />
            {isSiwsLoading
              ? ed?.siwsSigning || 'Waiting for Phantom signature...'
              : ed?.siwsButton || 'Sign In with Phantom'}
          </button>
        </div>
      </div>
    </div>
  );
};
