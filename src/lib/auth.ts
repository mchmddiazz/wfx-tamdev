export interface AdminCheckClient {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => PromiseLike<{ data: unknown; error: unknown }>;
      };
    };
  };
}

/**
 * Verifies whether the given user ID is present in `public.admin_users`.
 * Uses a lazy import for the default Supabase client so unit tests can run
 * in Node without Vite environment variables.
 */
export async function checkIsAdmin(
  userId?: string,
  client?: AdminCheckClient,
): Promise<boolean> {
  if (!userId) return false;

  const resolvedClient: AdminCheckClient =
    client ?? (await import('./supabase')).supabase;

  const { data, error } = await resolvedClient
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('[checkIsAdmin] admin_users lookup failed:', error);
    return false;
  }

  return Boolean(data);
}
