import { AnchorProvider, BN, Idl, Program } from '@coral-xyz/anchor';
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import { Connection, PublicKey, SystemProgram, Transaction, VersionedTransaction } from '@solana/web3.js';
import idlJson from '../idl/tiershield.json';
import {
  deriveEscrowPda,
  fromBaseUnits,
  getMintPubkey,
  resolveCurrencyFromMint,
  TIERSHIELD_PROGRAM_ID,
  toBaseUnits,
} from '../config/solana';
import {
  CreateEscrowInput,
  Escrow,
  EscrowCurrency,
  EscrowStatus,
  Milestone,
  MilestoneStatus,
  UserRole,
} from '../types/escrow';

export interface AnchorWalletLike {
  publicKey: PublicKey;
  signTransaction: <T extends Transaction | VersionedTransaction>(tx: T) => Promise<T>;
  signAllTransactions?: <T extends Transaction | VersionedTransaction>(txs: T[]) => Promise<T[]>;
}

export interface OnChainActionResult {
  signature: string;
  escrowPda: string;
  vaultAta?: string;
  mintAddress?: string;
  mode: 'onchain' | 'fallback';
}

export function createTierShieldProgram(connection: Connection, wallet: AnchorWalletLike): Program<Idl> {
  const provider = new AnchorProvider(
    connection,
    {
      publicKey: wallet.publicKey,
      signTransaction: wallet.signTransaction,
      signAllTransactions:
        wallet.signAllTransactions ||
        (async <T extends Transaction | VersionedTransaction>(txs: T[]) => {
          const signed: T[] = [];
          for (const tx of txs) {
            signed.push(await wallet.signTransaction(tx));
          }
          return signed;
        }),
    },
    { commitment: 'confirmed', preflightCommitment: 'confirmed' }
  );

  const dynamicIdl = {
    ...(idlJson as Record<string, unknown>),
    address: TIERSHIELD_PROGRAM_ID.toBase58(),
  } as Idl;

  return new Program(dynamicIdl, provider);
}

/**
 * Checks whether the TierShield Anchor program account is live & executable on the active RPC cluster.
 */
export async function isProgramLiveOnCluster(connection: Connection): Promise<boolean> {
  try {
    const info = await connection.getAccountInfo(TIERSHIELD_PROGRAM_ID, 'confirmed');
    return Boolean(info && info.executable);
  } catch {
    return false;
  }
}

/**
 * Fetches a wallet's SPL stablecoin balance (USDC or EURC) on the connected Solana cluster.
 * Returns 0 cleanly when the user does not yet have an Associated Token Account for that mint.
 */
export async function fetchSplTokenBalance(
  connection: Connection,
  owner: PublicKey,
  currency: EscrowCurrency
): Promise<number> {
  try {
    const mint = getMintPubkey(currency);
    const ata = getAssociatedTokenAddressSync(mint, owner, false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);
    const resp = await connection.getTokenAccountBalance(ata, 'confirmed');
    return Number(resp.value.uiAmount ?? 0);
  } catch {
    return 0;
  }
}

export async function executeInitializeEscrowOnChain(
  connection: Connection,
  wallet: AnchorWalletLike,
  escrowId: string,
  input: CreateEscrowInput
): Promise<OnChainActionResult> {
  const program = createTierShieldProgram(connection, wallet);
  const mint = getMintPubkey(input.currency);
  const freelancerPubkey = new PublicKey(input.freelancer);
  const [escrowPda] = deriveEscrowPda(wallet.publicKey, escrowId);

  const clientTokenAccount = getAssociatedTokenAddressSync(
    mint,
    wallet.publicKey,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  const vaultTokenAccount = getAssociatedTokenAddressSync(
    mint,
    escrowPda,
    true,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  const milestoneInputs = input.milestones.map(m => ({
    title: m.title.trim().slice(0, 50),
    amount: new BN(toBaseUnits(m.amountSol).toString()),
  }));

  const totalBaseUnits = input.milestones.reduce((sum, m) => sum + toBaseUnits(m.amountSol), 0n);

  const signature = await (program.methods as any)
    .initializeEscrow(new BN(escrowId), new BN(totalBaseUnits.toString()), milestoneInputs)
    .accounts({
      client: wallet.publicKey,
      freelancer: freelancerPubkey,
      mint,
      clientTokenAccount,
      escrow: escrowPda,
      vaultTokenAccount,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  return {
    signature,
    escrowPda: escrowPda.toBase58(),
    vaultAta: vaultTokenAccount.toBase58(),
    mintAddress: mint.toBase58(),
    mode: 'onchain',
  };
}

export async function executeSubmitMilestoneOnChain(
  connection: Connection,
  wallet: AnchorWalletLike,
  clientAddress: string,
  escrowId: string,
  milestoneIndex: number,
  deliverableUri: string
): Promise<OnChainActionResult> {
  const program = createTierShieldProgram(connection, wallet);
  const [escrowPda] = deriveEscrowPda(new PublicKey(clientAddress), escrowId);

  const signature = await (program.methods as any)
    .submitMilestone(milestoneIndex, deliverableUri.trim().slice(0, 128))
    .accounts({
      freelancer: wallet.publicKey,
      escrow: escrowPda,
    })
    .rpc();

  return { signature, escrowPda: escrowPda.toBase58(), mode: 'onchain' };
}

export async function executeRequestRevisionOnChain(
  connection: Connection,
  wallet: AnchorWalletLike,
  escrowId: string,
  milestoneIndex: number
): Promise<OnChainActionResult> {
  const program = createTierShieldProgram(connection, wallet);
  const [escrowPda] = deriveEscrowPda(wallet.publicKey, escrowId);

  const signature = await (program.methods as any)
    .requestRevision(milestoneIndex)
    .accounts({
      client: wallet.publicKey,
      escrow: escrowPda,
    })
    .rpc();

  return { signature, escrowPda: escrowPda.toBase58(), mode: 'onchain' };
}

export async function executeReleaseMilestoneOnChain(
  connection: Connection,
  wallet: AnchorWalletLike,
  freelancerAddress: string,
  escrowId: string,
  currency: EscrowCurrency,
  milestoneIndex: number
): Promise<OnChainActionResult> {
  const program = createTierShieldProgram(connection, wallet);
  const mint = getMintPubkey(currency);
  const freelancerPubkey = new PublicKey(freelancerAddress);
  const [escrowPda] = deriveEscrowPda(wallet.publicKey, escrowId);

  const vaultTokenAccount = getAssociatedTokenAddressSync(
    mint,
    escrowPda,
    true,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  const freelancerTokenAccount = getAssociatedTokenAddressSync(
    mint,
    freelancerPubkey,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  const signature = await (program.methods as any)
    .releaseMilestone(milestoneIndex)
    .accounts({
      client: wallet.publicKey,
      freelancer: freelancerPubkey,
      mint,
      escrow: escrowPda,
      vaultTokenAccount,
      freelancerTokenAccount,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  return {
    signature,
    escrowPda: escrowPda.toBase58(),
    vaultAta: vaultTokenAccount.toBase58(),
    mintAddress: mint.toBase58(),
    mode: 'onchain',
  };
}

export async function executeCancelEscrowOnChain(
  connection: Connection,
  wallet: AnchorWalletLike,
  escrowId: string,
  currency: EscrowCurrency
): Promise<OnChainActionResult> {
  const program = createTierShieldProgram(connection, wallet);
  const mint = getMintPubkey(currency);
  const [escrowPda] = deriveEscrowPda(wallet.publicKey, escrowId);

  const vaultTokenAccount = getAssociatedTokenAddressSync(
    mint,
    escrowPda,
    true,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  const clientTokenAccount = getAssociatedTokenAddressSync(
    mint,
    wallet.publicKey,
    false,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  const signature = await (program.methods as any)
    .cancelEscrow()
    .accounts({
      client: wallet.publicKey,
      mint,
      escrow: escrowPda,
      vaultTokenAccount,
      clientTokenAccount,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  return {
    signature,
    escrowPda: escrowPda.toBase58(),
    vaultAta: vaultTokenAccount.toBase58(),
    mintAddress: mint.toBase58(),
    mode: 'onchain',
  };
}

function parseAnchorEscrowStatus(raw: any): EscrowStatus {
  if (raw && typeof raw === 'object') {
    if ('completed' in raw) return 'Completed';
    if ('cancelled' in raw) return 'Cancelled';
  }
  return 'Active';
}

function parseAnchorMilestoneStatus(raw: any): MilestoneStatus {
  if (raw && typeof raw === 'object') {
    if ('approved' in raw) return 'Approved';
    if ('submitted' in raw) return 'Submitted';
  }
  return 'Pending';
}

/**
 * Reads live on-chain TierShield Escrow PDA accounts directly from Solana RPC
 * filtered by Client (offset 16) or Freelancer (offset 48) wallet pubkey.
 */
export async function fetchOnChainEscrowsForWallet(
  connection: Connection,
  walletAddress: string,
  role: UserRole
): Promise<Escrow[]> {
  try {
    const ownerPubkey = new PublicKey(walletAddress);
    const readOnlyWallet: AnchorWalletLike = {
      publicKey: ownerPubkey,
      signTransaction: async tx => tx,
      signAllTransactions: async txs => txs,
    };

    const program = createTierShieldProgram(connection, readOnlyWallet);
    // Byte layout: 8 (discriminator) + 8 (escrow_id) = 16 (client), +32 = 48 (freelancer)
    const offset = role === 'Client' ? 16 : 48;
    const records = await (program.account as any).escrow.all([
      {
        memcmp: {
          offset,
          bytes: ownerPubkey.toBase58(),
        },
      },
    ]);

    return records.map((rec: any) => {
      const acc = rec.account;
      const escrowPda: PublicKey = rec.publicKey;
      const mintPubkey: PublicKey = acc.mint;
      const mintAddress = mintPubkey.toBase58();
      const currency = resolveCurrencyFromMint(mintAddress);
      const vaultAta = getAssociatedTokenAddressSync(
        mintPubkey,
        escrowPda,
        true,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      ).toBase58();

      const milestones: Milestone[] = (acc.milestones || []).map((m: any, idx: number) => ({
        id: idx,
        title: m.title,
        amountSol: Number(fromBaseUnits(BigInt(m.amount.toString())).toFixed(6)),
        status: parseAnchorMilestoneStatus(m.status),
        deliverableUri: m.deliverableUri || m.deliverable_uri || undefined,
      }));

      const escrowId = (acc.escrowId ?? acc.escrow_id).toString();
      const shortId = escrowId.length > 6 ? escrowId.slice(-6) : escrowId;
      const derivedTitle = milestones[0]?.title
        ? `${milestones[0].title}${milestones.length > 1 ? ` (+${milestones.length - 1})` : ''}`
        : `Escrow #${shortId}`;

      return {
        publicKey: escrowPda.toBase58(),
        escrowId,
        title: derivedTitle,
        currency,
        mintAddress,
        vaultAta,
        client: acc.client.toBase58(),
        freelancer: acc.freelancer.toBase58(),
        totalAmountSol: Number(fromBaseUnits(BigInt((acc.totalAmount ?? acc.total_amount).toString())).toFixed(6)),
        releasedAmountSol: Number(
          fromBaseUnits(BigInt((acc.releasedAmount ?? acc.released_amount).toString())).toFixed(6)
        ),
        status: parseAnchorEscrowStatus(acc.status),
        createdAt: new Date().toISOString(),
        milestones,
      } as Escrow;
    });
  } catch {
    return [];
  }
}
