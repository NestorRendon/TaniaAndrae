import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { normalizeEnvValue, normalizeSupabaseUrl } from "./config";

export function getAdminConfig() {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = normalizeEnvValue(
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }

  return { url, serviceRoleKey };
}

export function createAdminClient(): SupabaseClient {
  const { url, serviceRoleKey } = getAdminConfig();

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}
