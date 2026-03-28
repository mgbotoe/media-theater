import { Film } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
			<Film className="h-12 w-12 text-text-muted" />
			<h2 className="font-heading text-2xl font-bold text-text-primary">Page not found</h2>
			<p className="text-text-secondary">
				The page you&apos;re looking for doesn&apos;t exist or has been moved.
			</p>
			<Link href="/">
				<Button variant="secondary">Back to Home</Button>
			</Link>
		</div>
	);
}
