use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum EscrowStatus {
    Active,
    Completed,
    Cancelled,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum MilestoneStatus {
    Pending,
    Submitted,
    Approved,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug, InitSpace)]
pub struct Milestone {
    #[max_len(50)]
    pub title: String,
    /// Amount in SPL token base units (e.g., 6 decimals for USDC / EURC).
    pub amount: u64,
    pub status: MilestoneStatus,
    #[max_len(128)]
    pub deliverable_uri: String,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct MilestoneInput {
    pub title: String,
    pub amount: u64,
}

#[account]
#[derive(InitSpace)]
pub struct Escrow {
    pub escrow_id: u64,
    pub client: Pubkey,
    pub freelancer: Pubkey,
    /// SPL stablecoin mint (e.g., Devnet/Mainnet USDC or EURC).
    pub mint: Pubkey,
    pub total_amount: u64,
    pub released_amount: u64,
    pub milestone_count: u8,
    pub status: EscrowStatus,
    pub bump: u8,
    #[max_len(5)]
    pub milestones: Vec<Milestone>,
}

impl Escrow {
    pub const SEED_PREFIX: &'static [u8] = b"escrow";
    pub const MAX_MILESTONES: usize = 5;
    pub const MAX_TITLE_LEN: usize = 50;
    pub const MAX_DELIVERABLE_LEN: usize = 128;
}
