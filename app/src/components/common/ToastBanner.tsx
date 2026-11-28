import React from 'react';
import { ToastMessage } from '../../hooks/useEscrowProgram';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toasts, onDismiss }) => {
  const { t } = useLanguage();

  if (toasts.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        maxWidth: '400px',
        width: 'calc(100% - 48px)',
      }}
    >
      {toasts.map(toast => {
        let borderColor = 'var(--border-subtle)';
        let icon = <Info size={15} color="var(--accent-gold)" />;

        if (toast.type === 'success') {
          borderColor = 'rgba(156, 199, 172, 0.45)';
          icon = <CheckCircle2 size={15} color="var(--status-approved-text)" />;
        } else if (toast.type === 'error') {
          borderColor = 'rgba(220, 90, 90, 0.45)';
          icon = <AlertCircle size={15} color="#d9534f" />;
        }

        return (
          <div
            key={toast.id}
            className="animate-fade-in"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '2px',
              border: `1px solid ${borderColor}`,
              borderLeft: `3px solid ${toast.type === 'success' ? 'var(--status-approved-text)' : toast.type === 'error' ? '#d9534f' : 'var(--accent-gold)'}`,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
            }}
          >
            <div style={{ marginTop: '1px', flexShrink: 0 }}>{icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  marginBottom: '2px',
                }}
              >
                {toast.title}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.4,
                }}
              >
                {toast.message}
              </div>
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              style={{
                color: 'var(--text-muted)',
                padding: '4px',
                borderRadius: 'var(--radius-xs)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title={t.common.dismiss}
              aria-label={t.common.dismiss}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
