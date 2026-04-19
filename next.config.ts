import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "image.tmdb.org",
				pathname: "/t/p/**",
			},
			{
				protocol: "https",
				hostname: "s4.anilist.co",
				pathname: "/file/anilistcdn/**",
			},
		],
		formats: ["image/avif", "image/webp"],
		deviceSizes: [640, 750, 828, 1080, 1200, 1920],
		imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
		qualities: [75],
		minimumCacheTTL: 86400,
	},
	// Public share URLs — /share/stats, /share/stats/year/2025, etc. serve the
	// regular pages but demo mode is forced (see src/lib/demo.ts). Lets Dina
	// share one link without worrying about viewer logins.
	async rewrites() {
		return [
			{
				source: "/share",
				destination: "/",
			},
			{
				source: "/share/:path*",
				destination: "/:path*",
			},
		];
	},
};

export default nextConfig;
