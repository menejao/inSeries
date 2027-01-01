import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Headers de seguranca basicos em todas as rotas. CSP completa fica para uma
  // etapa propria (precisa mapear scripts/estilos/fontes reais para nao quebrar a UI).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }
        ]
      }
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org"
      }
    ],
    // Local placeholder poster/backdrop art (public/dev-media) ships as SVG for the seeded dev
    // catalog, since real TMDb photos require network access this sandbox doesn't have. The
    // generator is fully trusted (no user input), so a sandboxed CSP is enough to keep this safe.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;"
  }
};

export default nextConfig;
