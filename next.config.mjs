/** @type {import('next').NextConfig} */
// In production the browser talks to this site only; Vercel forwards /api and /socket.io to the backend (BACKEND_URL).
const backendOrigin = process.env.BACKEND_URL ? new URL(process.env.BACKEND_URL).origin : "";

const nextConfig = {
  rewrites() {
    if (!backendOrigin) return [];
    return [
      { source: "/api/:path*", destination: `${backendOrigin}/api/:path*` },
      { source: "/socket.io/:path*", destination: `${backendOrigin}/socket.io/:path*` },
    ];
  },
  allowedDevOrigins: ["192.168.220.47"],
  /* config options here */
  headers() {
    return [{ source: "/:purpose(register|feedback)/:token", headers: [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Cache-Control", value: "no-store" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ] }];
  },
  experimental: {
    agentFeedback: true,
  },
  reactCompiler: true,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
