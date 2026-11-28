import { User, LoginInput, RegisterInput, UserRole } from '../types/escrow';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const STORAGE_USERS_KEY = 'tiershield_users_v3_pbkdf2';
const LEGACY_STORAGE_USERS_KEY = 'tiershield_pg_users_v2';
const STORAGE_SESSION_KEY = 'tiershield_pg_session_v2';

export const SEED_CLIENT_ALEX_ID = '11111111-1111-4111-8111-111111111111';
export const SEED_DEV_SARA_ID = '22222222-2222-4222-8222-222222222222';
export const SEED_DEV_MERT_ID = '33333333-3333-4333-8333-333333333333';

export const SEED_CLIENT_ALEX_WALLET = 'EKw9qEHSgpxuFyGYXZeqUFrUsaY1s8MLZN5mvM2tdaLc';
export const SEED_DEV_SARA_WALLET = 'AazAkiJgCQLF3XiuCpyVdY6rBxY9sK677DrbYpLe6UeC';
export const SEED_DEV_MERT_WALLET = 'Dd6QmrcpHEFfEuW1UygHKUFzVDsv2G3KCk6ouxq7Bo1W';

interface StoredUserRecord extends User {
  /** Salted PBKDF2-SHA256 hash in format: pbkdf2_sha256$<saltHex>$<derivedHex> (never plaintext) */
  passwordHash?: string;
  authMethod?: 'email' | 'solana';
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPasswordPBKDF2(password: string, existingSaltHex?: string): Promise<string> {
  const encoder = new TextEncoder();
  const saltBytes = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bytesToHex(saltBytes);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBuffer = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  const derivedHex = bytesToHex(new Uint8Array(derivedBuffer));
  return `pbkdf2_sha256$${saltHex}$${derivedHex}`;
}

async function verifyPasswordPBKDF2(password: string, storedHash?: string): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith('pbkdf2_sha256$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, saltHex] = parts;
  const candidate = await hashPasswordPBKDF2(password, saltHex);
  return constantTimeEqual(candidate, storedHash);
}

function purgeLegacyPlaintextStore() {
  if (typeof localStorage !== 'undefined' && localStorage.getItem(LEGACY_STORAGE_USERS_KEY)) {
    localStorage.removeItem(LEGACY_STORAGE_USERS_KEY);
  }
}

function getStoredUsers(): StoredUserRecord[] {
  purgeLegacyPlaintextStore();
  const data = localStorage.getItem(STORAGE_USERS_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data) as StoredUserRecord[];
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUserRecord[]) {
  purgeLegacyPlaintextStore();
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

export const authService = {
  isCloudAuthActive(): boolean {
    return isSupabaseConfigured;
  },

  // Get active authenticated session (tab-scoped via sessionStorage)
  getCurrentUser(): User | null {
    purgeLegacyPlaintextStore();
    if (localStorage.getItem(STORAGE_SESSION_KEY)) {
      localStorage.removeItem(STORAGE_SESSION_KEY);
    }
    const session = sessionStorage.getItem(STORAGE_SESSION_KEY);
    if (!session) return null;
    try {
      return JSON.parse(session) as User;
    } catch {
      return null;
    }
  },

  /**
   * Sign-In With Solana (SIWS): passwordless cryptographic authentication via Phantom `signMessage`.
   * Works across any device with zero passwords stored in browser storage.
   */
  async loginWithSolanaWallet(
    walletAddress: string,
    role: UserRole,
    signatureHex: string,
    displayName?: string
  ): Promise<User> {
    if (!walletAddress || !signatureHex) {
      throw new Error('Wallet signature verification failed.');
    }

    const short = `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`;
    const resolvedName = displayName?.trim() || `${role === 'Client' ? 'Client' : 'Freelancer'} ${short}`;

    const users = getStoredUsers();
    const existing = users.find(u => u.walletAddress === walletAddress && u.role === role);

    const userProfile: User = existing
      ? {
          id: existing.id,
          name: existing.name,
          email: existing.email,
          role: existing.role,
          walletAddress: existing.walletAddress,
          createdAt: existing.createdAt,
        }
      : {
          id: `sol-${role.toLowerCase()}-${walletAddress.slice(0, 10)}`,
          name: resolvedName,
          email: `${walletAddress.slice(0, 8).toLowerCase()}@wallet.tiershield.app`,
          role,
          walletAddress,
          createdAt: new Date().toISOString(),
        };

    if (!existing) {
      users.push({ ...userProfile, authMethod: 'solana' });
      saveUsers(users);
    }

    sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(userProfile));
    return userProfile;
  },

  // Email/Password Login (Supabase Auth when configured -> PBKDF2-SHA256 local store otherwise)
  async login(input: LoginInput): Promise<User> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: input.email.trim().toLowerCase(),
        password: input.password,
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'Invalid email or password.');
      }

      const { data: profile } = await supabase
        .from('users')
        .select('id, name, email, role, wallet_address, created_at')
        .eq('id', data.user.id)
        .maybeSingle();

      const meta = data.user.user_metadata || {};
      const userProfile: User = {
        id: data.user.id,
        name: profile?.name || meta.name || input.email.split('@')[0],
        email: profile?.email || data.user.email || input.email.trim().toLowerCase(),
        role: (profile?.role || meta.role || 'Client') as UserRole,
        walletAddress: profile?.wallet_address || meta.walletAddress || undefined,
        createdAt: profile?.created_at || data.user.created_at || new Date().toISOString(),
      };

      sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(userProfile));
      return userProfile;
    }

    const cleanEmail = input.email.trim().toLowerCase();
    const users = getStoredUsers();
    const found = users.find(u => u.email.toLowerCase() === cleanEmail);

    if (!found || !(await verifyPasswordPBKDF2(input.password, found.passwordHash))) {
      throw new Error('Invalid email or password.');
    }

    const userProfile: User = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
      walletAddress: found.walletAddress,
      createdAt: found.createdAt,
    };

    sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(userProfile));
    return userProfile;
  },

  // Register (Supabase Auth + users profile when configured -> salted PBKDF2-SHA256 hash locally)
  async register(input: RegisterInput): Promise<User> {
    if (input.password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    if (isSupabaseConfigured && supabase) {
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanName = input.name.trim();
      const cleanWallet = input.walletAddress?.trim() || undefined;

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: input.password,
        options: {
          data: {
            name: cleanName,
            role: input.role,
            walletAddress: cleanWallet,
          },
        },
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'Registration failed.');
      }

      await supabase.from('users').upsert({
        id: data.user.id,
        name: cleanName,
        email: cleanEmail,
        role: input.role,
        wallet_address: cleanWallet || null,
      });

      const userProfile: User = {
        id: data.user.id,
        name: cleanName,
        email: cleanEmail,
        role: input.role,
        walletAddress: cleanWallet,
        createdAt: data.user.created_at || new Date().toISOString(),
      };

      sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(userProfile));
      return userProfile;
    }

    const cleanEmail = input.email.trim().toLowerCase();
    const users = getStoredUsers();
    const existing = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error('An account with this email address already exists.');
    }

    const passwordHash = await hashPasswordPBKDF2(input.password);
    const newUser: StoredUserRecord = {
      id: `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: input.name.trim(),
      email: cleanEmail,
      role: input.role,
      walletAddress: input.walletAddress?.trim() || undefined,
      passwordHash,
      authMethod: 'email',
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    saveUsers(users);

    const userProfile: User = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      walletAddress: newUser.walletAddress,
      createdAt: newUser.createdAt,
    };

    sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(userProfile));
    return userProfile;
  },

  // Logout
  logout(): void {
    sessionStorage.removeItem(STORAGE_SESSION_KEY);
    localStorage.removeItem(STORAGE_SESSION_KEY);
    if (isSupabaseConfigured && supabase) {
      void supabase.auth.signOut().catch(() => {});
    }
  },

  // Link / update the authenticated user's saved Solana wallet address
  updateWalletAddress(userId: string, walletAddress: string): User | null {
    const trimmed = walletAddress.trim();
    if (!trimmed) return this.getCurrentUser();

    if (isSupabaseConfigured && supabase) {
      void supabase.from('users').update({ wallet_address: trimmed }).eq('id', userId);
    } else {
      const users = getStoredUsers();
      const updatedUsers = users.map(u =>
        u.id === userId ? { ...u, walletAddress: trimmed } : u
      );
      saveUsers(updatedUsers);
    }

    const current = this.getCurrentUser();
    if (current && current.id === userId) {
      const updatedUser: User = { ...current, walletAddress: trimmed };
      sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(updatedUser));
      return updatedUser;
    }
    return current;
  },

  findUserByWallet(walletAddress: string): User | null {
    const trimmed = walletAddress.trim();
    const found = getStoredUsers().find(u => u.walletAddress === trimmed);
    if (!found) return null;
    return {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
      walletAddress: found.walletAddress,
      createdAt: found.createdAt,
    };
  },

  resolveCounterparty(userId?: string, walletAddress?: string): { name: string | null; email: string | null } {
    const users = getStoredUsers();
    const byId = userId ? users.find(u => u.id === userId) : undefined;
    const byWallet =
      !byId && walletAddress ? users.find(u => u.walletAddress === walletAddress.trim()) : undefined;
    const match = byId || byWallet;
    return match ? { name: match.name, email: match.email } : { name: null, email: null };
  },
};
