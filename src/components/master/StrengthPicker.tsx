"use client";

export const STRENGTHS = [
  { id: "light",        label: "Лёгкий",         emoji: "🌿" },
  { id: "below_medium", label: "Ниже среднего",   emoji: "🍃" },
  { id: "medium",       label: "Средний",         emoji: "⚡" },
  { id: "above_medium", label: "Выше среднего",   emoji: "🔥" },
  { id: "strong",       label: "Крепкий",         emoji: "💀" },
];

interface Props { value: string; onChange: (v: string) => void; }

export default function StrengthPicker({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {STRENGTHS.map(s => {
        const active = value === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onChange(s.id)}
            className="flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 px-1 transition-all active:scale-95"
            style={active
              ? { background: "rgba(200,16,46,0.15)", borderColor: "#C8102E", color: "#ff4d6d", boxShadow: "0 0 14px #C8102E44" }
              : { background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" }
            }
          >
            <span className="text-xl">{s.emoji}</span>
            <span className="text-[10px] font-semibold leading-tight text-center">{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}
