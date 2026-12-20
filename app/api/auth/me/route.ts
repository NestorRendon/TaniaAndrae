import { NextResponse } from "next/server";
import { routeError } from "../../../lib/api";
import { getAuthContext } from "../../../lib/auth";

export async function GET() {
  try {
    const context = await getAuthContext();

    if (!context) {
      return NextResponse.json({ user: null, profile: null });
    }

    return NextResponse.json({
      user: { id: context.user.id, email: context.user.email ?? null },
      profile: context.profile
    });
  } catch (error) {
    return routeError(error, "No se pudo consultar la sesión.");
  }
}
