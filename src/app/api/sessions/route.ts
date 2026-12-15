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

  const session = await prisma.$transaction(async (tx) => {
    // Serialize replacements for the same QR, even when both start with no session.
    const devices = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Device" WHERE id = ${deviceId} FOR UPDATE
    `;
    if (!devices.length) return null;

    await tx.session.deleteMany({ where: { deviceId } });
    return tx.session.create({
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
  });
  if (!session) return NextResponse.json({ error: "QR не найден" }, { status: 404 });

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
