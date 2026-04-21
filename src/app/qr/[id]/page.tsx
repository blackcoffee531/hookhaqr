"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ScrollText, X, ExternalLink, Wind } from "lucide-react";
import Image from "next/image";
import { INGREDIENT_CATEGORIES } from "@/lib/ingredients";
import MapleLeaf from "@/components/MapleLeaf";

interface Ingredient { name: string; category: string; emoji: string; }
interface Session {
  id: string; strength: string; description: string | null;
  mixNotes: string | null; ingredients: Ingredient[]; createdAt: string;
}
interface Device { id: string; name: string; hookahModel: string | null; image: string | null; }

const STRENGTH_CONFIG: Record<string, {
  label: string; emoji: string;
  auroraColors: string[];
  badgeColor: string;
}> = {
  light:        { label: "Лёгкий",        emoji: "🌿", auroraColors: ["#0d4f3c","#0a6644","#1a8c5c"], badgeColor: "#10b981" },
  below_medium: { label: "Ниже среднего", emoji: "🍃", auroraColors: ["#134e4a","#0f766e","#0d4f3c"], badgeColor: "#14b8a6" },
  medium:       { label: "Средний",       emoji: "⚡", auroraColors: ["#7c2d12","#c8102e","#9e0d24"], badgeColor: "#C8102E" },
  above_medium: { label: "Выше среднего", emoji: "🔥", auroraColors: ["#92400e","#b45309","#c8102e"], badgeColor: "#f97316" },
  strong:       { label: "Крепкий",       emoji: "💀", auroraColors: ["#3b0764","#6b21a8","#c8102e"], badgeColor: "#a855f7" },
};

export default function QRPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [device, setDevice] = useState<Device | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showRecipe, setShowRecipe] = useState(false);
  const [showMixInfo, setShowMixInfo] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [tipTapped, setTipTapped] = useState(false);

  const fetchSession = () =>
    fetch(`/api/devices/${id}/active`)
      .then(r => r.json())
      .then(d => {
        setSession(d.session);
        setDevice(d.device);
        setSessionId(d.session?.id ?? null);
        setLoading(false);
      });

  useEffect(() => {
    fetchSession();

    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      try {
        const payload = JSON.parse(e.data);
        if (payload.type === "recipe_ready" && payload.deviceId === id) {
          fetchSession();
        }
      } catch { /* ignore */ }
    };
    return () => es.close();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const cfg = session ? STRENGTH_CONFIG[session.strength] : null;

  const grouped = session?.ingredients.reduce<Record<string, Ingredient[]>>((acc, ing) => {
    if (!acc[ing.category]) acc[ing.category] = [];
    acc[ing.category].push(ing);
    return acc;
  }, {}) ?? {};

  if (loading) return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center">
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}>
        <MapleLeaf className="text-4xl" />
      </motion.div>
    </div>
  );

  if (!session) return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center gap-5 px-8 text-center">
      <Wind className="w-14 h-14 text-white/15" />
      <p className="text-white/50 text-lg font-medium">Кальян ещё не готов</p>
      <p className="text-white/25 text-sm">Мастер скоро займётся этим кальяном</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070709] text-white overflow-hidden relative">

      {/* ── AURORA BACKGROUND ── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Layer 1 */}
        <div
          className="aurora-layer absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full blur-[120px] opacity-30"
          style={{ background: `radial-gradient(circle, ${cfg?.auroraColors[0]}, transparent 70%)` }}
        />
        {/* Layer 2 */}
        <div
          className="aurora-layer absolute -top-20 right-0 w-[500px] h-[500px] rounded-full blur-[100px] opacity-25"
          style={{
            background: `radial-gradient(circle, ${cfg?.auroraColors[1]}, transparent 70%)`,
            animationDelay: "-4s",
          }}
        />
        {/* Layer 3 — bottom */}
        <div
          className="aurora-layer absolute bottom-0 left-1/2 -translate-x-1/2 w-[400px] h-[400px] rounded-full blur-[100px] opacity-20"
          style={{
            background: `radial-gradient(circle, ${cfg?.auroraColors[2]}, transparent 70%)`,
            animationDelay: "-8s",
          }}
        />
        {/* Dark vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />
      </div>

      {/* ── SMOKE PARTICLES ── */}
      {[10, 28, 50, 70, 88].map((x, i) => (
        <div
          key={i}
          className="smoke-particle absolute bottom-0 w-20 h-20 rounded-full blur-2xl"
          style={{
            left: `${x}%`,
            background: `${cfg?.auroraColors[i % 3]}44`,
            animationDelay: `${i * 1.4}s`,
            animationDuration: `${6 + i * 0.6}s`,
          }}
        />
      ))}

      {/* ── DECORATIVE MAPLE LEAVES ── */}
      <MapleLeaf className="absolute top-12 right-6 text-[64px] rotate-12 pulse-glow" opacity={0.18} />
      <MapleLeaf className="absolute bottom-32 left-4 text-[40px] -rotate-6 pulse-glow" opacity={0.12} />

      {/* ── CONTENT ── */}
      <div className="relative z-10 flex flex-col min-h-screen px-5 pb-8 pt-safe">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="pt-10 pb-5 flex items-center justify-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur">
            <MapleLeaf className="text-sm" />
            <span className="text-xs text-white/50 uppercase tracking-[0.2em] font-medium">Canada Bar</span>
            <MapleLeaf className="text-sm" />
          </div>
        </motion.div>

        {/* Hookah photo + info row */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.45 }}
          className="flex gap-4 items-stretch mb-5"
        >
          {/* Photo */}
          {device?.image ? (
            <div
              className="relative shrink-0 w-[140px] rounded-2xl overflow-hidden border border-white/10"
              style={{ background: "rgba(255,255,255,0.04)", minHeight: 180 }}
            >
              <Image
                src={device.image}
                alt={device.hookahModel ?? device.name}
                fill
                className="object-contain"
              />
            </div>
          ) : null}

          {/* Info */}
          <div className="flex flex-col justify-center gap-3 flex-1">
            <div>
              <p className="text-white/35 text-[11px] uppercase tracking-widest mb-0.5">{device?.name}</p>
              {device?.hookahModel && (
                <p className="text-white text-xl font-bold leading-tight">{device.hookahModel}</p>
              )}
            </div>

            {session.description && (
              <p className="text-white/60 text-sm leading-snug">{session.description}</p>
            )}

            {/* Strength badge */}
            <div
              className="self-start px-3 py-1.5 rounded-full text-xs font-bold tracking-wide border"
              style={{
                background: `${cfg?.badgeColor}22`,
                borderColor: `${cfg?.badgeColor}55`,
                color: cfg?.badgeColor,
                boxShadow: `0 0 14px ${cfg?.badgeColor}33`,
              }}
            >
              {cfg?.emoji} {cfg?.label}
            </div>
          </div>
        </motion.div>

        {/* Ingredients card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="rounded-2xl border border-white/8 backdrop-blur mb-4 overflow-hidden"
          style={{ background: "rgba(255,255,255,0.04)" }}
        >
          <div className="px-4 py-3 border-b border-white/6">
            <p className="text-[10px] text-white/35 uppercase tracking-[0.25em] font-semibold">Состав</p>
          </div>
          <div className="px-4 py-3 space-y-2.5">
            {Object.entries(grouped).map(([catId, items]) => {
              const cat = INGREDIENT_CATEGORIES.find(c => c.id === catId);
              return (
                <div key={catId} className="flex items-start gap-3">
                  <span className="text-lg mt-0.5 shrink-0">{cat?.emoji}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map(ing => (
                      <span
                        key={ing.name}
                        className="rounded-full px-3 py-1 text-sm font-medium border"
                        style={{
                          background: "rgba(255,255,255,0.06)",
                          borderColor: "rgba(255,255,255,0.1)",
                        }}
                      >
                        {ing.name}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="space-y-3"
        >
          {/* Tips */}
          <button
            onClick={() => {
              setTipTapped(true);
              window.open("https://netmonet.co/qr/841432/tip?o=6", "_blank");
              setTimeout(() => setTipTapped(false), 2000);
            }}
            className="relative w-full flex items-center justify-center gap-2.5 rounded-2xl py-4 font-bold text-base overflow-hidden transition-transform active:scale-[0.97]"
            style={{
              background: `linear-gradient(135deg, #C8102E, #9e0d24)`,
              boxShadow: `0 4px 30px #C8102E55`,
            }}
          >
            <MapleLeaf className="text-xl" />
            {tipTapped ? "Открываю…" : "Оставить чаевые"}
            <ExternalLink className="w-4 h-4 opacity-60" />
          </button>

          {/* Mix request / Recipe */}
          {session.mixNotes ? (
            <button
              onClick={() => setShowRecipe(true)}
              className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 font-semibold text-sm border border-white/12 backdrop-blur transition-all active:scale-[0.97]"
              style={{ background: "rgba(255,255,255,0.06)" }}
            >
              <ScrollText className="w-4 h-4 text-white/60" />
              Посмотреть рецепт мастера
            </button>
          ) : (
            <div className="space-y-2">
              <button
                onClick={() => {
                  if (!requestSent) setShowMixInfo(true);
                }}
                disabled={requestSent}
                className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 font-semibold text-sm border border-white/12 backdrop-blur transition-all active:scale-[0.97] disabled:opacity-60"
                style={{ background: "rgba(255,255,255,0.06)" }}
              >
                <Heart className="w-4 h-4 text-white/60" />
                {requestSent ? "✓ Запрос отправлен мастеру" : "Мой микс подробно"}
              </button>
              {!requestSent && (
                <p className="text-center text-[11px] text-white/25 px-4">
                  Мастер получит уведомление и сможет сохранить рецепт для тебя
                </p>
              )}
            </div>
          )}
        </motion.div>

        {/* Footer */}
        <p className="text-center text-[11px] text-white/15 mt-6 tracking-wide">
          Приятного курения ✦ Canada Bar
        </p>
      </div>

      {/* ── RECIPE BOTTOM SHEET ── */}
      <AnimatePresence>
        {showRecipe && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-md"
            onClick={() => setShowRecipe(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              onClick={e => e.stopPropagation()}
              className="w-full rounded-t-3xl border-t border-x border-white/10 p-6 pb-10"
              style={{ background: "#0f0f12" }}
            >
              {/* Handle */}
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-5" />
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <MapleLeaf className="text-xl" />
                  <h2 className="font-bold text-lg">Состав кальяна</h2>
                </div>
                <button onClick={() => setShowRecipe(false)} className="p-2 rounded-full hover:bg-white/10">
                  <X className="w-5 h-5 text-white/40" />
                </button>
              </div>
              {(() => {
                type RecipeItem = { ingredient: string; emoji: string; brand: string; fullName: string; percent: number };
                let recipeItems: RecipeItem[] | null = null;
                let isLayers = false;
                try {
                  const p = JSON.parse(session.mixNotes ?? "");
                  if (Array.isArray(p)) {
                    recipeItems = p;
                  } else if (p?.items && Array.isArray(p.items)) {
                    recipeItems = p.items;
                    isLayers = !!p.layers;
                  }
                } catch { /* plain text */ }

                return recipeItems ? (
                  <div className="space-y-2">
                    {isLayers && (
                      <div
                        className="flex items-center gap-2 rounded-xl px-3 py-2 mb-1"
                        style={{ background: "rgba(200,16,46,0.12)", border: "1px solid rgba(200,16,46,0.3)" }}
                      >
                        <span className="text-base">🧅</span>
                        <p className="text-xs font-semibold text-[#ff4d6d]">Забивается слоями</p>
                      </div>
                    )}
                    {recipeItems.map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                      >
                        {isLayers ? (
                          <div className="shrink-0 flex flex-col items-center gap-0.5">
                            <div
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
                              style={{ background: "rgba(200,16,46,0.25)", color: "#ff4d6d" }}
                            >
                              {i + 1}
                            </div>
                            <span className="text-[9px] text-white/30 uppercase tracking-wide">слой</span>
                          </div>
                        ) : (
                          <span className="text-xl shrink-0">{item.emoji}</span>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{item.fullName || item.ingredient}</p>
                          {item.brand && (
                            <p className="text-xs text-white/40 truncate">{item.brand}</p>
                          )}
                        </div>
                        <div
                          className="shrink-0 text-sm font-bold px-2.5 py-1 rounded-full"
                          style={{ background: "rgba(200,16,46,0.2)", color: "#ff4d6d" }}
                        >
                          {item.percent}%
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-white/70 text-sm leading-relaxed whitespace-pre-wrap">{session.mixNotes}</p>
                );
              })()}
              <div className="mt-5 flex flex-col items-center gap-1">
                <p className="text-sm font-semibold text-white/60">📸 Сделай скриншот этого экрана</p>
                <p className="text-xs text-white/25 text-center">
                  Покажи мастеру при следующем визите — он повторит этот микс
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── MIX REQUEST INFO SHEET ── */}
      <AnimatePresence>
        {showMixInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-md"
            onClick={() => setShowMixInfo(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              onClick={e => e.stopPropagation()}
              className="w-full rounded-t-3xl border-t border-x border-white/10 p-6 pb-10"
              style={{ background: "#0f0f12" }}
            >
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-5" />
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">Запрос микса</h2>
                <button onClick={() => setShowMixInfo(false)} className="p-2 rounded-full hover:bg-white/10">
                  <X className="w-5 h-5 text-white/40" />
                </button>
              </div>

              <div className="rounded-2xl p-4 mb-5" style={{ background: "rgba(200,16,46,0.1)", border: "1px solid rgba(200,16,46,0.25)" }}>
                <p className="text-sm text-white/80 leading-relaxed">
                  <span className="font-semibold text-white">Что это значит?</span>
                  <br /><br />
                  Мастер получит уведомление и подробно распишет твой микс — бренды, названия и проценты каждого ингредиента.
                  <br /><br />
                  Ты получишь рецепт прямо на этом экране — <span className="text-white font-medium">сделай скриншот</span>, и сможешь заказать точно такой же микс в любом другом заведении.
                </p>
              </div>

              <button
                onClick={async () => {
                  setShowMixInfo(false);
                  setRequestSent(true);
                  if (sessionId) {
                    await fetch(`/api/sessions/${sessionId}`, {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ mixRequested: true }),
                    });
                  }
                }}
                className="w-full rounded-2xl py-4 font-bold text-base text-white transition-all active:scale-[0.98]"
                style={{ background: "#C8102E", boxShadow: "0 4px 20px #C8102E44" }}
              >
                Отправить запрос мастеру
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
