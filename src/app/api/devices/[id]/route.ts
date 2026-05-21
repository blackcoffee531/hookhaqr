import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthed, unauthorized } from "@/lib/auth";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const device = await prisma.device.findUnique({
    where: { id },
    include: {
      sessions: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });
  if (!device) return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  return NextResponse.json(device);
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!await isAuthed()) return unauthorized();

  const { id } = await params;
  const { name, hookahModel, image } = await req.json();
  const device = await prisma.device.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      ...(hookahModel !== undefined && { hookahModel }),
      ...(image !== undefined && { image }),
    },
  });
  return NextResponse.json(device);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!await isAuthed()) return unauthorized();

  const { id } = await params;
  await prisma.device.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
