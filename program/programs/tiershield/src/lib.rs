use anchor_lang::prelude::*;

pub mod errors;
pub mod instructions;
pub mod state;

use instructions::*;
use state::MilestoneInput;

declare_id!("EFo9Bof7RJ4ekdcBFFHLiPL2v3BT4z2s4TAQbXreHmGs");

#[program]
pub mod tiershield {
    use super::*;

    pub fn initialize_escrow(
        ctx: Context<InitializeEscrow>,
        escrow_id: u64,
        total_amount: u64,
        milestones: Vec<MilestoneInput>,
    ) -> Result<()> {
        instructions::handle_initialize_escrow(ctx, escrow_id, total_amount, milestones)
    }

    pub fn submit_milestone(
        ctx: Context<SubmitMilestone>,
        milestone_index: u8,
        deliverable_uri: String,
    ) -> Result<()> {
        instructions::handle_submit_milestone(ctx, milestone_index, deliverable_uri)
    }

    pub fn request_revision(
        ctx: Context<RequestRevision>,
        milestone_index: u8,
    ) -> Result<()> {
        instructions::handle_request_revision(ctx, milestone_index)
    }

    pub fn release_milestone(
        ctx: Context<ReleaseMilestone>,
        milestone_index: u8,
    ) -> Result<()> {
        instructions::handle_release_milestone(ctx, milestone_index)
    }

    pub fn cancel_escrow(ctx: Context<CancelEscrow>) -> Result<()> {
        instructions::handle_cancel_escrow(ctx)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::errors::EscrowError;
    use crate::state::{Escrow, EscrowStatus, Milestone, MilestoneStatus};

    fn sample_escrow(client: Pubkey, freelancer: Pubkey, escrow_id: u64) -> Escrow {
        // 6-decimal SPL stablecoin base units (e.g., 1,500 USDC + 2,500 USDC = 4,000 USDC)
        Escrow {
            escrow_id,
            client,
            freelancer,
            mint: Pubkey::new_unique(),
            total_amount: 4_000_000_000,
            released_amount: 0,
            milestone_count: 2,
            status: EscrowStatus::Active,
            bump: 255,
            milestones: vec![
                Milestone {
                    title: "Milestone 1".to_string(),
                    amount: 1_500_000_000,
                    status: MilestoneStatus::Pending,
                    deliverable_uri: String::new(),
                },
                Milestone {
                    title: "Milestone 2".to_string(),
                    amount: 2_500_000_000,
                    status: MilestoneStatus::Submitted,
                    deliverable_uri: "https://github.com/tiershield/app/pull/12".to_string(),
                },
            ],
        }
    }

    #[test]
    fn rejects_freelancer_calling_release_milestone() {
        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let escrow = sample_escrow(client, freelancer, 1001);

        let err = validate_and_compute_release(&escrow, &freelancer, &freelancer, 1, 4_000_000_000)
            .unwrap_err();
        assert_eq!(err, error!(EscrowError::Unauthorized));
    }

    #[test]
    fn rejects_non_client_calling_release_milestone() {
        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let attacker = Pubkey::new_unique();
        let escrow = sample_escrow(client, freelancer, 1001);

        let err = validate_and_compute_release(&escrow, &attacker, &freelancer, 1, 4_000_000_000)
            .unwrap_err();
        assert_eq!(err, error!(EscrowError::Unauthorized));
    }

    #[test]
    fn rejects_releasing_pending_milestone() {
        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let escrow = sample_escrow(client, freelancer, 1001);

        let err = validate_and_compute_release(&escrow, &client, &freelancer, 0, 4_000_000_000)
            .unwrap_err();
        assert_eq!(err, error!(EscrowError::InvalidMilestoneStatus));
    }

    #[test]
    fn rejects_double_release_of_approved_milestone() {
        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let mut escrow = sample_escrow(client, freelancer, 1001);
        escrow.milestones[1].status = MilestoneStatus::Approved;
        escrow.released_amount = 2_500_000_000;

        let err = validate_and_compute_release(&escrow, &client, &freelancer, 1, 1_500_000_000)
            .unwrap_err();
        assert_eq!(err, error!(EscrowError::MilestoneAlreadyApproved));
    }

    #[test]
    fn enforces_maximum_five_milestones_and_rejects_six() {
        let five: Vec<MilestoneInput> = (1..=5)
            .map(|i| MilestoneInput {
                title: format!("Tier {}", i),
                amount: 1_000_000_000,
            })
            .collect();
        assert_eq!(validate_initialize_inputs(5_000_000_000, &five).unwrap(), 5_000_000_000);

        let six: Vec<MilestoneInput> = (1..=6)
            .map(|i| MilestoneInput {
                title: format!("Tier {}", i),
                amount: 1_000_000_000,
            })
            .collect();
        let err = validate_initialize_inputs(6_000_000_000, &six).unwrap_err();
        assert_eq!(err, error!(EscrowError::InvalidMilestoneCount));
    }

    #[test]
    fn derives_distinct_pdas_for_same_client_with_different_escrow_ids() {
        let client = Pubkey::new_unique();
        let (pda_a, _) = Pubkey::find_program_address(
            &[Escrow::SEED_PREFIX, client.as_ref(), &2001u64.to_le_bytes()],
            &ID,
        );
        let (pda_b, _) = Pubkey::find_program_address(
            &[Escrow::SEED_PREFIX, client.as_ref(), &2002u64.to_le_bytes()],
            &ID,
        );
        assert_ne!(pda_a, pda_b);
    }

    #[test]
    fn catches_checked_add_and_checked_sub_overflows() {
        let overflowing = vec![
            MilestoneInput {
                title: "Part 1".to_string(),
                amount: u64::MAX,
            },
            MilestoneInput {
                title: "Part 2".to_string(),
                amount: 1,
            },
        ];
        let err = validate_initialize_inputs(u64::MAX, &overflowing).unwrap_err();
        assert_eq!(err, error!(EscrowError::MathOverflow));

        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let mut escrow = sample_escrow(client, freelancer, 1002);
        escrow.released_amount = u64::MAX - 10;
        let err2 = validate_and_compute_release(&escrow, &client, &freelancer, 1, 4_000_000_000)
            .unwrap_err();
        assert_eq!(err2, error!(EscrowError::MathOverflow));
    }

    #[test]
    fn validates_submit_and_deliverable_uri_length() {
        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let escrow = sample_escrow(client, freelancer, 1003);

        assert!(validate_submit_transition(&escrow, &freelancer, 0, "https://figma.com/file/abc").is_ok());

        let too_long = "a".repeat(Escrow::MAX_DELIVERABLE_LEN + 1);
        let err = validate_submit_transition(&escrow, &freelancer, 0, &too_long).unwrap_err();
        assert_eq!(err, error!(EscrowError::InvalidDeliverableUri));
    }

    #[test]
    fn validates_request_revision_client_only_on_submitted() {
        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let escrow = sample_escrow(client, freelancer, 1004);

        // Client can request revision on Submitted milestone 1
        assert!(validate_revision_transition(&escrow, &client, 1).is_ok());

        // Freelancer cannot request revision
        let err_auth = validate_revision_transition(&escrow, &freelancer, 1).unwrap_err();
        assert_eq!(err_auth, error!(EscrowError::Unauthorized));

        // Client cannot request revision on Pending milestone 0
        let err_status = validate_revision_transition(&escrow, &client, 0).unwrap_err();
        assert_eq!(err_status, error!(EscrowError::InvalidMilestoneStatus));
    }

    #[test]
    fn validates_cancel_escrow_before_and_after_release() {
        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let mut escrow = sample_escrow(client, freelancer, 1005);

        // Allowed when released_amount == 0
        assert_eq!(validate_cancel_escrow(&escrow, &client, 4_000_000_000).unwrap(), 4_000_000_000);

        // Blocked for freelancer
        let err_auth = validate_cancel_escrow(&escrow, &freelancer, 4_000_000_000).unwrap_err();
        assert_eq!(err_auth, error!(EscrowError::Unauthorized));

        // Blocked once any milestone has been released
        escrow.milestones[1].status = MilestoneStatus::Approved;
        escrow.released_amount = 2_500_000_000;
        let err_after = validate_cancel_escrow(&escrow, &client, 1_500_000_000).unwrap_err();
        assert_eq!(err_after, error!(EscrowError::CannotCancelAfterRelease));
    }

    #[test]
    fn rejects_insufficient_spl_vault_balance() {
        let client = Pubkey::new_unique();
        let freelancer = Pubkey::new_unique();
        let escrow = sample_escrow(client, freelancer, 1006);

        let err = validate_and_compute_release(&escrow, &client, &freelancer, 1, 1_000_000_000)
            .unwrap_err();
        assert_eq!(err, error!(EscrowError::InsufficientVaultBalance));
    }
}
