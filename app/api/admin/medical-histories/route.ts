import { NextResponse } from "next/server";
import { jsonError, routeError } from "../../../lib/api";
import { getAdminContext } from "../../../lib/auth";
import { createAdminClient } from "../../../lib/supabase/admin";

export async function GET() {
  try {
    const context = await getAdminContext();
    if (!context) {
      return jsonError("Inicia sesión como administración.", 401);
    }

    const admin = createAdminClient();

    const [profilesResult, historiesResult] = await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, email, phone, created_at")
        .eq("role", "patient")
        .order("full_name", { ascending: true }),
      admin.from("medical_histories").select("*")
    ]);

    if (profilesResult.error) throw profilesResult.error;
    if (historiesResult.error) throw historiesResult.error;

    const historiesByPatient = new Map(
      (historiesResult.data ?? []).map((history) => [
        history.patient_id as string,
        history
      ])
    );

    const patients = (profilesResult.data ?? []).map((profile) => ({
      ...profile,
      history: historiesByPatient.get(profile.id) ?? null
    }));

    return NextResponse.json({ patients });
  } catch (error) {
    return routeError(error, "No se pudieron cargar las historias médicas.");
  }
}
