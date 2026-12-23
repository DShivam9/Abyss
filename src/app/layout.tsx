import type { Metadata } from "next";
import { JetBrains_Mono, Silkscreen } from "next/font/google";
import localFont from "next/font/local";

import "./globals.css";

import { CookieSettingsLoader } from "@/site/layout/cookies/CookieSettingsLoader";
import { TelemetryGate } from "@/site/providers/TelemetryGate";

const MEDIA_ORIGIN = (
  process.env.NEXT_PUBLIC_MEDIA_URL || "https://pub-b2f0f60e3b9d480b93546548ebce63ca.r2.dev"
).replace(/\/+$/, "");

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const silkscreen = Silkscreen({
  variable: "--font-pixel",
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
});

const soehne = localFont({
  src: [
    {
      path: "../../public/fonts/soehne/TestSohne-Leicht.otf",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/fonts/soehne/TestSohne-Buch.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/soehne/TestSohne-Kraftig.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/soehne/TestSohne-Halbfett.otf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/soehne/TestSohne-Dreiviertelfett.otf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-soehne",
  display: "swap",
});

const neueMachina = localFont({
  src: [
    {
      path: "../../public/fonts/neue-machina/NeueMachina-Ultrabold.otf",
      weight: "800",
      style: "normal",
    },
    {
      path: "../../public/fonts/neue-machina/NeueMachina-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/neue-machina/NeueMachina-Light.otf",
      weight: "300",
      style: "normal",
    },
  ],
  variable: "--font-neue-machina",
  display: "swap",
});

const newBlack = localFont({
  src: [
    {
      path: "../../public/fonts/new-black/Newblack/WOFF&WOFF2/NewBlackTypeface-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/new-black/Newblack/WOFF&WOFF2/NewBlackTypeface-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/new-black/Newblack/WOFF&WOFF2/NewBlackTypeface-Bold.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-newblack",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Abyss",
    template: "%s › Abyss",
  },
  description:
    "An open-source React component library for immersive, physics-driven image interactions.",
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
    <html
      lang="en"
      suppressHydrationWarning
      className={`${soehne.variable} ${neueMachina.variable} ${newBlack.variable} ${jetbrainsMono.variable} ${silkscreen.variable}`}
    >
      <head>
        <link rel="preconnect" href={MEDIA_ORIGIN} crossOrigin="anonymous" />
        <link rel="dns-prefetch" href={MEDIA_ORIGIN} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const saved = localStorage.getItem('ui-theme') || localStorage.getItem('abyss-theme');
                document.documentElement.setAttribute('data-theme', saved === 'light' ? 'light' : 'dark');
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-screen flex flex-col font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-white focus:text-black focus:font-semibold focus:text-xs focus:rounded-full focus:shadow-lg"
        >
          Skip to content
        </a>
        {children}
        <TelemetryGate />
        <CookieSettingsLoader />
      </body>
    </html>
  );
}
