import React, { useMemo, useCallback } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { clusterApiUrl } from '@solana/web3.js';
import { authService } from '../services/authService';

import '@solana/wallet-adapter-react-ui/styles.css';
import '../styles/wallet.css';

interface SolanaWalletProviderProps {
  children: React.ReactNode;
}

export const SolanaWalletProvider: React.FC<SolanaWalletProviderProps> = ({ children }) => {
  const endpoint = useMemo(() => {
    const customRpc = import.meta.env.VITE_SOLANA_RPC_URL;
    if (customRpc && typeof customRpc === 'string' && customRpc.trim().length > 0) {
      return customRpc.trim();
    }
    return clusterApiUrl(WalletAdapterNetwork.Devnet);
  }, []);

  // Wallet Standard automatically detects Phantom and other compliant browser wallets
  const wallets = useMemo(() => [], []);

  // Only allow auto-connect when a user session is authenticated
  const shouldAutoConnect = useCallback(async () => {
    return Boolean(authService.getCurrentUser());
  }, []);

  const handleWalletError = useCallback((error: Error) => {
    console.warn('[TierShield Wallet]', error?.message || error);
  }, []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect={shouldAutoConnect} onError={handleWalletError}>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
};
