"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "react-qr-code";
import { Download, Loader2, Printer } from "lucide-react";

// Адрес, который зашивается в QR-коды. Задаётся при сборке (NEXT_PUBLIC_SITE_URL).
// ВНИМАНИЕ: уже распечатанные QR-коды ведут на старый адрес — его домен должен продолжать работать.
const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.canadahookha.ru").replace(/\/+$/, "");

interface Device { id: string; name: string; }

function extractNum(name: string) {
  const m = name.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

function svgToPng(svgEl: SVGSVGElement, size: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const img = new Image();
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      canvas.toBlob(b => b ? resolve(b) : reject(new Error("canvas toBlob failed")), "image/png");
    };
    img.onerror = reject;
    img.src = url;
  });
}

export default function PrintPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/devices")
      .then(r => r.json())
      .then(d => { setDevices(d); setLoading(false); });
  }, []);

  async function downloadAll() {
    if (!gridRef.current) return;
    setDownloading(true);
    const items = gridRef.current.querySelectorAll<HTMLDivElement>("[data-device-num]");
    for (const item of Array.from(items)) {
      const num = item.dataset.deviceNum!;
      const svg = item.querySelector("svg");
      if (!svg) continue;
      try {
        const blob = await svgToPng(svg as SVGSVGElement, 600);
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `QR_${num}.png`;
        a.click();
        URL.revokeObjectURL(a.href);
        await new Promise(r => setTimeout(r, 100));
      } catch (e) {
        console.error(`Ошибка при скачивании QR №${num}`, e);
      }
    }
    setDownloading(false);
  }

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
        <div className="flex items-center gap-3">
          <button
            onClick={downloadAll}
            disabled={downloading}
            className="flex items-center gap-2 bg-white border border-gray-300 text-gray-700 rounded-xl px-5 py-2.5 text-sm font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {downloading ? "Скачиваю..." : "Скачать все"}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-black text-white rounded-xl px-5 py-2.5 text-sm font-semibold hover:bg-gray-800 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Печать
          </button>
        </div>
      </div>

      {/* Grid */}
      <div ref={gridRef} className="p-6 grid grid-cols-5 gap-4 print:grid-cols-5 print:gap-3 print:p-4">
        {devices.map(device => {
          const num = extractNum(device.name);
          const url = `${BASE_URL}/qr/${device.id}`;
          return (
            <div
              key={device.id}
              data-device-num={num}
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
