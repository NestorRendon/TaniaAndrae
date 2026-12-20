import { NextResponse } from "next/server";
import { jsonError, routeError } from "../../../../../lib/api";
import { getAdminContext } from "../../../../../lib/auth";
import { createAdminClient } from "../../../../../lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const context = await getAdminContext();
    if (!context) {
      return jsonError("Inicia sesión como administradora.", 401);
    }

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Cita inválida.", 404);

    const admin = createAdminClient();
    const { data: appointment, error } = await admin
      .from("appointments")
      .select("payment_receipt_path")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!appointment) return jsonError("Cita no encontrada.", 404);
    if (!appointment.payment_receipt_path) {
      return jsonError("Esta cita no tiene comprobante.", 404);
    }

    const { data, error: signError } = await admin.storage
      .from("comprobantes")
      .createSignedUrl(appointment.payment_receipt_path, 300);

    if (signError || !data?.signedUrl) {
      return jsonError("No se pudo abrir el comprobante.", 500);
    }

    return NextResponse.json({ url: data.signedUrl });
  } catch (error) {
    return routeError(error, "No se pudo abrir el comprobante.");
  }
}
