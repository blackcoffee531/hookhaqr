"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import StrengthPicker from "@/components/master/StrengthPicker";
import IngredientPicker from "@/components/master/IngredientPicker";
import VoiceButton from "@/components/master/VoiceButton";
import type { Ingredient } from "@/lib/ingredients";
import { ArrowLeft, Loader2, CheckCircle2, Pencil } from "lucide-react";
import Link from "next/link";
import MapleLeaf from "@/components/MapleLeaf";

interface Device { id: string; name: string; }
interface Session {
  id: string;
  strength: string;
  description: string | null;
  tableNumber: string | null;
  ingredients: Ingredient[];
}

function qrLabel(name: string) {
  return name.startsWith("QR ") ? `#${name.slice(3)}` : name;
}

const FRESH_OPTIONS = [
  { name: "Холодок", emoji: "❄️" },
  { name: "Мята",    emoji: "🌿" },
];

export default function MasterEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [device, setDevice] = useState<Device | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [strength, setStrength] = useState("medium");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [tableNumber, setTableNumber] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/devices/${id}`).then(r => r.json()),
      fetch(`/api/devices/${id}/active`).then(r => r.ok ? r.json() : null),
    ]).then(([dev, activeResp]) => {
      setDevice(dev);
      const sess = activeResp?.session ?? null;
      if (!sess) { setNotFound(true); return; }
      setSession(sess);
      setStrength(sess.strength);
      setIngredients(sess.ingredients);
      setTableNumber(sess.tableNumber ?? "");
      setDescription(sess.description ?? "");
    });
  }, [id]);

  const toggleFresh = (opt: { name: string; emoji: string }) => {
    setIngredients(prev => {
      const exists = prev.some(i => i.name === opt.name && i.category === "fresh");
      return exists
        ? prev.filter(i => !(i.name === opt.name && i.category === "fresh"))
        : [...prev, { name: opt.name, category: "fresh", emoji: opt.emoji }];
    });
  };

  const handleSubmit = async () => {
    if (!session || !ingredients.length) return;
    setLoading(true);
    try {
      const originalIngredients = session.ingredients.map(i => i.name).sort().join(",");
      const newIngredients = ingredients.map(i => i.name).sort().join(",");
      const ingredientsChanged = originalIngredients !== newIngredients;

      await fetch(`/api/sessions/${session.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          strength,
          ingredients,
          description: description.trim() || null,
          tableNumber: tableNumber.trim() || null,
          ...(ingredientsChanged && { mixNotes: null }),
        }),
      });
      setSuccess(true);
      setTimeout(() => router.push("/master"), 1400);
    } finally {
      setLoading(false);
    }
  };

  if (!device || (!session && !notFound)) return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center">
      <Loader2 className="w-7 h-7 text-[#C8102E] animate-spin" />
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center gap-4 px-8 text-center">
      <p className="text-white/50 text-base">Активная сессия не найдена</p>
      <Link href="/master" className="text-[#C8102E] text-sm font-semibold">← Назад</Link>
    </div>
  );

  if (success) return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center gap-5 px-8 text-center">
      <CheckCircle2 className="w-16 h-16 text-emerald-400" strokeWidth={1.5} />
      <div>
        <p className="text-white text-xl font-bold">Изменено!</p>
        <p className="text-white/35 text-sm mt-1">Гость уже видит обновлённую информацию</p>
      </div>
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
        <div className="flex items-center gap-2 pl-1">
          <Pencil className="w-4 h-4 text-white/40" />
          <h1 className="text-2xl font-bold">Изменить QR-код {device && qrLabel(device.name)}</h1>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">

        {/* Voice input */}
        <div className="flex flex-col items-center py-2">
          <p className="text-[11px] text-white/35 uppercase tracking-[0.2em] font-semibold mb-3">
            Голосовой ввод
          </p>
          <VoiceButton
            onResult={({ ingredients: ing, strength: str, tableNumber: tbl, description: desc }) => {
              if (ing.length) setIngredients(ing);
              if (str) setStrength(str);
              if (tbl !== null) setTableNumber(tbl);
              if (desc !== null) setDescription(desc);
            }}
          />
        </div>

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

        {/* Table number */}
        <div>
          <p className="text-[11px] text-white/35 uppercase tracking-[0.2em] font-semibold mb-3">
            Номер стола
          </p>
          <input
            type="tel"
            value={tableNumber}
            onChange={e => setTableNumber(e.target.value.replace(/\D/g, ""))}
            placeholder="Напр.: 7"
            inputMode="numeric"
            pattern="[0-9]*"
            className="w-full rounded-2xl px-4 py-3.5 text-sm text-white placeholder-white/20 border border-white/8 focus:outline-none focus:border-[#C8102E]/40 transition-colors"
            style={{ background: "rgba(255,255,255,0.04)" }}
          />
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

        <div className="h-20" />
      </div>

      {/* Submit */}
      <div className="fixed bottom-0 left-0 right-0 px-4 pb-8 pt-4"
        style={{ background: "linear-gradient(to top, #070709 70%, transparent)" }}>
        <button
          onClick={handleSubmit}
          disabled={!ingredients.length || loading}
          className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-bold text-sm text-white transition-all active:scale-[0.98] disabled:opacity-35"
          style={{
            background: ingredients.length ? "#C8102E" : "rgba(255,255,255,0.1)",
            boxShadow: ingredients.length ? "0 4px 25px #C8102E55" : "none",
          }}
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Pencil className="w-4 h-4" /> Сохранить изменения</>}
        </button>
      </div>
    </div>
  );
}
