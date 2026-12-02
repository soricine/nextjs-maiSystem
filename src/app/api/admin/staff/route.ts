
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";
import {
  ApiRouteError,
  handleApiError,
  requireAuth,
} from "@/lib/server/api";

export const runtime = "nodejs";

async function requireAdmin(request: Request) {
  const session = await requireAuth(request);

  const currentUser = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { role: true },
  });

  if (currentUser?.role !== "ADMIN") {
    throw new ApiRouteError(403, "Admin access required.");
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request);

    const body = await request.json().catch(() => null);

    const name =
      typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string"
        ? body.email.trim().toLowerCase()
        : "";
    const password =
      typeof body?.password === "string" ? body.password : "";

    if (!name || !email || !password) {
      throw new ApiRouteError(
        400,
        "Name, email, and password are required."
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiRouteError(400, "Invalid email address.");
    }

    if (password.length < 8 || password.length > 72) {
      throw new ApiRouteError(
        400,
        "Password must be between 8 and 72 characters."
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ApiRouteError(
        409,
        "An account with this email already exists."
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const staff = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "STAFF",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        staff,
        message: "Staff account created successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST admin staff error:", error);
    return handleApiError(error);
  }
}
