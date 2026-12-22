import type { NextConfig } from "next";

// No Content-Security-Policy yet: Next inlines scripts, so it needs nonces and a test pass.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The scan screen uses the camera; nothing else needs sensors.
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["xlsx"],
  // Identity/reference forms can contain credentials and personal identifiers.
  logging: {
    serverFunctions: false,
    incomingRequests: {
      ignore: [
        /^\/(?:user-management|group-user|hak-akses-menu|profile)(?:\/|\?|$)/,
      ],
    },
  },
  // Excel imports accept files up to 2 MB (checked in each action); the
  // default 1 MB Server Action body limit rejected them before that check.
  // 3 MB leaves room for the multipart overhead and the other form fields.
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
