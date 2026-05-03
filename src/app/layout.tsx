import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Canada Bar",
  description: "Узнай что в твоём кальяне",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Canada Bar",
  },
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path fill='%23C8102E' d='M50,4 C54,4 62,20 66,22 C70,24 80,12 78,16 C76,20 82,28 80,34 C78,40 88,38 90,44 C92,50 78,50 76,54 C74,58 84,66 80,70 C76,74 68,64 62,64 C58,64 57,78 57,96 L43,96 C43,78 42,64 38,64 C32,64 24,74 20,70 C16,66 26,58 24,54 C22,50 8,50 10,44 C12,38 22,40 20,34 C18,28 24,20 22,16 C20,12 30,24 34,22 C38,20 46,4 50,4Z'/></svg>",
    apple: "/icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#070709",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className="h-full">
      <body className="min-h-full bg-[#080808] text-white">{children}</body>
    </html>
  );
}
