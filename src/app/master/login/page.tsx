"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import MapleLeaf from "@/components/MapleLeaf";

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const handleSubmit = async () => {
    if (!password) return;
    setLoading(true);
    setError(false);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (res.ok) {
      router.push(params.get("from") ?? "/master");
    } else {
      setError(true);
      setPassword("");
    }
  };

  return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3">
          <MapleLeaf className="text-4xl" />
          <p className="text-xs text-white/35 uppercase tracking-[0.25em]">Canada Bar</p>
          <h1 className="text-2xl font-bold text-white">Мастерская</h1>
        </div>

        <div className="space-y-3">
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
            <input
              autoFocus
              type="password"
              value={password}
              onChange={e => { setPassword(e.target.value); setError(false); }}
              onKeyDown={e => e.key === "Enter" && handleSubmit()}
              placeholder="Пароль"
              className="w-full rounded-2xl pl-11 pr-4 py-4 text-sm text-white placeholder-white/20 border focus:outline-none transition-colors"
              style={{
                background: "rgba(255,255,255,0.05)",
                borderColor: error ? "rgba(200,16,46,0.6)" : "rgba(255,255,255,0.08)",
              }}
            />
          </div>

          {error && (
            <p className="text-center text-sm text-[#ff4d6d]">Неверный пароль</p>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading || !password}
            className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-bold text-base text-white transition-all active:scale-[0.98] disabled:opacity-40"
            style={{ background: "#C8102E", boxShadow: "0 4px 20px #C8102E44" }}
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Войти"}
          </button>
        </div>
      </div>
    </div>
  );
}
