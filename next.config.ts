import type { NextConfig } from 'next';

const withPWA = require("next-pwa")({
  dest: "public",
  register: true,
  skipWaiting: true,
  // Exclude files from caching that are often updated or large.
  // For example, you can exclude the admin part of your app from the PWA cache.
  publicExcludes: ['!noprecache/**/*', '/admin/**/*'],
  // Custom worker to handle PDF caching.
  // Note: if you have other service worker logic, you might need to combine them.
  sw: 'sw.js',
});

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: process.env.CI === 'true', // ONLY ignore in CI, not dev
  },
  eslint: {
    ignoreDuringBuilds: process.env.CI === 'true',
  },

  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'placehold.co', pathname: '/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: 'picsum.photos', pathname: '/**' },
      { protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' },
      { protocol: 'https', hostname: 'ezogujldmpxycodwboos.supabase.co', pathname: '/**' },
    ],
  },

  serverExternalPackages: ["@aws-sdk/*"],

  experimental: {
    turbo: {
      // no unnecessary aliasing
    },
  },
};

export default withPWA(nextConfig);
