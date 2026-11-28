import { Escrow, EscrowCurrency, EscrowStatus, Milestone, MilestoneStatus, User } from '../types/escrow';
import { isSupabaseConfigured, supabase } from './supabaseClient';

interface DbMilestoneRow {
  milestone_index: number;
  title: string;
  description: string | null;
  amount: number | string;
  status: MilestoneStatus;
  deliverable_uri: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  release_tx_signature: string | null;
}

interface DbEscrowRow {
  id: string;
  escrow_id: string;
  title: string;
  currency: EscrowCurrency;
  mint_address: string | null;
  vault_ata: string | null;
  tx_signature: string | null;
  client_id: string | null;
  freelancer_id: string | null;
  client_wallet: string;
  freelancer_wallet: string;
  pda_address: string;
  total_amount: number | string;
  released_amount: number | string;
  status: EscrowStatus;
  created_at: string;
  milestones?: DbMilestoneRow[];
}

function mapDbRowToEscrow(row: DbEscrowRow): Escrow {
  const sortedMilestones: Milestone[] = (row.milestones || [])
    .slice()
    .sort((a, b) => a.milestone_index - b.milestone_index)
    .map(m => ({
      id: m.milestone_index,
      title: m.title,
      description: m.description || undefined,
      amountSol: Number(m.amount),
      status: m.status,
      deliverableUri: m.deliverable_uri || undefined,
      submittedAt: m.submitted_at || undefined,
      approvedAt: m.approved_at || undefined,
      releaseTxSignature: m.release_tx_signature || undefined,
    }));

  return {
    publicKey: row.pda_address,
    escrowId: row.escrow_id,
    title: row.title,
    currency: row.currency === 'EURC' ? 'EURC' : 'USDC',
    mintAddress: row.mint_address || undefined,
    vaultAta: row.vault_ata || undefined,
    txSignature: row.tx_signature || undefined,
    clientId: row.client_id || undefined,
    freelancerId: row.freelancer_id || undefined,
    client: row.client_wallet,
    freelancer: row.freelancer_wallet,
    totalAmountSol: Number(row.total_amount),
    releasedAmountSol: Number(row.released_amount),
    status: row.status,
    createdAt: row.created_at,
    milestones: sortedMilestones,
  };
}

export const escrowRepository = {
  isCloudEnabled(): boolean {
    return isSupabaseConfigured && Boolean(supabase);
  },

  /**
   * Fetches all escrows (+ milestones) accessible to the authenticated user from Supabase PostgreSQL.
   * Returns null when Supabase is not configured so the app falls back seamlessly.
   */
  async fetchEscrowsForUser(user: User, connectedWallet: string | null): Promise<Escrow[] | null> {
    if (!isSupabaseConfigured || !supabase) return null;

    const orFilters: string[] = [];
    if (user.role === 'Client') {
      orFilters.push(`client_id.eq.${user.id}`);
      if (user.walletAddress) orFilters.push(`client_wallet.eq.${user.walletAddress}`);
      if (connectedWallet) orFilters.push(`client_wallet.eq.${connectedWallet}`);
    } else {
      orFilters.push(`freelancer_id.eq.${user.id}`);
      if (user.walletAddress) orFilters.push(`freelancer_wallet.eq.${user.walletAddress}`);
      if (connectedWallet) orFilters.push(`freelancer_wallet.eq.${connectedWallet}`);
    }

    const { data, error } = await supabase
      .from('escrows')
      .select('*, milestones(*)')
      .or(orFilters.join(','))
      .order('created_at', { ascending: false });

    if (error || !data) {
      return null;
    }

    return (data as DbEscrowRow[]).map(mapDbRowToEscrow);
  },

  /**
   * Persists a newly created escrow and its milestones into Supabase PostgreSQL.
   */
  async createEscrowRecord(escrow: Escrow): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;

    let freelancerId = escrow.freelancerId || null;
    if (!freelancerId && escrow.freelancer) {
      const { data: matched } = await supabase
        .from('users')
        .select('id')
        .eq('wallet_address', escrow.freelancer)
        .maybeSingle();
      if (matched?.id) {
        freelancerId = matched.id;
      }
    }

    const { data: inserted, error: escrowErr } = await supabase
      .from('escrows')
      .insert({
        escrow_id: escrow.escrowId,
        title: escrow.title,
        currency: escrow.currency,
        mint_address: escrow.mintAddress || null,
        vault_ata: escrow.vaultAta || null,
        tx_signature: escrow.txSignature || null,
        client_id: escrow.clientId || null,
        freelancer_id: freelancerId,
        client_wallet: escrow.client,
        freelancer_wallet: escrow.freelancer,
        pda_address: escrow.publicKey,
        total_amount: escrow.totalAmountSol,
        released_amount: escrow.releasedAmountSol,
        status: escrow.status,
      })
      .select('id')
      .single();

    if (escrowErr || !inserted?.id) {
      return false;
    }

    const milestoneRows = escrow.milestones.map((m, idx) => ({
      escrow_id: inserted.id,
      milestone_index: m.id ?? idx,
      title: m.title,
      description: m.description || null,
      amount: m.amountSol,
      status: m.status,
      deliverable_uri: m.deliverableUri || null,
      submitted_at: m.submittedAt || null,
      approved_at: m.approvedAt || null,
      release_tx_signature: m.releaseTxSignature || null,
    }));

    const { error: msErr } = await supabase.from('milestones').insert(milestoneRows);
    return !msErr;
  },

  /**
   * Synchronizes milestone state changes (submit, revision, release) and parent escrow totals to Supabase.
   */
  async updateMilestoneInCloud(
    escrowCodeId: string,
    milestoneIndex: number,
    patch: {
      status: MilestoneStatus;
      deliverableUri?: string;
      submittedAt?: string;
      approvedAt?: string;
      releaseTxSignature?: string;
    },
    parentUpdate?: { releasedAmountSol: number; status: EscrowStatus }
  ): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;

    const { data: parent, error: findErr } = await supabase
      .from('escrows')
      .select('id')
      .eq('escrow_id', escrowCodeId)
      .maybeSingle();

    if (findErr || !parent?.id) return false;

    const milestonePayload: Record<string, unknown> = { status: patch.status };
    if (patch.deliverableUri !== undefined) milestonePayload.deliverable_uri = patch.deliverableUri;
    if (patch.submittedAt !== undefined) milestonePayload.submitted_at = patch.submittedAt;
    if (patch.approvedAt !== undefined) milestonePayload.approved_at = patch.approvedAt;
    if (patch.releaseTxSignature !== undefined) {
      milestonePayload.release_tx_signature = patch.releaseTxSignature;
    }

    const { error: msErr } = await supabase
      .from('milestones')
      .update(milestonePayload)
      .eq('escrow_id', parent.id)
      .eq('milestone_index', milestoneIndex);

    if (msErr) return false;

    if (parentUpdate) {
      await supabase
        .from('escrows')
        .update({
          released_amount: parentUpdate.releasedAmountSol,
          status: parentUpdate.status,
        })
        .eq('id', parent.id);
    }

    return true;
  },

  /**
   * Marks an escrow as Cancelled in Supabase PostgreSQL after on-chain refund.
   */
  async cancelEscrowInCloud(escrowCodeId: string): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;

    const { error } = await supabase
      .from('escrows')
      .update({ status: 'Cancelled' })
      .eq('escrow_id', escrowCodeId);

    return !error;
  },
};
