import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The skin care site lives in app/templates, but visitors only ever see /skin-care.
  rewrites: async () => [{ source: "/skin-care/:path*", destination: "/templates/skin-care/:path*" }],
  redirects: async () => [{ source: "/templates/skin-care/:path*", destination: "/skin-care/:path*", permanent: true }],
  images: {
    remotePatterns: [new URL("https://aawsite.s3.ap-south-1.amazonaws.com/**")],
    // On IPv6-only networks (NAT64, e.g. Jio) S3's hostname resolves to 64:ff9b:: addresses,
    // which Next treats as private and refuses to fetch. Allowed only in `next dev`;
    // remotePatterns still limits images to our S3 bucket.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
