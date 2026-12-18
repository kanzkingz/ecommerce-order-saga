import type { NextConfig } from 'next'
import path from 'node:path'

const nextConfig: NextConfig = {
  output: 'standalone',
  devIndicators: { position: 'bottom-right' },
  turbopack: {
    // monorepo root: pnpm keeps the real packages in ../../node_modules/.pnpm
    root: path.join(__dirname, '../..'),
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  outputFileTracingRoot: path.join(__dirname, '../..'),
}

export default nextConfig
