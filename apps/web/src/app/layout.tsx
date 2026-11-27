import type { Metadata } from "next";
import localFont from "next/font/local";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { TabVisibilityTitle } from "@/components/providers/TabVisibilityTitle";
import { TelemetryGate } from "@/components/providers/TelemetryGate";
import { CookieSettingsLoader } from "@/components/layout/CookieSettingsLoader";
import { ThemeTransition } from "@/components/layout/ThemeTransition";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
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
    template: "%s ✶ Abyss",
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
      className={`h-full ${soehne.variable} ${neueMachina.variable} ${newBlack.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const saved = localStorage.getItem('abyss-theme');
                if (saved === 'light') {
                  document.documentElement.setAttribute('data-theme', 'light');
                  document.documentElement.classList.add('light-theme');
                } else {
                  document.documentElement.setAttribute('data-theme', 'dark');
                }
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-white focus:text-black focus:font-semibold focus:text-xs focus:rounded-full focus:shadow-lg"
        >
          Skip to content
        </a>
        <TabVisibilityTitle />
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
        <TelemetryGate />
        <CookieSettingsLoader />
        <ThemeTransition />
      </body>
    </html>
  );
}
