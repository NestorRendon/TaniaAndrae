import { NextResponse } from "next/server";
import {
  cleanText,
  jsonError,
  readJson,
  routeError
} from "../../../lib/api";
import { getAdminContext } from "../../../lib/auth";
import { createAdminClient } from "../../../lib/supabase/admin";

type ServiceBody = {
  id?: string;
  name?: string;
  category?: string;
  description?: string;
  duration_minutes?: number | string;
  price_cop?: number | string | null;
  deposit_cop?: number | string | null;
  active?: boolean;
  sort_order?: number | string;
};

function parseCop(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return { ok: true as const, value: null };
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 1_000_000_000) {
    return { ok: false as const };
  }
  return { ok: true as const, value: parsed };
}

function parseService(body: ServiceBody) {
  const name = cleanText(body.name, 120);
  const category = cleanText(body.category, 80) || null;
  const description = cleanText(body.description, 700) || null;
  const duration = Number(body.duration_minutes);
  const price = parseCop(body.price_cop);
  const deposit = parseCop(body.deposit_cop);
  const sortOrder = Number(body.sort_order ?? 0);
  const active = body.active !== false;

  if (name.length < 3) return { error: "El nombre debe tener al menos 3 caracteres." };
  if (!Number.isInteger(duration) || duration < 10 || duration > 240) {
    return { error: "La duración debe estar entre 10 y 240 minutos." };
  }
  if (!price.ok) return { error: "El precio debe ser un número entero mayor o igual a 0." };
  if (!deposit.ok) return { error: "La seña debe ser un número entero mayor o igual a 0." };
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
    return { error: "El orden debe ser un número entero." };
  }

  return {
    value: {
      name,
      category,
      description,
      duration_minutes: duration,
      price_cop: price.value,
      deposit_cop: deposit.value,
      active,
      sort_order: sortOrder
    }
  };
}

export async function GET() {
  try {
    const context = await getAdminContext();
    if (!context) return jsonError("Inicia sesión como administradora.", 401);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("services")
      .select(
        "id, name, category, description, duration_minutes, price_cop, deposit_cop, active, sort_order"
      )
      .order("sort_order")
      .order("name");

    if (error) throw error;
    return NextResponse.json({ services: data ?? [] });
  } catch (error) {
    return routeError(error, "No se pudieron cargar los servicios.");
  }
}

export async function POST(request: Request) {
  try {
    const context = await getAdminContext();
    if (!context) return jsonError("Inicia sesión como administradora.", 401);

    const body = await readJson<ServiceBody>(request);
    if (!body) return jsonError("Solicitud inválida.");

    const parsed = parseService(body);
    if ("error" in parsed) return jsonError(parsed.error ?? "Datos inválidos.");

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("services")
      .insert(parsed.value)
      .select(
        "id, name, category, description, duration_minutes, price_cop, deposit_cop, active, sort_order"
      )
      .single();

    if (error) throw error;
    return NextResponse.json({ service: data }, { status: 201 });
  } catch (error) {
    return routeError(error, "No se pudo crear el servicio.");
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await getAdminContext();
    if (!context) return jsonError("Inicia sesión como administradora.", 401);

    const body = await readJson<ServiceBody>(request);
    if (!body?.id || !/^[0-9a-f-]{36}$/i.test(body.id)) {
      return jsonError("Servicio inválido.");
    }

    const admin = createAdminClient();
    const { data: existing, error: readError } = await admin
      .from("services")
      .select(
        "id, name, category, description, duration_minutes, price_cop, deposit_cop, active, sort_order"
      )
      .eq("id", body.id)
      .maybeSingle();

    if (readError) throw readError;
    if (!existing) return jsonError("Servicio no encontrado.", 404);

    const parsed = parseService({ ...existing, ...body });
    if ("error" in parsed) return jsonError(parsed.error ?? "Datos inválidos.");

    const { data, error } = await admin
      .from("services")
      .update(parsed.value)
      .eq("id", body.id)
      .select(
        "id, name, category, description, duration_minutes, price_cop, deposit_cop, active, sort_order"
      )
      .single();

    if (error) throw error;
    return NextResponse.json({ service: data });
  } catch (error) {
    return routeError(error, "No se pudo actualizar el servicio.");
  }
}
