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

type AdminAction = "confirm" | "complete" | "cancel" | "note";

type PatchBody = {
  action?: string;
  adminNotes?: string;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const context = await getAdminContext();
    if (!context) {
      return jsonError("Inicia sesión como administración.", 401);
    }

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Cita inválida.", 404);

    const body = await readJson<PatchBody>(request);
    const action = cleanText(body?.action, 30) as AdminAction;
    const adminNotes =
      body?.adminNotes === undefined ? undefined : cleanText(body.adminNotes, 1200);

    if (!["confirm", "complete", "cancel", "note"].includes(action)) {
      return jsonError("Acción no válida.");
    }

    const admin = createAdminClient();
    const { data: appointment, error } = await admin
      .from("appointments")
      .select("id, status, admin_notes")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!appointment) return jsonError("Cita no encontrada.", 404);

    const currentStatus = appointment.status;
    const update: Record<string, unknown> = {};

    if (action === "confirm") {
      if (currentStatus !== "pending_confirmation") {
        return jsonError("Esta cita no se puede confirmar en su estado actual.", 409);
      }
      update.status = "confirmed";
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
    }

    if (adminNotes) {
      const prefix =
        action === "confirm"
          ? "Cita confirmada"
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
        "id, patient_id, service_id, service_name, service_duration, city, appointment_date, start_time, end_time, status, patient_notes, admin_notes, created_at, updated_at, profiles(full_name, phone, email), services(name, category)"
      )
      .single();

    if (updateError) throw updateError;

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    return routeError(error, "No se pudo actualizar la cita.");
  }
}
