"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, QrCode, Loader2, Zap, X, Check, Bell, Pencil } from "lucide-react";
import MapleLeaf from "@/components/MapleLeaf";
interface HookahModel { id: string; name: string; image: string; order: number; }

interface Session {
  id: string;
  strength: string;
  description: string | null;
  mixRequested: boolean;
}
interface Device { id: string; name: string; hookahModel: string | null; image: string | null; sessions: Session[]; }

const STRENGTH_LABEL: Record<string, string> = {
  light:        "Лёгкий",
  below_medium: "Ниже среднего",
  medium:       "Средний",
  above_medium: "Выше среднего",
  strong:       "Крепкий",
};

export default function MasterPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [pickingModelFor, setPickingModelFor] = useState<Device | null>(null);
  const [hookahModels, setHookahModels] = useState<HookahModel[]>([]);

  const load = () =>
    fetch("/api/devices").then(r => r.json()).then(d => { setDevices(d); setLoading(false); });

  useEffect(() => {
    load();
    fetch("/api/hookah-models").then(r => r.json()).then(setHookahModels);

    // Real-time: subscribe to mix request events via SSE
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === "mix_requested") {
          load(); // refresh device list to show notification badge
        }
      } catch { /* ignore malformed */ }
    };
    return () => es.close();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const assignModel = async (device: Device, model: HookahModel) => {
    setPickingModelFor(null);
    await fetch(`/api/devices/${device.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hookahModel: model.name, image: model.image }),
    });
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

  const activeCount = devices.filter(d => d.sessions.length > 0).length;
  const mixRequestCount = devices.filter(d => d.sessions[0]?.mixRequested).length;

  return (
    <div className="min-h-screen bg-[#070709] text-white">

      {/* Header */}
      <div className="px-5 pt-12 pb-4">
        <div className="flex items-center gap-2 mb-5">
          <MapleLeaf className="text-lg" />
          <span className="text-xs text-white/40 uppercase tracking-[0.2em] font-medium">Canada Bar</span>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Кальяны</h1>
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

      {/* Devices */}
      <div className="px-5 pb-10 space-y-2.5">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-7 h-7 text-[#C8102E] animate-spin" />
          </div>
        ) : devices.map(device => {
          const active = device.sessions[0];
          const hasMixRequest = active?.mixRequested;

          return (
            <div
              key={device.id}
              className="rounded-2xl border overflow-hidden"
              style={{
                borderColor: active ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.06)",
                background: active ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.02)",
              }}
            >
              <div className="flex items-center gap-3 px-4 py-3.5">
                {/* Hookah photo or status dot */}
                <div className="shrink-0">
                  {device.image ? (
                    <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/10"
                      style={{ background: "rgba(255,255,255,0.04)" }}>
                      <Image src={device.image} alt={device.hookahModel ?? device.name} fill className="object-contain" />
                    </div>
                  ) : (
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        background: active ? "#22c55e" : "rgba(255,255,255,0.15)",
                        boxShadow: active ? "0 0 8px #22c55e99" : "none",
                      }}
                    />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm truncate">{device.name}</p>
                    {hasMixRequest && (
                      <span className="shrink-0 flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                        style={{ background: "rgba(200,16,46,0.2)", color: "#ff4d6d", border: "1px solid rgba(200,16,46,0.3)" }}>
                        <Bell className="w-2.5 h-2.5" />
                        Запрос микса
                      </span>
                    )}
                  </div>
                  {device.hookahModel && (
                    <p className="text-[11px] text-white/50 truncate">{device.hookahModel}</p>
                  )}
                  {active ? (
                    <p className="text-xs text-white/35 mt-0.5 truncate">
                      {STRENGTH_LABEL[active.strength] ?? active.strength}
                      {active.description ? ` · ${active.description}` : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-white/20 mt-0.5">Свободен</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setPickingModelFor(device)}
                    className="p-2 rounded-xl transition-colors"
                    style={{ background: "rgba(255,255,255,0.06)" }}
                  >
                    <Pencil className="w-4 h-4 text-white/40" />
                  </button>
                  <Link
                    href={`/qr/${device.id}`}
                    target="_blank"
                    className="p-2 rounded-xl transition-colors"
                    style={{ background: "rgba(255,255,255,0.06)" }}
                  >
                    <QrCode className="w-4 h-4 text-white/40" />
                  </Link>
                  {hasMixRequest ? (
                    <Link
                      href={`/master/${device.id}/recipe`}
                      className="flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition-all active:scale-95 animate-pulse"
                      style={{ background: "#C8102E", color: "white", boxShadow: "0 0 12px #C8102E88" }}
                    >
                      <Bell className="w-3.5 h-3.5" />
                      Рецепт
                    </Link>
                  ) : (
                    <Link
                      href={`/master/${device.id}`}
                      className="flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition-all active:scale-95"
                      style={{ background: "#C8102E", color: "white" }}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Забить
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Hookah model picker */}
      {pickingModelFor && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setPickingModelFor(null)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-x border-white/10 p-5 pb-8 max-h-[80vh] flex flex-col"
            style={{ background: "#0f0f12" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-base">Выбрать кальян</h2>
                <p className="text-xs text-white/35 mt-0.5">{pickingModelFor.name}</p>
              </div>
              <button onClick={() => setPickingModelFor(null)} className="p-1.5 rounded-full hover:bg-white/10">
                <X className="w-4 h-4 text-white/40" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2">
              {hookahModels.map(model => (
                <button
                  key={model.id}
                  onClick={() => assignModel(pickingModelFor, model)}
                  className="w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 border text-left transition-all active:scale-[0.98]"
                  style={{
                    background: pickingModelFor.hookahModel === model.name ? "rgba(200,16,46,0.1)" : "rgba(255,255,255,0.03)",
                    borderColor: pickingModelFor.hookahModel === model.name ? "rgba(200,16,46,0.4)" : "rgba(255,255,255,0.08)",
                  }}
                >
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-white/10"
                    style={{ background: "rgba(255,255,255,0.04)" }}>
                    <Image src={model.image} alt={model.name} fill className="object-contain" />
                  </div>
                  <p className="text-sm font-medium text-white">{model.name}</p>
                  {pickingModelFor.hookahModel === model.name && (
                    <Check className="w-4 h-4 text-[#C8102E] ml-auto shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add device modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-x border-white/10 p-5 pb-8"
            style={{ background: "#0f0f12" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-5" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base">Новый кальян</h2>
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
                placeholder="Название, напр. «Кальян №11»"
                className="flex-1 rounded-2xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none border border-white/10 focus:border-[#C8102E]/50"
                style={{ background: "rgba(255,255,255,0.06)" }}
              />
              <button
                onClick={addDevice}
                disabled={adding || !newName.trim()}
                className="rounded-2xl px-4 py-3 font-bold disabled:opacity-40 transition-all active:scale-95"
                style={{ background: "#C8102E" }}
              >
                {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
