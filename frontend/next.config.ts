import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    domains: ['pub-dc8dbd119fcc4c558ca2d46c5bf7b03d.r2.dev'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.r2.dev'
      }
    ]
  }
}

export default nextConfig
