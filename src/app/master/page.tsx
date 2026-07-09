"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, QrCode, Loader2, X, Check, Bell, Unlock, BellRing, Pencil, ScanLine, Layers } from "lucide-react";
import { INGREDIENT_CATEGORIES } from "@/lib/ingredients";
import { CATEGORY_STYLE } from "@/lib/categoryStyles";
import { hexToStyle } from "@/lib/ingredientColors";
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
  tableNumber: string | null;
  mixRequested: boolean;
  masterCalled: boolean;
  isActive: boolean;
  isPending: boolean;
  ingredients: Ingredient[];
}
interface Device {
  id: string;
  name: string;
  sessions: Session[];
}

const STRENGTH_LABEL: Record<string, string> = {
  light: "Лёгкий",
  below_medium: "Ниже среднего",
  medium: "Средний",
  above_medium: "Выше среднего",
  strong: "Крепкий",
};

const STRENGTH_CONFIG: Record<string, { emoji: string; color: string }> = {
  light: { emoji: "🌿", color: "#10b981" },
  below_medium: { emoji: "🍃", color: "#14b8a6" },
  medium: { emoji: "⚡", color: "#C8102E" },
  above_medium: { emoji: "🔥", color: "#f97316" },
  strong: { emoji: "💀", color: "#a855f7" },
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
  const [scans, setScans] = useState<{ today: number; week: number; month: number } | null>(null);
  const [apiCategories, setApiCategories] = useState<{ id: string; name: string; emoji: string; color: string }[]>([]);

  const load = () =>
    fetch("/api/devices")
      .then((r) => r.json())
      .then((d) => {
        setDevices(d);
        setLoading(false);
      });

  const loadScans = () =>
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setScans)
      .catch(() => {});

  const loadCategories = () =>
    fetch("/api/ingredients")
      .then((r) => r.json())
      .then(setApiCategories)
      .catch(() => {});

  const playCallSound = () => {
    try {
      const audio = new Audio("/999.wav");
      audio.play();
    } catch { /* ignore */ }
  };

  const playMixSound = () => {
    try {
      const ctx = new AudioContext();
      const notes = [880, 1100, 1320];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.value = freq;
        const t = ctx.currentTime + i * 0.18;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.4, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    } catch { /* ignore */ }
  };

  useEffect(() => {
    load();
    loadScans();
    loadCategories();
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === "master_called") {
          playCallSound();
          load();
        } else if (data.type === "mix_requested") {
          playMixSound();
          load();
        } else if (data.type === "session_created") {
          load();
        }
      } catch {
        /* ignore */
      }
    };
    return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openPanel = (device: Device) => {
    const s = device.sessions.find((s) => s.isActive) ?? null;
    setPanelDevice(device);
    setPanelSession(s);
    const updates: Record<string, boolean> = {};
    if (s?.isPending) updates.isPending = false;
    if (s?.masterCalled) updates.masterCalled = false;
    if (Object.keys(updates).length) {
      fetch(`/api/sessions/${s!.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      }).then(() => load());
    }
  };

  const closePanel = () => {
    setPanelDevice(null);
    setPanelSession(null);
  };

  const freeDevice = async (e: React.MouseEvent, device: Device) => {
    e.preventDefault();
    e.stopPropagation();
    const active = device.sessions.find((s) => s.isActive);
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
    setNewName("");
    setShowAdd(false);
    setAdding(false);
    load();
  };

  const [mySessionIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("mySessionIds") || "[]");
    } catch {
      return [];
    }
  });

  const activeCount = devices.filter((d) =>
    d.sessions.some((s) => s.isActive),
  ).length;
  const mixRequestCount = devices.filter((d) =>
    d.sessions.some((s) => s.mixRequested),
  ).length;
  const masterCallCount = devices.filter((d) =>
    d.sessions.some((s) => s.masterCalled),
  ).length;

  const grouped =
    panelSession?.ingredients.reduce<Record<string, Ingredient[]>>(
      (acc, ing) => {
        if (!acc[ing.category]) acc[ing.category] = [];
        acc[ing.category].push(ing);
        return acc;
      },
      {},
    ) ?? {};

  const panelCfg = panelSession ? STRENGTH_CONFIG[panelSession.strength] : null;

  return (
    <div className="min-h-screen bg-[#070709] text-white">
      {/* Header */}
      <div className="px-5 pt-12 pb-5">
        <div className="flex items-center gap-2 mb-5">
          <MapleLeaf className="text-lg" />
          <span className="text-xs text-white/40 uppercase tracking-[0.2em] font-medium">
            Canada Bar
          </span>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">QR-коды</h1>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-sm text-white/35">
                {activeCount > 0 ? `${activeCount} активных` : "Все свободны"}
              </p>
              {mixRequestCount > 0 && (
                <span
                  className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    background: "rgba(200,16,46,0.2)",
                    color: "#ff4d6d",
                    border: "1px solid rgba(200,16,46,0.35)",
                  }}
                >
                  <Bell className="w-3 h-3" />
                  {mixRequestCount} запрос{mixRequestCount > 1 ? "а" : ""}
                </span>
              )}
              {masterCallCount > 0 && (
                <span
                  className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full animate-pulse"
                  style={{
                    background: "rgba(251,146,60,0.2)",
                    color: "#fb923c",
                    border: "1px solid rgba(251,146,60,0.4)",
                  }}
                >
                  <BellRing className="w-3 h-3" />
                  {masterCallCount} {masterCallCount === 1 ? "вызов" : masterCallCount < 5 ? "вызова" : "вызовов"}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/master/ingredients"
              className="flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all active:scale-95"
              style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.55)" }}
            >
              <Layers className="w-4 h-4" />
            </Link>
            <Link
              href="/master/analytics"
              className="flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all active:scale-95"
              style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.55)" }}
            >
              <ScanLine className="w-4 h-4" />
              {scans ? scans.today : ""}
            </Link>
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
      </div>

      {/* Grid */}
      <div className="px-5 pb-10">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-7 h-7 text-[#C8102E] animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {devices.map((device) => {
              const active = device.sessions.find((s) => s.isActive);
              const isNew =
                active?.isPending && !mySessionIds.includes(active.id);
              const hasMixRequest = active?.mixRequested;
              const hasMasterCall = active?.masterCalled;

              let borderColor = "rgba(255,255,255,0.08)";
              let bgColor = "rgba(200,16,46,0.05)";
              if (hasMixRequest) {
                borderColor = "#C8102E";
                bgColor = "rgba(200,16,46,0.15)";
              } else if (hasMasterCall) {
                borderColor = "rgba(251,146,60,0.9)";
                bgColor = "rgba(251,146,60,0.12)";
              } else if (isNew) {
                borderColor = "rgba(251,146,60,0.9)";
                bgColor = "rgba(251,146,60,0.1)";
              } else if (active) {
                borderColor = "rgba(34,197,94,0.7)";
                bgColor = "rgba(34,197,94,0.08)";
              }

              return (
                <div
                  key={device.id}
                  className="relative rounded-xl border overflow-hidden flex flex-col"
                  style={{
                    borderColor,
                    background: bgColor,
                    aspectRatio: "1/1.4",
                  }}
                >
                  {/* Tap area */}
                  {hasMixRequest ? (
                    <Link
                      href={`/master/${device.id}/recipe`}
                      className="absolute inset-0 z-0"
                    />
                  ) : active ? (
                    <button
                      className="absolute inset-0 z-0"
                      onClick={() => openPanel(device)}
                    />
                  ) : (
                    <Link
                      href={`/master/${device.id}`}
                      className="absolute inset-0 z-0"
                    />
                  )}

                  {hasMixRequest && (
                    <div
                      className="absolute inset-0 rounded-xl animate-pulse pointer-events-none"
                      style={{
                        boxShadow: "inset 0 0 0 1.5px rgba(200,16,46,0.6)",
                      }}
                    />
                  )}

                  {hasMixRequest && (
                    <Bell className="absolute top-1.5 right-1.5 w-2.5 h-2.5 text-[#ff4d6d] pointer-events-none z-10" />
                  )}
                  {hasMasterCall && !hasMixRequest && (
                    <BellRing className="absolute top-1.5 right-1.5 w-2.5 h-2.5 text-[#fb923c] pointer-events-none z-10 animate-bounce" />
                  )}

                  {/* Number + status */}
                  <div className="flex-1 flex flex-col items-center justify-center pointer-events-none px-1">
                    <span
                      className="text-[8px] font-semibold uppercase tracking-wide leading-none mb-0.5"
                      style={{
                        color: hasMixRequest
                          ? "#ff4d6d"
                          : isNew
                            ? "rgba(251,146,60,0.8)"
                            : active
                              ? "rgba(74,222,128,0.6)"
                              : "rgba(255,255,255,0.25)",
                      }}
                    >
                      QR
                    </span>
                    <span
                      className="text-xl font-black tracking-tight leading-none"
                      style={{
                        color: hasMixRequest
                          ? "#ff4d6d"
                          : isNew
                            ? "#fb923c"
                            : active
                              ? "#4ade80"
                              : "rgba(255,255,255,0.9)",
                      }}
                    >
                      №{extractNum(device.name)}
                    </span>
                    <span
                      className="text-[8px] font-medium text-center leading-tight mt-0.5 px-0.5"
                      style={{
                        color: hasMixRequest
                          ? "#ff4d6d"
                          : isNew
                            ? "rgba(251,146,60,0.8)"
                            : active
                              ? "rgba(74,222,128,0.7)"
                              : "rgba(255,255,255,0.2)",
                      }}
                    >
                      {hasMixRequest
                        ? "Рецепт"
                        : isNew
                          ? "Новый"
                          : active
                            ? (STRENGTH_LABEL[active.strength] ??
                              active.strength)
                            : "Свободен"}
                    </span>
                    {active?.tableNumber && (
                      <span
                        className="text-[11px] font-bold text-center leading-tight mt-1 px-0.5"
                        style={{ color: "rgba(74,222,128,0.7)" }}
                      >
                        Стол {active.tableNumber}
                      </span>
                    )}
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-row gap-1 px-1.5 pb-1.5 z-10">
                    <Link
                      href={`/qr/${device.id}`}
                      target="_blank"
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 flex items-center justify-center rounded-lg py-2 transition-colors"
                      style={{ background: "rgba(255,255,255,0.08)" }}
                    >
                      <QrCode className="w-3.5 h-3.5 text-white/55" />
                    </Link>
                    {active && (
                      <button
                        onClick={(e) => freeDevice(e, device)}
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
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
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-xl font-black">
                    QR №{extractNum(panelDevice.name)}
                  </span>
                  {panelSession && panelCfg && (
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-bold border"
                      style={{
                        background: `${panelCfg.color}22`,
                        borderColor: `${panelCfg.color}44`,
                        color: panelCfg.color,
                      }}
                    >
                      {panelCfg.emoji} {STRENGTH_LABEL[panelSession.strength]}
                    </span>
                  )}
                  {panelSession?.tableNumber && (
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-bold border"
                      style={{
                        background: "rgba(255,255,255,0.07)",
                        borderColor: "rgba(255,255,255,0.15)",
                        color: "rgba(255,255,255,0.7)",
                      }}
                    >
                      🪑 Стол {panelSession.tableNumber}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {panelDevice && (
                    <Link
                      href={`/master/${panelDevice.id}/edit`}
                      onClick={closePanel}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95"
                      style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.6)" }}
                    >
                      <Pencil className="w-3 h-3" />
                      Изменить
                    </Link>
                  )}
                  <button
                    onClick={closePanel}
                    className="p-2 rounded-full"
                    style={{ background: "rgba(255,255,255,0.07)" }}
                  >
                    <X className="w-4 h-4 text-white/50" />
                  </button>
                </div>
              </div>
              {!panelSession ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-5 h-5 text-white/30 animate-spin" />
                </div>
              ) : (
                <>
                  {panelSession.masterCalled && (
                    <div className="flex items-center gap-2.5 rounded-2xl px-4 py-3 mb-4 border"
                      style={{ background: "rgba(251,146,60,0.1)", borderColor: "rgba(251,146,60,0.35)" }}>
                      <BellRing className="w-4 h-4 text-[#fb923c] shrink-0" />
                      <span className="text-sm font-semibold text-[#fb923c]">
                        {panelSession.tableNumber
                          ? `Стол ${panelSession.tableNumber} зовёт мастера`
                          : `QR №${extractNum(panelDevice!.name)} зовёт мастера`}
                      </span>
                    </div>
                  )}
                  {panelSession.description && (
                    <p className="text-white/55 text-sm mb-4 leading-snug">
                      {panelSession.description}
                    </p>
                  )}
                  <div className="space-y-2.5 max-h-64 overflow-y-auto">
                    {Object.entries(grouped).map(([catId, items]) => {
                      const apiCat = apiCategories.find((c) => c.id === catId);
                      const staticCat = INGREDIENT_CATEGORIES.find((c) => c.id === catId);
                      const cat = apiCat ?? staticCat;
                      const style = apiCat
                        ? hexToStyle(apiCat.color)
                        : (CATEGORY_STYLE[catId] ?? CATEGORY_STYLE.fresh);
                      const isHeaderOnly = staticCat?.hidden;
                      return (
                        <div key={catId}>
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <span className="text-sm">{cat?.emoji}</span>
                            <span
                              className="text-[10px] font-semibold uppercase tracking-wider"
                              style={{ color: style.color }}
                            >
                              {cat?.name}
                            </span>
                          </div>
                          {!isHeaderOnly && <div className="flex flex-wrap gap-1.5 pl-1">
                            {items.map((ing) => (
                              <span
                                key={ing.name}
                                className="rounded-full px-2.5 py-0.5 text-xs font-medium border"
                                style={{
                                  background: style.bg,
                                  borderColor: style.border,
                                  color: style.color,
                                }}
                              >
                                {ing.name}
                              </span>
                            ))}
                          </div>}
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
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-x border-white/10 p-5 pb-8"
            style={{ background: "#0f0f12" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-5" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base">Новый QR-код</h2>
              <button
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-full hover:bg-white/10"
              >
                <X className="w-4 h-4 text-white/40" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                autoFocus
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addDevice()}
                placeholder="Напр. «QR 31»"
                className="flex-1 rounded-2xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none border border-white/10 focus:border-[#C8102E]/50"
                style={{ background: "rgba(255,255,255,0.06)" }}
              />
              <button
                onClick={addDevice}
                disabled={adding || !newName.trim()}
                className="rounded-2xl px-4 py-3 font-bold disabled:opacity-40 transition-all active:scale-95"
                style={{ background: "#C8102E" }}
              >
                {adding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
