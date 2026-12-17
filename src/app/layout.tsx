import type { Metadata } from "next";
import { Inter, Titillium_Web } from "next/font/google";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const titilliumWeb = Titillium_Web({
  variable: "--font-titillium-web",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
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
    "cetak buku foto saku",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Kalapaper — Custom Photo Zine & Pocket Photobook Jilid Tangan",
    description:
      "Buku saku photo zine kustom ukuran A6 & A5 dengan cover bertekstur Concorde/Linen 220 gsm, isi kertas foto matte 120 gsm, dan jahit benang manual.",
    url: "/",
    siteName: "Kalapaper",
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: "/images/gallery-finished-v5.jpg",
        alt: "Buku saku custom photo zine Kalapaper ukuran A5 dan A6",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kalapaper — Custom Photo Zine & Pocket Photobook Jilid Tangan",
    description:
      "Abadikan momen berharga dalam buku saku photo zine jilid jahit benang manual. Gratis ongkir ke seluruh Indonesia.",
    images: ["/images/gallery-finished-v5.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${titilliumWeb.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink font-sans">
        <AnalyticsTracker />
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
