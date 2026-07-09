"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, ScanLine } from "lucide-react";
import MapleLeaf from "@/components/MapleLeaf";

interface AnalyticsData {
  totals: { today: number; week: number; month: number };
  hourly: { hour: number; count: number }[];
  daily: { date: string; count: number }[];
}

function AreaChart({ data }: { data: { date: string; count: number }[] }) {
  const W = 600, H = 140, PX = 0, PY = 16;
  const max = Math.max(...data.map((d) => d.count), 1);
  const points = data.map((d, i) => ({
    x: PX + (i / (data.length - 1)) * (W - PX * 2),
    y: PY + (1 - d.count / max) * (H - PY * 2),
    ...d,
  }));

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const area = `${line} L${points[points.length - 1].x},${H} L${points[0].x},${H} Z`;

  // Label every 7 days
  const labelPoints = points.filter((_, i) => i === 0 || i === points.length - 1 || i % 7 === 0);

  return (
    <svg viewBox={`0 0 ${W} ${H + 20}`} className="w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C8102E" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#C8102E" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {[0.25, 0.5, 0.75, 1].map((t) => (
        <line
          key={t}
          x1={PX} y1={PY + (1 - t) * (H - PY * 2)}
          x2={W - PX} y2={PY + (1 - t) * (H - PY * 2)}
          stroke="rgba(255,255,255,0.04)" strokeWidth="1"
        />
      ))}

      {/* Area fill */}
      <path d={area} fill="url(#areaGrad)" />

      {/* Line */}
      <path d={line} fill="none" stroke="#C8102E" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />

      {/* Dots on non-zero points */}
      {points.filter((p) => p.count > 0).map((p) => (
        <circle key={p.date} cx={p.x} cy={p.y} r="2.5" fill="#C8102E" />
      ))}

      {/* Date labels */}
      {labelPoints.map((p) => (
        <text
          key={p.date + "l"}
          x={p.x} y={H + 14}
          textAnchor="middle"
          fontSize="8"
          fill="rgba(255,255,255,0.25)"
        >
          {p.date.slice(5)}
        </text>
      ))}
    </svg>
  );
}

function BarChart({ data }: { data: { hour: number; count: number }[] }) {
  const W = 600, H = 100;
  const max = Math.max(...data.map((d) => d.count), 1);
  const barW = W / data.length;
  const gap = 2;
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000).getUTCHours();

  return (
    <svg viewBox={`0 0 ${W} ${H + 16}`} className="w-full" preserveAspectRatio="none">
      {data.map((d, i) => {
        const bh = Math.max((d.count / max) * H, d.count > 0 ? 4 : 0);
        const isNow = d.hour === now;
        const isFuture = d.hour > now;
        return (
          <g key={d.hour}>
            <rect
              x={i * barW + gap / 2}
              y={H - bh}
              width={barW - gap}
              height={bh}
              rx="2"
              fill={isNow ? "#C8102E" : isFuture ? "rgba(255,255,255,0.04)" : "rgba(200,16,46,0.45)"}
            />
            {(i % 3 === 0 || isNow) && (
              <text
                x={i * barW + barW / 2}
                y={H + 12}
                textAnchor="middle"
                fontSize="7.5"
                fill={isNow ? "rgba(200,16,46,0.8)" : "rgba(255,255,255,0.2)"}
              >
                {d.hour}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function StatCard({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div
      className="flex-1 rounded-2xl px-5 py-4 flex flex-col gap-1 border"
      style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}
    >
      <span className="text-xs text-white/35 font-medium uppercase tracking-wider">{label}</span>
      <span className="text-4xl font-black tracking-tight leading-none">{value}</span>
      {sub && <span className="text-xs text-white/25 mt-0.5">{sub}</span>}
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  const peakHour = data
    ? data.hourly.reduce((best, h) => (h.count > best.count ? h : best), data.hourly[0])
    : null;

  const avgPerDay = data
    ? Math.round(data.totals.month / 30)
    : 0;

  return (
    <div className="min-h-screen bg-[#070709] text-white">
      <div className="px-5 pt-12 pb-6 max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Link
            href="/master"
            className="p-2 rounded-xl transition-colors"
            style={{ background: "rgba(255,255,255,0.06)" }}
          >
            <ArrowLeft className="w-4 h-4 text-white/50" />
          </Link>
          <div className="flex items-center gap-2">
            <MapleLeaf className="text-base" />
            <span className="text-xs text-white/35 uppercase tracking-[0.2em] font-medium">
              Canada Bar
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mb-7">
          <ScanLine className="w-5 h-5 text-[#C8102E]" />
          <h1 className="text-2xl font-black tracking-tight">Статистика сканов</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-7 h-7 text-[#C8102E] animate-spin" />
          </div>
        ) : data && (
          <div className="flex flex-col gap-6">

            {/* Summary cards */}
            <div className="flex gap-3">
              <StatCard label="Сегодня" value={data.totals.today} />
              <StatCard label="Неделя" value={data.totals.week} />
              <StatCard label="Месяц" value={data.totals.month} sub={`~${avgPerDay}/день`} />
            </div>

            {/* Hourly chart */}
            <div
              className="rounded-2xl p-5 border"
              style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-white/70">По часам — сегодня</span>
                {peakHour && peakHour.count > 0 && (
                  <span className="text-xs text-white/30">
                    пик в <span className="text-white/55 font-semibold">{peakHour.hour}:00</span>
                    {" "}· {peakHour.count} скан{peakHour.count === 1 ? "" : peakHour.count < 5 ? "а" : "ов"}
                  </span>
                )}
              </div>
              <BarChart data={data.hourly} />
            </div>

            {/* Daily chart */}
            <div
              className="rounded-2xl p-5 border"
              style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-white/70">По дням — 30 дней</span>
                <span className="text-xs text-white/30">
                  всего <span className="text-white/55 font-semibold">{data.totals.month}</span>
                </span>
              </div>
              <AreaChart data={data.daily} />
            </div>

            {data.totals.month === 0 && (
              <p className="text-center text-sm text-white/25 py-4">
                Статистика появится после первых сканирований
              </p>
            )}

          </div>
        )}
      </div>
    </div>
  );
}
