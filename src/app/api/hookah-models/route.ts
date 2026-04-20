import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const models = await prisma.hookahModel.findMany({
    orderBy: { order: "asc" },
  });
  return NextResponse.json(models);
}
