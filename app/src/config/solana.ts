import { PublicKey } from '@solana/web3.js';
import { EscrowCurrency } from '../types/escrow';

export const SOLANA_NETWORK = (import.meta.env.VITE_SOLANA_NETWORK || 'devnet').toLowerCase() as
  | 'devnet'
  | 'mainnet-beta'
  | 'localnet';

export const TIERSHIELD_PROGRAM_ID = new PublicKey(
  (import.meta.env.VITE_PROGRAM_ID || 'EFo9Bof7RJ4ekdcBFFHLiPL2v3BT4z2s4TAQbXreHmGs').trim()
);

// Official Circle SPL Stablecoin Mint Addresses (6 decimals on Solana)
export const STABLECOIN_MINTS: Record<'devnet' | 'mainnet-beta' | 'localnet', Record<EscrowCurrency, string>> = {
  devnet: {
    USDC: (import.meta.env.VITE_USDC_MINT || '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU').trim(),
    EURC: (import.meta.env.VITE_EURC_MINT || 'HzwqbKZw8HxMN6bF2yFZNrht3c2iXXdi3EscDf54k8aC').trim(),
  },
  'mainnet-beta': {
    USDC: (import.meta.env.VITE_USDC_MINT || 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v').trim(),
    EURC: (import.meta.env.VITE_EURC_MINT || 'HzwqbKZw8HxMN6bF2yFZNrht3c2iXXdi3EscDf54k8aC').trim(),
  },
  localnet: {
    USDC: (import.meta.env.VITE_USDC_MINT || '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU').trim(),
    EURC: (import.meta.env.VITE_EURC_MINT || 'HzwqbKZw8HxMN6bF2yFZNrht3c2iXXdi3EscDf54k8aC').trim(),
  },
};

export const STABLECOIN_DECIMALS = 6;
export const ESTIMATED_SOL_GAS_FEE = 0.00001;

export const DEVNET_FAUCET_URLS = {
  sol: 'https://faucet.solana.com/',
  usdc: 'https://faucet.circle.com/',
};

export function getMintPubkey(currency: EscrowCurrency): PublicKey {
  const networkMints = STABLECOIN_MINTS[SOLANA_NETWORK] || STABLECOIN_MINTS.devnet;
  return new PublicKey(networkMints[currency] || networkMints.USDC);
}

export function resolveCurrencyFromMint(mintAddress: string): EscrowCurrency {
  const networkMints = STABLECOIN_MINTS[SOLANA_NETWORK] || STABLECOIN_MINTS.devnet;
  if (mintAddress === networkMints.EURC) return 'EURC';
  return 'USDC';
}

export function toBaseUnits(amount: number, decimals = STABLECOIN_DECIMALS): bigint {
  return BigInt(Math.round(amount * 10 ** decimals));
}

export function fromBaseUnits(baseUnits: bigint | number, decimals = STABLECOIN_DECIMALS): number {
  return Number(baseUnits) / 10 ** decimals;
}

export function deriveEscrowPda(client: PublicKey, escrowId: string | number | bigint): [PublicKey, number] {
  const idBigInt = BigInt(escrowId);
  const idBytes = new Uint8Array(8);
  const view = new DataView(idBytes.buffer);
  view.setBigUint64(0, idBigInt, true); // little-endian u64 matching Rust to_le_bytes()

  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode('escrow'), client.toBytes(), idBytes],
    TIERSHIELD_PROGRAM_ID
  );
}

export function getExplorerTxUrl(signature: string): string {
  const clusterQuery = SOLANA_NETWORK === 'mainnet-beta' ? '' : `?cluster=${SOLANA_NETWORK}`;
  return `https://explorer.solana.com/tx/${signature}${clusterQuery}`;
}

export function getExplorerAccountUrl(address: string): string {
  const clusterQuery = SOLANA_NETWORK === 'mainnet-beta' ? '' : `?cluster=${SOLANA_NETWORK}`;
  return `https://explorer.solana.com/address/${address}${clusterQuery}`;
}
