import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sseEmitter } from "@/lib/sse";

export async function POST(req: Request) {
  const { deviceId, strength, description, mixNotes, ingredients, isPending } = await req.json();

  if (!deviceId || !strength || !ingredients?.length) {
    return NextResponse.json(
      { error: "deviceId, strength и ingredients обязательны" },
      { status: 400 }
    );
  }

  // Деактивируем предыдущие активные сессии
  await prisma.session.updateMany({
    where: { deviceId, isActive: true },
    data: { isActive: false },
  });
  // Снимаем старые pending того же устройства
  await prisma.session.updateMany({
    where: { deviceId, isPending: true },
    data: { isPending: false },
  });

  const session = await prisma.session.create({
    data: {
      deviceId,
      strength,
      description: description?.trim() || null,
      mixNotes: mixNotes?.trim() || null,
      ingredients: JSON.stringify(ingredients),
      isActive: isPending ? false : true,
      isPending: isPending ? true : false,
    },
    include: { device: true },
  });

  if (isPending) {
    sseEmitter.emit("new_order", {
      type: "new_order",
      deviceId,
      deviceName: session.device.name,
      sessionId: session.id,
    });
  }

  return NextResponse.json(
    { ...session, ingredients: JSON.parse(session.ingredients) },
    { status: 201 }
  );
}
