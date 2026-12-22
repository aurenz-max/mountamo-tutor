// Set only by desktop/scripts/build.mjs (the Windows app). Unset, the web build and `next dev` are unchanged.
// Its own distDir, so a desktop build never touches the dev server's .next.
const desktop = process.env.LUMINA_DESKTOP === '1'
  ? { output: 'standalone', distDir: '.next-desktop' }
  : {}

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...desktop,
  experimental: {
    // Next 14.0.4 defaults this off. Release each compiler's memory before
    // starting the next compiler or collecting page data.
    webpackBuildWorker: true,
    // Bound page-generation concurrency on memory-limited build machines.
    cpus: 2,
    // A native binary, one per platform: webpack must leave it alone so the server loads the right one.
    serverComponentsExternalPackages: ['@resvg/resvg-js'],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
}

module.exports = nextConfig
