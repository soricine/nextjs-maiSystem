
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import {
  ApiRouteError,
  handleApiError,
  requireAuth,
} from "@/lib/server/api";

export const runtime = "nodejs";

// Keep this route compatible until the generated Prisma client exposes AuditLog.
type AuditLogDelegate = {
  findMany(args: Record<string, unknown>): Promise<unknown[]>;
  count(args: Record<string, unknown>): Promise<number>;
};

const auditLog = (prisma as unknown as { auditLog: AuditLogDelegate }).auditLog;

async function requireAdmin(request: Request) {
  const session = await requireAuth(request);

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { role: true },
  });

  if (!user || user.role !== "ADMIN") {
    throw new ApiRouteError(403, "Administrator access required.");
  }
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);

    const { searchParams } = new URL(request.url);

    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") ?? "1", 10) || 1,
    );

    const limit = Math.min(
      100,
      Math.max(
        1,
        Number.parseInt(searchParams.get("limit") ?? "20", 10) || 20,
      ),
    );

    const search = searchParams.get("search")?.trim() ?? "";
    const action = searchParams.get("action")?.trim() ?? "";

    const where = {
      ...(action ? { action } : {}),
      ...(search
        ? {
            OR: [
              { actorName: { contains: search } },
              { actorEmail: { contains: search } },
              { description: { contains: search } },
              { targetName: { contains: search } },
              { action: { contains: search } },
            ],
          }
        : {}),
    };

    const [logs, total] = await Promise.all([
      auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      auditLog.count({ where }),
    ]);

    return NextResponse.json({
      logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("GET admin audit logs error:", error);
    return handleApiError(error);
  }
}
