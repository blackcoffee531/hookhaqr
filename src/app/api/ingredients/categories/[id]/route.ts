import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthed, unauthorized } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!await isAuthed()) return unauthorized();
  const { id } = await params;
  await prisma.ingredientCategory.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
