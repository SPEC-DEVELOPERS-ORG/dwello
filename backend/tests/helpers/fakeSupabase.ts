import { AuthApiError } from '@supabase/supabase-js';
import { vi } from 'vitest';

/**
 * In-memory stand-in for the Supabase clients used by the backend, so auth
 * flows can be tested without a real Supabase project.
 */
export interface FakeProfileRow {
  id: string;
  full_name: string;
  phone: string | null;
  role: 'renter' | 'owner' | 'admin';
  is_verified: boolean;
  avatar_path: string | null;
  deleted_at: string | null;
  created_at: string;
}

interface FakeUser {
  id: string;
  email: string;
  password: string;
  confirmed: boolean;
  metadata: Record<string, unknown>;
}

export const state = {
  users: [] as FakeUser[],
  profiles: [] as FakeProfileRow[],
  /** access token -> user id */
  tokens: new Map<string, string>(),
  /** refresh token -> user id */
  refreshTokens: new Map<string, string>(),
  /** emailed reset token -> user id */
  resetTokens: new Map<string, string>(),
  emailConfirmation: false,
  revoked: [] as string[],
  /** user ids banned in Supabase Auth */
  banned: new Set<string>(),
  /** storage path -> uploaded file */
  files: new Map<string, { body: Buffer; contentType?: string }>(),
};

let counter = 0;

export const resetFakeSupabase = () => {
  state.users = [];
  state.profiles = [];
  state.tokens.clear();
  state.refreshTokens.clear();
  state.resetTokens.clear();
  state.emailConfirmation = false;
  state.revoked = [];
  state.banned.clear();
  state.files.clear();
  counter = 0;
};

const uuid = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;

const issueSession = (user: FakeUser) => {
  const access = `access-${user.id}-${++counter}`;
  const refresh = `refresh-${user.id}-${counter}`;
  state.tokens.set(access, user.id);
  state.refreshTokens.set(refresh, user.id);
  return {
    access_token: access,
    refresh_token: refresh,
    expires_in: 3600,
    expires_at: 1_900_000_000,
    token_type: 'bearer',
    user: { id: user.id, email: user.email },
  };
};

/** Mirrors the handle_new_user trigger in the migration. */
const createProfile = (user: FakeUser) => {
  const m = user.metadata;
  state.profiles.push({
    id: user.id,
    full_name: String(m.full_name ?? ''),
    phone: (m.phone as string | undefined) ?? null,
    role: m.role === 'owner' ? 'owner' : 'renter',
    is_verified: false,
    avatar_path: null,
    deleted_at: null,
    created_at: '2026-12-19T00:00:00.000Z',
  });
};

/** Adds a confirmed user + profile directly (test setup). */
export const seedUser = (
  email: string,
  password: string,
  profile: Partial<FakeProfileRow> = {},
): FakeUser => {
  const user: FakeUser = { id: uuid(), email, password, confirmed: true, metadata: {} };
  state.users.push(user);
  createProfile(user);
  Object.assign(state.profiles.at(-1)!, profile);
  return user;
};

/** Returns a valid access token for a seeded user. */
export const tokenFor = (user: FakeUser) => issueSession(user).access_token;

const authError = (message: string, status: number, code: string) => new AuthApiError(message, status, code);

const profilesQuery = () => {
  const filters: [string, unknown][] = [];
  const builder = {
    select: () => builder,
    update: (values: Partial<FakeProfileRow>) => {
      const update = {
        eq: (column: string, value: unknown) => {
          filters.push([column, value]);
          return update;
        },
        is: async (column: string, value: unknown) => {
          filters.push([column, value]);
          const row = state.profiles.find((p) => filters.every(([c, v]) => p[c as keyof FakeProfileRow] === v));
          // Like the unique index on profiles.phone.
          if (values.phone && state.profiles.some((p) => p !== row && p.phone === values.phone)) {
            return { error: { code: '23505', message: 'duplicate key' } };
          }
          if (row) Object.assign(row, Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined)));
          return { error: null };
        },
      };
      return update;
    },
    eq: (column: string, value: unknown) => {
      filters.push([column, value]);
      return builder;
    },
    maybeSingle: async () => ({
      data:
        state.profiles.find((row) =>
          filters.every(([column, value]) => row[column as keyof FakeProfileRow] === value),
        ) ?? null,
      error: null,
    }),
  };
  return builder;
};

export const adminClient = {
  from: vi.fn((table: string) => {
    if (table !== 'profiles') throw new Error(`fake supabase: table ${table} not implemented`);
    return profilesQuery();
  }),
  storage: {
    from: (bucket: string) => ({
      getPublicUrl: (path: string) => ({ data: { publicUrl: `https://storage.test/${bucket}/${path}` } }),
      upload: async (path: string, body: Buffer, options?: { contentType?: string }) => {
        state.files.set(path, { body, contentType: options?.contentType });
        return { data: { path }, error: null };
      },
      remove: async (paths: string[]) => {
        for (const path of paths) state.files.delete(path);
        return { data: [], error: null };
      },
    }),
  },
  auth: {
    getUser: vi.fn(async (token: string) => {
      const userId = state.tokens.get(token);
      const user = state.users.find((u) => u.id === userId);
      // Like Supabase: a ban also blocks access tokens that have not expired yet.
      if (user && state.banned.has(user.id)) {
        return { data: { user: null }, error: authError('User is banned', 403, 'user_banned') };
      }
      return user
        ? { data: { user: { id: user.id, email: user.email } }, error: null }
        : { data: { user: null }, error: authError('invalid JWT', 401, 'bad_jwt') };
    }),
    admin: {
      updateUserById: vi.fn(async (id: string, { password }: { password: string }) => {
        state.users.find((u) => u.id === id)!.password = password;
        return { data: {}, error: null };
      }),
      signOut: vi.fn(async (token: string) => {
        const userId = state.tokens.get(token);
        for (const [t, id] of state.tokens) if (id === userId) state.tokens.delete(t);
        for (const [t, id] of state.refreshTokens) if (id === userId) state.refreshTokens.delete(t);
        state.revoked.push(token);
        return { data: null, error: null };
      }),
    },
  },
};

export const authClient = {
  auth: {
    signUp: vi.fn(async ({ email, password, options }: { email: string; password: string; options?: { data?: Record<string, unknown> } }) => {
      if (state.users.some((u) => u.email === email)) {
        if (state.emailConfirmation) {
          // Supabase hides existing emails when confirmation is on.
          return { data: { user: { id: uuid() }, session: null }, error: null };
        }
        return { data: { user: null, session: null }, error: authError('User already registered', 422, 'user_already_exists') };
      }
      const user: FakeUser = { id: uuid(), email, password, confirmed: !state.emailConfirmation, metadata: options?.data ?? {} };
      state.users.push(user);
      createProfile(user);
      return { data: { user: { id: user.id, email }, session: user.confirmed ? issueSession(user) : null }, error: null };
    }),
    signInWithPassword: vi.fn(async ({ email, password }: { email: string; password: string }) => {
      const user = state.users.find((u) => u.email === email && u.password === password);
      if (!user) return { data: { user: null, session: null }, error: authError('Invalid login credentials', 400, 'invalid_credentials') };
      if (!user.confirmed) return { data: { user: null, session: null }, error: authError('Email not confirmed', 400, 'email_not_confirmed') };
      return { data: { user: { id: user.id, email }, session: issueSession(user) }, error: null };
    }),
    resetPasswordForEmail: vi.fn(async (email: string): Promise<{ data: object; error: AuthApiError | null }> => {
      const user = state.users.find((u) => u.email === email);
      if (user) state.resetTokens.set(`reset-${user.id}`, user.id);
      return { data: {}, error: null };
    }),
    verifyOtp: vi.fn(async ({ token_hash }: { token_hash: string; type: string }) => {
      const user = state.users.find((u) => u.id === state.resetTokens.get(token_hash));
      state.resetTokens.delete(token_hash);
      if (!user) return { data: { user: null, session: null }, error: authError('Email link is invalid or has expired', 403, 'otp_expired') };
      return { data: { user: { id: user.id, email: user.email }, session: issueSession(user) }, error: null };
    }),
    refreshSession: vi.fn(async ({ refresh_token }: { refresh_token: string }) => {
      const userId = state.refreshTokens.get(refresh_token);
      const user = state.users.find((u) => u.id === userId);
      if (!user) return { data: { user: null, session: null }, error: authError('Invalid Refresh Token', 400, 'refresh_token_not_found') };
      state.refreshTokens.delete(refresh_token);
      return { data: { user: { id: user.id, email: user.email }, session: issueSession(user) }, error: null };
    }),
  },
};
