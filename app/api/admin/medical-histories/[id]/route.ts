import { NextResponse } from "next/server";
import { jsonError, readJson, routeError } from "../../../../lib/api";
import { getAdminContext } from "../../../../lib/auth";
import { parseMedicalHistoryInput } from "../../../../lib/medical";
import { createAdminClient } from "../../../../lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const context = await getAdminContext();
    if (!context) {
      return jsonError("Inicia sesión como administración.", 401);
    }

    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      return jsonError("Paciente inválido.", 404);
    }

    const body = await readJson<Record<string, unknown>>(request);
    if (!body) return jsonError("Solicitud inválida.");

    const raw =
      body.medicalHistory && typeof body.medicalHistory === "object"
        ? body.medicalHistory
        : body;
    const parsed = parseMedicalHistoryInput(raw);
    if (parsed.error) return jsonError(parsed.error);

    const admin = createAdminClient();

    const { data: patient, error: patientError } = await admin
      .from("profiles")
      .select("id, role")
      .eq("id", id)
      .maybeSingle();

    if (patientError) throw patientError;
    if (!patient) return jsonError("Paciente no encontrado.", 404);

    if (!parsed.hasAny) {
      const { error } = await admin
        .from("medical_histories")
        .delete()
        .eq("patient_id", id);
      if (error) throw error;
      return NextResponse.json({ medicalHistory: null });
    }

    const { data, error } = await admin
      .from("medical_histories")
      .upsert({ patient_id: id, ...parsed.fields }, { onConflict: "patient_id" })
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({ medicalHistory: data });
  } catch (error) {
    return routeError(error, "No se pudo guardar la historia médica.");
  }
}
