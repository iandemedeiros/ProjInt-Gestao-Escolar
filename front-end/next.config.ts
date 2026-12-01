import type { NextConfig } from "next";

// Endereço do API Gateway (NestJS). Configure em .env.local -> API_URL.
const API_URL = (process.env.API_URL ?? "http://localhost:3000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // O navegador chama /api/... no próprio front e o Next repassa para o Gateway.
  // Assim não há problema de CORS nem conflito de porta com o Gateway (3000).
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
