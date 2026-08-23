import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Ensure no server-side rendering conflicts with IndexedDB
  reactStrictMode: true,
};

export default nextConfig;
