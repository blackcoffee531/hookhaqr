import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Moscow is always UTC+3, no DST
const MSK = 3 * 60 * 60 * 1000;
const TZ = "Europe/Moscow";

function mskNow() {
  return new Date(Date.now() + MSK);
}

// Returns UTC timestamp corresponding to Moscow midnight of the given unit
function startOf(unit: "day" | "week" | "month"): Date {
  const m = mskNow();
  const y = m.getUTCFullYear(), mo = m.getUTCMonth(), d = m.getUTCDate();

  let mskMidnight: Date;
  if (unit === "day") {
    mskMidnight = new Date(Date.UTC(y, mo, d));
  } else if (unit === "week") {
    const dow = m.getUTCDay();
    const diff = (dow + 6) % 7; // Monday
    mskMidnight = new Date(Date.UTC(y, mo, d - diff));
  } else {
    mskMidnight = new Date(Date.UTC(y, mo, 1));
  }

  return new Date(mskMidnight.getTime() - MSK);
}

export async function GET() {
  const dayStart = startOf("day");
  const weekStart = startOf("week");
  const monthStart = startOf("month");
  const thirtyDaysAgo = new Date(startOf("day").getTime() - 29 * 24 * 60 * 60 * 1000);

  const [today, week, month, hourlyRaw, dailyRaw] = await Promise.all([
    prisma.scanEvent.count({ where: { createdAt: { gte: dayStart } } }),
    prisma.scanEvent.count({ where: { createdAt: { gte: weekStart } } }),
    prisma.scanEvent.count({ where: { createdAt: { gte: monthStart } } }),

    prisma.$queryRaw<{ hour: number; count: number }[]>`
      SELECT
        EXTRACT(HOUR FROM ("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ})::int AS hour,
        COUNT(*)::int AS count
      FROM "ScanEvent"
      WHERE "createdAt" >= ${dayStart}
      GROUP BY hour
      ORDER BY hour
    `,

    prisma.$queryRaw<{ date: string; count: number }[]>`
      SELECT
        TO_CHAR(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS date,
        COUNT(*)::int AS count
      FROM "ScanEvent"
      WHERE "createdAt" >= ${thirtyDaysAgo}
      GROUP BY date
      ORDER BY date
    `,
  ]);

  const hourly = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: hourlyRaw.find((r) => r.hour === h)?.count ?? 0,
  }));

  const daily = Array.from({ length: 30 }, (_, i) => {
    const utc = new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
    const msk = new Date(utc.getTime() + MSK);
    const date = msk.toISOString().slice(0, 10);
    return { date, count: dailyRaw.find((r) => r.date === date)?.count ?? 0 };
  });

  return NextResponse.json({ totals: { today, week, month }, hourly, daily });
}
