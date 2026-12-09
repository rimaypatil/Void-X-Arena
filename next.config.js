/** @type {import('next').NextConfig} */
const path = require('path');

const isMobileBuild = process.env.BUILD_MOBILE === 'true';

const nextConfig = {
  ...(isMobileBuild ? { output: 'export' } : {}),
  reactStrictMode: true,
  transpilePackages: ['lucide-react', 'framer-motion'],
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname, 'src'),
    };
    return config;
  },
};

module.exports = nextConfig;
