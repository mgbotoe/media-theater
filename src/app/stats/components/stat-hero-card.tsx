interface StatHeroCardProps {
	icon: React.ReactNode;
	label: string;
	value: string | number;
	gradient: string;
}

export function StatHeroCard({ icon, label, value, gradient }: StatHeroCardProps) {
	return (
		<div
			className="relative overflow-hidden rounded-2xl p-5 text-white shadow-lg"
			style={{ background: gradient }}
		>
			<div className="absolute -right-3 -top-3 opacity-10">{icon}</div>
			<div className="relative">
				<p className="font-heading text-3xl font-bold">{value}</p>
				<p className="mt-1 text-xs font-medium opacity-80">{label}</p>
			</div>
		</div>
	);
}
