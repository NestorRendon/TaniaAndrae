import { NextResponse } from "next/server";
import { jsonError, routeError } from "../../../lib/api";
import { getAdminContext, getSuperadminContext } from "../../../lib/auth";
import { createAdminClient } from "../../../lib/supabase/admin";

export async function GET() {
  try {
    const adminContext = await getAdminContext();
    if (!adminContext) {
      return jsonError("Inicia sesión como administración.", 401);
    }

    const superadmin = await getSuperadminContext();
    if (!superadmin) {
      return jsonError(
        "Solo el superadmin puede gestionar las cuentas de administración.",
        403
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .select("id, email, full_name, phone, role, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ profiles: data ?? [] });
  } catch (error) {
    return routeError(error, "No se pudieron cargar las cuentas.");
  }
}
