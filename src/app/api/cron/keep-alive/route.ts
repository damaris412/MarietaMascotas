import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";

/**
 * Vercel Cron invoca este endpoint periódicamente (ver vercel.json) para que
 * la base de datos de Supabase nunca acumule 7 días de inactividad y el
 * proyecto (plan free) no se pause solo.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  await prisma.$queryRaw`SELECT 1`;

  return NextResponse.json({ ok: true, timestamp: new Date().toISOString() });
}
