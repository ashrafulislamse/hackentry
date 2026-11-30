import type { Metadata } from "next";
import { Bricolage_Grotesque, JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { MobileWarning } from "@/components/mobile-warning";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-bricolage",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-manrope",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "Relayo — Delegate your digital work",
  description:
    "Relayo hires AI employees that do real computer work — searching, reading, filling, filing. Built on Coasty.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${manrope.variable} ${jetbrains.variable}`}>
      <body className="min-h-dvh">
        <MobileWarning />
        <div className="relative">{children}</div>
      </body>
    </html>
  );
}
