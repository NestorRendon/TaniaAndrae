import { NextResponse } from "next/server";
import {
  cleanText,
  isValidEmail,
  jsonError,
  readJson,
  routeError
} from "../../../lib/api";
import { ensureProfile } from "../../../lib/auth";
import { isAdminRole } from "../../../lib/types";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

type LoginBody = {
  email?: string;
  password?: string;
  admin?: boolean;
};

export async function POST(request: Request) {
  const body = await readJson<LoginBody>(request);
  if (!body) return jsonError("Solicitud inválida.");

  const email = cleanText(body.email, 160).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const requireAdmin = body.admin === true;

  if (!isValidEmail(email) || !password) {
    return jsonError("Escribe tu correo y contraseña.");
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error || !data.user) {
      return jsonError("Correo o contraseña incorrectos.", 401);
    }

    const profile = await ensureProfile(data.user);

    if (requireAdmin && !isAdminRole(profile?.role)) {
      await supabase.auth.signOut();
      return jsonError(
        "Esta cuenta no tiene permisos de administración.",
        403
      );
    }

    return NextResponse.json({
      ok: true,
      role: profile?.role ?? "patient"
    });
  } catch (error) {
    return routeError(error, "No se pudo iniciar sesión.");
  }
}
