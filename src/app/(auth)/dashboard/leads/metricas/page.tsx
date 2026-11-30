import { requirePermission } from '@/lib/permissions'
import { LeadsNav } from '../_components/leads-nav'
import { getMetricsData } from '../_data-access/get-leads'

export const dynamic = 'force-dynamic'

function pct(value: number | null): string {
	return value == null ? '—' : `${value}%`
}

function hours(value: number | null): string {
	if (value == null) return '—'
	if (value < 1) return `${Math.round(value * 60)} min`
	if (value < 48) return `${value.toFixed(1)} h`
	return `${Math.round(value / 24)} dias`
}

function BucketTable({
	title,
	rows,
}: {
	title: string
	rows: {
		key: string
		label: string
		contacted: number
		replied: number
		closed: number
		replyRate: number | null
		closeRate: number | null
	}[]
}) {
	return (
		<section className="rounded-[2px] border border-white/10 bg-card">
			<h2 className="border-b border-white/5 px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-foreground/50">
				{title}
			</h2>
			{rows.length === 0 ? (
				<p className="px-4 py-8 text-center font-mono text-xs text-foreground/30">
					Sem dados ainda.
				</p>
			) : (
				<div className="overflow-x-auto">
					<table className="w-full min-w-[520px]">
						<thead>
							<tr className="border-b border-white/5">
								{[
									'Grupo',
									'Contatados',
									'Responderam',
									'Fecharam',
									'Resposta',
									'Fechamento',
								].map((header) => (
									<th
										key={header}
										className="px-4 py-2 text-left font-mono text-[10px] uppercase tracking-widest text-foreground/40"
									>
										{header}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{rows.map((row) => (
								<tr
									key={row.key}
									className="border-b border-white/5 last:border-0"
								>
									<td className="px-4 py-2 text-sm">{row.label}</td>
									<td className="px-4 py-2 font-mono text-xs text-foreground/60">
										{row.contacted}
									</td>
									<td className="px-4 py-2 font-mono text-xs text-foreground/60">
										{row.replied}
									</td>
									<td className="px-4 py-2 font-mono text-xs text-foreground/60">
										{row.closed}
									</td>
									<td className="px-4 py-2 font-mono text-xs text-primary">
										{pct(row.replyRate)}
									</td>
									<td className="px-4 py-2 font-mono text-xs text-emerald-600 dark:text-emerald-400">
										{pct(row.closeRate)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</section>
	)
}

export default async function MetricsPage() {
	await requirePermission('billing:read')
	const metrics = await getMetricsData()

	const cards = [
		{
			label: 'Contatados',
			value: metrics.totals.contacted,
			hint: 'receberam a primeira mensagem',
		},
		{
			label: 'Responderam',
			value: metrics.totals.replied,
			hint: `taxa de ${pct(metrics.totals.replyRate)}`,
		},
		{
			label: 'Fecharam',
			value: metrics.totals.closed,
			hint: `taxa de ${pct(metrics.totals.closeRate)}`,
		},
		{
			label: 'Tempo de resposta',
			value: hours(metrics.medianReplyHours),
			hint: 'mediana entre envio e resposta',
		},
	]

	return (
		<div className="flex flex-col gap-6">
			<div>
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h1 className="font-sentient text-3xl font-bold text-foreground">
							Métricas
						</h1>
						<p className="mt-1 font-mono text-sm text-foreground/40">
							O que está funcionando: oferta, categoria e velocidade de
							resposta.
						</p>
					</div>
				</div>
				<div className="mt-4">
					<LeadsNav />
				</div>
			</div>

			{metrics.lowSample && (
				<div className="rounded-[2px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 font-mono text-xs text-amber-700 dark:text-amber-300">
					Amostra pequena ({metrics.totals.contacted} contatados). Os números
					oscillam muito; use como referência, não como conclusão.
				</div>
			)}

			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{cards.map((card) => (
					<div
						key={card.label}
						className="rounded-[2px] border border-white/10 bg-card p-4"
					>
						<p className="font-mono text-[10px] uppercase tracking-widest text-foreground/40">
							{card.label}
						</p>
						<p className="mt-2 font-sentient text-3xl font-bold">
							{card.value}
						</p>
						<p className="mt-1 font-mono text-[10px] text-foreground/30">
							{card.hint}
						</p>
					</div>
				))}
			</div>

			<div className="grid gap-4 xl:grid-cols-2">
				<BucketTable title="Por oferta" rows={metrics.byOffer} />
				<BucketTable title="Por categoria" rows={metrics.byCategory} />
			</div>
		</div>
	)
}
