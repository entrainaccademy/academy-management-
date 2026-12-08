/** @type {import('next').NextConfig} */
const nextConfig = {
  // allowedDevOrigins: [],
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
