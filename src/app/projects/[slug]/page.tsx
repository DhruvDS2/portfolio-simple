import type { Metadata, ResolvingMetadata } from "next";
import { shown } from "@/components/projects/data";
import { isFilled } from "@/lib/content";

// A project is the home page at that card's deck step with its overlay open (the overlay reads the path), so the
// route is "/" under the project's URL, with its own metadata.
export { default } from "../../page";

export const dynamicParams = false;

export function generateStaticParams() {
  return shown.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }, parent: ResolvingMetadata): Promise<Metadata> {
  const { slug } = await params;
  const project = shown.find((p) => p.slug === slug);
  if (!project) return {};
  const url = `/projects/${slug}`;
  const description = isFilled(project.oneLiner) ? project.oneLiner : undefined;
  // Setting openGraph here replaces the root's, so the site's link card (app/opengraph-image.tsx) is carried over.
  const { openGraph, twitter } = await parent;
  return {
    title: project.title,
    description,
    openGraph: { title: project.title, description, type: "website", url, images: openGraph?.images },
    twitter: { card: "summary_large_image", images: twitter?.images },
    alternates: { canonical: url, types: { "text/plain": "/llms.txt" } },
  };
}
