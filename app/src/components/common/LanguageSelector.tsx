import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../../i18n/types';

export const LanguageSelector: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [alignLeft, setAlignLeft] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const toggleMenu = () => {
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setAlignLeft(rect.left < 220);
    }
    setOpen(prev => !prev);
  };

  const current = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={toggleMenu}
        title={t.common.switchLanguage}
        aria-label={t.common.switchLanguage}
        aria-expanded={open}
        style={{
          height: '36px',
          padding: '0 10px',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--bg-canvas)',
          border: open ? '1px solid var(--border-strong)' : '1px solid var(--border-subtle)',
          color: 'var(--text-primary)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '12px',
          fontWeight: 700,
          letterSpacing: '0.03em',
          transition: 'var(--transition-fast)',
        }}
      >
        <Globe size={14} color="var(--accent-copper)" />
        <span>{current.shortLabel}</span>
        <ChevronDown
          size={13}
          color="var(--text-muted)"
          style={{
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 150ms ease',
          }}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.common.switchLanguage}
          className="animate-fade-in"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            ...(alignLeft ? { left: 0 } : { right: 0 }),
            width: '196px',
            maxHeight: '340px',
            overflowY: 'auto',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            padding: '6px',
            zIndex: 320,
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          {SUPPORTED_LANGUAGES.map(lang => {
            const isSelected = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setLanguage(lang.code);
                  setOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: isSelected ? 'var(--accent-copper-soft)' : 'transparent',
                  color: isSelected ? 'var(--accent-copper)' : 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: isSelected ? 700 : 500,
                  textAlign: 'left',
                  transition: 'var(--transition-fast)',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    className="mono"
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '2px 5px',
                      borderRadius: '4px',
                      backgroundColor: isSelected ? 'var(--accent-copper)' : 'var(--bg-elevated)',
                      color: isSelected ? 'var(--text-on-copper)' : 'var(--text-muted)',
                    }}
                  >
                    {lang.shortLabel}
                  </span>
                  <span>{lang.nativeName}</span>
                </span>
                {isSelected && <Check size={14} color="var(--accent-copper)" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
