"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import StrengthPicker from "@/components/master/StrengthPicker";
import IngredientPicker from "@/components/master/IngredientPicker";
import type { Ingredient } from "@/lib/ingredients";
import { ArrowLeft, Loader2, ChevronDown, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import MapleLeaf from "@/components/MapleLeaf";

interface Device { id: string; name: string; }

function qrLabel(name: string) {
  return name.startsWith("QR ") ? `#${name.slice(3)}` : name;
}

export default function MasterDevicePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [device, setDevice] = useState<Device | null>(null);
  const [strength, setStrength] = useState("medium");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);

  const FRESH_OPTIONS = [
    { name: "Холодок", emoji: "❄️" },
    { name: "Мята",    emoji: "🌿" },
  ];
  const toggleFresh = (opt: { name: string; emoji: string }) => {
    setIngredients(prev => {
      const exists = prev.some(i => i.name === opt.name && i.category === "fresh");
      return exists
        ? prev.filter(i => !(i.name === opt.name && i.category === "fresh"))
        : [...prev, { name: opt.name, category: "fresh", emoji: opt.emoji }];
    });
  };
  const [description, setDescription] = useState("");
  const [mixNotes, setMixNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<false | "done" | "order">(false);

  useEffect(() => {
    fetch(`/api/devices/${id}`).then(r => r.json()).then(setDevice);
  }, [id]);

  const handleSubmit = async (isPending = false) => {
    if (!ingredients.length) return;
    setLoading(true);
    try {
      await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: id, strength, ingredients, description, mixNotes, isPending }),
      });
      setSuccess(isPending ? "order" : "done");
      setTimeout(() => router.push("/master"), 1600);
    } finally {
      setLoading(false);
    }
  };

  if (!device) return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center">
      <Loader2 className="w-7 h-7 text-[#C8102E] animate-spin" />
    </div>
  );

  if (success) return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center gap-5 px-8 text-center">
      {success === "order" ? (
        <>
          <CheckCircle2 className="w-16 h-16 text-amber-400" strokeWidth={1.5} />
          <div>
            <p className="text-white text-xl font-bold">Заказ передан!</p>
            <p className="text-white/35 text-sm mt-1">Второй мастер уже видит состав</p>
          </div>
        </>
      ) : (
        <>
          <CheckCircle2 className="w-16 h-16 text-emerald-400" strokeWidth={1.5} />
          <div>
            <p className="text-white text-xl font-bold">Готово!</p>
            <p className="text-white/35 text-sm mt-1">Гость уже видит информацию</p>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070709] text-white flex flex-col">

      {/* Header */}
      <div className="px-4 pt-12 pb-4 border-b border-white/5">
        <div className="flex items-center gap-3 mb-1">
          <Link href="/master" className="p-2 rounded-xl hover:bg-white/8 transition-colors -ml-2">
            <ArrowLeft className="w-5 h-5 text-white/50" />
          </Link>
          <div className="flex items-center gap-2">
            <MapleLeaf className="text-base" />
            <span className="text-xs text-white/35 uppercase tracking-widest">Canada Bar</span>
          </div>
        </div>
        <h1 className="text-2xl font-bold pl-1">QR-код {qrLabel(device.name)}</h1>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">

        {/* Strength */}
        <div>
          <p className="text-[11px] text-white/35 uppercase tracking-[0.2em] font-semibold mb-3">
            Крепость
          </p>
          <StrengthPicker value={strength} onChange={setStrength} />
        </div>

        {/* Ingredients */}
        <div>
          <p className="text-[11px] text-white/35 uppercase tracking-[0.2em] font-semibold mb-3">
            Ингредиенты
            {ingredients.length > 0 && (
              <span className="ml-2 text-[#C8102E] normal-case tracking-normal">
                {ingredients.length} выбрано
              </span>
            )}
          </p>
          <IngredientPicker selected={ingredients} onChange={setIngredients} />
        </div>

        {/* Fresh toggles */}
        <div>
          <p className="text-[11px] text-white/35 uppercase tracking-[0.2em] font-semibold mb-3">
            Холодящие добавки
          </p>
          <div className="flex gap-2">
            {FRESH_OPTIONS.map(opt => {
              const active = ingredients.some(i => i.name === opt.name && i.category === "fresh");
              return (
                <button
                  key={opt.name}
                  onClick={() => toggleFresh(opt)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-2xl py-3 font-semibold text-sm border transition-colors"
                  style={{
                    background: active ? "rgba(14,165,233,0.15)" : "rgba(255,255,255,0.03)",
                    borderColor: active ? "rgba(14,165,233,0.5)" : "rgba(255,255,255,0.08)",
                    color: active ? "#38bdf8" : "rgba(255,255,255,0.4)",
                  }}
                >
                  <span className="text-lg">{opt.emoji}</span>
                  {opt.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Description */}
        <div>
          <p className="text-[11px] text-white/35 uppercase tracking-[0.2em] font-semibold mb-3">
            Описание для гостя
          </p>
          <input
            type="text"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Напр.: Летний фруктово-ягодный микс"
            className="w-full rounded-2xl px-4 py-3.5 text-sm text-white placeholder-white/20 border border-white/8 focus:outline-none focus:border-[#C8102E]/40 transition-colors"
            style={{ background: "rgba(255,255,255,0.04)" }}
          />
        </div>

        {/* Recipe notes */}
        <div>
          <button
            type="button"
            onClick={() => setShowNotes(!showNotes)}
            className="flex items-center gap-2 text-[11px] text-white/35 uppercase tracking-[0.2em] font-semibold hover:text-white/55 transition-colors"
          >
            <span>Подробный рецепт</span>
            <ChevronDown
              className="w-3.5 h-3.5 transition-transform"
              style={{ transform: showNotes ? "rotate(180deg)" : "rotate(0deg)" }}
            />
          </button>
          {showNotes && (
            <textarea
              value={mixNotes}
              onChange={e => setMixNotes(e.target.value)}
              placeholder="Бренды, пропорции, способ набивки…"
              rows={4}
              className="mt-3 w-full rounded-2xl px-4 py-3.5 text-sm text-white placeholder-white/20 border border-white/8 focus:outline-none focus:border-[#C8102E]/40 resize-none transition-colors"
              style={{ background: "rgba(255,255,255,0.04)" }}
            />
          )}
        </div>

        {/* Bottom padding for button */}
        <div className="h-20" />
      </div>

      {/* Submit — fixed bottom */}
      <div className="fixed bottom-0 left-0 right-0 px-4 pb-8 pt-4"
        style={{ background: "linear-gradient(to top, #070709 70%, transparent)" }}>
        <div className="flex gap-2">
          {/* Передать в работу */}
          <button
            onClick={() => handleSubmit(true)}
            disabled={!ingredients.length || loading}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl py-4 font-bold text-sm text-white transition-all active:scale-[0.98] disabled:opacity-35"
            style={{
              background: ingredients.length ? "rgba(245,158,11,0.2)" : "rgba(255,255,255,0.06)",
              border: ingredients.length ? "1px solid rgba(245,158,11,0.45)" : "1px solid rgba(255,255,255,0.08)",
              color: ingredients.length ? "#fbbf24" : "rgba(255,255,255,0.3)",
            }}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Передать в работу"}
          </button>
          {/* Готово сейчас */}
          <button
            onClick={() => handleSubmit(false)}
            disabled={!ingredients.length || loading}
            className="flex-1 flex items-center justify-center gap-2 rounded-2xl py-4 font-bold text-sm text-white transition-all active:scale-[0.98] disabled:opacity-35"
            style={{
              background: ingredients.length ? "#C8102E" : "rgba(255,255,255,0.1)",
              boxShadow: ingredients.length ? "0 4px 25px #C8102E55" : "none",
            }}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><MapleLeaf className="text-lg" /> Готово</>}
          </button>
        </div>
      </div>
    </div>
  );
}
