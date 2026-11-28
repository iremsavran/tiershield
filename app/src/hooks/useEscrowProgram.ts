import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { Escrow, User, CreateEscrowInput, UserRole, Milestone, EscrowCurrency } from '../types/escrow';
import { authService } from '../services/authService';
import { useLanguage } from '../i18n/LanguageContext';
import { getExplorerTxUrl, getMintPubkey } from '../config/solana';
import {
  executeCancelEscrowOnChain,
  executeInitializeEscrowOnChain,
  executeReleaseMilestoneOnChain,
  executeRequestRevisionOnChain,
  executeSubmitMilestoneOnChain,
  fetchOnChainEscrowsForWallet,
  fetchSplTokenBalance,
  isProgramLiveOnCluster,
} from '../services/solanaEscrowClient';
import { escrowRepository } from '../services/escrowRepository';

const STORAGE_ONCHAIN_CACHE_KEY = 'tiershield_onchain_cache_v5';
const LEGACY_MOCK_KEYS = ['tiershield_pg_escrows_v2', 'tiershield_pg_escrows_v3', 'tiershield_pg_escrows_v4'];

export type TxLifecycleStatus = 'idle' | 'pending' | 'success' | 'error';

export interface TxLifecycleState {
  status: TxLifecycleStatus;
  action?: 'create' | 'submit' | 'revision' | 'release' | 'cancel';
  signature?: string;
  explorerUrl?: string;
  message?: string;
  updatedAt?: string;
}

function recalculateEscrowTotals(escrow: Escrow, milestones: Milestone[]): Escrow {
  const totalAmountSol = Number(
    milestones.reduce((sum, m) => sum + (Number.isFinite(m.amountSol) ? m.amountSol : 0), 0).toFixed(6)
  );
  const releasedAmountSol = Number(
    milestones
      .filter(m => m.status === 'Approved')
      .reduce((sum, m) => sum + (Number.isFinite(m.amountSol) ? m.amountSol : 0), 0)
      .toFixed(6)
  );
  const allApproved = milestones.length > 0 && milestones.every(m => m.status === 'Approved');
  const nextStatus =
    escrow.status === 'Cancelled' ? 'Cancelled' : allApproved ? 'Completed' : 'Active';

  return {
    ...escrow,
    currency: escrow.currency === 'EURC' ? 'EURC' : 'USDC',
    milestones,
    totalAmountSol,
    releasedAmountSol,
    status: nextStatus,
  };
}

function isEscrowAccessibleToUser(
  escrow: Escrow,
  user: User | null,
  connectedWallet: string | null
): boolean {
  if (!user) return false;

  if (user.role === 'Client') {
    if (escrow.clientId && escrow.clientId === user.id) return true;
    if (user.walletAddress && escrow.client === user.walletAddress) return true;
    if (connectedWallet && escrow.client === connectedWallet) return true;
    return false;
  }

  if (escrow.freelancerId && escrow.freelancerId === user.id) return true;
  if (user.walletAddress && escrow.freelancer === user.walletAddress) return true;
  if (connectedWallet && escrow.freelancer === connectedWallet) return true;
  return false;
}

function purgeLegacyMockEscrows() {
  if (typeof localStorage === 'undefined') return;
  for (const key of LEGACY_MOCK_KEYS) {
    if (localStorage.getItem(key)) {
      localStorage.removeItem(key);
    }
  }
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'error';
  title: string;
  message: string;
}

export function useEscrowProgram() {
  const { t } = useLanguage();
  const { connection } = useConnection();
  const { publicKey, connected, signTransaction, signAllTransactions, disconnect } = useWallet();

  const [currentUser, setCurrentUser] = useState<User | null>(() => authService.getCurrentUser());

  // Start strictly with verified on-chain / cloud escrows (never un-deployed mock #2001/#2002 records)
  const [allEscrows, setAllEscrows] = useState<Escrow[]>(() => {
    purgeLegacyMockEscrows();
    const saved = localStorage.getItem(STORAGE_ONCHAIN_CACHE_KEY);
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved) as Escrow[];
      return parsed.map(e => recalculateEscrowTotals(e, e.milestones));
    } catch {
      return [];
    }
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [isSyncingEscrows, setIsSyncingEscrows] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [txState, setTxState] = useState<TxLifecycleState>({ status: 'idle' });
  const [isProgramLive, setIsProgramLive] = useState<boolean>(false);

  const [walletBalanceSol, setWalletBalanceSol] = useState<number | null>(null);
  const [splBalances, setSplBalances] = useState<Record<EscrowCurrency, number | null>>({
    USDC: null,
    EURC: null,
  });
  const [isBalanceLoading, setIsBalanceLoading] = useState(false);

  const connectedWallet = useMemo(
    () => (currentUser && connected && publicKey ? publicKey.toBase58() : null),
    [currentUser, connected, publicKey]
  );

  // Verify deployed executable Anchor program on active Solana RPC cluster
  useEffect(() => {
    let active = true;
    void isProgramLiveOnCluster(connection).then(live => {
      if (active) setIsProgramLive(live);
    });
    return () => {
      active = false;
    };
  }, [connection]);

  // Enforce auth-first rule: disconnect any active wallet session if user is not signed in
  useEffect(() => {
    if (!currentUser && connected) {
      void disconnect().catch(() => {});
    }
  }, [currentUser, connected, disconnect]);

  // Fetch connected Phantom SOL (gas) + SPL USDC/EURC balances from Solana RPC
  const refreshWalletBalance = useCallback(async () => {
    if (!currentUser || !connected || !publicKey) {
      setWalletBalanceSol(null);
      setSplBalances({ USDC: null, EURC: null });
      setIsBalanceLoading(false);
      return;
    }
    setIsBalanceLoading(true);
    try {
      const [lamports, usdcBal, eurcBal] = await Promise.all([
        connection.getBalance(publicKey, 'confirmed'),
        fetchSplTokenBalance(connection, publicKey, 'USDC'),
        fetchSplTokenBalance(connection, publicKey, 'EURC'),
      ]);
      setWalletBalanceSol(Number((lamports / LAMPORTS_PER_SOL).toFixed(4)));
      setSplBalances({
        USDC: Number(usdcBal.toFixed(2)),
        EURC: Number(eurcBal.toFixed(2)),
      });
    } catch {
      setWalletBalanceSol(null);
      setSplBalances({ USDC: null, EURC: null });
    } finally {
      setIsBalanceLoading(false);
    }
  }, [connection, connected, currentUser, publicKey]);

  useEffect(() => {
    void refreshWalletBalance();
  }, [refreshWalletBalance]);

  // Multi-device synchronization: merge Supabase PostgreSQL + live Solana on-chain PDA accounts
  const refreshEscrows = useCallback(async () => {
    if (!currentUser) return;
    const cloudEnabled = escrowRepository.isCloudEnabled();
    const targetWallet = connectedWallet || currentUser.walletAddress || null;
    if (!cloudEnabled && !targetWallet) return;

    setIsSyncingEscrows(true);
    try {
      const liveProgram = isProgramLive || (await isProgramLiveOnCluster(connection));
      if (liveProgram !== isProgramLive) setIsProgramLive(liveProgram);

      const [cloudEscrows, onChainEscrows] = await Promise.all([
        cloudEnabled ? escrowRepository.fetchEscrowsForUser(currentUser, connectedWallet) : Promise.resolve(null),
        liveProgram && targetWallet
          ? fetchOnChainEscrowsForWallet(connection, targetWallet, currentUser.role)
          : Promise.resolve([]),
      ]);

      setAllEscrows(prev => {
        const mergedMap = new Map<string, Escrow>();

        // Preserve known off-chain titles/descriptions by PDA key
        const metadataIndex = new Map<string, Escrow>();
        for (const localItem of prev) {
          metadataIndex.set(localItem.publicKey, localItem);
        }
        if (cloudEscrows) {
          for (const cloudItem of cloudEscrows) {
            metadataIndex.set(cloudItem.publicKey, cloudItem);
            mergedMap.set(cloudItem.publicKey, cloudItem);
          }
        }

        // Authoritative on-chain PDA records always take precedence for live contract state
        for (const chainEsc of onChainEscrows) {
          const meta = metadataIndex.get(chainEsc.publicKey);
          if (meta) {
            const mergedMilestones = chainEsc.milestones.map((cm, idx) => {
              const prevM = meta.milestones[idx];
              return {
                ...cm,
                description: prevM?.description,
                submittedAt: prevM?.submittedAt,
                approvedAt: prevM?.approvedAt,
                releaseTxSignature: prevM?.releaseTxSignature,
                deliverableUri: cm.deliverableUri || prevM?.deliverableUri,
              };
            });
            mergedMap.set(
              chainEsc.publicKey,
              recalculateEscrowTotals(
                {
                  ...meta,
                  publicKey: chainEsc.publicKey,
                  mintAddress: chainEsc.mintAddress || meta.mintAddress,
                  vaultAta: chainEsc.vaultAta || meta.vaultAta,
                  status: chainEsc.status,
                },
                mergedMilestones
              )
            );
          } else {
            mergedMap.set(chainEsc.publicKey, recalculateEscrowTotals(chainEsc, chainEsc.milestones));
          }
        }

        return Array.from(mergedMap.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      });
    } finally {
      setIsSyncingEscrows(false);
    }
  }, [connectedWallet, connection, currentUser, isProgramLive]);

  useEffect(() => {
    void refreshEscrows();
  }, [refreshEscrows]);

  const activeRole: UserRole = currentUser?.role || 'Client';

  const visibleEscrows = useMemo(() => {
    if (!currentUser) return [];
    return allEscrows
      .filter(esc => isEscrowAccessibleToUser(esc, currentUser, connectedWallet))
      .map(esc => {
        const clientInfo = authService.resolveCounterparty(esc.clientId, esc.client);
        const freelancerInfo = authService.resolveCounterparty(esc.freelancerId, esc.freelancer);
        return {
          ...esc,
          clientName: esc.clientName || clientInfo.name || undefined,
          freelancerName: esc.freelancerName || freelancerInfo.name || undefined,
        };
      });
  }, [allEscrows, currentUser, connectedWallet]);

  const accountWalletMismatch = useMemo(() => {
    if (!currentUser || !connectedWallet || !currentUser.walletAddress) return false;
    return currentUser.walletAddress !== connectedWallet;
  }, [currentUser, connectedWallet]);

  // Cache metadata (titles/descriptions/tx hashes) locally for instant reloads
  useEffect(() => {
    localStorage.setItem(STORAGE_ONCHAIN_CACHE_KEY, JSON.stringify(allEscrows));
  }, [allEscrows]);

  const showToast = useCallback((type: 'info' | 'success' | 'error', title: string, message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 5000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const resetTxState = useCallback(() => {
    setTxState({ status: 'idle' });
  }, []);

  const prevWalletRef = useRef<string | null>(null);
  useEffect(() => {
    if (connectedWallet && connectedWallet !== prevWalletRef.current) {
      showToast(
        'success',
        t.toasts.phantomConnectedTitle,
        `${connectedWallet.slice(0, 4)}...${connectedWallet.slice(-4)}`
      );

      if (currentUser && !currentUser.walletAddress) {
        const updated = authService.updateWalletAddress(currentUser.id, connectedWallet);
        if (updated) {
          setCurrentUser(updated);
        }
      }
    }
    prevWalletRef.current = connectedWallet;
  }, [connectedWallet, currentUser, showToast, t.toasts.phantomConnectedTitle]);

  const syncConnectedWalletToAccount = useCallback(() => {
    if (!currentUser || !connectedWallet) return;
    const updated = authService.updateWalletAddress(currentUser.id, connectedWallet);
    if (updated) {
      setCurrentUser(updated);
      const shortAddr = `${connectedWallet.slice(0, 4)}...${connectedWallet.slice(-4)}`;
      showToast('success', t.wallet.walletLinkedTitle, t.wallet.walletLinkedMsg(shortAddr));
    }
  }, [currentUser, connectedWallet, showToast, t.wallet]);

  const notifyAddressCopied = useCallback(
    (address: string) => {
      const shortAddr = `${address.slice(0, 4)}...${address.slice(-4)}`;
      showToast('info', t.wallet.addressCopiedTitle, t.wallet.addressCopiedMsg(shortAddr));
    },
    [showToast, t.wallet]
  );

  const notifyWalletDisconnected = useCallback(() => {
    setWalletBalanceSol(null);
    setSplBalances({ USDC: null, EURC: null });
    showToast('info', t.toasts.walletDisconnectedTitle, t.toasts.walletDisconnectedMsg);
  }, [showToast, t.toasts]);

  const handleLogout = useCallback(() => {
    authService.logout();
    setCurrentUser(null);
    setWalletBalanceSol(null);
    setSplBalances({ USDC: null, EURC: null });
    setTxState({ status: 'idle' });
    if (connected) {
      void disconnect().catch(() => {});
    }
    showToast('info', t.toasts.signedOutTitle, t.toasts.signedOutMsg);
  }, [connected, disconnect, showToast, t.toasts]);

  const handleSetUser = useCallback(
    (user: User) => {
      setTxState({ status: 'idle' });
      if (!user.walletAddress && connectedWallet) {
        const linked = authService.updateWalletAddress(user.id, connectedWallet);
        setCurrentUser(linked || user);
      } else {
        setCurrentUser(user);
      }
      const roleLabel = user.role === 'Client' ? t.common.client : t.common.freelancer;
      showToast('success', t.toasts.authSuccessTitle, t.toasts.authSuccessMsg(user.name, roleLabel));
    },
    [connectedWallet, showToast, t.common, t.toasts]
  );

  // Strict real-wallet & live-program guard (NO fake signatures allowed!)
  const ensureOnChainReady = useCallback(
    async (action: TxLifecycleState['action']) => {
      if (!connected || !publicKey || !signTransaction) {
        const msg =
          t.editorial?.walletRequiredToSign ||
          'Connect your Phantom wallet first to sign this on-chain Solana Devnet transaction.';
        showToast('error', t.safeguards?.txError || 'Wallet Required', msg);
        setTxState({ status: 'error', action, message: msg });
        return null;
      }

      const live = isProgramLive || (await isProgramLiveOnCluster(connection));
      if (!live) {
        const msg =
          t.editorial?.programNotReachable ||
          'Could not reach the TierShield Solana program on RPC. Check your network and try again.';
        showToast('error', t.safeguards?.txError || 'RPC Error', msg);
        setTxState({ status: 'error', action, message: msg });
        return null;
      }
      if (!isProgramLive) setIsProgramLive(true);

      return { publicKey, signTransaction, signAllTransactions };
    },
    [connected, connection, isProgramLive, publicKey, showToast, signAllTransactions, signTransaction, t.editorial, t.safeguards]
  );

  // ==========================================
  // CREATE ESCROW (Strict On-Chain Anchor SPL Transaction)
  // ==========================================
  const createEscrow = useCallback(
    async (input: CreateEscrowInput): Promise<Escrow> => {
      if (currentUser?.role !== 'Client') {
        showToast('error', t.toasts.unauthorizedTitle, t.toasts.unauthorizedCreateMsg);
        setTxState({ status: 'error', action: 'create', message: t.toasts.unauthorizedCreateMsg });
        throw new Error('Unauthorized');
      }

      if (input.milestones.length < 1 || input.milestones.length > 5) {
        const msg = t.createEscrow.errMilestonesRange;
        showToast('error', t.safeguards?.txError || 'Error', msg);
        setTxState({ status: 'error', action: 'create', message: msg });
        throw new Error(msg);
      }

      const hasInvalidAmount = input.milestones.some(
        m => !Number.isFinite(m.amountSol) || m.amountSol <= 0 || m.amountSol > 1_000_000_000
      );
      if (hasInvalidAmount) {
        const msg = t.safeguards?.errInvalidAmounts || 'Invalid milestone amounts.';
        showToast('error', t.safeguards?.txError || 'Error', msg);
        setTxState({ status: 'error', action: 'create', message: msg });
        throw new Error(msg);
      }

      const walletAdapter = await ensureOnChainReady('create');
      if (!walletAdapter) {
        throw new Error(t.editorial?.walletRequiredToSign || 'Phantom wallet connection required.');
      }

      setIsProcessing(true);
      setTxState({ status: 'pending', action: 'create', message: t.toasts.signingTxMsg });
      showToast('info', t.toasts.signingTxTitle, t.toasts.signingTxMsg);

      try {
        // Unique u64 escrow_id based on timestamp so same client never collides across devices
        const newEscrowId = String(Date.now());
        const chosenCurrency: EscrowCurrency = input.currency === 'EURC' ? 'EURC' : 'USDC';
        const mint = getMintPubkey(chosenCurrency);

        const onChain = await executeInitializeEscrowOnChain(
          connection,
          walletAdapter,
          newEscrowId,
          input
        );

        const milestones: Milestone[] = input.milestones.map((m, idx) => ({
          id: idx,
          title: m.title,
          description: m.description,
          amountSol: Number(m.amountSol.toFixed(6)),
          status: 'Pending',
        }));

        const matchedFreelancer = authService.findUserByWallet(input.freelancer);
        const newEscrow = recalculateEscrowTotals(
          {
            publicKey: onChain.escrowPda,
            escrowId: newEscrowId,
            title: input.title,
            currency: chosenCurrency,
            mintAddress: mint.toBase58(),
            vaultAta: onChain.vaultAta,
            txSignature: onChain.signature,
            clientId: currentUser.id,
            freelancerId: matchedFreelancer?.id,
            client: walletAdapter.publicKey.toBase58(),
            freelancer: input.freelancer,
            totalAmountSol: 0,
            releasedAmountSol: 0,
            status: 'Active',
            createdAt: new Date().toISOString(),
            milestones,
          },
          milestones
        );

        const formattedTotal = newEscrow.totalAmountSol.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
        const createdMsg =
          t.editorial?.escrowCreatedCurrencyMsg(formattedTotal, chosenCurrency) ||
          `${formattedTotal} ${chosenCurrency} locked in vault.`;

        setAllEscrows(prev => [newEscrow, ...prev]);
        void escrowRepository.createEscrowRecord(newEscrow);
        setTxState({
          status: 'success',
          action: 'create',
          signature: onChain.signature,
          explorerUrl: getExplorerTxUrl(onChain.signature),
          message: createdMsg,
          updatedAt: new Date().toISOString(),
        });
        showToast('success', t.toasts.escrowCreatedTitle, createdMsg);
        void refreshWalletBalance();
        return newEscrow;
      } catch (err: any) {
        const msg = err?.message || t.safeguards?.txError || 'Transaction failed';
        setTxState({ status: 'error', action: 'create', message: msg });
        showToast('error', t.safeguards?.txError || 'Error', msg);
        throw err;
      } finally {
        setIsProcessing(false);
      }
    },
    [
      connection,
      currentUser,
      ensureOnChainReady,
      refreshWalletBalance,
      showToast,
      t.createEscrow.errMilestonesRange,
      t.editorial,
      t.safeguards,
      t.toasts,
    ]
  );

  // ==========================================
  // SUBMIT MILESTONE (Strict On-Chain Freelancer Tx + Deliverable URI)
  // ==========================================
  const submitMilestone = useCallback(
    async (escrowId: string, milestoneId: number, deliverableUri = ''): Promise<void> => {
      if (!currentUser || currentUser.role !== 'Freelancer') {
        showToast('error', t.toasts.unauthorizedTitle, t.toasts.unauthorizedSubmitMsg);
        setTxState({ status: 'error', action: 'submit', message: t.toasts.unauthorizedSubmitMsg });
        return;
      }

      const targetEscrow = allEscrows.find(e => e.escrowId === escrowId);
      if (!targetEscrow || !isEscrowAccessibleToUser(targetEscrow, currentUser, connectedWallet)) {
        showToast('error', t.toasts.unauthorizedTitle, t.toasts.unauthorizedSubmitMsg);
        setTxState({ status: 'error', action: 'submit', message: t.toasts.unauthorizedSubmitMsg });
        return;
      }

      const targetMilestone = targetEscrow.milestones.find(m => m.id === milestoneId);
      if (targetEscrow.status !== 'Active' || !targetMilestone || targetMilestone.status !== 'Pending') {
        const msg = 'Invalid milestone state transition (only Pending milestones on Active escrows can be submitted).';
        showToast('error', t.safeguards?.txError || 'Error', msg);
        setTxState({ status: 'error', action: 'submit', message: msg });
        return;
      }

      const walletAdapter = await ensureOnChainReady('submit');
      if (!walletAdapter) return;

      if (walletAdapter.publicKey.toBase58() !== targetEscrow.freelancer) {
        const msg =
          t.safeguards?.walletMismatchBlockedToast(t.common.freelancer) ||
          'Connected wallet does not match freelancer address.';
        showToast('error', t.toasts.unauthorizedTitle, msg);
        setTxState({ status: 'error', action: 'submit', message: msg });
        return;
      }

      const cleanDeliverable = deliverableUri.trim().slice(0, 128);
      setIsProcessing(true);
      setTxState({ status: 'pending', action: 'submit', message: t.toasts.submittingMsg });
      showToast('info', t.toasts.submittingTitle, t.toasts.submittingMsg);

      try {
        const onChain = await executeSubmitMilestoneOnChain(
          connection,
          walletAdapter,
          targetEscrow.client,
          escrowId,
          milestoneId,
          cleanDeliverable
        );

        const submittedAtIso = new Date().toISOString();
        setAllEscrows(prev =>
          prev.map(esc => {
            if (esc.escrowId !== escrowId) return esc;
            const updatedMilestones = esc.milestones.map(m =>
              m.id !== milestoneId
                ? m
                : {
                    ...m,
                    status: 'Submitted' as const,
                    deliverableUri: cleanDeliverable || m.deliverableUri,
                    submittedAt: submittedAtIso,
                  }
            );
            return recalculateEscrowTotals(esc, updatedMilestones);
          })
        );
        void escrowRepository.updateMilestoneInCloud(escrowId, milestoneId, {
          status: 'Submitted',
          deliverableUri: cleanDeliverable || targetMilestone.deliverableUri,
          submittedAt: submittedAtIso,
        });

        setTxState({
          status: 'success',
          action: 'submit',
          signature: onChain.signature,
          explorerUrl: getExplorerTxUrl(onChain.signature),
          message: t.toasts.milestoneSubmittedMsg,
          updatedAt: submittedAtIso,
        });
        showToast('success', t.toasts.milestoneSubmittedTitle, t.toasts.milestoneSubmittedMsg);
      } catch (err: any) {
        const msg = err?.message || t.safeguards?.txError || 'Transaction failed';
        setTxState({ status: 'error', action: 'submit', message: msg });
        showToast('error', t.safeguards?.txError || 'Error', msg);
      } finally {
        setIsProcessing(false);
      }
    },
    [
      allEscrows,
      connectedWallet,
      connection,
      currentUser,
      ensureOnChainReady,
      showToast,
      t.common.freelancer,
      t.safeguards,
      t.toasts,
    ]
  );

  // ==========================================
  // REQUEST REVISION (Strict On-Chain Client Tx: Submitted -> Pending)
  // ==========================================
  const requestRevision = useCallback(
    async (escrowId: string, milestoneId: number): Promise<void> => {
      if (!currentUser || currentUser.role !== 'Client') {
        showToast('error', t.toasts.unauthorizedTitle, t.toasts.unauthorizedReleaseMsg);
        return;
      }

      const targetEscrow = allEscrows.find(e => e.escrowId === escrowId);
      const targetMilestone = targetEscrow?.milestones.find(m => m.id === milestoneId);
      if (
        !targetEscrow ||
        !isEscrowAccessibleToUser(targetEscrow, currentUser, connectedWallet) ||
        targetEscrow.status !== 'Active' ||
        !targetMilestone ||
        targetMilestone.status !== 'Submitted'
      ) {
        const msg = 'Only Submitted milestones on Active escrows can be sent back for revision.';
        showToast('error', t.safeguards?.txError || 'Error', msg);
        setTxState({ status: 'error', action: 'revision', message: msg });
        return;
      }

      const walletAdapter = await ensureOnChainReady('revision');
      if (!walletAdapter) return;

      if (walletAdapter.publicKey.toBase58() !== targetEscrow.client) {
        const msg =
          t.safeguards?.walletMismatchBlockedToast(t.common.client) ||
          'Connected wallet does not match client address.';
        showToast('error', t.toasts.unauthorizedTitle, msg);
        return;
      }

      setIsProcessing(true);
      setTxState({ status: 'pending', action: 'revision', message: t.editorial?.requestRevisionBtn || 'Requesting revision...' });

      try {
        const onChain = await executeRequestRevisionOnChain(
          connection,
          walletAdapter,
          escrowId,
          milestoneId
        );

        setAllEscrows(prev =>
          prev.map(esc => {
            if (esc.escrowId !== escrowId) return esc;
            const updatedMilestones = esc.milestones.map(m =>
              m.id !== milestoneId ? m : { ...m, status: 'Pending' as const }
            );
            return recalculateEscrowTotals(esc, updatedMilestones);
          })
        );
        void escrowRepository.updateMilestoneInCloud(escrowId, milestoneId, { status: 'Pending' });

        const revMsg = t.editorial?.revisionRequestedMsg || 'Milestone moved back to Pending.';
        setTxState({
          status: 'success',
          action: 'revision',
          signature: onChain.signature,
          explorerUrl: getExplorerTxUrl(onChain.signature),
          message: revMsg,
          updatedAt: new Date().toISOString(),
        });
        showToast('info', t.editorial?.revisionRequestedTitle || 'Revision Requested', revMsg);
      } catch (err: any) {
        const msg = err?.message || t.safeguards?.txError || 'Transaction failed';
        setTxState({ status: 'error', action: 'revision', message: msg });
        showToast('error', t.safeguards?.txError || 'Error', msg);
      } finally {
        setIsProcessing(false);
      }
    },
    [
      allEscrows,
      connectedWallet,
      connection,
      currentUser,
      ensureOnChainReady,
      showToast,
      t.common.client,
      t.editorial,
      t.safeguards,
      t.toasts,
    ]
  );

  // ==========================================
  // RELEASE MILESTONE (Strict On-Chain Client SPL Release)
  // ==========================================
  const releaseMilestone = useCallback(
    async (escrowId: string, milestoneId: number): Promise<void> => {
      if (!currentUser || currentUser.role !== 'Client') {
        showToast('error', t.toasts.unauthorizedTitle, t.toasts.unauthorizedReleaseMsg);
        setTxState({ status: 'error', action: 'release', message: t.toasts.unauthorizedReleaseMsg });
        return;
      }

      const targetEscrow = allEscrows.find(e => e.escrowId === escrowId);
      if (!targetEscrow || !isEscrowAccessibleToUser(targetEscrow, currentUser, connectedWallet)) {
        showToast('error', t.toasts.unauthorizedTitle, t.toasts.unauthorizedReleaseMsg);
        setTxState({ status: 'error', action: 'release', message: t.toasts.unauthorizedReleaseMsg });
        return;
      }

      const targetMilestone = targetEscrow.milestones.find(m => m.id === milestoneId);
      if (targetEscrow.status !== 'Active' || !targetMilestone) {
        const msg = 'Escrow is not active or milestone index is invalid.';
        showToast('error', t.safeguards?.txError || 'Error', msg);
        setTxState({ status: 'error', action: 'release', message: msg });
        return;
      }
      if (targetMilestone.status === 'Approved') {
        const msg = 'MilestoneAlreadyApproved: This milestone has already been released.';
        showToast('error', t.safeguards?.txError || 'Error', msg);
        setTxState({ status: 'error', action: 'release', message: msg });
        return;
      }
      if (targetMilestone.status !== 'Submitted') {
        const msg = 'InvalidMilestoneStatus: Pending milestones must be submitted by the Freelancer before release.';
        showToast('error', t.safeguards?.txError || 'Error', msg);
        setTxState({ status: 'error', action: 'release', message: msg });
        return;
      }

      const walletAdapter = await ensureOnChainReady('release');
      if (!walletAdapter) return;

      if (walletAdapter.publicKey.toBase58() !== targetEscrow.client) {
        const msg =
          t.safeguards?.walletMismatchBlockedToast(t.common.client) ||
          'Connected wallet does not match client address.';
        showToast('error', t.toasts.unauthorizedTitle, msg);
        setTxState({ status: 'error', action: 'release', message: msg });
        return;
      }

      const releaseMsg =
        t.editorial?.releasingCurrencyMsg(targetEscrow.currency || 'USDC') || t.toasts.releasingMsg;
      setIsProcessing(true);
      setTxState({ status: 'pending', action: 'release', message: releaseMsg });
      showToast('info', t.toasts.releasingTitle, releaseMsg);

      try {
        const onChain = await executeReleaseMilestoneOnChain(
          connection,
          walletAdapter,
          targetEscrow.freelancer,
          escrowId,
          targetEscrow.currency || 'USDC',
          milestoneId
        );

        const approvedAtIso = new Date().toISOString();
        const nextUpdatedMilestones = targetEscrow.milestones.map(m =>
          m.id !== milestoneId
            ? m
            : {
                ...m,
                status: 'Approved' as const,
                approvedAt: approvedAtIso,
                releaseTxSignature: onChain.signature,
              }
        );
        const recalculatedParent = recalculateEscrowTotals(targetEscrow, nextUpdatedMilestones);

        setAllEscrows(prev =>
          prev.map(esc => (esc.escrowId !== escrowId ? esc : recalculatedParent))
        );
        void escrowRepository.updateMilestoneInCloud(
          escrowId,
          milestoneId,
          {
            status: 'Approved',
            approvedAt: approvedAtIso,
            releaseTxSignature: onChain.signature,
          },
          {
            releasedAmountSol: recalculatedParent.releasedAmountSol,
            status: recalculatedParent.status,
          }
        );

        setTxState({
          status: 'success',
          action: 'release',
          signature: onChain.signature,
          explorerUrl: getExplorerTxUrl(onChain.signature),
          message: t.toasts.paymentReleasedMsg,
          updatedAt: approvedAtIso,
        });
        showToast('success', t.toasts.paymentReleasedTitle, t.toasts.paymentReleasedMsg);
        void refreshWalletBalance();
      } catch (err: any) {
        const msg = err?.message || t.safeguards?.txError || 'Transaction failed';
        setTxState({ status: 'error', action: 'release', message: msg });
        showToast('error', t.safeguards?.txError || 'Error', msg);
      } finally {
        setIsProcessing(false);
      }
    },
    [
      allEscrows,
      connectedWallet,
      connection,
      currentUser,
      ensureOnChainReady,
      refreshWalletBalance,
      showToast,
      t.common.client,
      t.editorial,
      t.safeguards,
      t.toasts,
    ]
  );

  // ==========================================
  // CANCEL ESCROW & REFUND VAULT (Strict On-Chain Client SPL Refund)
  // ==========================================
  const cancelEscrow = useCallback(
    async (escrowId: string): Promise<void> => {
      if (!currentUser || currentUser.role !== 'Client') {
        showToast('error', t.toasts.unauthorizedTitle, t.toasts.unauthorizedReleaseMsg);
        return;
      }

      const targetEscrow = allEscrows.find(e => e.escrowId === escrowId);
      if (!targetEscrow || !isEscrowAccessibleToUser(targetEscrow, currentUser, connectedWallet)) {
        showToast('error', t.toasts.unauthorizedTitle, t.toasts.unauthorizedReleaseMsg);
        return;
      }

      const hasApproved = targetEscrow.milestones.some(m => m.status === 'Approved');
      if (targetEscrow.status !== 'Active' || targetEscrow.releasedAmountSol > 0 || hasApproved) {
        const msg = 'CannotCancelAfterRelease: Escrow cannot be cancelled after a milestone has been released.';
        showToast('error', t.safeguards?.txError || 'Error', msg);
        setTxState({ status: 'error', action: 'cancel', message: msg });
        return;
      }

      const walletAdapter = await ensureOnChainReady('cancel');
      if (!walletAdapter) return;

      if (walletAdapter.publicKey.toBase58() !== targetEscrow.client) {
        const msg =
          t.safeguards?.walletMismatchBlockedToast(t.common.client) ||
          'Connected wallet does not match client address.';
        showToast('error', t.toasts.unauthorizedTitle, msg);
        return;
      }

      setIsProcessing(true);
      setTxState({ status: 'pending', action: 'cancel', message: t.editorial?.cancelEscrowBtn || 'Cancelling escrow...' });

      try {
        const onChain = await executeCancelEscrowOnChain(
          connection,
          walletAdapter,
          escrowId,
          targetEscrow.currency || 'USDC'
        );

        setAllEscrows(prev =>
          prev.map(esc => (esc.escrowId !== escrowId ? esc : { ...esc, status: 'Cancelled' as const }))
        );
        void escrowRepository.cancelEscrowInCloud(escrowId);

        const formattedAmt = targetEscrow.totalAmountSol.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
        const curr = targetEscrow.currency || 'USDC';
        const cancelMsg =
          t.editorial?.escrowCancelledMsg(formattedAmt, curr) ||
          `Vault closed and ${formattedAmt} ${curr} refunded.`;

        setTxState({
          status: 'success',
          action: 'cancel',
          signature: onChain.signature,
          explorerUrl: getExplorerTxUrl(onChain.signature),
          message: cancelMsg,
          updatedAt: new Date().toISOString(),
        });
        showToast('success', t.editorial?.escrowCancelledTitle || 'Escrow Cancelled', cancelMsg);
        void refreshWalletBalance();
      } catch (err: any) {
        const msg = err?.message || t.safeguards?.txError || 'Transaction failed';
        setTxState({ status: 'error', action: 'cancel', message: msg });
        showToast('error', t.safeguards?.txError || 'Error', msg);
      } finally {
        setIsProcessing(false);
      }
    },
    [
      allEscrows,
      connectedWallet,
      connection,
      currentUser,
      ensureOnChainReady,
      refreshWalletBalance,
      showToast,
      t.common.client,
      t.editorial,
      t.safeguards,
      t.toasts,
    ]
  );

  const stats = useMemo(() => {
    const lockedByCurrency: Record<EscrowCurrency, number> = { USDC: 0, EURC: 0 };
    const releasedByCurrency: Record<EscrowCurrency, number> = { USDC: 0, EURC: 0 };
    let totalLocked = 0;
    let totalReleased = 0;
    let activeCount = 0;

    for (const esc of visibleEscrows) {
      if (esc.status === 'Cancelled') continue;
      const curr: EscrowCurrency = esc.currency === 'EURC' ? 'EURC' : 'USDC';
      const released = esc.milestones
        .filter(m => m.status === 'Approved')
        .reduce((sum, m) => sum + m.amountSol, 0);
      const total = esc.milestones.reduce((sum, m) => sum + m.amountSol, 0);
      const locked = Math.max(0, total - released);
      releasedByCurrency[curr] += released;
      lockedByCurrency[curr] += locked;
      totalReleased += released;
      totalLocked += locked;
      if (esc.status === 'Active') {
        activeCount += 1;
      }
    }

    return {
      totalLocked: Number(totalLocked.toFixed(2)),
      totalReleased: Number(totalReleased.toFixed(2)),
      lockedByCurrency: {
        USDC: Number(lockedByCurrency.USDC.toFixed(2)),
        EURC: Number(lockedByCurrency.EURC.toFixed(2)),
      },
      releasedByCurrency: {
        USDC: Number(releasedByCurrency.USDC.toFixed(2)),
        EURC: Number(releasedByCurrency.EURC.toFixed(2)),
      },
      activeCount,
    };
  }, [visibleEscrows]);

  return {
    currentUser,
    setCurrentUser: handleSetUser,
    handleLogout,
    activeRole,
    escrows: visibleEscrows,
    stats,
    connectedWallet,
    isWalletConnected: connected,
    isProgramLive,
    isSyncingEscrows,
    refreshEscrows,
    walletBalanceSol,
    splBalances,
    isBalanceLoading,
    refreshWalletBalance,
    accountWalletMismatch,
    syncConnectedWalletToAccount,
    notifyAddressCopied,
    notifyWalletDisconnected,
    isProcessing,
    txState,
    resetTxState,
    toasts,
    removeToast,
    createEscrow,
    submitMilestone,
    requestRevision,
    releaseMilestone,
    cancelEscrow,
  };
}
