import type { Metadata } from "next";
import { IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Footer } from "@/components/layout/footer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NavBar } from "@/components/layout/nav-bar";
import { RouteProgress } from "@/components/layout/route-progress";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
	variable: "--font-ibm-plex",
	subsets: ["latin"],
	weight: ["300", "400", "500", "600"],
	display: "swap",
});

const spaceGrotesk = Space_Grotesk({
	variable: "--font-space-grotesk",
	subsets: ["latin"],
	display: "swap",
});

export const metadata: Metadata = {
	title: {
		default: "CineVault",
		template: "%s | CineVault",
	},
	description: "Your personal AI-powered media theater",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html
			lang="en"
			className={`${ibmPlexSans.variable} ${spaceGrotesk.variable}`}
			suppressHydrationWarning
		>
			<body className="min-h-screen bg-background text-text-primary font-body antialiased">
				<ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem={false}>
					<RouteProgress />
					<NavBar />
					<main className="flex-1 pb-16 md:pb-0">{children}</main>
					<Footer />
					<ScrollToTop />
					<MobileNav />
				</ThemeProvider>
			</body>
		</html>
	);
}
