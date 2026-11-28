use anchor_lang::prelude::*;
use crate::errors::EscrowError;
use crate::state::{Escrow, EscrowStatus, MilestoneStatus};

#[derive(Accounts)]
pub struct SubmitMilestone<'info> {
    pub freelancer: Signer<'info>,

    #[account(
        mut,
        seeds = [Escrow::SEED_PREFIX, escrow.client.as_ref(), &escrow.escrow_id.to_le_bytes()],
        bump = escrow.bump,
        has_one = freelancer @ EscrowError::Unauthorized
    )]
    pub escrow: Account<'info, Escrow>,
}

/// Validates freelancer authority, Pending -> Submitted transition, and deliverable URI byte length.
pub fn validate_submit_transition(
    escrow: &Escrow,
    signer: &Pubkey,
    milestone_index: u8,
    deliverable_uri: &str,
) -> Result<()> {
    require_keys_eq!(*signer, escrow.freelancer, EscrowError::Unauthorized);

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
        escrow.milestones[idx].status == MilestoneStatus::Pending,
        EscrowError::InvalidMilestoneStatus
    );

    require!(
        deliverable_uri.len() <= Escrow::MAX_DELIVERABLE_LEN,
        EscrowError::InvalidDeliverableUri
    );

    Ok(())
}

pub fn handle_submit_milestone(
    ctx: Context<SubmitMilestone>,
    milestone_index: u8,
    deliverable_uri: String,
) -> Result<()> {
    let escrow = &mut ctx.accounts.escrow;
    validate_submit_transition(
        escrow,
        &ctx.accounts.freelancer.key(),
        milestone_index,
        &deliverable_uri,
    )?;

    let idx = milestone_index as usize;
    escrow.milestones[idx].status = MilestoneStatus::Submitted;
    escrow.milestones[idx].deliverable_uri = deliverable_uri.trim().to_string();

    Ok(())
}
