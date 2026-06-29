import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Domain types are shared as a workspace package; transpile so the app can
  // consume its TS source directly during dev without a prebuild step.
  transpilePackages: ["@duancanhan/types"],
  typedRoutes: true,
};

export default nextConfig;
