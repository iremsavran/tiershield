# TierShield — Non-Custodial Milestone Escrow on Solana

> **Lock upfront. Deliver in tiers. Settle instantly.**

TierShield is a non-custodial, milestone-based escrow protocol built on **Solana** for client–freelancer agreements. Contracts are denominated in stablecoins (**USDC** and **EURC**) to eliminate crypto price volatility, locked upfront in code-enforced **Program Derived Address (PDA) SPL vaults**, and settled directly to the freelancer's wallet in sub-second finality for fractions of a cent in SOL gas.

---

## Live Solana Devnet Deployment

| Resource | Address / Link |
|---|---|
| **Cluster** | Solana Devnet (`https://api.devnet.solana.com`) |
| **Program ID** | `EFo9Bof7RJ4ekdcBFFHLiPL2v3BT4z2s4TAQbXreHmGs` |
| **Solana Explorer (Program)** | [View Program on Devnet Explorer](https://explorer.solana.com/address/EFo9Bof7RJ4ekdcBFFHLiPL2v3BT4z2s4TAQbXreHmGs?cluster=devnet) |
| **Deploy Transaction** | [2ohGQcuW...TjefXwK](https://explorer.solana.com/tx/2ohGQcuW9vdABnW3hJwDCteeNfSuX4hZ74eBwzCF8MXBmFoLALyKvML1pMYQ2Zaw5aTSkVwBWECnZTkDYTjefXwK?cluster=devnet) |
| **Devnet USDC Mint (Circle)** | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` (6 decimals) |
| **Devnet EURC Mint (Circle)** | `HzwqbKZw8HxMN6bF2yFZNrht3c2iXXdi3EscDf54k8aC` (6 decimals) |

---

## Architecture

```mermaid
flowchart LR
    C["Client (Phantom Wallet)"] -->|1. initialize_escrow + Lock SPL USDC/EURC| V["Escrow PDA + Vault ATA (Non-Custodial)"]
    F["Freelancer (Phantom Wallet)"] -->|2. submit_milestone + deliverable_uri| V
    C -->|3a. request_revision| V
    C -->|3b. release_milestone| V
    V -->|4. PDA-Signed SPL Transfer| F
    C -.->|Cancel if 0 released| V
    APP["TierShield Web App (React + Anchor IDL)"] <-->|On-Chain State & Balances| V
    APP <-->|Multi-Device Auth & Metadata (RLS)| DB["Supabase PostgreSQL"]
```

### On-Chain Anchor Program (`program/`)
All funds live strictly inside an **SPL Associated Token Account (ATA)** owned by the deterministic `escrow` PDA (`seeds = [b"escrow", client, escrow_id_le_bytes]`).

| Instruction | Authorized Signer | Behavior & Guardrails |
|---|---|---|
| `initialize_escrow` | Client | Validates 1–5 milestones, positive amounts, `checked_add` sum == total budget, and transfers SPL `USDC`/`EURC` from Client ATA → Vault ATA. |
| `submit_milestone` | Freelancer | Moves `Pending` → `Submitted` and stores a `deliverable_uri` (PR / Figma / Drive link, max 128 bytes) on-chain. |
| `request_revision` | Client | Moves `Submitted` → `Pending` so the freelancer can update and resubmit. |
| `release_milestone` | Client | Transfers milestone SPL amount from Vault ATA → Freelancer ATA (auto-creates Freelancer ATA via `init_if_needed`), marks milestone `Approved`, blocks double release, and completes escrow on final tier. |
| `cancel_escrow` | Client | Strictly blocked if any milestone has been released (`released_amount == 0`); refunds full Vault SPL balance to Client ATA and marks escrow `Cancelled`. |

### Web Application (`app/`)
- **Strict Role Isolation:** Client vs. Freelancer accounts, role-gated routes, wallet-to-role signer guardrails, and auth-gated Phantom wallet adapter.
- **Stablecoin UX + Gas Separation:** Denominated in `USDC` and `EURC` with live Phantom SPL + SOL (gas) balance checks and per-currency ledger totals.
- **Multi-Device Sync:** Hybrid **Solana On-Chain Reader** (`program.account.escrow.all()`) + **Supabase PostgreSQL with Row Level Security (RLS)** (with seamless local fallback when cloud env vars are omitted).
- **Editorial Design System:** Dark & Light theme switching, `Source Serif 4` + `IBM Plex Sans` + `IBM Plex Mono` typography, and 10-language localization (EN, TR, ES, PT, VI, KO, JA, ZH, DE, RU).

---

## Repository Structure

```text
tiershield/
├── program/                  # Anchor / Rust Solana SPL Escrow Smart Contract
│   ├── programs/tiershield/  # State, errors, 5 instructions, 12 Rust unit tests
│   └── tests/tiershield.ts   # Anchor TypeScript SPL integration test suite
├── app/                      # React + TypeScript + Vite Frontend
│   ├── src/config/solana.ts  # Devnet/Mainnet mints, Program ID, PDA helpers
│   ├── src/idl/              # Anchor 0.30.1 IDL JSON
│   ├── src/services/         # Anchor SPL client, Supabase Auth & Escrow repo
│   ├── src/db/schema.sql     # PostgreSQL + Supabase RLS schema
│   └── vercel.json           # Production SPA hosting config
└── marketing/                # X launch kit (teaser videos, banner, avatar)
```

---

## Local Setup & Verification

### 1. Run Frontend Locally
```bash
cd app
cp .env.example .env
npm install
npm run dev
```
Open http://localhost:5173/ (pre-configured for Solana Devnet and live Program ID `EFo9Bof7RJ4ekdcBFFHLiPL2v3BT4z2s4TAQbXreHmGs`).

### 2. Run Smart Contract Unit Tests (12/12)
```bash
cd program
cargo test
```

### 3. Enable Multi-Device Cloud Sync (Supabase)
1. Create a free project at [supabase.com](https://supabase.com).
2. Run `app/src/db/schema.sql` inside the Supabase SQL Editor (creates `users`, `escrows`, `milestones` and strict RLS policies).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `app/.env` (and your Vercel/Cloudflare environment variables).

### 4. Deploy Frontend to Production (Vercel / Cloudflare Pages)
- **Root Directory:** `app`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** Copy from `app/.env.example` (`VITE_SOLANA_NETWORK=devnet`, `VITE_SOLANA_RPC_URL=https://api.devnet.solana.com`, `VITE_PROGRAM_ID=EFo9Bof7RJ4ekdcBFFHLiPL2v3BT4z2s4TAQbXreHmGs`, plus optional Supabase keys).

---

## Testing on Solana Devnet
1. Switch Phantom to **Solana Devnet**.
2. Get free Devnet SOL (gas): https://faucet.solana.com/
3. Get free Devnet USDC / EURC: https://faucet.circle.com/
4. Sign in as a **Client**, connect Phantom, create a 2-tier USDC escrow, then sign in as the assigned **Freelancer** to submit a deliverable and settle on-chain.
