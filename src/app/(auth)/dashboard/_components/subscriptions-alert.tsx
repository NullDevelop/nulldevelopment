import { TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/billing-format'
import { daysUntil, describeDaysLeft, formatDay } from '@/lib/domains'
import { subscriptionStatus } from '@/lib/subscriptions'
import type { SubscriptionRow } from '../subscriptions/_data-access/get-subscriptions'

export function SubscriptionsAlert({
	subscriptions,
	today,
}: {
	subscriptions: SubscriptionRow[]
	today: string
}) {
	const pending = subscriptions.flatMap((subscription) => {
		const status = subscriptionStatus(subscription, today)
		return status === 'atrasada' || status === 'vence em breve'
			? [{ ...subscription, status }]
			: []
	})
	if (pending.length === 0) return null

	return (
		<section className="rounded-[2px] border border-amber-500/25 bg-amber-500/10 p-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="flex items-center gap-2 font-medium text-amber-400">
					<TriangleAlert className="size-4" />
					Cobranças para receber ({pending.length})
				</h2>
				<Link
					href="/dashboard/subscriptions"
					className="font-mono text-xs hover:underline"
				>
					Ver mensalidades
				</Link>
			</div>
			<ul className="mt-3 flex flex-col gap-1 font-mono text-xs">
				{pending.map((charge) => (
					<li key={charge.id} className="flex flex-wrap gap-x-2">
						<span className="text-foreground">
							{charge.clientName} · {charge.service}
						</span>
						<span>{formatCurrency(charge.amountCents / 100)}</span>
						<span
							className={
								charge.status === 'atrasada' ? 'text-red-400' : 'text-amber-400'
							}
						>
							{describeDaysLeft(daysUntil(charge.nextDueOn, today))}
						</span>
						<span className="text-foreground/40">
							{formatDay(charge.nextDueOn)}
						</span>
					</li>
				))}
			</ul>
		</section>
	)
}
