
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import * as api from "@/lib/server/api";

const { handleApiError } = api;
const requireActiveCustomer = (
  api as unknown as {
    requireActiveCustomer?: (request: Request) => Promise<{ sub: string }>;
  }
).requireActiveCustomer;

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    // Verify authentication and ensure the customer account is not blocked.
    if (!requireActiveCustomer) {
      return NextResponse.json(
        { error: "Customer authentication is unavailable." },
        { status: 503 },
      );
    }

    const payload = await requireActiveCustomer(request);

    const mailItems = await prisma.mailItem.findMany({
      where: {
        userId: payload.sub,
      },
      select: {
        id: true,
        label: true,
        photoUrl: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ mailItems });
  } catch (error) {
    console.error("GET mail-items error:", error);
    return handleApiError(error);
  }
}
