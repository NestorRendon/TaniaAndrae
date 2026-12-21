import { NextResponse } from "next/server";
import { jsonError, readJson, routeError } from "../../lib/api";
import { getAuthContext } from "../../lib/auth";
import { parseMedicalBasicInput } from "../../lib/medical";
import { createAdminClient } from "../../lib/supabase/admin";

export async function GET() {
  try {
    const context = await getAuthContext();
    if (!context) {
      return jsonError("Inicia sesión para ver tu historia médica.", 401);
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("medical_histories")
      .select("*")
      .eq("patient_id", context.user.id)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({ medicalHistory: data ?? null });
  } catch (error) {
    return routeError(error, "No se pudo cargar tu historia médica.");
  }
}

export async function PUT(request: Request) {
  try {
    const context = await getAuthContext();
    if (!context) {
      return jsonError("Inicia sesión para guardar tu historia médica.", 401);
    }

    const body = await readJson<Record<string, unknown>>(request);
    if (!body) return jsonError("Solicitud inválida.");

    const raw =
      body.medicalHistory && typeof body.medicalHistory === "object"
        ? body.medicalHistory
        : body;
    const parsed = parseMedicalBasicInput(raw);
    if (parsed.error) return jsonError(parsed.error);

    const admin = createAdminClient();

    if (!parsed.hasAny) {
      const { data: existing, error: existingError } = await admin
        .from("medical_histories")
        .select("patient_id")
        .eq("patient_id", context.user.id)
        .maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return NextResponse.json({ medicalHistory: null });

      const { data, error } = await admin
        .from("medical_histories")
        .update(parsed.fields)
        .eq("patient_id", context.user.id)
        .select("*")
        .single();
      if (error) throw error;
      return NextResponse.json({ medicalHistory: data });
    }

    const { data, error } = await admin
      .from("medical_histories")
      .upsert(
        { patient_id: context.user.id, ...parsed.fields },
        { onConflict: "patient_id" }
      )
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({ medicalHistory: data });
  } catch (error) {
    return routeError(error, "No se pudo guardar tu historia médica.");
  }
}
