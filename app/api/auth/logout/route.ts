import { NextResponse } from "next/server";
import { routeError } from "../../../lib/api";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error, "No se pudo cerrar la sesión.");
  }
}
