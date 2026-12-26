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
    // The canvas author's test stage reads pictures from public/, so tracing copies the whole folder (over 150 MB)
    // into every function that imports it. Vercel then splits the routes to stay under its size limit and passes the
    // Hobby plan's 12 functions. The CDN serves public/, and the stage needs Chromium, which Vercel does not have.
    outputFileTracingExcludes: desktop.output ? {} : { '/api/**': ['./public/**'] },
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
}

module.exports = nextConfig
