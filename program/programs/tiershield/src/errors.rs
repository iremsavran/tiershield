use anchor_lang::prelude::*;

#[error_code]
pub enum EscrowError {
    #[msg("Unauthorized: Only the designated counterparty can perform this action.")]
    Unauthorized,

    #[msg("Amount mismatch: Sum of milestone amounts must equal total escrow amount.")]
    AmountMismatch,

    #[msg("Invalid milestone status: Milestone is not in the required state.")]
    InvalidMilestoneStatus,

    #[msg("Milestone already approved: Funds for this milestone were already released.")]
    MilestoneAlreadyApproved,

    #[msg("Invalid milestone index: Requested index is out of bounds.")]
    InvalidMilestoneIndex,

    #[msg("Math overflow: Arithmetic overflow or underflow occurred.")]
    MathOverflow,

    #[msg("Escrow not active: Contract is already completed or cancelled.")]
    EscrowNotActive,

    #[msg("Invalid milestone count: Escrows must contain between 1 and 5 milestones.")]
    InvalidMilestoneCount,

    #[msg("Invalid milestone title: Title cannot be empty or exceed 50 bytes.")]
    InvalidMilestoneTitle,

    #[msg("Invalid amount: Milestone and total amounts must be strictly greater than zero.")]
    InvalidMilestoneAmount,

    #[msg("Insufficient vault balance: SPL token vault cannot cover the payout amount.")]
    InsufficientVaultBalance,

    #[msg("Invalid deliverable URI: Deliverable note or link cannot exceed 128 bytes.")]
    InvalidDeliverableUri,

    #[msg("Cannot cancel escrow: One or more milestones have already been released.")]
    CannotCancelAfterRelease,

    #[msg("Invalid mint: Token account mint does not match the escrow stablecoin mint.")]
    InvalidMint,
}
