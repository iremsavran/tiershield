import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  createMint,
  getAccount,
  getAssociatedTokenAddressSync,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { PublicKey, Keypair, SystemProgram, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { expect } from "chai";

describe("tiershield SPL stablecoin milestone escrow — full lifecycle, guardrails & boundary suite", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Tiershield as Program<any>;

  const mintAuthority = Keypair.generate();
  const client = Keypair.generate();
  const freelancer = Keypair.generate();
  const unauthorizedUser = Keypair.generate();

  // 6-decimal SPL stablecoin units (USDC / EURC)
  const DECIMALS = 6;
  const toUnits = (amount: number) => new anchor.BN(amount * 10 ** DECIMALS);

  const escrowId = new anchor.BN(2001);
  const milestone1Amount = toUnits(1500); // 1,500 USDC
  const milestone2Amount = toUnits(2500); // 2,500 USDC
  const totalAmount = milestone1Amount.add(milestone2Amount); // 4,000 USDC

  let mint: PublicKey;
  let clientAta: PublicKey;
  let freelancerAta: PublicKey;
  let escrowPda: PublicKey;
  let vaultAta: PublicKey;

  const deriveEscrowAndVault = (clientKey: PublicKey, id: anchor.BN, mintKey: PublicKey) => {
    const [escrow] = PublicKey.findProgramAddressSync(
      [Buffer.from("escrow"), clientKey.toBuffer(), id.toArrayLike(Buffer, "le", 8)],
      program.programId
    );
    const vault = getAssociatedTokenAddressSync(
      mintKey,
      escrow,
      true,
      TOKEN_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
    return { escrow, vault };
  };

  before(async () => {
    // Fund accounts with SOL for gas & rent
    for (const kp of [mintAuthority, client, freelancer, unauthorizedUser]) {
      const sig = await provider.connection.requestAirdrop(kp.publicKey, 5 * LAMPORTS_PER_SOL);
      await provider.connection.confirmTransaction(sig);
    }

    // Create 6-decimal test USDC mint
    mint = await createMint(
      provider.connection,
      mintAuthority,
      mintAuthority.publicKey,
      null,
      DECIMALS
    );

    // Create & mint 10,000 test USDC to Client ATA
    const clientTokenAccount = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      client,
      mint,
      client.publicKey
    );
    clientAta = clientTokenAccount.address;

    await mintTo(
      provider.connection,
      mintAuthority,
      mint,
      clientAta,
      mintAuthority,
      10_000 * 10 ** DECIMALS
    );

    // Freelancer ATA is intentionally NOT pre-created to verify `init_if_needed` on release_milestone
    freelancerAta = getAssociatedTokenAddressSync(
      mint,
      freelancer.publicKey,
      false,
      TOKEN_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );

    const derived = deriveEscrowAndVault(client.publicKey, escrowId, mint);
    escrowPda = derived.escrow;
    vaultAta = derived.vault;
  });

  it("1. Initializes SPL escrow with 2 milestones and locks 4,000 USDC in PDA vault ATA", async () => {
    const milestones = [
      { title: "Tier 1: Protocol Architecture & Accounts", amount: milestone1Amount },
      { title: "Tier 2: SPL CPI Transfers & Tests", amount: milestone2Amount },
    ];

    await program.methods
      .initializeEscrow(escrowId, totalAmount, milestones)
      .accounts({
        client: client.publicKey,
        freelancer: freelancer.publicKey,
        mint,
        clientTokenAccount: clientAta,
        escrow: escrowPda,
        vaultTokenAccount: vaultAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([client])
      .rpc();

    const escrowAccount = await program.account.escrow.fetch(escrowPda);
    expect(escrowAccount.client.toBase58()).to.equal(client.publicKey.toBase58());
    expect(escrowAccount.freelancer.toBase58()).to.equal(freelancer.publicKey.toBase58());
    expect(escrowAccount.mint.toBase58()).to.equal(mint.toBase58());
    expect(escrowAccount.totalAmount.toString()).to.equal(totalAmount.toString());
    expect(escrowAccount.releasedAmount.toString()).to.equal("0");
    expect(escrowAccount.milestoneCount).to.equal(2);
    expect(escrowAccount.status).to.deep.equal({ active: {} });

    const vaultInfo = await getAccount(provider.connection, vaultAta);
    expect(vaultInfo.amount.toString()).to.equal(totalAmount.toString());
  });

  it("2. Rejects unauthorized milestone submit and oversized deliverable_uri (>128 bytes)", async () => {
    try {
      await program.methods
        .submitMilestone(0, "https://github.com/tiershield/app/pull/1")
        .accounts({
          freelancer: unauthorizedUser.publicKey,
          escrow: escrowPda,
        })
        .signers([unauthorizedUser])
        .rpc();
      expect.fail("Unauthorized user must not submit milestone");
    } catch (err: any) {
      expect(err.toString()).to.include("Unauthorized");
    }

    try {
      await program.methods
        .submitMilestone(0, "x".repeat(129))
        .accounts({
          freelancer: freelancer.publicKey,
          escrow: escrowPda,
        })
        .signers([freelancer])
        .rpc();
      expect.fail("Deliverable URI > 128 bytes must fail");
    } catch (err: any) {
      expect(err.toString()).to.include("InvalidDeliverableUri");
    }
  });

  it("3. Rejects releasing a Pending milestone before submission", async () => {
    try {
      await program.methods
        .releaseMilestone(0)
        .accounts({
          client: client.publicKey,
          freelancer: freelancer.publicKey,
          mint,
          escrow: escrowPda,
          vaultTokenAccount: vaultAta,
          freelancerTokenAccount: freelancerAta,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([client])
        .rpc();
      expect.fail("Pending milestone must not be releasable");
    } catch (err: any) {
      expect(err.toString()).to.include("InvalidMilestoneStatus");
    }
  });

  it("4. Freelancer submits milestone 0 with deliverable URI; Client requests revision; Freelancer resubmits", async () => {
    const initialUri = "https://github.com/tiershield/protocol/pull/1";
    await program.methods
      .submitMilestone(0, initialUri)
      .accounts({
        freelancer: freelancer.publicKey,
        escrow: escrowPda,
      })
      .signers([freelancer])
      .rpc();

    let escrowAccount = await program.account.escrow.fetch(escrowPda);
    expect(escrowAccount.milestones[0].status).to.deep.equal({ submitted: {} });
    expect(escrowAccount.milestones[0].deliverableUri).to.equal(initialUri);

    // Freelancer cannot call request_revision
    try {
      await program.methods
        .requestRevision(0)
        .accounts({
          client: freelancer.publicKey,
          escrow: escrowPda,
        })
        .signers([freelancer])
        .rpc();
      expect.fail("Freelancer must not request revision");
    } catch (err: any) {
      expect(err.toString()).to.include("Unauthorized");
    }

    // Client requests revision -> status returns to Pending
    await program.methods
      .requestRevision(0)
      .accounts({
        client: client.publicKey,
        escrow: escrowPda,
      })
      .signers([client])
      .rpc();

    escrowAccount = await program.account.escrow.fetch(escrowPda);
    expect(escrowAccount.milestones[0].status).to.deep.equal({ pending: {} });

    // Freelancer resubmits updated deliverable
    const updatedUri = "https://github.com/tiershield/protocol/pull/2";
    await program.methods
      .submitMilestone(0, updatedUri)
      .accounts({
        freelancer: freelancer.publicKey,
        escrow: escrowPda,
      })
      .signers([freelancer])
      .rpc();

    escrowAccount = await program.account.escrow.fetch(escrowPda);
    expect(escrowAccount.milestones[0].status).to.deep.equal({ submitted: {} });
    expect(escrowAccount.milestones[0].deliverableUri).to.equal(updatedUri);
  });

  it("5. Rejects Freelancer & non-Client calling release_milestone", async () => {
    for (const attacker of [freelancer, unauthorizedUser]) {
      try {
        await program.methods
          .releaseMilestone(0)
          .accounts({
            client: attacker.publicKey,
            freelancer: freelancer.publicKey,
            mint,
            escrow: escrowPda,
            vaultTokenAccount: vaultAta,
            freelancerTokenAccount: freelancerAta,
            tokenProgram: TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          })
          .signers([attacker])
          .rpc();
        expect.fail("Non-client must not release milestone");
      } catch (err: any) {
        expect(err.toString()).to.include("Unauthorized");
      }
    }
  });

  it("6. Client releases milestone 0 (auto-creates Freelancer ATA), blocks double release & blocks cancel after release", async () => {
    await program.methods
      .releaseMilestone(0)
      .accounts({
        client: client.publicKey,
        freelancer: freelancer.publicKey,
        mint,
        escrow: escrowPda,
        vaultTokenAccount: vaultAta,
        freelancerTokenAccount: freelancerAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([client])
      .rpc();

    const freelancerTokenInfo = await getAccount(provider.connection, freelancerAta);
    expect(freelancerTokenInfo.amount.toString()).to.equal(milestone1Amount.toString());

    const vaultInfo = await getAccount(provider.connection, vaultAta);
    expect(vaultInfo.amount.toString()).to.equal(milestone2Amount.toString());

    // Double release attempt -> MilestoneAlreadyApproved
    try {
      await program.methods
        .releaseMilestone(0)
        .accounts({
          client: client.publicKey,
          freelancer: freelancer.publicKey,
          mint,
          escrow: escrowPda,
          vaultTokenAccount: vaultAta,
          freelancerTokenAccount: freelancerAta,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([client])
        .rpc();
      expect.fail("Double release must be rejected");
    } catch (err: any) {
      expect(err.toString()).to.include("MilestoneAlreadyApproved");
    }

    // Cancel after release -> CannotCancelAfterRelease
    try {
      await program.methods
        .cancelEscrow()
        .accounts({
          client: client.publicKey,
          mint,
          escrow: escrowPda,
          vaultTokenAccount: vaultAta,
          clientTokenAccount: clientAta,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([client])
        .rpc();
      expect.fail("Cancelling after a milestone release must fail");
    } catch (err: any) {
      expect(err.toString()).to.include("CannotCancelAfterRelease");
    }
  });

  it("7. Completes escrow upon releasing final milestone 1", async () => {
    await program.methods
      .submitMilestone(1, "https://github.com/tiershield/protocol/pull/5")
      .accounts({
        freelancer: freelancer.publicKey,
        escrow: escrowPda,
      })
      .signers([freelancer])
      .rpc();

    await program.methods
      .releaseMilestone(1)
      .accounts({
        client: client.publicKey,
        freelancer: freelancer.publicKey,
        mint,
        escrow: escrowPda,
        vaultTokenAccount: vaultAta,
        freelancerTokenAccount: freelancerAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([client])
      .rpc();

    const vaultInfo = await getAccount(provider.connection, vaultAta);
    expect(vaultInfo.amount.toString()).to.equal("0");

    const freelancerInfo = await getAccount(provider.connection, freelancerAta);
    expect(freelancerInfo.amount.toString()).to.equal(totalAmount.toString());

    const escrowAccount = await program.account.escrow.fetch(escrowPda);
    expect(escrowAccount.status).to.deep.equal({ completed: {} });
    expect(escrowAccount.releasedAmount.toString()).to.equal(totalAmount.toString());
  });

  it("8. Opens 5-milestone second escrow and verifies full SPL refund via cancel_escrow", async () => {
    const secondId = new anchor.BN(2002);
    const { escrow: escrow2Pda, vault: vault2Ata } = deriveEscrowAndVault(client.publicKey, secondId, mint);
    expect(escrow2Pda.toBase58()).to.not.equal(escrowPda.toBase58());

    const preClientBalance = (await getAccount(provider.connection, clientAta)).amount;
    const tierAmt = toUnits(200);
    const fiveMilestones = Array.from({ length: 5 }, (_, i) => ({
      title: `Tier ${i + 1}`,
      amount: tierAmt,
    }));
    const fiveTotal = tierAmt.muln(5); // 1,000 USDC

    await program.methods
      .initializeEscrow(secondId, fiveTotal, fiveMilestones)
      .accounts({
        client: client.publicKey,
        freelancer: freelancer.publicKey,
        mint,
        clientTokenAccount: clientAta,
        escrow: escrow2Pda,
        vaultTokenAccount: vault2Ata,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([client])
      .rpc();

    // Cancel before any release -> full refund to Client ATA
    await program.methods
      .cancelEscrow()
      .accounts({
        client: client.publicKey,
        mint,
        escrow: escrow2Pda,
        vaultTokenAccount: vault2Ata,
        clientTokenAccount: clientAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([client])
      .rpc();

    const postClientBalance = (await getAccount(provider.connection, clientAta)).amount;
    expect(postClientBalance.toString()).to.equal(preClientBalance.toString());

    const vault2Info = await getAccount(provider.connection, vault2Ata);
    expect(vault2Info.amount.toString()).to.equal("0");

    const account2 = await program.account.escrow.fetch(escrow2Pda);
    expect(account2.status).to.deep.equal({ cancelled: {} });
  });

  it("9. Boundary: Rejects >5 milestones (6 tiers) and u64::MAX + 1 arithmetic overflow", async () => {
    const thirdId = new anchor.BN(2003);
    const { escrow: escrow3Pda, vault: vault3Ata } = deriveEscrowAndVault(client.publicKey, thirdId, mint);

    const sixMilestones = Array.from({ length: 6 }, (_, i) => ({
      title: `Tier ${i + 1}`,
      amount: toUnits(10),
    }));

    try {
      await program.methods
        .initializeEscrow(thirdId, toUnits(60), sixMilestones)
        .accounts({
          client: client.publicKey,
          freelancer: freelancer.publicKey,
          mint,
          clientTokenAccount: clientAta,
          escrow: escrow3Pda,
          vaultTokenAccount: vault3Ata,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([client])
        .rpc();
      expect.fail("More than 5 milestones must fail");
    } catch (err: any) {
      expect(err.toString()).to.include("InvalidMilestoneCount");
    }

    const u64Max = new anchor.BN("18446744073709551615");
    try {
      await program.methods
        .initializeEscrow(thirdId, u64Max, [
          { title: "Max Tier", amount: u64Max },
          { title: "Overflow Tier", amount: new anchor.BN(1) },
        ])
        .accounts({
          client: client.publicKey,
          freelancer: freelancer.publicKey,
          mint,
          clientTokenAccount: clientAta,
          escrow: escrow3Pda,
          vaultTokenAccount: vault3Ata,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([client])
        .rpc();
      expect.fail("checked_add overflow must fail");
    } catch (err: any) {
      expect(err.toString()).to.include("MathOverflow");
    }
  });
});
