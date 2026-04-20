"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, CheckCircle2, Plus, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import Link from "next/link";
import MapleLeaf from "@/components/MapleLeaf";

interface IngredientInSession {
  name: string;
  category: string;
  emoji: string;
}

interface RecipeItem {
  ingredient: string;   // название из сессии (напр. "Малина")
  emoji: string;
  brand: string;        // бренд (напр. "Burn")
  fullName: string;     // полное название (напр. "Burn Wild Berries Малина")
  percent: number;      // процент (напр. 60)
}

interface Session {
  id: string;
  ingredients: IngredientInSession[];
  mixNotes: string | null;
}

interface Device { id: string; name: string; }

export default function RecipePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [device, setDevice] = useState<Device | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<RecipeItem[]>([]);
  const [layers, setLayers] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const totalPercent = items.reduce((sum, i) => sum + (i.percent || 0), 0);

  useEffect(() => {
    fetch(`/api/devices/${id}/active`)
      .then(r => r.json())
      .then(data => {
        setDevice(data.device);
        setSession(data.session);

        // Если уже есть рецепт — загружаем его
        if (data.session?.mixNotes) {
          try {
            const parsed = JSON.parse(data.session.mixNotes);
            if (Array.isArray(parsed)) {
              setItems(parsed);
              setLoading(false);
              return;
            }
            if (parsed?.items && Array.isArray(parsed.items)) {
              setItems(parsed.items);
              setLayers(!!parsed.layers);
              setLoading(false);
              return;
            }
          } catch { /* plain text, ignore */ }
        }

        // Иначе — предзаполняем из ингредиентов сессии
        if (data.session?.ingredients) {
          setItems(
            data.session.ingredients.map((ing: IngredientInSession) => ({
              ingredient: ing.name,
              emoji: ing.emoji,
              brand: "",
              fullName: "",
              percent: 0,
            }))
          );
        }
        setLoading(false);
      });
  }, [id]);

  const update = (idx: number, field: keyof RecipeItem, value: string | number) => {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const addCustom = () => {
    setItems(prev => [...prev, { ingredient: "", emoji: "✨", brand: "", fullName: "", percent: 0 }]);
  };

  const remove = (idx: number) => {
    setItems(prev => prev.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const to = idx + dir;
    setItems(prev => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[to]] = [next[to], next[idx]];
      return next;
    });
  };

  const handleSave = async () => {
    if (!session) return;
    setSaving(true);
    await fetch(`/api/sessions/${session.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mixNotes: JSON.stringify({ items, layers }),
        mixRequested: false,
      }),
    });
    setSaved(true);
    setTimeout(() => router.push("/master"), 1200);
  };

  if (loading) return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center">
      <Loader2 className="w-7 h-7 text-[#C8102E] animate-spin" />
    </div>
  );

  if (saved) return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center gap-4">
      <CheckCircle2 className="w-16 h-16 text-emerald-400" strokeWidth={1.5} />
      <p className="text-white text-xl font-bold">Рецепт сохранён!</p>
      <p className="text-white/35 text-sm">Гость теперь может его увидеть</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070709] text-white flex flex-col">

      {/* Header */}
      <div className="px-4 pt-12 pb-4 border-b border-white/5">
        <div className="flex items-center gap-3 mb-1">
          <Link href="/master" className="p-2 rounded-xl hover:bg-white/8 -ml-2">
            <ArrowLeft className="w-5 h-5 text-white/50" />
          </Link>
          <div className="flex items-center gap-2">
            <MapleLeaf className="text-base" />
            <span className="text-xs text-white/35 uppercase tracking-widest">Canada Bar</span>
          </div>
        </div>
        <h1 className="text-xl font-bold pl-1">{device?.name}</h1>
        <p className="text-sm text-[#C8102E] pl-1 mt-0.5">Расписать рецепт микса</p>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-3">

        {/* % total indicator */}
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] text-white/35 uppercase tracking-[0.2em] font-semibold">
            Ингредиенты
          </p>
          <span
            className="text-xs font-bold px-2 py-0.5 rounded-full"
            style={{
              background: totalPercent === 100 ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.08)",
              color: totalPercent === 100 ? "#22c55e" : totalPercent > 100 ? "#ef4444" : "rgba(255,255,255,0.4)",
            }}
          >
            {totalPercent}% из 100%
          </span>
        </div>

        {items.map((item, idx) => (
          <div
            key={idx}
            className="rounded-2xl p-4 space-y-3 border"
            style={{
              background: "rgba(255,255,255,0.03)",
              borderColor: layers ? "rgba(200,16,46,0.2)" : "rgba(255,255,255,0.08)",
            }}
          >
            {/* Row 1: layer badge / emoji + ingredient name + actions */}
            <div className="flex items-center gap-2">
              {layers ? (
                <div className="flex items-center gap-1 shrink-0">
                  {/* Up/down buttons */}
                  <div className="flex flex-col">
                    <button
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-0.5 rounded hover:bg-white/10 disabled:opacity-20 text-white/40 hover:text-white/70 transition-colors"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="p-0.5 rounded hover:bg-white/10 disabled:opacity-20 text-white/40 hover:text-white/70 transition-colors"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                  {/* Layer number */}
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                    style={{ background: "rgba(200,16,46,0.25)", color: "#ff4d6d" }}
                  >
                    {idx + 1}
                  </div>
                </div>
              ) : (
                <span className="text-xl shrink-0">{item.emoji}</span>
              )}
              <input
                type="text"
                value={item.ingredient}
                onChange={e => update(idx, "ingredient", e.target.value)}
                placeholder="Ингредиент"
                className="flex-1 bg-transparent text-sm font-semibold text-white placeholder-white/25 focus:outline-none"
              />
              <button
                onClick={() => remove(idx)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/25 hover:text-white/50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Row 2: Brand */}
            <input
              type="text"
              value={item.brand}
              onChange={e => update(idx, "brand", e.target.value)}
              placeholder="Бренд"
              className="w-full rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none border border-white/8 focus:border-[#C8102E]/40 transition-colors"
              style={{ background: "rgba(255,255,255,0.04)" }}
            />

            {/* Row 3: Full name */}
            <input
              type="text"
              value={item.fullName}
              onChange={e => update(idx, "fullName", e.target.value)}
              placeholder="Полное название"
              className="w-full rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none border border-white/8 focus:border-[#C8102E]/40 transition-colors"
              style={{ background: "rgba(255,255,255,0.04)" }}
            />

            {/* Row 4: Percent */}
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={100}
                value={item.percent}
                onChange={e => update(idx, "percent", Number(e.target.value))}
                className="flex-1 accent-[#C8102E]"
              />
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={item.percent || ""}
                  onChange={e => update(idx, "percent", Number(e.target.value))}
                  placeholder="0"
                  className="w-14 rounded-xl px-2 py-1.5 text-sm text-center font-bold text-white focus:outline-none border border-white/10 focus:border-[#C8102E]/40"
                  style={{ background: "rgba(255,255,255,0.06)" }}
                />
                <span className="text-sm text-white/40">%</span>
              </div>
            </div>
          </div>
        ))}

        {/* Add custom ingredient */}
        <button
          onClick={addCustom}
          className="w-full flex items-center justify-center gap-2 rounded-2xl py-3 text-sm text-white/40 border border-dashed border-white/15 hover:border-white/25 hover:text-white/60 transition-all"
        >
          <Plus className="w-4 h-4" />
          Добавить ингредиент
        </button>

        {/* Layers toggle */}
        <button
          onClick={() => setLayers(v => !v)}
          className="w-full flex items-center justify-between rounded-2xl px-4 py-3.5 border transition-colors"
          style={{
            background: layers ? "rgba(200,16,46,0.1)" : "rgba(255,255,255,0.03)",
            borderColor: layers ? "rgba(200,16,46,0.4)" : "rgba(255,255,255,0.08)",
          }}
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">🧅</span>
            <div className="text-left">
              <p className="text-sm font-semibold text-white">Забивается слоями</p>
              <p className="text-xs text-white/35 mt-0.5">Ингредиенты укладываются по очереди</p>
            </div>
          </div>
          <div
            className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors"
            style={{
              background: layers ? "#C8102E" : "transparent",
              borderColor: layers ? "#C8102E" : "rgba(255,255,255,0.2)",
            }}
          >
            {layers && <span className="text-white text-xs font-bold">✓</span>}
          </div>
        </button>

        <div className="h-24" />
      </div>

      {/* Save button */}
      <div className="fixed bottom-0 left-0 right-0 px-4 pb-8 pt-4"
        style={{ background: "linear-gradient(to top, #070709 70%, transparent)" }}>
        {totalPercent !== 100 && (
          <p className="text-center text-xs text-white/30 mb-2">
            {totalPercent < 100
              ? `Осталось распределить ${100 - totalPercent}%`
              : `Превышение на ${totalPercent - 100}%`}
          </p>
        )}
        <button
          onClick={handleSave}
          disabled={saving || items.length === 0}
          className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-bold text-base text-white transition-all active:scale-[0.98] disabled:opacity-35"
          style={{ background: "#C8102E", boxShadow: "0 4px 25px #C8102E55" }}
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : "Сохранить рецепт"}
        </button>
      </div>
    </div>
  );
}
