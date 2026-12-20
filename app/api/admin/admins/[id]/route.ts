import { NextResponse } from "next/server";
import { cleanText, jsonError, readJson, routeError } from "../../../../lib/api";
import { getAdminContext, getSuperadminContext } from "../../../../lib/auth";
import { createAdminClient } from "../../../../lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };

type Body = {
  role?: string;
};

export async function PATCH(request: Request, { params }: RouteContext) {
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

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Cuenta inválida.", 404);

    const body = await readJson<Body>(request);
    const role = cleanText(body?.role, 20);
    if (role !== "admin" && role !== "patient") {
      return jsonError("El rol debe ser admin o patient.");
    }

    if (id === superadmin.user.id) {
      return jsonError("No puedes cambiar tu propio rol de superadmin.", 403);
    }

    const admin = createAdminClient();
    const { data: target, error: readError } = await admin
      .from("profiles")
      .select("id, email, full_name, phone, role, created_at")
      .eq("id", id)
      .maybeSingle();

    if (readError) throw readError;
    if (!target) return jsonError("Cuenta no encontrada.", 404);
    if (target.role === "superadmin") {
      return jsonError(
        "El rol superadmin solo se cambia directamente en Supabase.",
        403
      );
    }

    const { data: updated, error: updateError } = await admin
      .from("profiles")
      .update({ role })
      .eq("id", id)
      .select("id, email, full_name, phone, role, created_at")
      .single();

    if (updateError) throw updateError;
    return NextResponse.json({ profile: updated });
  } catch (error) {
    return routeError(error, "No se pudo actualizar la cuenta.");
  }
}
