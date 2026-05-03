"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  ScrollText,
  X,
  ExternalLink,
  Wind,
  BellRing,
} from "lucide-react";
import { INGREDIENT_CATEGORIES } from "@/lib/ingredients";
import MapleLeaf from "@/components/MapleLeaf";

interface Ingredient {
  name: string;
  category: string;
  emoji: string;
}
interface Session {
  id: string;
  strength: string;
  description: string | null;
  mixNotes: string | null;
  ingredients: Ingredient[];
  createdAt: string;
}

const STRENGTH_CONFIG: Record<
  string,
  {
    label: string;
    emoji: string;
    auroraColors: string[];
    badgeColor: string;
  }
> = {
  light: {
    label: "Лёгкий",
    emoji: "🌿",
    auroraColors: ["#0d4f3c", "#0a6644", "#1a8c5c"],
    badgeColor: "#10b981",
  },
  below_medium: {
    label: "Ниже среднего",
    emoji: "🍃",
    auroraColors: ["#134e4a", "#0f766e", "#0d4f3c"],
    badgeColor: "#14b8a6",
  },
  medium: {
    label: "Средний",
    emoji: "⚡",
    auroraColors: ["#7c2d12", "#c8102e", "#9e0d24"],
    badgeColor: "#C8102E",
  },
  above_medium: {
    label: "Выше среднего",
    emoji: "🔥",
    auroraColors: ["#92400e", "#b45309", "#c8102e"],
    badgeColor: "#f97316",
  },
  strong: {
    label: "Крепкий",
    emoji: "💀",
    auroraColors: ["#3b0764", "#6b21a8", "#c8102e"],
    badgeColor: "#a855f7",
  },
};

const CATEGORY_STYLE: Record<
  string,
  { bg: string; border: string; color: string }
> = {
  berries: {
    bg: "rgba(236,72,153,0.12)",
    border: "rgba(236,72,153,0.3)",
    color: "#f472b6",
  },
  fruits: {
    bg: "rgba(249,115,22,0.12)",
    border: "rgba(249,115,22,0.3)",
    color: "#fb923c",
  },
  herbal: {
    bg: "rgba(34,197,94,0.12)",
    border: "rgba(34,197,94,0.3)",
    color: "#4ade80",
  },
  alcohol: {
    bg: "rgba(168,85,247,0.12)",
    border: "rgba(168,85,247,0.3)",
    color: "#c084fc",
  },
  dessert: {
    bg: "rgba(245,158,11,0.12)",
    border: "rgba(245,158,11,0.3)",
    color: "#fbbf24",
  },
  citrus: {
    bg: "rgba(234,179,8,0.12)",
    border: "rgba(234,179,8,0.3)",
    color: "#facc15",
  },
  soft: {
    bg: "rgba(14,165,233,0.12)",
    border: "rgba(14,165,233,0.3)",
    color: "#38bdf8",
  },
  drinks: {
    bg: "rgba(6,182,212,0.12)",
    border: "rgba(6,182,212,0.3)",
    color: "#22d3ee",
  },
  spicy: {
    bg: "rgba(239,68,68,0.12)",
    border: "rgba(239,68,68,0.3)",
    color: "#f87171",
  },
  floral: {
    bg: "rgba(244,114,182,0.12)",
    border: "rgba(244,114,182,0.3)",
    color: "#f9a8d4",
  },
  noFlavor: {
    bg: "rgba(120,113,108,0.12)",
    border: "rgba(120,113,108,0.3)",
    color: "#a8a29e",
  },
  parfum: {
    bg: "rgba(244,114,182,0.12)",
    border: "rgba(244,114,182,0.3)",
    color: "#f9a8d4",
  },
  fresh: {
    bg: "rgba(14,165,233,0.12)",
    border: "rgba(14,165,233,0.3)",
    color: "#38bdf8",
  },
};

const GIF = "/hookha/7Iyh.gif";

function getMood(ingredients: Ingredient[]): string {
  const cats = new Set(ingredients.map((i) => i.category));
  const parts: string[] = [];
  if (cats.has("berries") && cats.has("fruits")) parts.push("фруктово-ягодный");
  else if (cats.has("berries")) parts.push("ягодный");
  else if (cats.has("fruits")) parts.push("фруктовый");
  if (cats.has("floral")) parts.push("цветочный");
  if (cats.has("citrus")) parts.push("цитрусовый");
  if (cats.has("dessert")) parts.push("сладкий");
  if (cats.has("spicy")) parts.push("пряный");
  if (cats.has("herbal")) parts.push("травяной");
  if (cats.has("alcohol")) parts.push("с алкогольными нотками");
  if (cats.has("soft") || cats.has("fresh")) parts.push("освежающий");
  if (parts.length === 0) return "Авторский микс";
  const s = parts.join(" · ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function QRPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showRecipe, setShowRecipe] = useState(false);
  const [showMixInfo, setShowMixInfo] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [tipTapped, setTipTapped] = useState(false);
  const [masterCallSent, setMasterCallSent] = useState(false);

  const fetchSession = () =>
    fetch(`/api/devices/${id}/active`)
      .then((r) => r.json())
      .then((d) => {
        setSession(d.session);
        setSessionId(d.session?.id ?? null);
        setLoading(false);
      });

  useEffect(() => {
    fetchSession();
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      try {
        const payload = JSON.parse(e.data);
        if (payload.type === "recipe_ready" && payload.deviceId === id)
          fetchSession();
      } catch {
        /* ignore */
      }
    };
    return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const cfg = session ? STRENGTH_CONFIG[session.strength] : null;

  const grouped =
    session?.ingredients.reduce<Record<string, Ingredient[]>>((acc, ing) => {
      if (!acc[ing.category]) acc[ing.category] = [];
      acc[ing.category].push(ing);
      return acc;
    }, {}) ?? {};

  if (loading)
    return (
      <div className="min-h-screen bg-[#070709] flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <MapleLeaf className="text-4xl" />
        </motion.div>
      </div>
    );

  if (!session)
    return (
      <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center gap-5 px-8 text-center">
        <Wind className="w-14 h-14 text-white/15" />
        <p className="text-white/50 text-lg font-medium">Кальян ещё не готов</p>
        <p className="text-white/25 text-sm">
          Мастер скоро займётся этим кальяном
        </p>
      </div>
    );

  const mood = getMood(session.ingredients);

  return (
    <div className="min-h-screen bg-[#070709] text-white overflow-hidden relative">
      {/* Aurora */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="aurora-layer absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full blur-[120px] opacity-30"
          style={{
            background: `radial-gradient(circle, ${cfg?.auroraColors[0]}, transparent 70%)`,
          }}
        />
        <div
          className="aurora-layer absolute -top-20 right-0 w-[500px] h-[500px] rounded-full blur-[100px] opacity-25"
          style={{
            background: `radial-gradient(circle, ${cfg?.auroraColors[1]}, transparent 70%)`,
            animationDelay: "-4s",
          }}
        />
        <div
          className="aurora-layer absolute bottom-0 left-1/2 -translate-x-1/2 w-[400px] h-[400px] rounded-full blur-[100px] opacity-20"
          style={{
            background: `radial-gradient(circle, ${cfg?.auroraColors[2]}, transparent 70%)`,
            animationDelay: "-8s",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />
      </div>

      {/* Smoke particles */}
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

      {/* Maple leaves */}
      <MapleLeaf
        className="absolute top-12 right-6 text-[64px] rotate-12 pulse-glow"
        opacity={0.18}
      />
      <MapleLeaf
        className="absolute bottom-32 left-4 text-[40px] -rotate-6 pulse-glow"
        opacity={0.12}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col min-h-screen px-5 pb-8 pt-safe">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="pt-10 pb-4 flex items-center justify-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur">
            <MapleLeaf className="text-sm" />
            <span className="text-xs text-white/50 uppercase tracking-[0.2em] font-medium">
              Canada Bar
            </span>
            <MapleLeaf className="text-sm" />
          </div>
        </motion.div>

        {/* GIF + info */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="flex flex-col items-center gap-3 mb-5"
        >
          <div
            className="rounded-2xl overflow-hidden border border-white/10"
            style={{ background: "rgba(255,255,255,0.04)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={GIF}
              alt=""
              className="w-56 h-44 object-cover"
              unselectable="on"
            />
          </div>

          {/* Strength badge */}
          <div
            className="px-4 py-1.5 rounded-full text-sm font-bold tracking-wide border"
            style={{
              background: `${cfg?.badgeColor}22`,
              borderColor: `${cfg?.badgeColor}55`,
              color: cfg?.badgeColor,
              boxShadow: `0 0 18px ${cfg?.badgeColor}44`,
            }}
          >
            {cfg?.emoji} {cfg?.label}
          </div>

          {/* Auto mood */}
          <p className="text-white/40 text-sm font-medium tracking-wide">
            {mood}
          </p>

          {/* Master description */}
          {session.description && (
            <p className="text-white/65 text-sm leading-snug text-center px-4">
              {session.description}
            </p>
          )}
        </motion.div>

        {/* Ingredients */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl border border-white/8 backdrop-blur mb-4 overflow-hidden"
          style={{ background: "rgba(255,255,255,0.03)" }}
        >
          <div className="px-4 py-3 border-b border-white/6">
            <p className="text-[10px] text-white/30 uppercase tracking-[0.25em] font-semibold">
              Состав
            </p>
          </div>
          <div className="px-4 py-3.5 space-y-3">
            {Object.entries(grouped).map(([catId, items]) => {
              const cat = INGREDIENT_CATEGORIES.find((c) => c.id === catId);
              const style = CATEGORY_STYLE[catId] ?? CATEGORY_STYLE.fresh;
              return (
                <div key={catId}>
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="text-base">{cat?.emoji}</span>
                    <span
                      className="text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: style.color }}
                    >
                      {cat?.name}
                    </span>
                  </div>
                  {catId !== "noFlavor" && catId !== "parfum" && (
                    <div className="flex flex-wrap gap-1.5 pl-1">
                      {items.map((ing) => (
                        <span
                          key={ing.name}
                          className="rounded-full px-3 py-1 text-sm font-medium border"
                          style={{
                            background: style.bg,
                            borderColor: style.border,
                            color: style.color,
                          }}
                        >
                          {ing.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>

        <div className="flex-1" />

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="space-y-3"
        >
          {/* Call master */}
          {sessionId && (
            <button
              onClick={async () => {
                if (masterCallSent) return;
                setMasterCallSent(true);
                await fetch(`/api/sessions/${sessionId}`, {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ masterCalled: true }),
                });
              }}
              disabled={masterCallSent}
              className="w-full flex items-center justify-center gap-2.5 rounded-2xl py-4 font-bold text-base border transition-all active:scale-[0.97] disabled:opacity-70"
              style={{
                background: masterCallSent
                  ? "rgba(251,146,60,0.1)"
                  : "rgba(251,146,60,0.15)",
                borderColor: masterCallSent
                  ? "rgba(251,146,60,0.4)"
                  : "rgba(251,146,60,0.6)",
                color: "#fb923c",
              }}
            >
              <BellRing className="w-5 h-5" />
              {masterCallSent ? "✓ Мастер уведомлён" : "Позвать мастера"}
            </button>
          )}

          <button
            onClick={() => {
              setTipTapped(true);
              window.open("https://netmonet.co/qr/841432/tip?o=6", "_blank");
              setTimeout(() => setTipTapped(false), 2000);
            }}
            className="relative w-full flex items-center justify-center gap-2.5 rounded-2xl py-4 font-bold text-base overflow-hidden transition-transform active:scale-[0.97]"
            style={{
              background: "linear-gradient(135deg, #C8102E, #9e0d24)",
              boxShadow: "0 4px 30px #C8102E55",
            }}
          >
            <MapleLeaf className="text-xl" />
            {tipTapped ? "Открываю…" : "Оставить чаевые"}
            <ExternalLink className="w-4 h-4 opacity-60" />
          </button>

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
                {requestSent
                  ? "✓ Запрос отправлен мастеру"
                  : "Мой микс подробно"}
              </button>
            </div>
          )}
        </motion.div>

        <p className="text-center text-[11px] text-white/15 mt-6 tracking-wide">
          Приятного курения ✦ <span style={{ color: "#C8102E" }}>Canada Bar</span>
        </p>
      </div>

      {/* Recipe sheet */}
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
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl border-t border-x border-white/10 p-6 pb-10"
              style={{ background: "#0f0f12" }}
            >
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-5" />
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <MapleLeaf className="text-xl" />
                  <h2 className="font-bold text-lg">Состав кальяна</h2>
                </div>
                <button
                  onClick={() => setShowRecipe(false)}
                  className="p-2 rounded-full hover:bg-white/10"
                >
                  <X className="w-5 h-5 text-white/40" />
                </button>
              </div>
              {(() => {
                type RecipeItem = {
                  ingredient: string;
                  emoji: string;
                  brand: string;
                  fullName: string;
                  percent: number;
                };
                let recipeItems: RecipeItem[] | null = null;
                let isLayers = false;
                try {
                  const p = JSON.parse(session.mixNotes ?? "");
                  if (Array.isArray(p)) recipeItems = p;
                  else if (p?.items && Array.isArray(p.items)) {
                    recipeItems = p.items;
                    isLayers = !!p.layers;
                  }
                } catch {
                  /* plain text */
                }

                return recipeItems ? (
                  <div className="space-y-2">
                    {isLayers && (
                      <div
                        className="flex items-center gap-2 rounded-xl px-3 py-2 mb-1"
                        style={{
                          background: "rgba(200,16,46,0.12)",
                          border: "1px solid rgba(200,16,46,0.3)",
                        }}
                      >
                        <span className="text-base">🧅</span>
                        <p className="text-xs font-semibold text-[#ff4d6d]">
                          Забивается слоями
                        </p>
                      </div>
                    )}
                    {recipeItems.map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                        style={{
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.07)",
                        }}
                      >
                        {isLayers ? (
                          <div className="shrink-0 flex flex-col items-center gap-0.5">
                            <div
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
                              style={{
                                background: "rgba(200,16,46,0.25)",
                                color: "#ff4d6d",
                              }}
                            >
                              {i + 1}
                            </div>
                            <span className="text-[9px] text-white/30 uppercase tracking-wide">
                              слой
                            </span>
                          </div>
                        ) : (
                          <span className="text-xl shrink-0">{item.emoji}</span>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {item.fullName || item.ingredient}
                          </p>
                          {item.brand && (
                            <p className="text-xs text-white/40 truncate">
                              {item.brand}
                            </p>
                          )}
                        </div>
                        <div
                          className="shrink-0 text-sm font-bold px-2.5 py-1 rounded-full"
                          style={{
                            background: "rgba(200,16,46,0.2)",
                            color: "#ff4d6d",
                          }}
                        >
                          {item.percent}%
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-white/70 text-sm leading-relaxed whitespace-pre-wrap">
                    {session.mixNotes}
                  </p>
                );
              })()}
              <div className="mt-5 flex flex-col items-center gap-1">
                <p className="text-sm font-semibold text-white/60">
                  📸 Сделай скриншот этого экрана
                </p>
                <p className="text-xs text-white/25 text-center">
                  Покажи мастеру при следующем визите — он повторит этот микс
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mix request sheet */}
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
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl border-t border-x border-white/10 p-6 pb-10"
              style={{ background: "#0f0f12" }}
            >
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-5" />
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">Запрос микса</h2>
                <button
                  onClick={() => setShowMixInfo(false)}
                  className="p-2 rounded-full hover:bg-white/10"
                >
                  <X className="w-5 h-5 text-white/40" />
                </button>
              </div>
              <div
                className="rounded-2xl p-4 mb-5"
                style={{
                  background: "rgba(200,16,46,0.1)",
                  border: "1px solid rgba(200,16,46,0.25)",
                }}
              >
                <p className="text-sm text-white/80 leading-relaxed">
                  <span className="font-semibold text-white">
                    Что это значит?
                  </span>
                  <br />
                  <br />
                  Мастер получит уведомление и подробно распишет твой микс —
                  бренды, названия и проценты каждого ингредиента.
                  <br />
                  <br />
                  Ты получишь рецепт прямо на этом экране —{" "}
                  <span className="text-white font-medium">
                    сделай скриншот
                  </span>
                  , и сможешь заказать точно такой же микс в любом другом
                  заведении.
                </p>
              </div>
              <button
                onClick={async () => {
                  setShowMixInfo(false);
                  setRequestSent(true);
                  if (sessionId)
                    await fetch(`/api/sessions/${sessionId}`, {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ mixRequested: true }),
                    });
                }}
                className="w-full rounded-2xl py-4 font-bold text-base text-white transition-all active:scale-[0.98]"
                style={{
                  background: "#C8102E",
                  boxShadow: "0 4px 20px #C8102E44",
                }}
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
