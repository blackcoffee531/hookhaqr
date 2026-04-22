"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, QrCode, Loader2, X, Check, Bell, Unlock } from "lucide-react";
import { INGREDIENT_CATEGORIES } from "@/lib/ingredients";
import MapleLeaf from "@/components/MapleLeaf";

interface Ingredient { name: string; category: string; emoji: string; }
interface Session {
  id: string;
  strength: string;
  description: string | null;
  mixRequested: boolean;
  isActive: boolean;
  isPending: boolean;
  ingredients: Ingredient[];
}
interface Device { id: string; name: string; sessions: Session[]; }

const STRENGTH_LABEL: Record<string, string> = {
  light:        "Лёгкий",
  below_medium: "Ниже среднего",
  medium:       "Средний",
  above_medium: "Выше среднего",
  strong:       "Крепкий",
};

const STRENGTH_CONFIG: Record<string, { emoji: string; color: string }> = {
  light:        { emoji: "🌿", color: "#10b981" },
  below_medium: { emoji: "🍃", color: "#14b8a6" },
  medium:       { emoji: "⚡", color: "#C8102E" },
  above_medium: { emoji: "🔥", color: "#f97316" },
  strong:       { emoji: "💀", color: "#a855f7" },
};

const CATEGORY_STYLE: Record<string, { bg: string; border: string; color: string }> = {
  berries:  { bg: "rgba(236,72,153,0.12)",  border: "rgba(236,72,153,0.3)",  color: "#f472b6" },
  fruits:   { bg: "rgba(249,115,22,0.12)",  border: "rgba(249,115,22,0.3)",  color: "#fb923c" },
  herbal:   { bg: "rgba(34,197,94,0.12)",   border: "rgba(34,197,94,0.3)",   color: "#4ade80" },
  alcohol:  { bg: "rgba(168,85,247,0.12)",  border: "rgba(168,85,247,0.3)",  color: "#c084fc" },
  dessert:  { bg: "rgba(245,158,11,0.12)",  border: "rgba(245,158,11,0.3)",  color: "#fbbf24" },
  citrus:   { bg: "rgba(234,179,8,0.12)",   border: "rgba(234,179,8,0.3)",   color: "#facc15" },
  soft:     { bg: "rgba(14,165,233,0.12)",  border: "rgba(14,165,233,0.3)",  color: "#38bdf8" },
  drinks:   { bg: "rgba(6,182,212,0.12)",   border: "rgba(6,182,212,0.3)",   color: "#22d3ee" },
  spicy:    { bg: "rgba(239,68,68,0.12)",   border: "rgba(239,68,68,0.3)",   color: "#f87171" },
  floral:   { bg: "rgba(244,114,182,0.12)", border: "rgba(244,114,182,0.3)", color: "#f9a8d4" },
  fresh:    { bg: "rgba(14,165,233,0.12)",  border: "rgba(14,165,233,0.3)",  color: "#38bdf8" },
};

function extractNum(name: string) {
  const m = name.match(/(\d+)/);
  return m ? m[1] : name;
}

export default function MasterPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [panelDevice, setPanelDevice] = useState<Device | null>(null);
  const [panelSession, setPanelSession] = useState<Session | null>(null);

  const load = () =>
    fetch("/api/devices").then(r => r.json()).then(d => { setDevices(d); setLoading(false); });

  useEffect(() => {
    load();
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === "mix_requested" || data.type === "new_order") load();
      } catch { /* ignore */ }
    };
    return () => es.close();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openPanel = (device: Device) => {
    const s = device.sessions.find(s => s.isActive || s.isPending) ?? null;
    setPanelDevice(device);
    setPanelSession(s);
  };

  const activatePending = async (session: Session) => {
    await fetch(`/api/sessions/${session.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPending: false, isActive: true }),
    });
    closePanel();
    load();
  };

  const closePanel = () => { setPanelDevice(null); setPanelSession(null); };

  const freeDevice = async (e: React.MouseEvent, device: Device) => {
    e.preventDefault();
    e.stopPropagation();
    const active = device.sessions[0];
    if (!active) return;
    await fetch(`/api/sessions/${active.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: false }),
    });
    closePanel();
    load();
  };

  const addDevice = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    await fetch("/api/devices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    setNewName(""); setShowAdd(false); setAdding(false);
    load();
  };

  const activeCount = devices.filter(d => d.sessions.some(s => s.isActive)).length;
  const pendingOrders = devices.filter(d => d.sessions.some(s => s.isPending));
  const mixRequestCount = devices.filter(d => d.sessions.some(s => s.mixRequested)).length;

  const grouped = panelSession?.ingredients.reduce<Record<string, Ingredient[]>>((acc, ing) => {
    if (!acc[ing.category]) acc[ing.category] = [];
    acc[ing.category].push(ing);
    return acc;
  }, {}) ?? {};

  const panelCfg = panelSession ? STRENGTH_CONFIG[panelSession.strength] : null;

  return (
    <div className="min-h-screen bg-[#070709] text-white">

      {/* Header */}
      <div className="px-5 pt-12 pb-5">
        <div className="flex items-center gap-2 mb-5">
          <MapleLeaf className="text-lg" />
          <span className="text-xs text-white/40 uppercase tracking-[0.2em] font-medium">Canada Bar</span>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">QR-коды</h1>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-sm text-white/35">
                {activeCount > 0 ? `${activeCount} активных` : "Все свободны"}
              </p>
              {mixRequestCount > 0 && (
                <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(200,16,46,0.2)", color: "#ff4d6d", border: "1px solid rgba(200,16,46,0.35)" }}>
                  <Bell className="w-3 h-3" />
                  {mixRequestCount} запрос{mixRequestCount > 1 ? "а" : ""}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold transition-all active:scale-95"
            style={{ background: "#C8102E", boxShadow: "0 4px 20px #C8102E44" }}
          >
            <Plus className="w-4 h-4" />
            Добавить
          </button>
        </div>
      </div>

      {/* Pending orders queue */}
      <AnimatePresence>
        {pendingOrders.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="mx-5 mb-4 rounded-2xl border overflow-hidden"
            style={{ background: "rgba(245,158,11,0.07)", borderColor: "rgba(245,158,11,0.35)" }}
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: "rgba(245,158,11,0.2)" }}>
              <span className="text-base">🔔</span>
              <p className="text-sm font-bold text-amber-400">
                {pendingOrders.length === 1 ? "Новый заказ" : `${pendingOrders.length} новых заказа`}
              </p>
            </div>
            <div className="divide-y" style={{ borderColor: "rgba(245,158,11,0.15)" }}>
              {pendingOrders.map(device => {
                const s = device.sessions.find(s => s.isPending)!;
                const cfg = STRENGTH_CONFIG[s.strength];
                const ingGrouped = s.ingredients.reduce<Record<string, Ingredient[]>>((acc, ing) => {
                  if (!acc[ing.category]) acc[ing.category] = [];
                  acc[ing.category].push(ing);
                  return acc;
                }, {});
                return (
                  <div key={device.id} className="px-4 py-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-amber-400">QR №{extractNum(device.name)}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold border"
                          style={{ background: `${cfg?.color}22`, borderColor: `${cfg?.color}44`, color: cfg?.color }}>
                          {cfg?.emoji} {STRENGTH_LABEL[s.strength]}
                        </span>
                      </div>
                      <button
                        onClick={() => activatePending(s)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95"
                        style={{ background: "rgba(34,197,94,0.2)", color: "#4ade80", border: "1px solid rgba(34,197,94,0.4)" }}
                      >
                        Начать ✓
                      </button>
                    </div>
                    {s.description && (
                      <p className="text-white/45 text-xs mb-2">{s.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(ingGrouped).map(([catId, items]) => {
                        const style = CATEGORY_STYLE[catId] ?? CATEGORY_STYLE.fresh;
                        return items.map(ing => (
                          <span key={ing.name}
                            className="rounded-full px-2 py-0.5 text-[11px] font-medium border"
                            style={{ background: style.bg, borderColor: style.border, color: style.color }}>
                            {ing.name}
                          </span>
                        ));
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid */}
      <div className="px-5 pb-10">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-7 h-7 text-[#C8102E] animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {devices.map(device => {
              const active = device.sessions.find(s => s.isActive);
              const pending = device.sessions.find(s => s.isPending);
              const hasMixRequest = active?.mixRequested;

              let borderColor = "#C8102E";
              let bgColor = "rgba(200,16,46,0.05)";
              if (hasMixRequest) {
                borderColor = "#C8102E";
                bgColor = "rgba(200,16,46,0.15)";
              } else if (active) {
                borderColor = "rgba(34,197,94,0.7)";
                bgColor = "rgba(34,197,94,0.08)";
              } else if (pending) {
                borderColor = "rgba(245,158,11,0.7)";
                bgColor = "rgba(245,158,11,0.08)";
              }

              return (
                <div
                  key={device.id}
                  className="relative rounded-xl border overflow-hidden flex flex-col"
                  style={{ borderColor, background: bgColor, aspectRatio: "1/1.4" }}
                >
                  {/* Tap area */}
                  {hasMixRequest ? (
                    <Link href={`/master/${device.id}/recipe`} className="absolute inset-0 z-0" />
                  ) : (active || pending) ? (
                    <button className="absolute inset-0 z-0" onClick={() => openPanel(device)} />
                  ) : (
                    <Link href={`/master/${device.id}`} className="absolute inset-0 z-0" />
                  )}

                  {hasMixRequest && (
                    <div className="absolute inset-0 rounded-xl animate-pulse pointer-events-none"
                      style={{ boxShadow: "inset 0 0 0 1.5px rgba(200,16,46,0.6)" }} />
                  )}

                  {hasMixRequest && (
                    <Bell className="absolute top-1.5 right-1.5 w-2.5 h-2.5 text-[#ff4d6d] pointer-events-none z-10" />
                  )}

                  {/* Number + status */}
                  <div className="flex-1 flex flex-col items-center justify-center pointer-events-none px-1">
                    <span className="text-[8px] font-semibold uppercase tracking-wide leading-none mb-0.5"
                      style={{ color: hasMixRequest ? "#ff4d6d" : active ? "rgba(74,222,128,0.6)" : pending ? "rgba(251,191,36,0.7)" : "rgba(255,255,255,0.25)" }}>
                      QR
                    </span>
                    <span className="text-xl font-black tracking-tight leading-none"
                      style={{ color: hasMixRequest ? "#ff4d6d" : active ? "#4ade80" : pending ? "#fbbf24" : "rgba(255,255,255,0.9)" }}>
                      №{extractNum(device.name)}
                    </span>
                    <span className="text-[8px] font-medium text-center leading-tight mt-0.5 px-0.5"
                      style={{ color: hasMixRequest ? "#ff4d6d" : active ? "rgba(74,222,128,0.7)" : pending ? "rgba(251,191,36,0.7)" : "rgba(255,255,255,0.2)" }}>
                      {hasMixRequest ? "Рецепт" : active ? (STRENGTH_LABEL[active.strength] ?? active.strength) : pending ? "В работе" : "Свободен"}
                    </span>
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-row gap-1 px-1.5 pb-1.5 z-10">
                    <Link
                      href={`/qr/${device.id}`}
                      target="_blank"
                      onClick={e => e.stopPropagation()}
                      className="flex-1 flex items-center justify-center rounded-lg py-2 transition-colors"
                      style={{ background: "rgba(255,255,255,0.08)" }}
                    >
                      <QrCode className="w-3.5 h-3.5 text-white/55" />
                    </Link>
                    {active && (
                      <button
                        onClick={e => freeDevice(e, device)}
                        className="flex-1 flex items-center justify-center rounded-lg py-2 transition-colors"
                        style={{ background: "rgba(200,16,46,0.15)" }}
                      >
                        <Unlock className="w-3.5 h-3.5 text-[#ff4d6d]" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Info panel — slides from top */}
      <AnimatePresence>
        {panelDevice && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              onClick={closePanel}
            />
            <motion.div
              initial={{ y: "-100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "-100%", opacity: 0 }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="fixed top-0 left-0 right-0 z-50 rounded-b-3xl border-b border-x border-white/10 px-5 pt-14 pb-6"
              style={{ background: "#0f0f12" }}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl font-black">QR №{extractNum(panelDevice.name)}</span>
                  {panelSession && panelCfg && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold border"
                      style={{ background: `${panelCfg.color}22`, borderColor: `${panelCfg.color}44`, color: panelCfg.color }}>
                      {panelCfg.emoji} {STRENGTH_LABEL[panelSession.strength]}
                    </span>
                  )}
                  {panelSession?.isPending && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                      style={{ background: "rgba(245,158,11,0.2)", color: "#fbbf24", border: "1px solid rgba(245,158,11,0.4)" }}>
                      В работе
                    </span>
                  )}
                </div>
                <button onClick={closePanel} className="p-2 rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
                  <X className="w-4 h-4 text-white/50" />
                </button>
              </div>
              {panelSession?.isPending && (
                <button
                  onClick={() => activatePending(panelSession)}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl py-3 mb-4 font-bold text-sm transition-all active:scale-[0.98]"
                  style={{ background: "rgba(34,197,94,0.15)", color: "#4ade80", border: "1px solid rgba(34,197,94,0.4)" }}
                >
                  Кальян готов — повесить QR ✓
                </button>
              )}

              {!panelSession ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-5 h-5 text-white/30 animate-spin" />
                </div>
              ) : (
                <>
                  {panelSession.description && (
                    <p className="text-white/55 text-sm mb-4 leading-snug">{panelSession.description}</p>
                  )}
                  <div className="space-y-2.5 max-h-64 overflow-y-auto">
                    {Object.entries(grouped).map(([catId, items]) => {
                      const cat = INGREDIENT_CATEGORIES.find(c => c.id === catId);
                      const style = CATEGORY_STYLE[catId] ?? CATEGORY_STYLE.fresh;
                      return (
                        <div key={catId}>
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <span className="text-sm">{cat?.emoji}</span>
                            <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: style.color }}>
                              {cat?.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 pl-1">
                            {items.map(ing => (
                              <span key={ing.name}
                                className="rounded-full px-2.5 py-0.5 text-xs font-medium border"
                                style={{ background: style.bg, borderColor: style.border, color: style.color }}>
                                {ing.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
          <div className="w-full rounded-t-3xl border-t border-x border-white/10 p-5 pb-8"
            style={{ background: "#0f0f12" }} onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-5" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base">Новый QR-код</h2>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-full hover:bg-white/10">
                <X className="w-4 h-4 text-white/40" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                autoFocus
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addDevice()}
                placeholder="Напр. «QR 31»"
                className="flex-1 rounded-2xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none border border-white/10 focus:border-[#C8102E]/50"
                style={{ background: "rgba(255,255,255,0.06)" }}
              />
              <button onClick={addDevice} disabled={adding || !newName.trim()}
                className="rounded-2xl px-4 py-3 font-bold disabled:opacity-40 transition-all active:scale-95"
                style={{ background: "#C8102E" }}>
                {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
