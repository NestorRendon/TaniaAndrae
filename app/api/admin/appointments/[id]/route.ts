import { NextResponse } from "next/server";
import {
  cleanText,
  jsonError,
  readJson,
  routeError
} from "../../../../lib/api";
import { appendAdminNote } from "../../../../lib/appointments";
import { getAdminContext } from "../../../../lib/auth";
import { createAdminClient } from "../../../../lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };

type AdminAction = "confirm" | "reject_receipt" | "complete" | "cancel" | "note";

type PatchBody = {
  action?: string;
  adminNotes?: string;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const context = await getAdminContext();
    if (!context) {
      return jsonError("Inicia sesión como administradora.", 401);
    }

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Cita inválida.", 404);

    const body = await readJson<PatchBody>(request);
    const action = cleanText(body?.action, 30) as AdminAction;
    const adminNotes =
      body?.adminNotes === undefined ? undefined : cleanText(body.adminNotes, 1200);

    if (!["confirm", "reject_receipt", "complete", "cancel", "note"].includes(action)) {
      return jsonError("Acción no válida.");
    }

    const admin = createAdminClient();
    const { data: appointment, error } = await admin
      .from("appointments")
      .select(
        "id, status, appointment_date, start_time, end_time, admin_notes, expires_at"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!appointment) return jsonError("Cita no encontrada.", 404);

    let currentStatus = appointment.status;

    if (
      currentStatus === "pending_payment" &&
      appointment.expires_at &&
      new Date(appointment.expires_at).getTime() < Date.now()
    ) {
      currentStatus = "expired";
      await admin.from("appointments").update({ status: "expired" }).eq("id", id);
    }

    const update: Record<string, unknown> = {};

    if (action === "confirm") {
      if (currentStatus === "expired") {
        const { data: overlap, error: overlapError } = await admin
          .from("appointments")
          .select("id")
          .eq("appointment_date", appointment.appointment_date)
          .in("status", [
            "pending_payment",
            "pending_confirmation",
            "payment_review",
            "confirmed"
          ])
          .neq("id", id)
          .lt("start_time", appointment.end_time)
          .gt("end_time", appointment.start_time)
          .limit(1);

        if (overlapError) throw overlapError;
        if (overlap && overlap.length > 0) {
          return jsonError(
            "La reserva venció y ese horario ya fue ocupado por otra paciente. Cancélala y pide reagendar.",
            409
          );
        }
      } else if (
        currentStatus !== "pending_payment" &&
        currentStatus !== "pending_confirmation" &&
        currentStatus !== "payment_review"
      ) {
        return jsonError("Esta cita no se puede confirmar en su estado actual.", 409);
      }

      update.status = "confirmed";
      update.payment_verified_at = new Date().toISOString();
      update.expires_at = null;
    }

    if (action === "reject_receipt") {
      if (currentStatus !== "payment_review") {
        return jsonError("Solo puedes rechazar un comprobante en revisión.", 409);
      }
      update.status = "pending_payment";
      update.payment_verified_at = null;
      update.expires_at = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    }

    if (action === "complete") {
      if (currentStatus !== "confirmed") {
        return jsonError("Solo se puede marcar como atendida una cita confirmada.", 409);
      }
      update.status = "completed";
    }

    if (action === "cancel") {
      if (currentStatus === "completed" || currentStatus === "cancelled") {
        return jsonError("Esta cita ya está cerrada.", 409);
      }
      update.status = "cancelled";
      update.expires_at = null;
    }

    if (adminNotes) {
      const prefix =
        action === "reject_receipt"
          ? "Comprobante rechazado"
          : action === "confirm"
            ? "Pago confirmado"
            : action === "cancel"
              ? "Cita cancelada"
              : action === "complete"
                ? "Cita atendida"
                : "Nota";
      update.admin_notes = appendAdminNote(appointment.admin_notes, adminNotes, prefix);
    }

    if (Object.keys(update).length === 0) {
      return jsonError("Escribe una nota o elige una acción.");
    }

    const { data: updated, error: updateError } = await admin
      .from("appointments")
      .update(update)
      .eq("id", id)
      .select(
        "id, patient_id, service_id, service_name, service_duration, city, appointment_date, start_time, end_time, status, patient_notes, admin_notes, payment_method, payment_reference, payment_receipt_path, payment_verified_at, expires_at, created_at, updated_at, profiles(full_name, phone, email), services(name, category)"
      )
      .single();

    if (updateError) throw updateError;

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    return routeError(error, "No se pudo actualizar la cita.");
  }
}
