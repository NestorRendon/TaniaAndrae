import { NextResponse } from "next/server";
import {
  cleanText,
  jsonError,
  readJson,
  routeError
} from "../../../lib/api";
import { getAdminContext } from "../../../lib/auth";
import { timeToMinutes } from "../../../lib/datetime";
import { createAdminClient } from "../../../lib/supabase/admin";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function GET() {
  try {
    const context = await getAdminContext();
    if (!context) return jsonError("Inicia sesión como administradora.", 401);

    const admin = createAdminClient();
    const [rulesResult, blocksResult] = await Promise.all([
      admin
        .from("availability_rules")
        .select("id, city, weekday, start_time, end_time, slot_minutes, active")
        .order("city")
        .order("weekday")
        .order("start_time"),
      admin
        .from("blocked_dates")
        .select("id, blocked_date, city, reason")
        .order("blocked_date")
    ]);

    if (rulesResult.error) throw rulesResult.error;
    if (blocksResult.error) throw blocksResult.error;

    return NextResponse.json({
      rules: rulesResult.data ?? [],
      blocks: blocksResult.data ?? []
    });
  } catch (error) {
    return routeError(error, "No se pudo cargar la disponibilidad.");
  }
}

type AvailabilityBody = {
  kind?: "rule" | "block";
  city?: string;
  weekday?: number;
  start_time?: string;
  end_time?: string;
  slot_minutes?: number;
  blocked_date?: string;
  reason?: string;
};

export async function POST(request: Request) {
  try {
    const context = await getAdminContext();
    if (!context) return jsonError("Inicia sesión como administradora.", 401);

    const body = await readJson<AvailabilityBody>(request);
    if (!body) return jsonError("Solicitud inválida.");

    const admin = createAdminClient();

    if (body.kind === "block") {
      const blockedDate = cleanText(body.blocked_date, 10);
      const city = cleanText(body.city, 60) || null;
      const reason = cleanText(body.reason, 200) || null;

      if (!isValidDate(blockedDate)) return jsonError("Selecciona una fecha válida.");

      const { data, error } = await admin
        .from("blocked_dates")
        .insert({ blocked_date: blockedDate, city, reason })
        .select("id, blocked_date, city, reason")
        .single();

      if (error) throw error;
      return NextResponse.json({ block: data }, { status: 201 });
    }

    const city = cleanText(body.city, 60);
    const weekday = Number(body.weekday);
    const startTime = cleanText(body.start_time, 5);
    const endTime = cleanText(body.end_time, 5);
    const slotMinutes = Number(body.slot_minutes ?? 60);

    if (!city) return jsonError("Escribe la ciudad.");
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
      return jsonError("Selecciona un día de la semana válido.");
    }
    if (!TIME_REGEX.test(startTime) || !TIME_REGEX.test(endTime)) {
      return jsonError("Usa horas en formato HH:MM.");
    }
    if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
      return jsonError("La hora de inicio debe ser menor que la hora de fin.");
    }
    if (!Number.isInteger(slotMinutes) || slotMinutes < 15 || slotMinutes > 240) {
      return jsonError("El intervalo debe estar entre 15 y 240 minutos.");
    }

    const { data, error } = await admin
      .from("availability_rules")
      .insert({
        city,
        weekday,
        start_time: startTime,
        end_time: endTime,
        slot_minutes: slotMinutes,
        active: true
      })
      .select("id, city, weekday, start_time, end_time, slot_minutes, active")
      .single();

    if (error) throw error;
    return NextResponse.json({ rule: data }, { status: 201 });
  } catch (error) {
    return routeError(error, "No se pudo guardar la disponibilidad.");
  }
}

export async function DELETE(request: Request) {
  try {
    const context = await getAdminContext();
    if (!context) return jsonError("Inicia sesión como administradora.", 401);

    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") ?? "").trim();
    const kind = searchParams.get("kind");

    if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError("Registro inválido.");
    if (kind !== "rule" && kind !== "block") return jsonError("Tipo inválido.");

    const admin = createAdminClient();
    const table = kind === "rule" ? "availability_rules" : "blocked_dates";
    const { error } = await admin.from(table).delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error, "No se pudo eliminar el registro.");
  }
}
