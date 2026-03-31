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
};

export default nextConfig;
