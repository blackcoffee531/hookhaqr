import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sseEmitter } from "@/lib/sse";
import { isAuthed, unauthorized } from "@/lib/auth";

export async function POST(req: Request) {
  if (!await isAuthed()) return unauthorized();

  const { deviceId, strength, description, mixNotes, ingredients, tableNumber } = await req.json();

  if (!deviceId || !strength || !ingredients?.length) {
    return NextResponse.json(
      { error: "deviceId, strength и ingredients обязательны" },
      { status: 400 }
    );
  }

  await prisma.session.updateMany({
    where: { deviceId, isActive: true },
    data: { isActive: false },
  });

  const session = await prisma.session.create({
    data: {
      deviceId,
      strength,
      description: description?.trim() || null,
      mixNotes: mixNotes?.trim() || null,
      tableNumber: tableNumber?.trim() || null,
      ingredients: JSON.stringify(ingredients),
      isActive: true,
      isPending: true,
    },
  });

  sseEmitter.emit("session_created", {
    type: "session_created",
    deviceId,
    sessionId: session.id,
  });

  return NextResponse.json(
    { ...session, ingredients: JSON.parse(session.ingredients) },
    { status: 201 }
  );
}
