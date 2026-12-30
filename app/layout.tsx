import type { Metadata } from "next";
import PaperFilters from "@/components/ui/PaperFilters";
import "./globals.css";

export const metadata: Metadata = {
  title: "ทางเดินเศรษฐี — เล่นออนไลน์",
  description: "เกมกระดานทางเดินเศรษฐี เล่นออนไลน์แบบเรียลไทม์",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Chonburi&family=Mali:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <PaperFilters />
        {children}
      </body>
    </html>
  );
}
