import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SETUP_SECRET = process.env.SETUP_SECRET;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");

  if (!SETUP_SECRET || secret !== SETUP_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const action = searchParams.get("action") ?? "reset";

  // rename: just rename existing devices to "QR N", sessions preserved
  if (action === "rename") {
    const devices = await prisma.device.findMany({ orderBy: { createdAt: "asc" } });
    for (let i = 0; i < devices.length; i++) {
      await prisma.device.update({
        where: { id: devices[i].id },
        data: { name: `QR ${i + 1}` },
      });
    }
    return NextResponse.json({ ok: true, renamed: devices.length });
  }

  // reset: delete everything and recreate 30 QR codes
  await prisma.session.deleteMany();
  await prisma.device.deleteMany();

  for (let i = 1; i <= 30; i++) {
    await prisma.device.create({ data: { name: `QR ${i}` } });
  }

  return NextResponse.json({ ok: true, created: 30 });
}
