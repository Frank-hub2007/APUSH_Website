/** @type {import('next').NextConfig} */
const nextConfig = {
  // Server-backed app (no static export). Runs on the Node runtime so it can
  // use Postgres (pg), JWT session cookies, and admin write-CRUD. `pg` is pure
  // JS, so no native-module externalization is needed.
  images: {
    // We render external public-domain images (Wikimedia Commons) via <img>;
    // keep optimization off so we don't need the image optimization server.
    unoptimized: true,
  },
};

export default nextConfig;
