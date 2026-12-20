import { NextResponse } from "next/server";
import {
  cleanText,
  isValidEmail,
  jsonError,
  readJson,
  routeError
} from "../../../lib/api";
import { ensureProfile } from "../../../lib/auth";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

type SignupBody = {
  email?: string;
  password?: string;
  fullName?: string;
  phone?: string;
};

export async function POST(request: Request) {
  const body = await readJson<SignupBody>(request);
  if (!body) return jsonError("Solicitud inválida.");

  const email = cleanText(body.email, 160).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = cleanText(body.fullName, 120);
  const phone = cleanText(body.phone, 30);

  if (!isValidEmail(email)) return jsonError("Escribe un correo válido.");
  if (password.length < 8) {
    return jsonError("La contraseña debe tener al menos 8 caracteres.");
  }
  if (fullName.length < 2) return jsonError("Escribe tu nombre completo.");
  if (phone.replace(/\D/g, "").length < 7) {
    return jsonError("Escribe un número de WhatsApp válido.");
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, phone }
      }
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes("already") || message.includes("registered")) {
        return jsonError(
          "Ya existe una cuenta con este correo. Inicia sesión.",
          409
        );
      }
      if (message.includes("password")) {
        return jsonError("La contraseña no cumple los requisitos de seguridad.");
      }
      console.error("Error de registro:", error.message);
      return jsonError("No se pudo crear la cuenta. Inténtalo de nuevo.", 400);
    }

    if (data.user) {
      await ensureProfile(data.user);
    }

    return NextResponse.json({
      ok: true,
      requiresEmailConfirmation: !data.session
    });
  } catch (error) {
    return routeError(error, "No se pudo crear la cuenta.");
  }
}
