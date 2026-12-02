
import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";
import {
  ApiRouteError,
  handleApiError,
  requireAuth,
} from "@/lib/server/api";

export const runtime = "nodejs";

async function requireStaffOrAdmin(request: Request) {
  const session = await requireAuth(request);

  const currentUser = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { role: true },
  });

  if (
    !currentUser ||
    !["STAFF", "ADMIN"].includes(currentUser.role)
  ) {
    throw new ApiRouteError(403, "Staff access required.");
  }

  return session;
}

// GET: List all customer accounts
export async function GET(request: Request) {
  try {
    await requireStaffOrAdmin(request);

    const users = await prisma.user.findMany({
      where: {
        role: "CUSTOMER",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        isBlocked: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("GET staff users error:", error);
    return handleApiError(error);
  }
}

// PATCH: Block or unblock a customer account
export async function PATCH(request: Request) {
  try {
    await requireStaffOrAdmin(request);

    const body = await request.json().catch(() => null);

    const userId = body?.userId;
    const isBlocked = body?.isBlocked;

    if (
      typeof userId !== "string" ||
      !userId.trim() ||
      typeof isBlocked !== "boolean"
    ) {
      throw new ApiRouteError(
        400,
        "A valid customer ID and blocked status are required."
      );
    }

    const customer = await prisma.user.findUnique({
      where: {
        id: userId.trim(),
      },
      select: {
        id: true,
        name: true,
        role: true,
        isBlocked: true,
      },
    });

    if (!customer) {
      throw new ApiRouteError(404, "Customer not found.");
    }

    if (customer.role !== "CUSTOMER") {
      throw new ApiRouteError(
        403,
        "Only customer accounts can be blocked or unblocked."
      );
    }

    if (customer.isBlocked === isBlocked) {
      return NextResponse.json({
        user: {
          id: customer.id,
          name: customer.name,
          role: customer.role,
          isBlocked: customer.isBlocked,
        },
        message: isBlocked
          ? "Customer account is already blocked."
          : "Customer account is already active.",
      });
    }

    const updatedUser = await prisma.user.update({
      where: {
        id: customer.id,
      },
      data: {
        isBlocked,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        isBlocked: true,
      },
    });

    return NextResponse.json({
      user: updatedUser,
      message: isBlocked
        ? "Customer account blocked successfully."
        : "Customer account unblocked successfully.",
    });
  } catch (error) {
    console.error("PATCH staff users error:", error);
    return handleApiError(error);
  }
}
