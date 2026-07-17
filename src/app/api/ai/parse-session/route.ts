import { NextResponse } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import { isAuthed, unauthorized } from "@/lib/auth";

const STRENGTH_MAP: Record<string, string> = {
  "лёгкий": "light",
  "легкий": "light",
  "лёгко": "light",
  "легко": "light",
  "слабый": "light",
  "ниже среднего": "below_medium",
  "пониже": "below_medium",
  "средний": "medium",
  "средне": "medium",
  "среднее": "medium",
  "выше среднего": "above_medium",
  "покрепче": "above_medium",
  "крепкий": "strong",
  "крепко": "strong",
  "сильный": "strong",
};

async function buildSystemPrompt(): Promise<string> {
  const categories = await prisma.ingredientCategory.findMany({
    include: { items: { orderBy: { order: "asc" } } },
    orderBy: { order: "asc" },
  });
  const list = categories
    .flatMap((c) => c.items.map((i) => `${i.name} (${c.id})`))
    .join(", ");
  return SYSTEM_PROMPT_TEMPLATE.replace("{{INGREDIENTS_LIST}}", list);
}

const SYSTEM_PROMPT_TEMPLATE = `Ты помощник бармена кальянной. Твоя задача — распарсить голосовую команду мастера и вернуть JSON.

Доступные ингредиенты (name — category):
{{INGREDIENTS_LIST}}

Доступные крепости (strength):
- light = лёгкий, слабый
- below_medium = ниже среднего
- medium = средний (по умолчанию если не сказано)
- above_medium = выше среднего, покрепче
- strong = крепкий, сильный

Правила:
1. Включай ингредиент только если уверен на 90%+ что он есть в списке. При неточном произношении (малинка → Малина, маракуя → Маракуйя) — ищи ближайшее совпадение.
2. Холодок и Мята — категория "fresh", НЕ "soft", даже если в списке они есть в soft.
3. Номер стола: ищи числа после слов "стол", "столик", "номер стол".
4. Описание: если мастер сказал что-то вроде "летний микс", "фруктовый" — запиши в description. Если не сказал — null.
5. Верни ТОЛЬКО валидный JSON без markdown, без объяснений.

Формат ответа:
{
  "ingredients": [{ "name": "...", "category": "...", "emoji": "..." }],
  "strength": "medium",
  "tableNumber": "35" или null,
  "description": "..." или null
}`;

export async function POST(req: Request) {
  if (!await isAuthed()) return unauthorized();

  const { transcript } = await req.json();

  if (!transcript?.trim()) {
    return NextResponse.json({ error: "transcript обязателен" }, { status: 400 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY не настроен" }, { status: 500 });
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  // Fast path: если transcript содержит только крепость без ингредиентов через простой маппинг
  const lowerTranscript = transcript.toLowerCase();
  let quickStrength: string | undefined;
  for (const [key, val] of Object.entries(STRENGTH_MAP)) {
    if (lowerTranscript.includes(key)) { quickStrength = val; break; }
  }

  try {
    const systemPrompt = await buildSystemPrompt();
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      max_tokens: 500,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: transcript },
      ],
    });

    const raw = response.choices[0].message.content ?? "{}";
    let parsed: {
      ingredients?: Array<{ name: string; category: string; emoji: string }>;
      strength?: string;
      tableNumber?: string | null;
      description?: string | null;
    };

    try {
      parsed = JSON.parse(raw);
    } catch {
      // GPT иногда оборачивает в ```json ... ```
      const match = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
      parsed = match ? JSON.parse(match[1]) : {};
    }

    return NextResponse.json({
      ingredients: parsed.ingredients ?? [],
      strength: parsed.strength ?? quickStrength ?? "medium",
      tableNumber: parsed.tableNumber ?? null,
      description: parsed.description ?? null,
    });
  } catch (err) {
    console.error("parse-session error:", err);
    return NextResponse.json({ error: "Ошибка AI" }, { status: 500 });
  }
}
