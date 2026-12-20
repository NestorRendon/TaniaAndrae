import { NextResponse } from "next/server";
import {
  buildSlotsForDay,
  type AppointmentBlock
} from "../../lib/availability";
import { routeError } from "../../lib/api";
import {
  addDays,
  getBogotaNow,
  getWeekday,
  WEEKDAYS
} from "../../lib/datetime";
import { createAdminClient } from "../../lib/supabase/admin";

type AppointmentRow = AppointmentBlock & {
  appointment_date: string;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = (searchParams.get("city") ?? "").trim();
  const serviceId = (searchParams.get("serviceId") ?? "").trim();
  const requestedDays = Number(searchParams.get("days") ?? 21);
  const days = Math.min(Math.max(Number.isFinite(requestedDays) ? requestedDays : 21, 1), 31);

  if (!city) {
    return NextResponse.json({ error: "Selecciona una ciudad." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const now = getBogotaNow();
    const endDate = addDays(now.date, days - 1);

    let serviceDuration = 45;
    let serviceFound = false;

    if (serviceId) {
      const { data: service } = await admin
        .from("services")
        .select("id, duration_minutes, active")
        .eq("id", serviceId)
        .maybeSingle();

      if (!service) {
        return NextResponse.json(
          { error: "El servicio seleccionado no existe." },
          { status: 404 }
        );
      }
      serviceFound = true;
      serviceDuration = service.active ? service.duration_minutes : 45;
    }

    const [rulesResult, blocksResult, appointmentsResult] = await Promise.all([
      admin
        .from("availability_rules")
        .select("id, city, weekday, start_time, end_time, slot_minutes, active")
        .eq("city", city)
        .eq("active", true)
        .order("weekday")
        .order("start_time"),
      admin
        .from("blocked_dates")
        .select("blocked_date, city")
        .gte("blocked_date", now.date)
        .lte("blocked_date", endDate),
      admin
        .from("appointments")
        .select("appointment_date, start_time, end_time, status, expires_at")
        .gte("appointment_date", now.date)
        .lte("appointment_date", endDate)
        .in("status", [
          "pending_payment",
          "pending_confirmation",
          "payment_review",
          "confirmed"
        ])
    ]);

    if (rulesResult.error) throw rulesResult.error;
    if (blocksResult.error) throw blocksResult.error;
    if (appointmentsResult.error) throw appointmentsResult.error;

    const rules = rulesResult.data ?? [];
    const blockedDates = new Set(
      (blocksResult.data ?? [])
        .filter((block) => !block.city || block.city === city)
        .map((block) => block.blocked_date as string)
    );

    const appointmentsByDate = new Map<string, AppointmentBlock[]>();
    for (const appointment of (appointmentsResult.data ?? []) as AppointmentRow[]) {
      const list = appointmentsByDate.get(appointment.appointment_date) ?? [];
      list.push(appointment);
      appointmentsByDate.set(appointment.appointment_date, list);
    }

    const availableDays: Array<{
      date: string;
      weekday: number;
      weekdayLabel: string;
      slots: ReturnType<typeof buildSlotsForDay>;
    }> = [];

    if (rules.length > 0) {
      for (let offset = 0; offset < days; offset += 1) {
        const date = addDays(now.date, offset);
        if (blockedDates.has(date)) continue;

        const weekday = getWeekday(date);
        const slots = buildSlotsForDay({
          date,
          rules,
          serviceDuration,
          appointments: appointmentsByDate.get(date) ?? [],
          now
        });

        if (slots.length > 0) {
          availableDays.push({
            date,
            weekday,
            weekdayLabel: WEEKDAYS[weekday],
            slots
          });
        }
      }
    }

    return NextResponse.json({
      configured: rules.length > 0,
      serviceFound,
      days: availableDays
    });
  } catch (error) {
    return routeError(error, "No se pudo consultar la disponibilidad.");
  }
}
