import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Auto-Rickshaw Garage",
  description: "Fleet, drivers and daily cash management",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="https://tailwindcss.com" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
