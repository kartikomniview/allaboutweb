import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL("https://aawsite.s3.ap-south-1.amazonaws.com/**")],
    // On IPv6-only networks (NAT64, e.g. Jio) S3's hostname resolves to 64:ff9b:: addresses,
    // which Next treats as private and refuses to fetch. Allowed only in `next dev`;
    // remotePatterns still limits images to our S3 bucket.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
