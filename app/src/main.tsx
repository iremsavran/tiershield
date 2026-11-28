import './polyfills';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './i18n/LanguageContext';
import { SolanaWalletProvider } from './providers/SolanaWalletProvider';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <SolanaWalletProvider>
          <App />
        </SolanaWalletProvider>
      </LanguageProvider>
    </ThemeProvider>
  </React.StrictMode>
);
