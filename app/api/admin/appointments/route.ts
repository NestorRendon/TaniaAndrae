import { NextResponse } from "next/server";
import { getAdminContext } from "../../../lib/auth";
import { createAdminClient } from "../../../lib/supabase/admin";

export async function GET() {
  try {
    const context = await getAdminContext();
    if (!context) {
      return NextResponse.json(
        { error: "Inicia sesión como administración." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    const { data, error } = await admin
      .from("appointments")
      .select(
        "id, patient_id, service_id, service_name, service_duration, city, appointment_date, start_time, end_time, status, patient_notes, admin_notes, created_at, updated_at, profiles(full_name, phone, email), services(name, category)"
      )
      .order("appointment_date", { ascending: false })
      .order("start_time", { ascending: false })
      .limit(1000);

    if (error) throw error;

    return NextResponse.json({ appointments: data ?? [] });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "No se pudieron cargar las citas." },
      { status: 500 }
    );
  }
}
