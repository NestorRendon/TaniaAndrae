import { NextResponse } from "next/server";
import {
  cleanText,
  jsonError,
  readJson,
  routeError
} from "../../lib/api";
import { getAuthContext } from "../../lib/auth";
import { parseMedicalHistoryInput } from "../../lib/medical";
import { createAdminClient } from "../../lib/supabase/admin";

export async function GET() {
  try {
    const context = await getAuthContext();
    if (!context) return jsonError("Inicia sesión para ver tus citas.", 401);

    const admin = createAdminClient();

    const { data, error } = await admin
      .from("appointments")
      .select(
        "id, service_id, service_name, service_duration, city, appointment_date, start_time, end_time, status, patient_notes, admin_notes, created_at"
      )
      .eq("patient_id", context.user.id)
      .order("appointment_date", { ascending: false })
      .order("start_time", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ appointments: data ?? [] });
  } catch (error) {
    return routeError(error, "No se pudieron cargar tus citas.");
  }
}

type CreateAppointmentBody = {
  serviceId?: string;
  city?: string;
  date?: string;
  start?: string;
  notes?: string;
  fullName?: string;
  phone?: string;
  medicalHistory?: unknown;
};

export async function POST(request: Request) {
  try {
    const context = await getAuthContext();
    if (!context) {
      return jsonError("Inicia sesión o crea tu cuenta para reservar tu cita.", 401);
    }

    const body = await readJson<CreateAppointmentBody>(request);
    if (!body) return jsonError("Solicitud inválida.");

    const serviceId = cleanText(body.serviceId, 64);
    const city = cleanText(body.city, 80);
    const date = cleanText(body.date, 10);
    const start = cleanText(body.start, 5);
    const notes = cleanText(body.notes, 1000);
    const fullName = cleanText(body.fullName, 120);
    const phone = cleanText(body.phone, 30);

    if (!/^[0-9a-f-]{36}$/i.test(serviceId)) {
      return jsonError("Selecciona un servicio.");
    }
    if (!city) return jsonError("Selecciona una ciudad.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return jsonError("Selecciona una fecha.");
    }
    if (!/^\d{2}:\d{2}$/.test(start)) {
      return jsonError("Selecciona una hora.");
    }
    if (fullName.length < 2) return jsonError("Escribe tu nombre completo.");
    if (phone.replace(/\D/g, "").length < 7) {
      return jsonError("Escribe un número de WhatsApp válido.");
    }

    const medicalHistory =
      body.medicalHistory === undefined
        ? null
        : parseMedicalHistoryInput(body.medicalHistory);
    if (medicalHistory?.error) return jsonError(medicalHistory.error);

    const admin = createAdminClient();

    const { error: profileError } = await admin
      .from("profiles")
      .update({ full_name: fullName, phone })
      .eq("id", context.user.id);

    if (profileError) throw profileError;

    const { data, error } = await admin.rpc("book_appointment", {
      p_patient_id: context.user.id,
      p_service_id: serviceId,
      p_city: city,
      p_date: date,
      p_start: start,
      p_notes: notes || null
    });

    if (error) {
      console.error("Error al reservar:", error.message);
      const knownMessages = [
        "Sesión no válida",
        "Selecciona",
        "La fecha y hora",
        "No hay atención",
        "El horario seleccionado",
        "Ese horario acaba",
        "El servicio seleccionado"
      ];
      if (knownMessages.some((fragment) => error.message.includes(fragment))) {
        return jsonError(error.message, 409);
      }
      return jsonError(
        "No se pudo guardar la cita. Intenta con otro horario.",
        409
      );
    }

    const appointment = Array.isArray(data) ? data[0] : data;

    let medicalHistorySaved = false;
    if (medicalHistory?.hasAny) {
      const { error: historyError } = await admin
        .from("medical_histories")
        .upsert(
          { patient_id: context.user.id, ...medicalHistory.fields },
          { onConflict: "patient_id" }
        );

      if (historyError) {
        console.error("No se pudo guardar la historia médica:", historyError.message);
      } else {
        medicalHistorySaved = true;
      }
    }

    return NextResponse.json(
      { appointment, medicalHistorySaved },
      { status: 201 }
    );
  } catch (error) {
    return routeError(error, "No se pudo crear la cita.");
  }
}
