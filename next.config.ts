import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  images: {
    formats: ["image/webp", "image/avif"],
  },

  async headers() {
    return [
      {
        source: "/static/earth/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/card/gaia-space.vcf",
        headers: [
          {
            key: "Content-Type",
            value: "text/vcard; charset=utf-8",
          },
          {
            key: "Content-Disposition",
            value: 'inline; filename="GAIA-SPACE.vcf"',
          },
        ],
      },
      {
        source: "/gaia-space.vcf",
        headers: [
          {
            key: "Content-Type",
            value: "text/vcard; charset=utf-8",
          },
          {
            key: "Content-Disposition",
            value: 'inline; filename="GAIA-SPACE.vcf"',
          },
        ],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: "/mission",
        destination: "/missions",
        permanent: true,
      },
    ];
  },

  async rewrites() {
    return [
      {
        source: "/card",
        destination: "/card/index.html",
      },
      {
        source: "/gaia-space.vcf",
        destination: "/card/gaia-space.vcf",
      },
    ];
  },
};

export default nextConfig;
