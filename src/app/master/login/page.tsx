"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import MapleLeaf from "@/components/MapleLeaf";

function getMasterDestination(from: string | null) {
  if (from) {
    try {
      const { origin } = window.location;
      const destination = new URL(from, origin);
      if (destination.origin === origin && (
        destination.pathname === "/master" ||
        (destination.pathname.startsWith("/master/") && !destination.pathname.startsWith("/master/login"))
      )) return destination.href;
    } catch {
      // Fall back to the master dashboard if the return URL is malformed.
    }
  }
  return "/master";
}

function LoginForm() {
  const params = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    const password = new FormData(form).get("password");
    if (!password) return;
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    if (res?.ok) {
      // Load the protected page with the new cookie instead of reusing a prefetched redirect.
      window.location.replace(getMasterDestination(params.get("from")));
      return;
    }
    setLoading(false);
    if (res?.status === 401) {
      form.reset();
      setError("Неверный пароль");
    } else {
      setError("Не удалось войти. Попробуйте ещё раз.");
    }
  };

  return (
    <form method="post" className="space-y-3" onSubmit={handleSubmit}>
      <div className="relative">
        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" />
        <input
          autoFocus
          type="password"
          name="password"
          autoComplete="current-password"
          aria-label="Пароль"
          required
          onChange={() => setError("")}
          placeholder="Пароль"
          className="w-full rounded-2xl pl-11 pr-4 py-4 text-sm text-white placeholder-white/20 border focus:outline-none transition-colors"
          style={{
            background: "rgba(255,255,255,0.05)",
            borderColor: error ? "rgba(200,16,46,0.6)" : "rgba(255,255,255,0.08)",
          }}
        />
      </div>

      {error && (
        <p role="alert" className="text-center text-sm text-[#ff4d6d]">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-bold text-base text-white transition-all active:scale-[0.98] disabled:opacity-40"
        style={{ background: "#C8102E", boxShadow: "0 4px 20px #C8102E44" }}
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Войти"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3">
          <MapleLeaf className="text-4xl" />
          <p className="text-xs text-white/35 uppercase tracking-[0.25em]">Canada Bar</p>
          <h1 className="text-2xl font-bold text-white">Мастерская</h1>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
