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
      const message = error?.message?.toLowerCase() ?? "";
      const code =
        (error as { code?: string } | null)?.code?.toLowerCase() ?? "";
      const isEmailNotConfirmed =
        code === "email_not_confirmed" ||
        message.includes("email not confirmed");
      const isInvalidCredentials =
        code === "invalid_credentials" ||
        message.includes("invalid login credentials") ||
        message.includes("invalid_credentials");

      if (isEmailNotConfirmed) {
        return jsonError(
          "Debes confirmar tu correo antes de iniciar sesión.",
          403
        );
      }
      if (isInvalidCredentials) {
        return jsonError("Correo o contraseña incorrectos.", 401);
      }

      console.error(
        "Error de autenticación:",
        error?.status,
        code,
        error?.message
      );

      if (
        message.includes("invalid path specified") ||
        message.includes("invalid url") ||
        message.includes("failed to parse url")
      ) {
        return jsonError(
          "La URL de Supabase no es válida. Debe ser https://tu-proyecto.supabase.co sin /rest/v1/.",
          502
        );
      }

      if (message.includes("invalid api key") || message.includes("invalid jwt")) {
        return jsonError(
          "La publishable key de Supabase no es válida. Revisa NEXT_PUBLIC_SUPABASE_ANON_KEY en Vercel.",
          502
        );
      }

      return jsonError(
        "No se pudo conectar con el servicio de autenticación. Revisa la configuración de Supabase.",
        502
      );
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
