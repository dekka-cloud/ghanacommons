import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Each page is written as folder/index.html, which every static host serves at the bare path.
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
