import { NextResponse } from "next/server";
import {
  cleanText,
  jsonError,
  readJson,
  routeError
} from "../../../lib/api";
import { getAdminContext } from "../../../lib/auth";
import { createAdminClient } from "../../../lib/supabase/admin";

type SettingsBody = {
  nequi_number?: string;
  nequi_holder?: string;
  bancolombia_account_type?: string;
  bancolombia_account_number?: string;
  bancolombia_holder?: string;
  bancolombia_key?: string;
  default_deposit_cop?: number | string;
  payment_instructions?: string;
};

const SELECT_FIELDS =
  "id, nequi_number, nequi_holder, bancolombia_account_type, bancolombia_account_number, bancolombia_holder, bancolombia_key, default_deposit_cop, payment_instructions, updated_at";

export async function GET() {
  try {
    const context = await getAdminContext();
    if (!context) return jsonError("Inicia sesión como administradora.", 401);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("clinic_settings")
      .select(SELECT_FIELDS)
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;
    return NextResponse.json({ settings: data });
  } catch (error) {
    return routeError(error, "No se pudo cargar la configuración de pagos.");
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getAdminContext();
    if (!context) return jsonError("Inicia sesión como administradora.", 401);

    const body = await readJson<SettingsBody>(request);
    if (!body) return jsonError("Solicitud inválida.");

    const deposit = Number(body.default_deposit_cop ?? 0);
    if (!Number.isInteger(deposit) || deposit < 0 || deposit > 100_000_000) {
      return jsonError("La seña por defecto debe ser un número entero válido.");
    }

    const update = {
      nequi_number: cleanText(body.nequi_number, 60),
      nequi_holder: cleanText(body.nequi_holder, 120),
      bancolombia_account_type:
        cleanText(body.bancolombia_account_type, 30) || "Ahorros",
      bancolombia_account_number: cleanText(body.bancolombia_account_number, 60),
      bancolombia_holder: cleanText(body.bancolombia_holder, 120),
      bancolombia_key: cleanText(body.bancolombia_key, 120),
      default_deposit_cop: deposit,
      payment_instructions: cleanText(body.payment_instructions, 1000)
    };

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("clinic_settings")
      .upsert({ id: 1, ...update }, { onConflict: "id" })
      .select(SELECT_FIELDS)
      .single();

    if (error) throw error;
    return NextResponse.json({ settings: data });
  } catch (error) {
    return routeError(error, "No se pudo guardar la configuración de pagos.");
  }
}
