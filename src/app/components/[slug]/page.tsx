import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { COMPONENT_DETAILS } from "@/lib/registry/generated-meta";
import { getComponentBg } from "@/lib/registry/layout-utils";

import ShowcasePageClient from "./ShowcasePageClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return Object.keys(COMPONENT_DETAILS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const comp = Object.hasOwn(COMPONENT_DETAILS, slug) ? COMPONENT_DETAILS[slug] : undefined;
  if (!comp) {
    return {
      title: "404 — Component Not Found",
      description: "The requested component could not be found.",
    };
  }

  return {
    title: comp.label,
    description: comp.intro || "Abyss component showcase.",
  };
}

export default async function ShowcasePage({ params }: PageProps) {
  const { slug } = await params;
  const comp = Object.hasOwn(COMPONENT_DETAILS, slug) ? COMPONENT_DETAILS[slug] : undefined;
  if (!comp) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen" style={{ backgroundColor: getComponentBg(slug, comp) }} />
      }
    >
      <ShowcasePageClient slug={slug} />
    </Suspense>
  );
}
