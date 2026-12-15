import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sseEmitter } from "@/lib/sse";
import { isAuthed, unauthorized } from "@/lib/auth";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await prisma.session.findUnique({
    where: { id },
    include: { device: true },
  });
  if (!session) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  return NextResponse.json({
    ...session,
    ingredients: JSON.parse(session.ingredients),
  });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { strength, description, mixNotes, ingredients, tableNumber, isActive, isPending, mixRequested, masterCalled } = body;

  // Мастерские поля — только для авторизованных
  const hasMasterFields = [strength, description, mixNotes, ingredients, tableNumber, isActive, isPending]
    .some(v => v !== undefined);
  if (hasMasterFields && !await isAuthed()) return unauthorized();

  const mutation = isActive === false
    ? prisma.session.delete({ where: { id } })
    : prisma.session.update({
        where: { id },
        data: {
          ...(strength !== undefined && { strength }),
          ...(description !== undefined && { description }),
          ...(mixNotes !== undefined && { mixNotes }),
          ...(ingredients !== undefined && { ingredients: JSON.stringify(ingredients) }),
          ...(tableNumber !== undefined && { tableNumber: tableNumber?.trim() || null }),
          ...(isActive !== undefined && { isActive }),
          ...(isPending !== undefined && { isPending }),
          ...(mixRequested !== undefined && { mixRequested }),
          ...(masterCalled !== undefined && { masterCalled }),
        },
      });
  const session = await mutation.catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return null;
    }
    throw error;
  });
  if (!session) return NextResponse.json({ error: "Не найдено" }, { status: 404 });

  if (isActive === false) {
    sseEmitter.emit("session_created", {
      type: "session_created",
      deviceId: session.deviceId,
      sessionId: session.id,
    });
    return NextResponse.json({
      ...session,
      isActive: false,
      ingredients: JSON.parse(session.ingredients),
    });
  }

  if (mixRequested === true) {
    sseEmitter.emit("mix_requested", {
      type: "mix_requested",
      deviceId: session.deviceId,
      sessionId: session.id,
    });
  }

  if (masterCalled === true) {
    sseEmitter.emit("master_called", {
      type: "master_called",
      deviceId: session.deviceId,
      sessionId: session.id,
    });
  }

  if (mixNotes !== undefined && mixNotes !== null) {
    sseEmitter.emit("recipe_ready", {
      type: "recipe_ready",
      deviceId: session.deviceId,
      sessionId: session.id,
    });
  }

  return NextResponse.json({
    ...session,
    ingredients: JSON.parse(session.ingredients),
  });
}
