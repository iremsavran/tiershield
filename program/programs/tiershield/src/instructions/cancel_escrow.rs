use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

use crate::errors::EscrowError;
use crate::state::{Escrow, EscrowStatus, MilestoneStatus};

#[derive(Accounts)]
pub struct CancelEscrow<'info> {
    #[account(mut)]
    pub client: Signer<'info>,

    #[account(address = escrow.mint @ EscrowError::InvalidMint)]
    pub mint: Account<'info, Mint>,

    #[account(
        mut,
        seeds = [Escrow::SEED_PREFIX, escrow.client.as_ref(), &escrow.escrow_id.to_le_bytes()],
        bump = escrow.bump,
        has_one = client @ EscrowError::Unauthorized,
        has_one = mint @ EscrowError::InvalidMint,
    )]
    pub escrow: Account<'info, Escrow>,

    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = escrow,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    #[account(
        init_if_needed,
        payer = client,
        associated_token::mint = mint,
        associated_token::authority = client,
    )]
    pub client_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

/// Validates client authority and ensures no milestone has been approved/released prior to cancel.
pub fn validate_cancel_escrow(
    escrow: &Escrow,
    signer: &Pubkey,
    vault_token_balance: u64,
) -> Result<u64> {
    require_keys_eq!(*signer, escrow.client, EscrowError::Unauthorized);

    require!(
        escrow.status == EscrowStatus::Active,
        EscrowError::EscrowNotActive
    );

    let has_any_approved = escrow
        .milestones
        .iter()
        .any(|m| m.status == MilestoneStatus::Approved);

    require!(
        escrow.released_amount == 0 && !has_any_approved,
        EscrowError::CannotCancelAfterRelease
    );

    require!(
        vault_token_balance >= escrow.total_amount,
        EscrowError::InsufficientVaultBalance
    );

    Ok(vault_token_balance)
}

pub fn handle_cancel_escrow(ctx: Context<CancelEscrow>) -> Result<()> {
    let vault_balance = ctx.accounts.vault_token_account.amount;
    let refund_amount = validate_cancel_escrow(
        &ctx.accounts.escrow,
        &ctx.accounts.client.key(),
        vault_balance,
    )?;

    let escrow_client = ctx.accounts.escrow.client;
    let escrow_id_bytes = ctx.accounts.escrow.escrow_id.to_le_bytes();
    let escrow_bump = ctx.accounts.escrow.bump;

    let signer_seeds: &[&[&[u8]]] = &[&[
        Escrow::SEED_PREFIX,
        escrow_client.as_ref(),
        &escrow_id_bytes,
        &[escrow_bump],
    ]];

    let cpi_accounts = Transfer {
        from: ctx.accounts.vault_token_account.to_account_info(),
        to: ctx.accounts.client_token_account.to_account_info(),
        authority: ctx.accounts.escrow.to_account_info(),
    };
    let cpi_ctx = CpiContext::new_with_signer(
        ctx.accounts.token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );
    token::transfer(cpi_ctx, refund_amount)?;

    ctx.accounts.escrow.status = EscrowStatus::Cancelled;

    Ok(())
}
