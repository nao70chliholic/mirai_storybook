import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  serverExternalPackages: ['discord.js'],
  output: 'standalone',
  experimental: {
    turbopack: {
      // @ts-ignore
      root: process.cwd(),
    }
  }
};

export default nextConfig;
