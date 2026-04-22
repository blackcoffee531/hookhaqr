"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus, QrCode, Loader2, X, Check, Bell, Unlock } from "lucide-react";
import MapleLeaf from "@/components/MapleLeaf";

interface Session {
  id: string;
  strength: string;
  description: string | null;
  mixRequested: boolean;
}
interface Device { id: string; name: string; sessions: Session[]; }

const STRENGTH_LABEL: Record<string, string> = {
  light:        "Лёгкий",
  below_medium: "Ниже среднего",
  medium:       "Средний",
  above_medium: "Выше среднего",
  strong:       "Крепкий",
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
  const [menuDevice, setMenuDevice] = useState<Device | null>(null);

  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didLongPress = useRef(false);

  const load = () =>
    fetch("/api/devices").then(r => r.json()).then(d => { setDevices(d); setLoading(false); });

  useEffect(() => {
    load();
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === "mix_requested") load();
      } catch { /* ignore */ }
    };
    return () => es.close();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startPress = (device: Device) => {
    didLongPress.current = false;
    pressTimer.current = setTimeout(() => {
      didLongPress.current = true;
      setMenuDevice(device);
    }, 500);
  };

  const cancelPress = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const handleTileClick = (e: React.MouseEvent) => {
    if (didLongPress.current) e.preventDefault();
  };

  const freeDevice = async (device: Device) => {
    const active = device.sessions[0];
    if (!active) return;
    setMenuDevice(null);
    await fetch(`/api/sessions/${active.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: false }),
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

      {/* Grid */}
      <div className="px-5 pb-10">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-7 h-7 text-[#C8102E] animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {devices.map(device => {
              const active = device.sessions[0];
              const hasMixRequest = active?.mixRequested;
              const href = hasMixRequest ? `/master/${device.id}/recipe` : `/master/${device.id}`;

              let borderColor = "#C8102E";
              let bgColor = "rgba(200,16,46,0.05)";
              if (hasMixRequest) {
                borderColor = "#C8102E";
                bgColor = "rgba(200,16,46,0.15)";
              } else if (active) {
                borderColor = "rgba(34,197,94,0.7)";
                bgColor = "rgba(34,197,94,0.08)";
              }

              return (
                <div
                  key={device.id}
                  className="relative rounded-xl border overflow-hidden select-none"
                  style={{ borderColor, background: bgColor, aspectRatio: "1/1.15" }}
                  onTouchStart={() => startPress(device)}
                  onTouchEnd={cancelPress}
                  onTouchMove={cancelPress}
                  onMouseDown={() => startPress(device)}
                  onMouseUp={cancelPress}
                  onMouseLeave={cancelPress}
                >
                  <Link href={href} className="absolute inset-0 z-0" onClick={handleTileClick} />

                  {hasMixRequest && (
                    <div className="absolute inset-0 rounded-xl animate-pulse pointer-events-none"
                      style={{ boxShadow: "inset 0 0 0 1.5px rgba(200,16,46,0.6)" }} />
                  )}

                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-1">
                    {hasMixRequest && (
                      <Bell className="absolute top-1.5 right-1.5 w-2.5 h-2.5 text-[#ff4d6d]" />
                    )}

                    <span className="text-[8px] font-semibold uppercase tracking-wide leading-none mb-0.5"
                      style={{ color: hasMixRequest ? "#ff4d6d" : active ? "rgba(74,222,128,0.6)" : "rgba(255,255,255,0.25)" }}>
                      QR-код
                    </span>

                    <span className="text-xl font-black tracking-tight leading-none"
                      style={{ color: hasMixRequest ? "#ff4d6d" : active ? "#4ade80" : "rgba(255,255,255,0.9)" }}>
                      №{extractNum(device.name)}
                    </span>

                    <span className="text-[8px] font-medium text-center leading-tight mt-0.5 px-0.5"
                      style={{ color: hasMixRequest ? "#ff4d6d" : active ? "rgba(74,222,128,0.7)" : "rgba(255,255,255,0.2)" }}>
                      {hasMixRequest ? "Рецепт" : active ? (STRENGTH_LABEL[active.strength] ?? active.strength) : "Свободен"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Long-press menu */}
      {menuDevice && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setMenuDevice(null)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-x border-white/10 p-5 pb-10"
            style={{ background: "#0f0f12" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-4" />
            <p className="text-xs text-white/35 uppercase tracking-widest font-semibold mb-4 text-center">
              QR-код №{extractNum(menuDevice.name)}
            </p>

            <div className="space-y-2">
              <Link
                href={`/qr/${menuDevice.id}`}
                target="_blank"
                onClick={() => setMenuDevice(null)}
                className="flex items-center gap-3 w-full rounded-2xl px-4 py-4 text-sm font-semibold transition-all active:scale-[0.98]"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: "rgba(255,255,255,0.08)" }}>
                  <QrCode className="w-4 h-4 text-white/70" />
                </div>
                <div>
                  <p className="text-white font-semibold">Открыть QR-страницу</p>
                  <p className="text-white/35 text-xs font-normal mt-0.5">Страница для гостя</p>
                </div>
              </Link>

              {menuDevice.sessions[0] && (
                <button
                  onClick={() => freeDevice(menuDevice)}
                  className="flex items-center gap-3 w-full rounded-2xl px-4 py-4 text-sm font-semibold transition-all active:scale-[0.98]"
                  style={{ background: "rgba(200,16,46,0.08)", border: "1px solid rgba(200,16,46,0.2)" }}
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: "rgba(200,16,46,0.15)" }}>
                    <Unlock className="w-4 h-4 text-[#ff4d6d]" />
                  </div>
                  <div className="text-left">
                    <p className="text-[#ff4d6d] font-semibold">Сбросить QR-код</p>
                    <p className="text-white/35 text-xs font-normal mt-0.5">Освободить и убрать забивку</p>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add modal */}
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
