import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await prisma.session.findFirst({
    where: { deviceId: id, isActive: true },
    orderBy: { createdAt: "desc" },
    include: { device: true },
  });
  prisma.scanEvent.create({ data: { deviceId: id } }).catch(() => {});

  if (!session) {
    return NextResponse.json({ session: null, device: null });
  }
  return NextResponse.json({
    session: {
      ...session,
      ingredients: JSON.parse(session.ingredients),
    },
    device: session.device,
    deviceId: id,
  });
}
