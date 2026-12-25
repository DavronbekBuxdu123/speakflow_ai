import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SpeakFlow AI — Ovozli Ingliz va Rus Tili Ustozi",
  description:
    "Ingliz va rus tillarini jonli ovozli suhbat orqali mashq qilish uchun yengil, bepul, maxfiylikka asoslangan shaxsiy AI til ustozi.",
};

export const viewport: Viewport = {
  themeColor: "#060d1f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className="dark">
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="min-h-dvh bg-[#060d1f] text-[#f1f5f9] antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
