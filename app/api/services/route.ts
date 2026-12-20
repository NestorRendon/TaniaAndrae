import { NextResponse } from "next/server";
import { routeError } from "../../lib/api";
import { createAdminClient } from "../../lib/supabase/admin";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("services")
      .select(
        "id, name, category, description, duration_minutes, price_cop, active, sort_order"
      )
      .eq("active", true)
      .order("sort_order")
      .order("name");

    if (error) throw error;

    return NextResponse.json({ services: data ?? [] });
  } catch (error) {
    return routeError(error, "No se pudieron cargar los servicios.");
  }
}
