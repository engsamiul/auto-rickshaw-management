import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: "http://runasp.net*",
      },
    ];
  },
};

export default nextConfig;
