import { NextResponse } from "next/server";
import { cleanText, jsonError, routeError } from "../../../../lib/api";
import { getAuthContext } from "../../../../lib/auth";
import { createAdminClient } from "../../../../lib/supabase/admin";
import type { PaymentMethod } from "../../../../lib/types";

type RouteContext = { params: Promise<{ id: string }> };

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf"
};

async function getOwnedAppointment(
  userId: string,
  appointmentId: string
) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("appointments")
    .select(
      "id, patient_id, status, payment_receipt_path, service_name, appointment_date, start_time"
    )
    .eq("id", appointmentId)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.patient_id !== userId) return null;
  return data;
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const context = await getAuthContext();
    if (!context) return jsonError("Inicia sesión.", 401);

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Cita inválida.", 404);

    const appointment = await getOwnedAppointment(context.user.id, id);
    if (!appointment) return jsonError("Cita no encontrada.", 404);
    if (!appointment.payment_receipt_path) {
      return jsonError("Todavía no has subido un comprobante.", 404);
    }

    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from("comprobantes")
      .createSignedUrl(appointment.payment_receipt_path, 300);

    if (error || !data?.signedUrl) {
      return jsonError("No se pudo abrir el comprobante.", 500);
    }

    return NextResponse.json({ url: data.signedUrl });
  } catch (error) {
    return routeError(error, "No se pudo abrir el comprobante.");
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const context = await getAuthContext();
    if (!context) return jsonError("Inicia sesión.", 401);

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Cita inválida.", 404);

    const appointment = await getOwnedAppointment(context.user.id, id);
    if (!appointment) return jsonError("Cita no encontrada.", 404);

    if (
      appointment.status !== "pending_payment" &&
      appointment.status !== "payment_review"
    ) {
      return jsonError(
        appointment.status === "confirmed"
          ? "Esta cita ya fue confirmada."
          : appointment.status === "pending_confirmation"
            ? "Esta cita no requiere comprobante de pago."
            : "Esta cita ya no permite subir comprobantes.",
        409
      );
    }

    const formData = await request.formData();
    const fileValue = formData.get("file");
    const paymentMethod = cleanText(formData.get("paymentMethod"), 30) as PaymentMethod;
    const paymentReference = cleanText(formData.get("paymentReference"), 80);

    if (paymentMethod !== "bancolombia" && paymentMethod !== "nequi") {
      return jsonError("Selecciona el medio de pago.");
    }

    if (!(fileValue instanceof File) || fileValue.size === 0) {
      return jsonError("Adjunta la imagen o PDF del comprobante.");
    }
    if (fileValue.size > MAX_FILE_BYTES) {
      return jsonError("El archivo supera el máximo de 8 MB.");
    }
    const extension = MIME_EXTENSIONS[fileValue.type];
    if (!extension) {
      return jsonError("Formato no permitido. Usa JPG, PNG, WEBP o PDF.");
    }

    const admin = createAdminClient();
    const buffer = Buffer.from(await fileValue.arrayBuffer());
    const path = `${context.user.id}/${appointment.id}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await admin.storage
      .from("comprobantes")
      .upload(path, buffer, {
        contentType: fileValue.type,
        upsert: false
      });

    if (uploadError) {
      console.error("Error al subir comprobante:", uploadError.message);
      return jsonError("No se pudo subir el comprobante. Inténtalo de nuevo.", 500);
    }

    const { error: updateError } = await admin
      .from("appointments")
      .update({
        status: "payment_review",
        payment_method: paymentMethod,
        payment_reference: paymentReference || null,
        payment_receipt_path: path,
        payment_verified_at: null,
        expires_at: null
      })
      .eq("id", appointment.id)
      .in("status", ["pending_payment", "payment_review"]);

    if (updateError) {
      await admin.storage.from("comprobantes").remove([path]);
      throw updateError;
    }

    if (appointment.payment_receipt_path) {
      await admin.storage
        .from("comprobantes")
        .remove([appointment.payment_receipt_path]);
    }

    return NextResponse.json({ ok: true, status: "payment_review" });
  } catch (error) {
    return routeError(error, "No se pudo guardar el comprobante.");
  }
}
