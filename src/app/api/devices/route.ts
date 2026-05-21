import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthed, unauthorized } from "@/lib/auth";

function extractNum(name: string) {
  const m = name.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

export async function GET() {
  const devices = await prisma.device.findMany({
    include: {
      sessions: {
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  devices.sort((a, b) => extractNum(a.name) - extractNum(b.name));

  return NextResponse.json(devices.map(d => ({
    ...d,
    sessions: d.sessions.map(s => ({
      ...s,
      ingredients: JSON.parse(s.ingredients as string),
    })),
  })));
}

export async function POST(req: Request) {
  if (!await isAuthed()) return unauthorized();

  const { name } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Название обязательно" }, { status: 400 });
  }
  const device = await prisma.device.create({ data: { name: name.trim() } });
  return NextResponse.json(device, { status: 201 });
}
