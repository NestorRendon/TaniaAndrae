import { NextResponse } from "next/server";
import { cleanText, jsonError, readJson, routeError } from "../../../lib/api";
import { getAdminContext } from "../../../lib/auth";
import { createAdminClient } from "../../../lib/supabase/admin";

type CreatePatientBody = {
  fullName?: string;
  phone?: string;
};

export async function POST(request: Request) {
  try {
    const context = await getAdminContext();
    if (!context) {
      return jsonError("Inicia sesión como administración.", 401);
    }

    const body = await readJson<CreatePatientBody>(request);
    if (!body) return jsonError("Solicitud inválida.");

    const fullName = cleanText(body.fullName, 120);
    const phone = cleanText(body.phone, 30);

    if (fullName.length < 2) {
      return jsonError("Escribe el nombre completo de la paciente.");
    }
    if (phone.replace(/\D/g, "").length < 7) {
      return jsonError("Escribe un número de teléfono válido.");
    }

    const admin = createAdminClient();

    const { data: existing, error: existingError } = await admin
      .from("profiles")
      .select("id, full_name")
      .eq("role", "patient")
      .eq("phone", phone)
      .maybeSingle();

    if (existingError) throw existingError;
    if (existing) {
      return jsonError(
        `Ya existe una paciente con ese teléfono: ${
          existing.full_name || "sin nombre"
        }.`,
        409
      );
    }

    const { data, error } = await admin
      .from("profiles")
      .insert({ full_name: fullName, phone, role: "patient" })
      .select("id, full_name, email, phone, created_at")
      .single();

    if (error) throw error;

    return NextResponse.json(
      { patient: { ...data, history: null } },
      { status: 201 }
    );
  } catch (error) {
    return routeError(error, "No se pudo crear la paciente.");
  }
}
