export type UserRole = 'Client' | 'Freelancer';

export type EscrowCurrency = 'USDC' | 'EURC';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  walletAddress?: string;
  createdAt: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  walletAddress?: string;
}

export type MilestoneStatus = 'Pending' | 'Submitted' | 'Approved';

export type EscrowStatus = 'Active' | 'Completed' | 'Cancelled';

export interface Milestone {
  id: number;
  title: string;
  description?: string;
  amountSol: number;
  status: MilestoneStatus;
  deliverableUri?: string;
  submittedAt?: string;
  approvedAt?: string;
  releaseTxSignature?: string;
}

export interface Escrow {
  publicKey: string; // Escrow PDA address
  escrowId: string;
  title: string;
  currency: EscrowCurrency;
  mintAddress?: string;
  vaultAta?: string;
  txSignature?: string;
  clientId?: string;
  freelancerId?: string;
  clientName?: string;
  freelancerName?: string;
  client: string; // Client wallet address
  freelancer: string; // Freelancer wallet address
  totalAmountSol: number;
  releasedAmountSol: number;
  status: EscrowStatus;
  createdAt: string;
  milestones: Milestone[];
}

export interface CreateEscrowInput {
  title: string;
  freelancer: string;
  currency: EscrowCurrency;
  milestones: {
    title: string;
    description?: string;
    amountSol: number;
  }[];
}
