import { NextResponse } from "next/server";
import { routeError } from "../../../lib/api";
import { getAdminContext } from "../../../lib/auth";

export async function GET() {
  try {
    const context = await getAdminContext();
    if (!context) {
      return NextResponse.json(
        { error: "Inicia sesión como administradora." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      user: { id: context.user.id, email: context.user.email ?? null },
      profile: context.profile
    });
  } catch (error) {
    return routeError(error, "No se pudo verificar la sesión.");
  }
}
