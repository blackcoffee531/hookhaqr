import Link from "next/link";
import MapleLeaf from "@/components/MapleLeaf";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070709] text-white flex flex-col items-center justify-center px-6 relative overflow-hidden">

      {/* Aurora glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="aurora-layer absolute -top-32 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full blur-[120px] opacity-25"
          style={{ background: "radial-gradient(circle, #C8102E, transparent 70%)" }}
        />
        <div
          className="aurora-layer absolute bottom-0 left-1/4 w-[400px] h-[400px] rounded-full blur-[100px] opacity-15"
          style={{ background: "radial-gradient(circle, #7c1020, transparent 70%)", animationDelay: "-6s" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/60" />
      </div>

      {/* Decorative leaves */}
      <MapleLeaf className="absolute top-16 right-8 text-[96px] rotate-12 pulse-glow" opacity={0.12} />
      <MapleLeaf className="absolute bottom-20 left-6 text-[64px] -rotate-6 pulse-glow" opacity={0.08} />

      <div className="relative z-10 flex flex-col items-center text-center max-w-xs">
        {/* Logo */}
        <div className="float-animation mb-8 relative">
          <MapleLeaf className="text-[80px]" />
          <div
            className="absolute inset-0 blur-3xl pulse-glow pointer-events-none"
            style={{ background: "#C8102E", opacity: 0.25, borderRadius: "50%" }}
          />
        </div>

        <h1 className="text-4xl font-bold tracking-tight mb-1">Canada Bar</h1>
        <p className="text-white/30 text-sm uppercase tracking-[0.2em] mb-8">Hookah · Experience</p>

        <p className="text-white/40 text-sm leading-relaxed mb-10">
          Сканируй QR на кальяне и узнай<br />
          что у тебя в чашке
        </p>

        <div className="w-full space-y-3">
          <Link
            href="/master"
            className="block w-full rounded-2xl py-4 font-bold text-base text-white text-center transition-all active:scale-[0.98]"
            style={{ background: "#C8102E", boxShadow: "0 4px 30px #C8102E55" }}
          >
            Панель мастера
          </Link>
          <p className="text-xs text-white/15">
            Для гостей — сканируйте QR-код на кальяне
          </p>
        </div>
      </div>
    </div>
  );
}
