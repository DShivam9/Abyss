import type { NextConfig } from "next";
import withBundleAnalyzer from "@next/bundle-analyzer";

const withAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const MEDIA_BASE_URL = (
  process.env.NEXT_PUBLIC_MEDIA_URL || "https://pub-b2f0f60e3b9d480b93546548ebce63ca.r2.dev"
).replace(/\/+$/, "");

const MEDIA_HOSTNAME = new URL(MEDIA_BASE_URL).hostname;
const USE_REMOTE_MEDIA =
  Boolean(process.env.NEXT_PUBLIC_MEDIA_URL) || process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  distDir: process.env.NODE_ENV === "production" ? ".next" : ".next-dev",
  experimental: {
    optimizePackageImports: [
      "framer-motion",
      "three",
      "@react-three/fiber",
      "@react-three/drei",
      "gsap",
      "@gsap/react",
      "lucide-react",
      "lenis",
    ],
  },
  images: {
    formats: ["image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: MEDIA_HOSTNAME,
      },
    ],
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /\.glsl$/,
      type: "asset/source",
    });
    return config;
  },
  async redirects() {
    return [
      {
        source: "/components",
        destination: "/collection",
        permanent: true,
      },
      {
        source: "/showcase/:slug",
        destination: "/components/:slug",
        permanent: true,
      },
      {
        source: "/changelog",
        destination: "/releases",
        permanent: true,
      },
      {
        source: "/privacy",
        destination: "/privacy-policy",
        permanent: true,
      },
      {
        source: "/terms",
        destination: "/terms-and-conditions",
        permanent: true,
      },
      {
        source: "/cookies",
        destination: "/cookie-policy",
        permanent: true,
      },
      {
        source: "/components/abyss-cursor-fall",
        destination: "/components/void-cursor",
        permanent: true,
      },
      {
        source: "/preview/abyss-cursor-fall",
        destination: "/preview/void-cursor",
        permanent: true,
      },
      {
        source: "/components/cursor-fall",
        destination: "/components/void-cursor",
        permanent: true,
      },
      {
        source: "/preview/cursor-fall",
        destination: "/preview/void-cursor",
        permanent: true,
      },
      {
        source: "/components/gravity-cursor",
        destination: "/components/deck-cursor",
        permanent: true,
      },
      {
        source: "/preview/gravity-cursor",
        destination: "/preview/deck-cursor",
        permanent: true,
      },
      {
        source: "/components/cinema-aisle",
        destination: "/components/dark-mirror-aisle",
        permanent: true,
      },
      {
        source: "/preview/cinema-aisle",
        destination: "/preview/dark-mirror-aisle",
        permanent: true,
      },
      {
        source: "/components/polyptych-formation",
        destination: "/components/scroll-expand",
        permanent: true,
      },
      {
        source: "/preview/polyptych-formation",
        destination: "/preview/scroll-expand",
        permanent: true,
      },
      ...(USE_REMOTE_MEDIA
        ? [
            {
              source: "/components/:path*.:ext(mp4|webp|mp3|wav|avif|webm|jpg|jpeg|gif|png)",
              destination: `${MEDIA_BASE_URL}/components/:path*.:ext`,
              permanent: false,
            },
          ]
        : []),
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://va.vercel-scripts.com",
              "style-src 'self' 'unsafe-inline' https://api.fontshare.com https://fonts.googleapis.com",
              "font-src 'self' https://cdn.fontshare.com https://fonts.gstatic.com data:",
              `img-src 'self' data: blob: https://images.unsplash.com ${MEDIA_BASE_URL}`,
              `media-src 'self' data: blob: ${MEDIA_BASE_URL}`,
              `connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com ${MEDIA_BASE_URL}`,
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
    ];
  },
};

export default withAnalyzer(nextConfig);
