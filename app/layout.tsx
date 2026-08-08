import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SimClockWidget } from "@/components/ui/SimClockWidget";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
});

export const metadata: Metadata = {
  title: "VF — Vendor Management Platform",
  description: "Vendor onboarding workflow prototype",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- that rule targets pages/_document.js;
            this is the App Router root layout, and next/font doesn't support variable icon fonts. */}
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full font-sans">
        {children}
        <SimClockWidget />
      </body>
    </html>
  );
}
