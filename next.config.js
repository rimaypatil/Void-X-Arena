/** @type {import('next').NextConfig} */
const isMobileBuild = process.env.BUILD_MOBILE === 'true';

const nextConfig = {
  ...(isMobileBuild ? { output: 'export' } : {}),
  reactStrictMode: true,
  transpilePackages: ['lucide-react', 'framer-motion'],
  images: {
    unoptimized: true,
  },
}

module.exports = nextConfig


