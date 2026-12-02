import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Kalapaper — Custom Photo Zine & Pocket Photobook Jilid Tangan",
    template: "%s | Kalapaper",
  },
  description:
    "Abadikan momen berharga dalam buku saku photo zine jilid jahit benang manual (saddle-stitched). Cover kertas bertekstur Concorde/Linen 220 gsm & kertas foto Matte Double Side 120 gsm. Dicetak & dijilid tangan di Indonesia.",
  keywords: [
    "Kalapaper",
    "custom photo zine",
    "pocket photobook",
    "jilid jahit benang",
    "saddle stitched photobook",
    "cetak zine Indonesia",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${fraunces.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ivory text-charcoal font-sans">
        {children}
      </body>
    </html>
  );
}
