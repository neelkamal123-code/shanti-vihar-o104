import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Shanti Vihar O-104 | Home Utility & AI Hub",
  description:
    "Personal home utility tracker for Tower O, Flat 104, Shanti Vihar, Sector 95, Gurugram — HCG PNG Gas, Electricity, Media, Vault & Gemini AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased bg-slate-50 text-slate-900 selection:bg-emerald-200 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
