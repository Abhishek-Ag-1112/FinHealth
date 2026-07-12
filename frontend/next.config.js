/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const validApiUrl = (apiUrl.startsWith('http://') || apiUrl.startsWith('https://')) ? apiUrl : 'http://localhost:8000';
    return [
      {
        source: '/api/backend/:path*',
        destination: `${validApiUrl}/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
