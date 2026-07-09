"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, ScanLine } from "lucide-react";
import MapleLeaf from "@/components/MapleLeaf";

interface HourSlot  { hour: number; count: number; }
interface WeekSlot  { dow: number; label: string; date: string; count: number; isToday: boolean; isFuture: boolean; }
interface MonthSlot { day: number; count: number; isToday: boolean; isFuture: boolean; }

interface AnalyticsData {
  totals: { today: number; week: number; month: number };
  nowHour: number;
  hourly: HourSlot[];
  weekly: WeekSlot[];
  monthly: MonthSlot[];
}

// ── Shared bar chart engine ──────────────────────────────────────────────────
function Bars<T extends { count: number }>({
  data,
  getId,
  getLabel,
  getColor,
  showLabel,
  H = 100,
}: {
  data: T[];
  getId: (d: T) => string;
  getLabel: (d: T, i: number) => string | null;
  getColor: (d: T) => string;
  showLabel: (d: T, i: number) => boolean;
  H?: number;
}) {
  const W = 600;
  const max = Math.max(...data.map((d) => d.count), 1);
  const barW = W / data.length;
  const gap = data.length > 20 ? 1.5 : 3;

  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" preserveAspectRatio="none">
      {data.map((d, i) => {
        const bh = Math.max((d.count / max) * H, d.count > 0 ? 4 : 0);
        const label = getLabel(d, i);
        return (
          <g key={getId(d)}>
            <rect
              x={i * barW + gap / 2}
              y={H - bh}
              width={barW - gap}
              height={bh || 2}
              rx="2"
              fill={bh > 0 ? getColor(d) : "rgba(255,255,255,0.04)"}
            />
            {showLabel(d, i) && label && (
              <text
                x={i * barW + barW / 2}
                y={H + 13}
                textAnchor="middle"
                fontSize="8"
                fill={getColor(d) === "#C8102E" ? "rgba(200,16,46,0.85)" : "rgba(255,255,255,0.25)"}
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ── Chart components ─────────────────────────────────────────────────────────
function HourlyChart({ data, nowHour }: { data: HourSlot[]; nowHour: number }) {
  const peak = data.reduce((b, h) => (h.count > b.count ? h : b), data[0]);
  return (
    <ChartCard
      title="По часам — сегодня"
      badge={peak.count > 0 ? `пик ${peak.hour}:00 · ${peak.count} скан${peak.count === 1 ? "" : peak.count < 5 ? "а" : "ов"}` : undefined}
    >
      <Bars
        data={data}
        getId={(d) => String(d.hour)}
        getLabel={(d) => `${d.hour}`}
        getColor={(d) => d.hour === nowHour ? "#C8102E" : d.hour > nowHour ? "rgba(255,255,255,0.06)" : "rgba(200,16,46,0.5)"}
        showLabel={(_, i) => i % 2 === 0 || data[i].hour === nowHour}
      />
    </ChartCard>
  );
}

function WeeklyChart({ data }: { data: WeekSlot[] }) {
  const peak = data.reduce((b, d) => (d.count > b.count ? d : b), data[0]);
  return (
    <ChartCard
      title="По дням — эта неделя"
      badge={peak.count > 0 ? `пик ${peak.label} · ${peak.count} скан${peak.count === 1 ? "" : peak.count < 5 ? "а" : "ов"}` : undefined}
    >
      <Bars
        data={data}
        getId={(d) => d.date}
        getLabel={(d) => d.label}
        getColor={(d) => d.isToday ? "#C8102E" : d.isFuture ? "rgba(255,255,255,0.06)" : "rgba(200,16,46,0.5)"}
        showLabel={() => true}
        H={90}
      />
    </ChartCard>
  );
}

function MonthlyChart({ data }: { data: MonthSlot[] }) {
  const peak = data.reduce((b, d) => (d.count > b.count ? d : b), data[0]);
  return (
    <ChartCard
      title={`По дням — ${data.length} дней`}
      badge={peak.count > 0 ? `пик ${peak.day} числа · ${peak.count} скан${peak.count === 1 ? "" : peak.count < 5 ? "а" : "ов"}` : undefined}
    >
      <Bars
        data={data}
        getId={(d) => String(d.day)}
        getLabel={(d) => String(d.day)}
        getColor={(d) => d.isToday ? "#C8102E" : d.isFuture ? "rgba(255,255,255,0.06)" : "rgba(200,16,46,0.5)"}
        showLabel={(d) => d.day === 1 || d.day % 5 === 0 || d.isToday}
        H={90}
      />
    </ChartCard>
  );
}

// ── Shared card wrapper ───────────────────────────────────────────────────────
function ChartCard({ title, badge, children }: { title: string; badge?: string; children: React.ReactNode }) {
  return (
    <div
      className="rounded-2xl p-5 border"
      style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold text-white/70">{title}</span>
        {badge && <span className="text-xs text-white/35">{badge}</span>}
      </div>
      {children}
    </div>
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

// ── Page ─────────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  const avgPerDay = data ? Math.round(data.totals.month / (data.monthly.filter((d) => !d.isFuture).length || 1)) : 0;

  return (
    <div className="min-h-screen bg-[#070709] text-white">
      <div className="px-5 pt-12 pb-10 max-w-2xl mx-auto">

        <div className="flex items-center gap-3 mb-8">
          <Link href="/master" className="p-2 rounded-xl" style={{ background: "rgba(255,255,255,0.06)" }}>
            <ArrowLeft className="w-4 h-4 text-white/50" />
          </Link>
          <div className="flex items-center gap-2">
            <MapleLeaf className="text-base" />
            <span className="text-xs text-white/35 uppercase tracking-[0.2em] font-medium">Canada Bar</span>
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
          <div className="flex flex-col gap-5">

            <div className="flex gap-3">
              <StatCard label="Сегодня" value={data.totals.today} />
              <StatCard label="Неделя"  value={data.totals.week} />
              <StatCard label="Месяц"   value={data.totals.month} sub={`~${avgPerDay}/день`} />
            </div>

            <HourlyChart  data={data.hourly}  nowHour={data.nowHour} />
            <WeeklyChart  data={data.weekly} />
            <MonthlyChart data={data.monthly} />

          </div>
        )}
      </div>
    </div>
  );
}
