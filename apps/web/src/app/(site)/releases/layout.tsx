import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Releases",
  description: "Release history, new component drops, and fixes across Abyss.",
};

export default function ReleasesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
