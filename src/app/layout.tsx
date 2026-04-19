import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { DemoRouteGuard } from "@/components/layout/demo-route-guard";
import { Footer } from "@/components/layout/footer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NavBar } from "@/components/layout/nav-bar";
import { RouteProgress } from "@/components/layout/route-progress";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { SwRegister } from "@/components/layout/sw-register";
import { TraktAutoSync } from "@/components/layout/trakt-auto-sync";
import { DiaryProvider } from "@/lib/hooks/diary-context";
import { TraktProgressProvider } from "@/lib/hooks/trakt-progress-context";
import { TvProgressProvider } from "@/lib/hooks/tv-progress-context";
import "./globals.css";

const fraunces = Fraunces({
	variable: "--font-fraunces",
	subsets: ["latin"],
	axes: ["opsz"],
	style: ["normal", "italic"],
	display: "swap",
});

const inter = Inter({
	variable: "--font-inter",
	subsets: ["latin"],
	display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
	variable: "--font-jbm",
	subsets: ["latin"],
	display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://media-theater.vercel.app";

export const metadata: Metadata = {
	title: {
		default: "CineVault",
		template: "%s | CineVault",
	},
	description: "Your personal AI-powered media theater",
	manifest: "/manifest.json",
	icons: {
		icon: "/favicon.ico",
		apple: "/icon-192.png",
	},
	metadataBase: new URL(SITE_URL),
	openGraph: {
		type: "website",
		siteName: "CineVault",
		title: "CineVault",
		description: "Your personal AI-powered media theater",
		images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "CineVault" }],
	},
	twitter: {
		card: "summary_large_image",
		title: "CineVault",
		description: "Your personal AI-powered media theater",
		images: ["/og-image.png"],
	},
};

export const viewport: Viewport = {
	themeColor: "#BD5D2F",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html
			lang="en"
			className={`${fraunces.variable} ${inter.variable} ${jetbrainsMono.variable}`}
			suppressHydrationWarning
		>
			<head>
				<link rel="apple-touch-icon" href="/icon-192.png" />
			</head>
			<body className="min-h-screen bg-background text-text-primary font-body antialiased">
				<ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem={false}>
					<DiaryProvider>
						<TvProgressProvider>
							<TraktProgressProvider>
								<SwRegister />
								<TraktAutoSync />
								<DemoRouteGuard />
								<RouteProgress />
								<NavBar />
								<main
									className="min-h-[calc(100vh-4rem)] pb-14 md:pb-0"
									style={{ paddingTop: "calc(3.5rem + var(--demo-offset, 0px))" }}
								>
									{children}
								</main>
								<Footer />
								<ScrollToTop />
								<MobileNav />
								<div className="grain" aria-hidden="true" />
							</TraktProgressProvider>
						</TvProgressProvider>
					</DiaryProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
