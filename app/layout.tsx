import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rasoda",
  description: "Your cook says what's finished. You tap once. It arrives.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1D3FB8" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
