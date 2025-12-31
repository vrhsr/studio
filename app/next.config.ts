
import type { NextConfig } from 'next';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const withPWA = require("next-pwa")({
  dest: "public",
  register: true,
  skipWaiting: true,
  publicExcludes: ['!noprecache/**/*', '/admin/**/*'],
  sw: 'sw.js',
});

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: process.env.CI === 'true',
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
    turbo: {},
  },
  webpack: (config, { isServer }) => {
    // Copy the pdf.js worker to the public directory
    if (!isServer) {
      config.plugins.push(
        new CopyWebpackPlugin({
          patterns: [
            {
              from: 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
              to: 'public/pdf.worker.min.js',
            },
          ],
        })
      );
    }
    // This is required by pdfjs-dist
    config.resolve.alias.canvas = false;
    
    return config;
  },
};

export default withPWA(nextConfig);
