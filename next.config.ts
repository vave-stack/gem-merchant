import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: process.env.PLAYROOM_GEM_BASE_PATH || "",
};

export default nextConfig;
