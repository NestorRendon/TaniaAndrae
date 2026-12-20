import { NextResponse } from "next/server";
import { routeError } from "../../lib/api";
import { createAdminClient } from "../../lib/supabase/admin";

export async function GET() {
  try {
    const admin = createAdminClient();
    const [servicesResult, settingsResult] = await Promise.all([
      admin
        .from("services")
        .select(
          "id, name, category, description, duration_minutes, price_cop, deposit_cop, active, sort_order"
        )
        .eq("active", true)
        .order("sort_order")
        .order("name"),
      admin
        .from("clinic_settings")
        .select("default_deposit_cop")
        .eq("id", 1)
        .maybeSingle()
    ]);

    if (servicesResult.error) throw servicesResult.error;
    if (settingsResult.error) throw settingsResult.error;

    const defaultDeposit = settingsResult.data?.default_deposit_cop ?? 0;
    const services = (servicesResult.data ?? []).map((service) => ({
      ...service,
      deposit_effective_cop:
        service.deposit_cop === null || service.deposit_cop === undefined
          ? defaultDeposit
          : service.deposit_cop
    }));

    return NextResponse.json({ services });
  } catch (error) {
    return routeError(error, "No se pudieron cargar los servicios.");
  }
}
