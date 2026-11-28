-- TierShield Production & Devnet PostgreSQL Schema (Supabase & Standalone PostgreSQL Compatible)
-- Includes SPL stablecoin metadata, on-chain PDA/ATA/tx tracking, deliverables, and Row Level Security (RLS).

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users / Profiles Table (links seamlessly to Supabase auth.users via UUID id)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    role VARCHAR(20) NOT NULL CHECK (role IN ('Client', 'Freelancer')),
    wallet_address VARCHAR(44),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Escrows Table (On-chain Solana PDA + SPL Stablecoin Vault metadata)
CREATE TABLE IF NOT EXISTS escrows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    escrow_id VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(100) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'USDC' CHECK (currency IN ('USDC', 'EURC')),
    mint_address VARCHAR(44),
    vault_ata VARCHAR(44),
    tx_signature VARCHAR(88),
    client_id UUID REFERENCES users(id) ON DELETE SET NULL,
    freelancer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    client_wallet VARCHAR(44) NOT NULL,
    freelancer_wallet VARCHAR(44) NOT NULL,
    pda_address VARCHAR(44) NOT NULL,
    total_amount NUMERIC(14, 4) NOT NULL DEFAULT 0,
    released_amount NUMERIC(14, 4) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Completed', 'Cancelled')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Milestones Table (Tier breakdown + deliverable evidence + release signature)
CREATE TABLE IF NOT EXISTS milestones (
    id SERIAL PRIMARY KEY,
    escrow_id UUID NOT NULL REFERENCES escrows(id) ON DELETE CASCADE,
    milestone_index INT NOT NULL,
    title VARCHAR(50) NOT NULL,
    description TEXT,
    amount NUMERIC(14, 4) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Submitted', 'Approved')),
    deliverable_uri VARCHAR(256),
    submitted_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    release_tx_signature VARCHAR(88),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_escrow_milestone UNIQUE(escrow_id, milestone_index)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_wallet ON users(wallet_address);
CREATE INDEX IF NOT EXISTS idx_escrows_client_id ON escrows(client_id);
CREATE INDEX IF NOT EXISTS idx_escrows_freelancer_id ON escrows(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_escrows_client ON escrows(client_wallet);
CREATE INDEX IF NOT EXISTS idx_escrows_freelancer ON escrows(freelancer_wallet);
CREATE INDEX IF NOT EXISTS idx_milestones_escrow ON milestones(escrow_id);

-- ============================================================================
-- SUPABASE ROW LEVEL SECURITY (RLS) POLICIES — STRICT ROLE & COUNTERPARTY ISOLATION
-- ============================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE escrows ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile and resolve counterparty names/wallets on shared escrows
DROP POLICY IF EXISTS "Users read own profile" ON users;
CREATE POLICY "Users read own profile" ON users
    FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users insert own profile" ON users;
CREATE POLICY "Users insert own profile" ON users
    FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users update own profile" ON users;
CREATE POLICY "Users update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

-- Escrows: strict visibility — Client sees only owned escrows; Freelancer sees only assigned escrows
DROP POLICY IF EXISTS "Counterparties read own escrows" ON escrows;
CREATE POLICY "Counterparties read own escrows" ON escrows
    FOR SELECT USING (
        auth.uid() = client_id OR auth.uid() = freelancer_id
    );

DROP POLICY IF EXISTS "Clients create own escrows" ON escrows;
CREATE POLICY "Clients create own escrows" ON escrows
    FOR INSERT WITH CHECK (
        auth.uid() = client_id
        AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'Client')
    );

DROP POLICY IF EXISTS "Counterparties update own escrows" ON escrows;
CREATE POLICY "Counterparties update own escrows" ON escrows
    FOR UPDATE USING (
        auth.uid() = client_id OR auth.uid() = freelancer_id
    );

-- Milestones: scoped to parent escrow counterparties
DROP POLICY IF EXISTS "Counterparties read own milestones" ON milestones;
CREATE POLICY "Counterparties read own milestones" ON milestones
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM escrows e
            WHERE e.id = milestones.escrow_id
              AND (e.client_id = auth.uid() OR e.freelancer_id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "Clients insert milestones on own escrows" ON milestones;
CREATE POLICY "Clients insert milestones on own escrows" ON milestones
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM escrows e
            WHERE e.id = milestones.escrow_id AND e.client_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Counterparties update own milestones" ON milestones;
CREATE POLICY "Counterparties update own milestones" ON milestones
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM escrows e
            WHERE e.id = milestones.escrow_id
              AND (e.client_id = auth.uid() OR e.freelancer_id = auth.uid())
        )
    );

-- ============================================================================
-- OPTIONAL LOCAL VERIFICATION SEED DATA (Devnet USDC & EURC)
-- ============================================================================

INSERT INTO users (id, name, email, password_hash, role, wallet_address)
VALUES
    (
        '11111111-1111-4111-8111-111111111111',
        'Alex Carter',
        'client.alex@tiershield.io',
        '$2b$10$TestClient123HashPlaceholderForLocalVerificationSeed001',
        'Client',
        'EKw9qEHSgpxuFyGYXZeqUFrUsaY1s8MLZN5mvM2tdaLc'
    ),
    (
        '22222222-2222-4222-8222-222222222222',
        'Sara Lin',
        'dev.sara@tiershield.io',
        '$2b$10$TestDev123HashPlaceholderForLocalVerificationSeed00002',
        'Freelancer',
        'AazAkiJgCQLF3XiuCpyVdY6rBxY9sK677DrbYpLe6UeC'
    ),
    (
        '33333333-3333-4333-8333-333333333333',
        'Mert Kaya',
        'dev.mert@tiershield.io',
        '$2b$10$TestDev456HashPlaceholderForLocalVerificationSeed00003',
        'Freelancer',
        'Dd6QmrcpHEFfEuW1UygHKUFzVDsv2G3KCk6ouxq7Bo1W'
    )
ON CONFLICT (email) DO NOTHING;

INSERT INTO escrows (
    id, escrow_id, title, currency, mint_address, client_id, freelancer_id,
    client_wallet, freelancer_wallet, pda_address,
    total_amount, released_amount, status
)
VALUES
    (
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        '2001',
        'DeFi Analytics & Vault Protocol',
        'USDC',
        '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
        '11111111-1111-4111-8111-111111111111',
        '22222222-2222-4222-8222-222222222222',
        'EKw9qEHSgpxuFyGYXZeqUFrUsaY1s8MLZN5mvM2tdaLc',
        'AazAkiJgCQLF3XiuCpyVdY6rBxY9sK677DrbYpLe6UeC',
        'CKtqJHXrhiqEBPZa9ap3WfRms2NdW6PSFyVgNYKfjcaf',
        6000.0000,
        1500.0000,
        'Active'
    ),
    (
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        '2002',
        'Mobile Wallet Checkout SDK',
        'EURC',
        'HzwqbKZw8HxMN6bF2yFZNrht3c2iXXdi3EscDf54k8aC',
        '11111111-1111-4111-8111-111111111111',
        '33333333-3333-4333-8333-333333333333',
        'EKw9qEHSgpxuFyGYXZeqUFrUsaY1s8MLZN5mvM2tdaLc',
        'Dd6QmrcpHEFfEuW1UygHKUFzVDsv2G3KCk6ouxq7Bo1W',
        'C8XoQQPWQpus2LXCQ5s9XTFcQp9kjDp4JHh2cSfsE8im',
        3500.0000,
        0.0000,
        'Active'
    )
ON CONFLICT (escrow_id) DO NOTHING;

INSERT INTO milestones (escrow_id, milestone_index, title, description, amount, status, deliverable_uri, submitted_at, approved_at)
VALUES
    (
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 0,
        'Protocol Architecture & Vault Accounts',
        'Program state models, PDA vault seeds, and account validation rules.',
        1500.0000, 'Approved', 'https://github.com/tiershield/protocol/pull/1', '2026-11-22T11:00:00Z', '2026-11-23T09:30:00Z'
    ),
    (
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1,
        'Core Escrow Logic & CPI Transfers',
        'Milestone state transitions and direct vault-to-freelancer payout logic.',
        2500.0000, 'Submitted', 'https://github.com/tiershield/protocol/pull/4', '2026-11-26T16:45:00Z', NULL
    ),
    (
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 2,
        'Integration Tests & Devnet Verification',
        'End-to-end test suite and final security verification on Devnet.',
        2000.0000, 'Pending', NULL, NULL, NULL
    ),
    (
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 0,
        'SDK Spec & Wallet Standard Adapter',
        'TypeScript client interface and mobile wallet deep-link adapter.',
        1500.0000, 'Pending', NULL, NULL, NULL
    ),
    (
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 1,
        'Checkout Flow & Unit Test Suite',
        'Interactive checkout components and automated test coverage.',
        2000.0000, 'Pending', NULL, NULL, NULL
    )
ON CONFLICT (escrow_id, milestone_index) DO NOTHING;
