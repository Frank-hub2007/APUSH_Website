/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pure client-side app: export static HTML so the repo can be deployed to
  // Vercel, Netlify, or GitHub Pages without a server (acceptance criterion #5).
  output: "export",
  trailingSlash: true,
  images: {
    // We render external public-domain images (Wikimedia Commons) via <img>,
    // and static-export cannot run the image optimization server.
    unoptimized: true,
  },
};

export default nextConfig;
