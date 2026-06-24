import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  serverExternalPackages: ['discord.js'],
  output: 'standalone',
};

export default nextConfig;
