import { getSupabase } from '../../config/supabase.js';

export type UserRole = 'renter' | 'owner' | 'admin';

/** Public shape of a user profile returned by the API. */
export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isVerified: boolean;
  avatarPath: string | null;
  createdAt: string;
}

interface ProfileRow {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  is_verified: boolean;
  avatar_path: string | null;
  deleted_at: string | null;
  created_at: string;
}

export interface ProfileRecord {
  profile: UserProfile;
  isDeleted: boolean;
}

const PROFILE_COLUMNS = 'id, full_name, phone, role, is_verified, avatar_path, deleted_at, created_at';

/** Loads a profile by user id (null if it doesn't exist). */
export const findProfileById = async (id: string, email: string | null): Promise<ProfileRecord | null> => {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', id)
    .maybeSingle<ProfileRow>();

  if (error) throw error;
  if (!data) return null;

  return {
    isDeleted: data.deleted_at !== null,
    profile: {
      id: data.id,
      email,
      fullName: data.full_name,
      phone: data.phone,
      role: data.role,
      isVerified: data.is_verified,
      avatarPath: data.avatar_path,
      createdAt: data.created_at,
    },
  };
};

/** Finds who (if anyone) uses a phone number, including removed accounts. */
export const findPhoneUsage = async (phone: string): Promise<'none' | 'active' | 'removed'> => {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('deleted_at')
    .eq('phone', phone)
    .maybeSingle<{ deleted_at: string | null }>();

  if (error) throw error;
  if (!data) return 'none';
  return data.deleted_at ? 'removed' : 'active';
};
