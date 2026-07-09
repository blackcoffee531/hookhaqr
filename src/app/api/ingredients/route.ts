import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { INGREDIENT_CATEGORIES } from "@/lib/ingredients";
import { isAuthed, unauthorized } from "@/lib/auth";

async function ensureSeeded() {
  const count = await prisma.ingredientCategory.count();
  if (count > 0) return;

  const COLORS: Record<string, string> = {
    berries: "#f472b6", fruits: "#fb923c", herbal: "#4ade80",
    alcohol: "#c084fc", dessert: "#fbbf24", citrus: "#facc15",
    soft: "#38bdf8", drinks: "#22d3ee", spicy: "#f87171",
    floral: "#f9a8d4", noFlavor: "#a8a29e", parfum: "#f9a8d4",
  };

  for (const [i, cat] of INGREDIENT_CATEGORIES.entries()) {
    await prisma.ingredientCategory.create({
      data: {
        id: cat.id,
        name: cat.name,
        emoji: cat.emoji,
        color: COLORS[cat.id] ?? "#a8a29e",
        order: i,
        hidden: cat.hidden ?? false,
        items: {
          create: cat.ingredients.map((name, j) => ({ name, order: j })),
        },
      },
    });
  }
}

export async function GET() {
  await ensureSeeded();
  const categories = await prisma.ingredientCategory.findMany({
    include: { items: { orderBy: { order: "asc" } } },
    orderBy: { order: "asc" },
  });
  return NextResponse.json(categories);
}

export async function POST(req: Request) {
  if (!await isAuthed()) return unauthorized();
  const { name, emoji, color } = await req.json();
  if (!name?.trim() || !emoji?.trim() || !color) {
    return NextResponse.json({ error: "name, emoji и color обязательны" }, { status: 400 });
  }
  const maxOrder = await prisma.ingredientCategory.aggregate({ _max: { order: true } });
  const order = (maxOrder._max.order ?? -1) + 1;
  const id = `custom_${Date.now()}`;
  const cat = await prisma.ingredientCategory.create({
    data: { id, name: name.trim(), emoji: emoji.trim(), color, order, hidden: false },
    include: { items: true },
  });
  return NextResponse.json(cat);
}
