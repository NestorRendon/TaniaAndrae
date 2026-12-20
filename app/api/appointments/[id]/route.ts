import { NextResponse } from "next/server";
import {
  cleanText,
  jsonError,
  readJson,
  routeError
} from "../../../lib/api";
import { expireStaleAppointments } from "../../../lib/appointments";
import { getAuthContext } from "../../../lib/auth";
import { createAdminClient } from "../../../lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const context = await getAuthContext();
    if (!context) return jsonError("Inicia sesión para ver esta cita.", 401);

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Cita inválida.", 404);

    const admin = createAdminClient();
    await expireStaleAppointments(context.user.id);

    const { data: appointment, error } = await admin
      .from("appointments")
      .select(
        "id, patient_id, service_id, service_name, service_duration, city, appointment_date, start_time, end_time, status, patient_notes, admin_notes, payment_method, payment_reference, payment_receipt_path, payment_verified_at, expires_at, created_at"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!appointment) return jsonError("Cita no encontrada.", 404);
    if (appointment.patient_id !== context.user.id) {
      return jsonError("No tienes permiso para ver esta cita.", 403);
    }

    const [serviceResult, settingsResult] = await Promise.all([
      admin
        .from("services")
        .select("price_cop, deposit_cop, description")
        .eq("id", appointment.service_id)
        .maybeSingle(),
      admin
        .from("clinic_settings")
        .select(
          "nequi_number, nequi_holder, bancolombia_account_type, bancolombia_account_number, bancolombia_holder, bancolombia_key, default_deposit_cop, payment_instructions"
        )
        .eq("id", 1)
        .maybeSingle()
    ]);

    if (serviceResult.error) throw serviceResult.error;
    if (settingsResult.error) throw settingsResult.error;

    const settings = settingsResult.data;
    const service = serviceResult.data;
    const defaultDeposit = settings?.default_deposit_cop ?? 0;
    const depositCop =
      service?.deposit_cop === null || service?.deposit_cop === undefined
        ? defaultDeposit
        : service.deposit_cop;

    return NextResponse.json({
      appointment,
      payment: {
        deposit_cop: depositCop,
        price_cop: service?.price_cop ?? null
      },
      settings: settings ?? null
    });
  } catch (error) {
    return routeError(error, "No se pudo cargar la cita.");
  }
}

type PatchBody = { action?: string };

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const context = await getAuthContext();
    if (!context) return jsonError("Inicia sesión para modificar esta cita.", 401);

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Cita inválida.", 404);

    const body = await readJson<PatchBody>(request);
    const action = cleanText(body?.action, 30);
    if (action !== "cancel") return jsonError("Acción no válida.");

    const admin = createAdminClient();
    const { data: appointment, error } = await admin
      .from("appointments")
      .select("id, patient_id, status")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!appointment) return jsonError("Cita no encontrada.", 404);
    if (appointment.patient_id !== context.user.id) {
      return jsonError("No tienes permiso para modificar esta cita.", 403);
    }

    if (appointment.status === "confirmed") {
      return jsonError(
        "Esta cita ya está confirmada. Para cancelarla, escríbele a la Dra. Tania por WhatsApp.",
        409
      );
    }

    if (
      appointment.status !== "pending_payment" &&
      appointment.status !== "pending_confirmation" &&
      appointment.status !== "payment_review"
    ) {
      return jsonError("Esta cita ya no se puede cancelar desde la web.", 409);
    }

    const { error: updateError } = await admin
      .from("appointments")
      .update({ status: "cancelled", expires_at: null })
      .eq("id", id);

    if (updateError) throw updateError;

    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error, "No se pudo cancelar la cita.");
  }
}
