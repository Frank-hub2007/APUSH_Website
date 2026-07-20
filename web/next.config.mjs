/** @type {import('next').NextConfig} */
const nextConfig = {
  // Server-backed app (no longer a static export). Runs on the Node runtime so
  // it can use better-sqlite3, JWT session cookies, and admin write-CRUD.
  // better-sqlite3 is a native module — keep it out of the webpack bundle so
  // the server can require the prebuilt binary directly. (Named
  // serverExternalPackages in Next 15; in 14.2.x it lives under experimental.)
  experimental: {
    serverComponentsExternalPackages: ["better-sqlite3"],
  },
  images: {
    // We render external public-domain images (Wikimedia Commons) via <img>;
    // keep optimization off so we don't need the image optimization server.
    unoptimized: true,
  },
};

export default nextConfig;
