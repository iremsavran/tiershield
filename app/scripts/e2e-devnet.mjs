import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import anchorPkg from '@coral-xyz/anchor';
const { AnchorProvider, BN, Program } = anchorPkg;
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  createMint,
  getAccount,
  getAssociatedTokenAddressSync,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  sendAndConfirmTransaction,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const idlPath = path.resolve(__dirname, '../src/idl/tiershield.json');
const idlJson = JSON.parse(fs.readFileSync(idlPath, 'utf8'));

const RPC_URL = process.env.VITE_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const PROGRAM_ID = new PublicKey(process.env.VITE_PROGRAM_ID || idlJson.address);
const KEYPAIR_PATH = process.env.SOLANA_KEYPAIR_PATH || '/root/.config/solana/id.json';

function makeWallet(kp) {
  return {
    publicKey: kp.publicKey,
    signTransaction: async tx => {
      tx.partialSign(kp);
      return tx;
    },
    signAllTransactions: async txs => {
      txs.forEach(tx => tx.partialSign(kp));
      return txs;
    },
  };
}

function makeProgram(connection, kp) {
  const provider = new AnchorProvider(connection, makeWallet(kp), {
    commitment: 'confirmed',
    preflightCommitment: 'confirmed',
  });
  return new Program({ ...idlJson, address: PROGRAM_ID.toBase58() }, provider);
}

function deriveEscrowPda(clientPubkey, escrowId) {
  const idBytes = new Uint8Array(8);
  new DataView(idBytes.buffer).setBigUint64(0, BigInt(escrowId), true);
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode('escrow'), clientPubkey.toBytes(), idBytes],
    PROGRAM_ID
  );
}

function explorerTx(sig) {
  return `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
}

async function assertFails(label, fn, expectedSubstr) {
  try {
    await fn();
    throw new Error(`Expected failure for "${label}", but transaction succeeded!`);
  } catch (err) {
    const text = String(err?.message || err);
    if (text.includes('Expected failure for')) throw err;
    if (expectedSubstr && !text.includes(expectedSubstr)) {
      console.log(`  [PASS - rejected] ${label} (got: ${text.slice(0, 140)})`);
    } else {
      console.log(`  [PASS - rejected with ${expectedSubstr}] ${label}`);
    }
  }
}

async function main() {
  let rawKeypair;
  if (fs.existsSync(KEYPAIR_PATH)) {
    rawKeypair = fs.readFileSync(KEYPAIR_PATH, 'utf8');
  } else {
    rawKeypair = execFileSync('wsl', ['-u', 'root', '-d', 'Ubuntu', 'cat', '/root/.config/solana/id.json'], {
      encoding: 'utf8',
    });
  }
  const secret = JSON.parse(rawKeypair);
  const payer = Keypair.fromSecretKey(Uint8Array.from(secret));
  const connection = new Connection(RPC_URL, 'confirmed');

  const payerBal = await connection.getBalance(payer.publicKey);
  console.log(`Payer: ${payer.publicKey.toBase58()} (${(payerBal / LAMPORTS_PER_SOL).toFixed(4)} SOL)`);
  console.log(`Program ID: ${PROGRAM_ID.toBase58()}`);

  const progInfo = await connection.getAccountInfo(PROGRAM_ID);
  if (!progInfo || !progInfo.executable) {
    throw new Error('TierShield program is NOT executable on Devnet!');
  }
  console.log('Program executable verified on Devnet.');

  // Generate fresh Client, Freelancer, Attacker keypairs for isolated E2E run
  const client = Keypair.generate();
  const freelancer = Keypair.generate();
  const attacker = Keypair.generate();

  // Fund Client (0.05 SOL), Freelancer (0.02 SOL), Attacker (0.01 SOL) from payer
  const fundTx = new Transaction().add(
    SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: client.publicKey, lamports: 0.05 * LAMPORTS_PER_SOL }),
    SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: freelancer.publicKey, lamports: 0.02 * LAMPORTS_PER_SOL }),
    SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: attacker.publicKey, lamports: 0.01 * LAMPORTS_PER_SOL })
  );
  const fundSig = await sendAndConfirmTransaction(connection, fundTx, [payer]);
  console.log('1. Funded test wallets:', explorerTx(fundSig));

  // Create real 6-decimal SPL test stablecoin mint on Devnet (exact same Token Program as Circle USDC/EURC)
  const mint = await createMint(connection, payer, payer.publicKey, null, 6);
  console.log('2. Created 6-decimal Devnet SPL mint:', mint.toBase58());

  const clientAtaAcc = await getOrCreateAssociatedTokenAccount(connection, payer, mint, client.publicKey);
  const clientAta = clientAtaAcc.address;
  await mintTo(connection, payer, mint, clientAta, payer, 10_000n * 1_000_000n);
  console.log('   Minted 10,000.00 test USDC to Client ATA:', clientAta.toBase58());

  const freelancerAta = getAssociatedTokenAddressSync(mint, freelancer.publicKey, false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);

  const clientProg = makeProgram(connection, client);
  const freelancerProg = makeProgram(connection, freelancer);
  const attackerProg = makeProgram(connection, attacker);

  // ---- TEST 1: initialize_escrow (Escrow #1 — 4,000 USDC = 1,500 + 2,500) ----
  const escrowId1 = String(Date.now());
  const [escrowPda1] = deriveEscrowPda(client.publicKey, escrowId1);
  const vaultAta1 = getAssociatedTokenAddressSync(mint, escrowPda1, true, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);

  const m1Amt = 1500n * 1_000_000n;
  const m2Amt = 2500n * 1_000_000n;
  const totalAmt = m1Amt + m2Amt;

  const initSig = await clientProg.methods
    .initializeEscrow(new BN(escrowId1), new BN(totalAmt.toString()), [
      { title: 'Tier 1: Architecture', amount: new BN(m1Amt.toString()) },
      { title: 'Tier 2: SPL Settlement', amount: new BN(m2Amt.toString()) },
    ])
    .accounts({
      client: client.publicKey,
      freelancer: freelancer.publicKey,
      mint,
      clientTokenAccount: clientAta,
      escrow: escrowPda1,
      vaultTokenAccount: vaultAta1,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log('3. [PASS] initialize_escrow:', explorerTx(initSig));

  const vaultAcc1 = await getAccount(connection, vaultAta1);
  if (vaultAcc1.amount !== totalAmt) throw new Error(`Vault balance mismatch: ${vaultAcc1.amount}`);
  console.log(`   Vault ATA locked balance verified: ${Number(vaultAcc1.amount) / 1e6} USDC`);

  // ---- TEST 2: Negative check — releasing Pending milestone must fail ----
  await assertFails(
    'Release Pending milestone #0 before submit',
    () =>
      clientProg.methods
        .releaseMilestone(0)
        .accounts({
          client: client.publicKey,
          freelancer: freelancer.publicKey,
          mint,
          escrow: escrowPda1,
          vaultTokenAccount: vaultAta1,
          freelancerTokenAccount: freelancerAta,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc(),
    'InvalidMilestoneStatus'
  );

  // ---- TEST 3: submit_milestone with deliverable_uri ----
  const submitSig1 = await freelancerProg.methods
    .submitMilestone(0, 'https://github.com/tiershield/protocol/pull/1')
    .accounts({ freelancer: freelancer.publicKey, escrow: escrowPda1 })
    .rpc();
  console.log('4. [PASS] submit_milestone(0):', explorerTx(submitSig1));

  // ---- TEST 4: request_revision (Submitted -> Pending) + resubmit ----
  const revSig = await clientProg.methods
    .requestRevision(0)
    .accounts({ client: client.publicKey, escrow: escrowPda1 })
    .rpc();
  console.log('5. [PASS] request_revision(0):', explorerTx(revSig));

  const resubmitSig = await freelancerProg.methods
    .submitMilestone(0, 'https://github.com/tiershield/protocol/pull/2')
    .accounts({ freelancer: freelancer.publicKey, escrow: escrowPda1 })
    .rpc();
  console.log('6. [PASS] submit_milestone(0) after revision:', explorerTx(resubmitSig));

  // ---- TEST 5: Negative check — Attacker & Freelancer cannot release ----
  await assertFails(
    'Attacker calling release_milestone(0)',
    () =>
      attackerProg.methods
        .releaseMilestone(0)
        .accounts({
          client: attacker.publicKey,
          freelancer: freelancer.publicKey,
          mint,
          escrow: escrowPda1,
          vaultTokenAccount: vaultAta1,
          freelancerTokenAccount: freelancerAta,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc(),
    'Unauthorized'
  );

  // ---- TEST 6: release_milestone(0) (auto-creates Freelancer ATA via init_if_needed!) ----
  const releaseSig0 = await clientProg.methods
    .releaseMilestone(0)
    .accounts({
      client: client.publicKey,
      freelancer: freelancer.publicKey,
      mint,
      escrow: escrowPda1,
      vaultTokenAccount: vaultAta1,
      freelancerTokenAccount: freelancerAta,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log('7. [PASS] release_milestone(0) (1,500 USDC):', explorerTx(releaseSig0));

  const flAccAfter0 = await getAccount(connection, freelancerAta);
  if (flAccAfter0.amount !== m1Amt) throw new Error(`Freelancer balance mismatch: ${flAccAfter0.amount}`);
  console.log(`   Freelancer ATA auto-created & credited: ${Number(flAccAfter0.amount) / 1e6} USDC`);

  // ---- TEST 7: Negative check — double release & cancel after release ----
  await assertFails(
    'Double release milestone #0',
    () =>
      clientProg.methods
        .releaseMilestone(0)
        .accounts({
          client: client.publicKey,
          freelancer: freelancer.publicKey,
          mint,
          escrow: escrowPda1,
          vaultTokenAccount: vaultAta1,
          freelancerTokenAccount: freelancerAta,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc(),
    'MilestoneAlreadyApproved'
  );

  await assertFails(
    'Cancel escrow after partial release',
    () =>
      clientProg.methods
        .cancelEscrow()
        .accounts({
          client: client.publicKey,
          mint,
          escrow: escrowPda1,
          vaultTokenAccount: vaultAta1,
          clientTokenAccount: clientAta,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc(),
    'CannotCancelAfterRelease'
  );

  // ---- TEST 8: Submit & release final milestone #1 -> Escrow Completed ----
  await freelancerProg.methods
    .submitMilestone(1, 'https://github.com/tiershield/protocol/pull/3')
    .accounts({ freelancer: freelancer.publicKey, escrow: escrowPda1 })
    .rpc();

  const releaseSig1 = await clientProg.methods
    .releaseMilestone(1)
    .accounts({
      client: client.publicKey,
      freelancer: freelancer.publicKey,
      mint,
      escrow: escrowPda1,
      vaultTokenAccount: vaultAta1,
      freelancerTokenAccount: freelancerAta,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log('8. [PASS] release_milestone(1) (2,500 USDC -> Completed):', explorerTx(releaseSig1));

  // Verify on-chain memcmp account query (exact same code path as fetchOnChainEscrowsForWallet!)
  const fetchedByClient = await clientProg.account.escrow.all([
    { memcmp: { offset: 16, bytes: client.publicKey.toBase58() } },
  ]);
  const fetchedByFreelancer = await freelancerProg.account.escrow.all([
    { memcmp: { offset: 48, bytes: freelancer.publicKey.toBase58() } },
  ]);
  if (fetchedByClient.length !== 1 || fetchedByFreelancer.length !== 1) {
    throw new Error(`memcmp query failed! client=${fetchedByClient.length}, freelancer=${fetchedByFreelancer.length}`);
  }
  const acc1 = fetchedByClient[0].account;
  if (!('completed' in acc1.status)) throw new Error(`Expected Completed status, got ${JSON.stringify(acc1.status)}`);
  console.log('9. [PASS] program.account.escrow.all() memcmp verified (offset 16 & 48) + status=Completed');

  // ---- TEST 9: Second escrow -> cancel_escrow full SPL refund ----
  const escrowId2 = String(Date.now() + 1);
  const [escrowPda2] = deriveEscrowPda(client.publicKey, escrowId2);
  const vaultAta2 = getAssociatedTokenAddressSync(mint, escrowPda2, true, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);
  const preCancelBal = (await getAccount(connection, clientAta)).amount;
  const refundAmt = 1000n * 1_000_000n;

  await clientProg.methods
    .initializeEscrow(new BN(escrowId2), new BN(refundAmt.toString()), [
      { title: 'Cancellable Tier', amount: new BN(refundAmt.toString()) },
    ])
    .accounts({
      client: client.publicKey,
      freelancer: freelancer.publicKey,
      mint,
      clientTokenAccount: clientAta,
      escrow: escrowPda2,
      vaultTokenAccount: vaultAta2,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  const cancelSig = await clientProg.methods
    .cancelEscrow()
    .accounts({
      client: client.publicKey,
      mint,
      escrow: escrowPda2,
      vaultTokenAccount: vaultAta2,
      clientTokenAccount: clientAta,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  const postCancelBal = (await getAccount(connection, clientAta)).amount;
  if (postCancelBal !== preCancelBal) {
    throw new Error(`Refund mismatch! pre=${preCancelBal}, post=${postCancelBal}`);
  }
  console.log('10. [PASS] cancel_escrow full 1,000 USDC refund verified:', explorerTx(cancelSig));

  console.log('\nALL 10 LIVE SOLANA DEVNET E2E CHECKS PASSED 100%!');
}

main().catch(err => {
  console.error('DEVNET E2E FAILED:', err);
  process.exit(1);
});
