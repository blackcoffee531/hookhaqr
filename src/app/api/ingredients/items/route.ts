import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthed, unauthorized } from "@/lib/auth";

export async function POST(req: Request) {
  if (!await isAuthed()) return unauthorized();
  const { name, categoryId } = await req.json();
  if (!name?.trim() || !categoryId) {
    return NextResponse.json({ error: "name и categoryId обязательны" }, { status: 400 });
  }
  const maxOrder = await prisma.ingredientItem.aggregate({
    where: { categoryId },
    _max: { order: true },
  });
  const order = (maxOrder._max.order ?? -1) + 1;
  const item = await prisma.ingredientItem.create({
    data: { name: name.trim(), categoryId, order },
  });
  return NextResponse.json(item);
}
