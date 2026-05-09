/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config, { isServer }) => {
    // yahoo-finance2 ships test files we don't need
    config.externals = config.externals || [];
    if (isServer) {
      config.externals.push({
        "@std/testing/mock": "commonjs @std/testing/mock",
      });
    }
    config.resolve.fallback = {
      ...config.resolve.fallback,
      "@std/testing/mock": false,
    };
    return config;
  },
};

module.exports = nextConfig;
