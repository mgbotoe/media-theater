import Image from "next/image";

export function Footer() {
	return (
		<footer className="mt-32 border-t border-rule bg-background px-6 py-16 md:px-12">
			<div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-3">
				<div>
					<h4 className="mb-4 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase font-medium">
						The rule
					</h4>
					<p className="font-serif text-base italic text-ink-2 leading-relaxed">
						One brand. One signal. Everything else earns its place in ink-grey.
					</p>
				</div>

				<div>
					<h4 className="mb-4 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase font-medium">
						Integrations
					</h4>
					<p className="text-[13px] text-ink-dim leading-relaxed">
						<a
							href="https://trakt.tv"
							target="_blank"
							rel="noopener noreferrer"
							className="hover:text-brand-ink"
						>
							Trakt
						</a>{" "}
						·{" "}
						<a
							href="https://www.themoviedb.org"
							target="_blank"
							rel="noopener noreferrer"
							className="hover:text-brand-ink"
						>
							TMDB
						</a>{" "}
						·{" "}
						<a
							href="https://mdblist.com"
							target="_blank"
							rel="noopener noreferrer"
							className="hover:text-brand-ink"
						>
							MDBList
						</a>
					</p>
					<p className="mt-2 text-[13px] text-ink-dim leading-relaxed">
						Real-Debrid · Torrentio · AI by{" "}
						<a
							href="https://anthropic.com"
							target="_blank"
							rel="noopener noreferrer"
							className="hover:text-brand-ink"
						>
							Claude
						</a>
					</p>
				</div>

				<div>
					<h4 className="mb-4 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase font-medium">
						Est. MMXXVI
					</h4>
					<div className="flex items-center gap-2">
						<Image src="/icon-32.png" alt="" width={20} height={20} className="rounded" />
						<span className="font-serif text-base text-ink-2">
							Cine<em className="text-brand">Vault</em>
						</span>
					</div>
					<p className="mt-3 text-[13px] text-ink-dim leading-relaxed">
						A private theater for a single viewer.
					</p>
					<p className="mt-6 font-mono text-[10px] tracking-[0.2em] text-ink-whisper uppercase">
						This product uses the TMDB API but is not endorsed or certified by TMDB.
					</p>
				</div>
			</div>
		</footer>
	);
}
