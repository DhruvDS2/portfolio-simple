import type { NextConfig } from "next";

// FINAL-LAYOUT #1: the old section routes are anchors on the single scroll now. /projects/:slug case studies stay.
const sectionRedirects: [string, string][] = [
  ["/about", "/#about"],
  ["/projects", "/#projects"],
  ["/experience", "/#experience"],
  ["/life", "/#life"],
  ["/say-hi", "/#hi"],
  ["/contact", "/#hi"],
];

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "i.scdn.co" }],
  },
  async redirects() {
    return sectionRedirects.map(([source, destination]) => ({ source, destination, permanent: false }));
  },
};

export default nextConfig;
