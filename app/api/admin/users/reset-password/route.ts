import { NextResponse } from "next/server";
import { adminAuth } from "@/app/lib/firebaseAdmin";
import {
  ApiError,
  apiErrorResponse,
  requireSysadmin,
} from "@/app/lib/requireSysadmin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await requireSysadmin(request);
    const body = (await request.json()) as {
      uid?: unknown;
      password?: unknown;
    };
    if (typeof body?.uid !== "string" || !body.uid) {
      throw new ApiError(400, "Keine UID angegeben.");
    }
    if (typeof body.password !== "string" || body.password.length < 6) {
      throw new ApiError(400, "Passwort muss mindestens 6 Zeichen haben.");
    }

    await adminAuth().updateUser(body.uid, { password: body.password });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
