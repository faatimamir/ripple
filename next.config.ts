import type { NextConfig } from "next";
const nextConfig: NextConfig = { poweredByHeader: false, reactStrictMode: true, serverExternalPackages: ["ipaddr.js"] };
export default nextConfig;