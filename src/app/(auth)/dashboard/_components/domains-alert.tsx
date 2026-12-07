import { ExternalLink, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { describeDaysLeft, formatDay, PAYMENT_URL } from '@/lib/domains'
import type { DomainRow } from '../domains/_data-access/get-domains'

export function DomainsAlert({ domains }: { domains: DomainRow[] }) {
	const pending = domains.filter((domain) => domain.status !== 'publicado')
	if (pending.length === 0) return null

	return (
		<section className="rounded-[2px] border border-amber-500/25 bg-amber-500/10 p-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="flex items-center gap-2 font-medium text-amber-400">
					<TriangleAlert className="size-4" />
					Domínios para pagar ({pending.length})
				</h2>
				<div className="flex items-center gap-4 font-mono text-xs">
					<Link href="/dashboard/domains" className="hover:underline">
						Ver domínios
					</Link>
					<a
						href={PAYMENT_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="flex items-center gap-1 hover:underline"
					>
						Pagar
						<ExternalLink className="size-3" />
					</a>
				</div>
			</div>
			<ul className="mt-3 flex flex-col gap-1 font-mono text-xs">
				{pending.map((domain) => (
					<li key={domain.id} className="flex flex-wrap gap-x-2">
						<span className="uppercase text-foreground">{domain.name}</span>
						<span
							className={
								domain.status === 'congelado'
									? 'text-red-400'
									: 'text-amber-400'
							}
						>
							{describeDaysLeft(domain.daysLeft)}
						</span>
						<span className="text-foreground/40">
							{formatDay(domain.expiresOn)}
						</span>
					</li>
				))}
			</ul>
		</section>
	)
}
