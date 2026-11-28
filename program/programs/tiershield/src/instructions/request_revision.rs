use anchor_lang::prelude::*;
use crate::errors::EscrowError;
use crate::state::{Escrow, EscrowStatus, MilestoneStatus};

#[derive(Accounts)]
pub struct RequestRevision<'info> {
    pub client: Signer<'info>,

    #[account(
        mut,
        seeds = [Escrow::SEED_PREFIX, escrow.client.as_ref(), &escrow.escrow_id.to_le_bytes()],
        bump = escrow.bump,
        has_one = client @ EscrowError::Unauthorized
    )]
    pub escrow: Account<'info, Escrow>,
}

/// Validates client authority and Submitted -> Pending transition for milestone revision.
pub fn validate_revision_transition(
    escrow: &Escrow,
    signer: &Pubkey,
    milestone_index: u8,
) -> Result<()> {
    require_keys_eq!(*signer, escrow.client, EscrowError::Unauthorized);

    require!(
        escrow.status == EscrowStatus::Active,
        EscrowError::EscrowNotActive
    );

    let idx = milestone_index as usize;
    require!(
        idx < escrow.milestones.len(),
        EscrowError::InvalidMilestoneIndex
    );

    require!(
        escrow.milestones[idx].status == MilestoneStatus::Submitted,
        EscrowError::InvalidMilestoneStatus
    );

    Ok(())
}

pub fn handle_request_revision(
    ctx: Context<RequestRevision>,
    milestone_index: u8,
) -> Result<()> {
    let escrow = &mut ctx.accounts.escrow;
    validate_revision_transition(escrow, &ctx.accounts.client.key(), milestone_index)?;

    let idx = milestone_index as usize;
    escrow.milestones[idx].status = MilestoneStatus::Pending;

    Ok(())
}
