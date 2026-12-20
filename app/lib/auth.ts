import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "./supabase/admin";
import { createSupabaseServerClient } from "./supabase/server";
import type { Profile } from "./types";
import { isAdminRole } from "./types";

export type AuthContext = {
  user: User;
  profile: Profile;
};

export async function getCurrentUser() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return data.user;
  } catch {
    return null;
  }
}

export async function ensureProfile(user: User): Promise<Profile | null> {
  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) return existing as Profile;

  const { data: created, error } = await admin
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email: user.email ?? null,
        full_name: String(user.user_metadata?.full_name ?? ""),
        phone: String(user.user_metadata?.phone ?? ""),
        role: "patient"
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    console.error("No se pudo crear el perfil:", error.message);
    return null;
  }

  return created as Profile;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  try {
    const user = await getCurrentUser();
    if (!user) return null;
    const profile = await ensureProfile(user);
    if (!profile) return null;
    return { user, profile };
  } catch {
    return null;
  }
}

export async function getAdminContext(): Promise<AuthContext | null> {
  const context = await getAuthContext();
  if (!context || !isAdminRole(context.profile.role)) return null;
  return context;
}

export async function getSuperadminContext(): Promise<AuthContext | null> {
  const context = await getAuthContext();
  if (!context || context.profile.role !== "superadmin") return null;
  return context;
}
