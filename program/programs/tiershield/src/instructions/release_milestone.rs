use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

use crate::errors::EscrowError;
use crate::state::{Escrow, EscrowStatus, MilestoneStatus};

#[derive(Accounts)]
pub struct ReleaseMilestone<'info> {
    #[account(mut)]
    pub client: Signer<'info>,

    /// CHECK: Target freelancer receiving the released SPL milestone funds.
    #[account(address = escrow.freelancer @ EscrowError::Unauthorized)]
    pub freelancer: AccountInfo<'info>,

    #[account(address = escrow.mint @ EscrowError::InvalidMint)]
    pub mint: Account<'info, Mint>,

    #[account(
        mut,
        seeds = [Escrow::SEED_PREFIX, escrow.client.as_ref(), &escrow.escrow_id.to_le_bytes()],
        bump = escrow.bump,
        has_one = client @ EscrowError::Unauthorized,
        has_one = freelancer @ EscrowError::Unauthorized,
        has_one = mint @ EscrowError::InvalidMint,
    )]
    pub escrow: Account<'info, Escrow>,

    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = escrow,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    /// Automatically creates the freelancer's SPL token ATA if they do not have one yet.
    #[account(
        init_if_needed,
        payer = client,
        associated_token::mint = mint,
        associated_token::authority = freelancer,
    )]
    pub freelancer_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

/// Validates caller authority, escrow/milestone status, and checked arithmetic for SPL release.
pub fn validate_and_compute_release(
    escrow: &Escrow,
    signer: &Pubkey,
    target_freelancer: &Pubkey,
    milestone_index: u8,
    vault_token_balance: u64,
) -> Result<(u64, u64, u64)> {
    require_keys_eq!(*signer, escrow.client, EscrowError::Unauthorized);
    require_keys_eq!(*target_freelancer, escrow.freelancer, EscrowError::Unauthorized);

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
        escrow.milestones[idx].status != MilestoneStatus::Approved,
        EscrowError::MilestoneAlreadyApproved
    );

    require!(
        escrow.milestones[idx].status == MilestoneStatus::Submitted,
        EscrowError::InvalidMilestoneStatus
    );

    let milestone_amount = escrow.milestones[idx].amount;
    require!(milestone_amount > 0, EscrowError::InvalidMilestoneAmount);

    let new_released = escrow
        .released_amount
        .checked_add(milestone_amount)
        .ok_or(EscrowError::MathOverflow)?;

    let remaining_locked = escrow
        .total_amount
        .checked_sub(new_released)
        .ok_or(EscrowError::MathOverflow)?;

    vault_token_balance
        .checked_sub(milestone_amount)
        .ok_or(EscrowError::InsufficientVaultBalance)?;

    Ok((milestone_amount, new_released, remaining_locked))
}

pub fn handle_release_milestone(
    ctx: Context<ReleaseMilestone>,
    milestone_index: u8,
) -> Result<()> {
    let vault_balance = ctx.accounts.vault_token_account.amount;
    let escrow_client = ctx.accounts.escrow.client;
    let escrow_id_bytes = ctx.accounts.escrow.escrow_id.to_le_bytes();
    let escrow_bump = ctx.accounts.escrow.bump;

    let (milestone_amount, new_released, _remaining_locked) = validate_and_compute_release(
        &ctx.accounts.escrow,
        &ctx.accounts.client.key(),
        &ctx.accounts.freelancer.key(),
        milestone_index,
        vault_balance,
    )?;

    // CPI SPL Token transfer signed by the escrow PDA
    let signer_seeds: &[&[&[u8]]] = &[&[
        Escrow::SEED_PREFIX,
        escrow_client.as_ref(),
        &escrow_id_bytes,
        &[escrow_bump],
    ]];

    let cpi_accounts = Transfer {
        from: ctx.accounts.vault_token_account.to_account_info(),
        to: ctx.accounts.freelancer_token_account.to_account_info(),
        authority: ctx.accounts.escrow.to_account_info(),
    };
    let cpi_ctx = CpiContext::new_with_signer(
        ctx.accounts.token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );
    token::transfer(cpi_ctx, milestone_amount)?;

    // Update milestone status & released accounting
    let escrow = &mut ctx.accounts.escrow;
    let idx = milestone_index as usize;
    escrow.milestones[idx].status = MilestoneStatus::Approved;
    escrow.released_amount = new_released;

    let all_approved = escrow
        .milestones
        .iter()
        .all(|m| m.status == MilestoneStatus::Approved);

    if all_approved {
        escrow.status = EscrowStatus::Completed;
    }

    Ok(())
}
