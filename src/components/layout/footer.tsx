import Image from "next/image";

export function Footer() {
	return (
		<footer className="border-t border-border bg-surface/50 py-8">
			<div className="mx-auto max-w-7xl px-4 md:px-8">
				<div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
					<div className="flex items-center gap-2">
						<Image src="/icon-32.png" alt="" width={20} height={20} className="rounded" />
						<span className="font-heading text-sm font-bold text-text-primary">CineVault</span>
					</div>

					<div className="space-y-1 text-xs text-text-muted">
						<p>
							Film data from{" "}
							<a
								href="https://www.themoviedb.org"
								target="_blank"
								rel="noopener noreferrer"
								className="text-text-secondary hover:text-accent-teal"
							>
								TMDB
							</a>
							{" & "}
							<a
								href="https://mdblist.com"
								target="_blank"
								rel="noopener noreferrer"
								className="text-text-secondary hover:text-accent-teal"
							>
								MDBList
							</a>
							. AI powered by{" "}
							<a
								href="https://anthropic.com"
								target="_blank"
								rel="noopener noreferrer"
								className="text-text-secondary hover:text-accent-teal"
							>
								Claude
							</a>
							.
						</p>
						<p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
					</div>
				</div>
			</div>
		</footer>
	);
}
