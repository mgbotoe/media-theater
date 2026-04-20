"use client";

import Image from "next/image";
import { useState } from "react";
import { tmdbPosterUrl } from "@/lib/constants";
import { PosterFallback } from "./poster-fallback";

type SafePosterBase = {
	posterPath: string | null | undefined;
	title: string;
	className?: string;
	priority?: boolean;
	size?: "sm" | "md" | "lg" | "original";
};

type SafePosterFill = SafePosterBase & {
	fill: true;
	sizes?: string;
};

type SafePosterFixed = SafePosterBase & {
	fill?: false;
	width: number;
	height: number;
	sizes?: string;
};

type SafePosterProps = SafePosterFill | SafePosterFixed;

/**
 * Wraps Next/Image with an onError → PosterFallback swap.
 * Handles TMDB CDN 404s that tmdbPosterUrl() cannot detect (it only null-checks the path string).
 * Callers keep their existing fill/width+height mode — do not change the sizing mode on migration.
 */
export function SafePoster(props: SafePosterProps) {
	const [failed, setFailed] = useState(false);
	const { posterPath, title, className, priority, size = "md" } = props;

	const posterUrl = tmdbPosterUrl(posterPath ?? null, size);

	if (!posterUrl || failed) {
		return <PosterFallback title={title} className={className} />;
	}

	if (props.fill) {
		return (
			<Image
				src={posterUrl}
				alt={title}
				fill
				sizes={props.sizes}
				priority={priority}
				className={className}
				onError={() => setFailed(true)}
			/>
		);
	}

	return (
		<Image
			src={posterUrl}
			alt={title}
			width={props.width}
			height={props.height}
			sizes={props.sizes}
			priority={priority}
			className={className}
			onError={() => setFailed(true)}
		/>
	);
}
