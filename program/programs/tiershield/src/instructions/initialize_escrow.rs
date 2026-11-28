use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

use crate::errors::EscrowError;
use crate::state::{Escrow, EscrowStatus, Milestone, MilestoneInput, MilestoneStatus};

#[derive(Accounts)]
#[instruction(escrow_id: u64)]
pub struct InitializeEscrow<'info> {
    #[account(mut)]
    pub client: Signer<'info>,

    /// CHECK: Freelancer wallet designated to receive milestone SPL payouts.
    pub freelancer: AccountInfo<'info>,

    /// SPL stablecoin mint (USDC or EURC).
    pub mint: Account<'info, Mint>,

    #[account(
        mut,
        constraint = client_token_account.owner == client.key() @ EscrowError::Unauthorized,
        constraint = client_token_account.mint == mint.key() @ EscrowError::InvalidMint,
    )]
    pub client_token_account: Account<'info, TokenAccount>,

    #[account(
        init,
        payer = client,
        space = 8 + Escrow::INIT_SPACE,
        seeds = [Escrow::SEED_PREFIX, client.key().as_ref(), &escrow_id.to_le_bytes()],
        bump
    )]
    pub escrow: Account<'info, Escrow>,

    /// Non-custodial SPL token vault ATA owned by the escrow PDA.
    #[account(
        init,
        payer = client,
        associated_token::mint = mint,
        associated_token::authority = escrow,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

/// Validates milestone count, positive amounts, byte lengths, and checked_add sum == total_amount.
pub fn validate_initialize_inputs(
    total_amount: u64,
    milestones: &[MilestoneInput],
) -> Result<u64> {
    require!(
        !milestones.is_empty() && milestones.len() <= Escrow::MAX_MILESTONES,
        EscrowError::InvalidMilestoneCount
    );

    require!(total_amount > 0, EscrowError::InvalidMilestoneAmount);

    let mut calculated_sum: u64 = 0;
    for m in milestones {
        require!(m.amount > 0, EscrowError::InvalidMilestoneAmount);
        require!(
            !m.title.trim().is_empty() && m.title.len() <= Escrow::MAX_TITLE_LEN,
            EscrowError::InvalidMilestoneTitle
        );
        calculated_sum = calculated_sum
            .checked_add(m.amount)
            .ok_or(EscrowError::MathOverflow)?;
    }

    require_eq!(calculated_sum, total_amount, EscrowError::AmountMismatch);
    Ok(calculated_sum)
}

pub fn handle_initialize_escrow(
    ctx: Context<InitializeEscrow>,
    escrow_id: u64,
    total_amount: u64,
    milestones: Vec<MilestoneInput>,
) -> Result<()> {
    validate_initialize_inputs(total_amount, &milestones)?;

    require!(
        ctx.accounts.client_token_account.amount >= total_amount,
        EscrowError::InsufficientVaultBalance
    );

    // Transfer total SPL stablecoin budget from client ATA to the escrow PDA's vault ATA
    let cpi_accounts = Transfer {
        from: ctx.accounts.client_token_account.to_account_info(),
        to: ctx.accounts.vault_token_account.to_account_info(),
        authority: ctx.accounts.client.to_account_info(),
    };
    let cpi_ctx = CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);
    token::transfer(cpi_ctx, total_amount)?;

    // Initialize escrow PDA state
    let escrow = &mut ctx.accounts.escrow;
    escrow.escrow_id = escrow_id;
    escrow.client = ctx.accounts.client.key();
    escrow.freelancer = ctx.accounts.freelancer.key();
    escrow.mint = ctx.accounts.mint.key();
    escrow.total_amount = total_amount;
    escrow.released_amount = 0;
    escrow.milestone_count = milestones.len() as u8;
    escrow.status = EscrowStatus::Active;
    escrow.bump = ctx.bumps.escrow;
    escrow.milestones = milestones
        .into_iter()
        .map(|m| Milestone {
            title: m.title,
            amount: m.amount,
            status: MilestoneStatus::Pending,
            deliverable_uri: String::new(),
        })
        .collect();

    Ok(())
}
