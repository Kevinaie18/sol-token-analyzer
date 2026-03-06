/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ['image/webp'],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
