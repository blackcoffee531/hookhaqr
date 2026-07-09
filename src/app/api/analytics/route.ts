import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MSK = 3 * 60 * 60 * 1000;
const TZ = "Europe/Moscow";

function mskNow() {
  return new Date(Date.now() + MSK);
}

function startOf(unit: "day" | "week" | "month"): Date {
  const m = mskNow();
  const y = m.getUTCFullYear(), mo = m.getUTCMonth(), d = m.getUTCDate();
  let mskMidnight: Date;
  if (unit === "day") {
    mskMidnight = new Date(Date.UTC(y, mo, d));
  } else if (unit === "week") {
    const dow = m.getUTCDay();
    const diff = (dow + 6) % 7;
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

  const m = mskNow();
  const daysInMonth = new Date(m.getUTCFullYear(), m.getUTCMonth() + 1, 0).getDate();
  const todayDow = ((m.getUTCDay() + 6) % 7); // 0=Mon … 6=Sun
  const todayDay = m.getUTCDate();
  const nowHour = m.getUTCHours();

  const [today, week, month, hourlyRaw, weeklyRaw, monthlyRaw] = await Promise.all([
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
      WHERE "createdAt" >= ${weekStart}
      GROUP BY date
      ORDER BY date
    `,

    prisma.$queryRaw<{ day: number; count: number }[]>`
      SELECT
        EXTRACT(DAY FROM ("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ})::int AS day,
        COUNT(*)::int AS count
      FROM "ScanEvent"
      WHERE "createdAt" >= ${monthStart}
      GROUP BY day
      ORDER BY day
    `,
  ]);

  // Hours 12–23 only
  const hourly = Array.from({ length: 12 }, (_, i) => {
    const h = i + 12;
    return { hour: h, count: hourlyRaw.find((r) => r.hour === h)?.count ?? 0 };
  });

  // Mon–Sun of current week
  const DAY_LABELS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const weekly = Array.from({ length: 7 }, (_, i) => {
    const utcDate = new Date(weekStart.getTime() + MSK + i * 24 * 60 * 60 * 1000);
    const date = utcDate.toISOString().slice(0, 10);
    const isFuture = i > todayDow;
    return {
      dow: i,
      label: DAY_LABELS[i],
      date,
      count: weeklyRaw.find((r) => r.date === date)?.count ?? 0,
      isToday: i === todayDow,
      isFuture,
    };
  });

  // Day 1 to last day of current month
  const monthly = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    return {
      day,
      count: monthlyRaw.find((r) => r.day === day)?.count ?? 0,
      isToday: day === todayDay,
      isFuture: day > todayDay,
    };
  });

  return NextResponse.json({
    totals: { today, week, month },
    nowHour,
    hourly,
    weekly,
    monthly,
  });
}
