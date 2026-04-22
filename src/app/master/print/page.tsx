"use client";

import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { Loader2, Printer } from "lucide-react";

const BASE_URL = "https://hookhaqr-production.up.railway.app";

interface Device { id: string; name: string; }

function extractNum(name: string) {
  const m = name.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

export default function PrintPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/devices")
      .then(r => r.json())
      .then(d => { setDevices(d); setLoading(false); });
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
    </div>
  );

  return (
    <div className="bg-white min-h-screen">
      {/* Print button — hidden when printing */}
      <div className="print:hidden flex items-center justify-between px-8 py-5 border-b border-gray-200">
        <p className="text-gray-500 text-sm">
          {devices.length} QR-кодов · {BASE_URL}
        </p>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 bg-black text-white rounded-xl px-5 py-2.5 text-sm font-semibold hover:bg-gray-800 transition-colors"
        >
          <Printer className="w-4 h-4" />
          Печать
        </button>
      </div>

      {/* Grid */}
      <div className="p-6 grid grid-cols-5 gap-4 print:grid-cols-5 print:gap-3 print:p-4">
        {devices.map(device => {
          const num = extractNum(device.name);
          const url = `${BASE_URL}/qr/${device.id}`;
          return (
            <div
              key={device.id}
              className="flex flex-col items-center gap-2 border border-gray-200 rounded-xl p-3 print:rounded-lg print:p-2"
            >
              <QRCode
                value={url}
                size={140}
                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                viewBox="0 0 256 256"
              />
              <p className="text-sm font-bold text-gray-800 tracking-tight">QR №{num}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
