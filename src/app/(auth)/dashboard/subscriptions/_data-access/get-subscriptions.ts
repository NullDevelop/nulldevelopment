import { prisma } from '@/lib/prisma'
import type { Cycle, QuoteForSubscriptions } from '@/lib/subscriptions'

export interface SubscriptionRow {
	id: string
	clientId: string | null
	clientName: string
	phone: string | null
	service: string
	amountCents: number
	cycle: Cycle
	/** AAAA-MM-DD */
	nextDueOn: string
	endsOn: string | null
	active: boolean
	/** Vencimento do último recebimento, que dá para desfazer. */
	lastPaidDueOn: string | null
}

const day = (date: Date) => date.toISOString().slice(0, 10)

export async function getSubscriptions(): Promise<SubscriptionRow[]> {
	const subscriptions = await prisma.subscription.findMany({
		orderBy: [{ active: 'desc' }, { nextDueOn: 'asc' }],
		include: { entries: { orderBy: { dueOn: 'desc' }, take: 1 } },
	})

	return subscriptions.map((subscription) => {
		const lastDue = subscription.entries[0]?.dueOn
		return {
			id: subscription.id,
			clientId: subscription.clientId,
			clientName: subscription.clientName,
			phone: subscription.phone,
			service: subscription.service,
			amountCents: subscription.amountCents,
			cycle: subscription.cycle as Cycle,
			nextDueOn: day(subscription.nextDueOn),
			endsOn: subscription.endsOn ? day(subscription.endsOn) : null,
			active: subscription.active,
			lastPaidDueOn: lastDue ? day(lastDue) : null,
		}
	})
}

export interface QuoteOption extends QuoteForSubscriptions {
	id: string
	label: string
	clientId: string | null
	clientName: string
	phone: string | null
}

export async function getSubscriptionOptions() {
	const [clients, quotes, accounts] = await Promise.all([
		prisma.client.findMany({
			orderBy: { name: 'asc' },
			select: { id: true, name: true, phone: true },
		}),
		prisma.quote.findMany({
			orderBy: { createdAt: 'desc' },
			include: {
				items: { orderBy: { order: 'asc' } },
				bonuses: { orderBy: { order: 'asc' } },
				client: { select: { phone: true } },
			},
		}),
		prisma.financeEntry.findMany({
			where: { account: { not: null } },
			distinct: ['account'],
			select: { account: true },
		}),
	])

	return {
		clients,
		accounts: accounts.flatMap((entry) => entry.account ?? []),
		quotes: quotes
			.filter(
				(quote) =>
					quote.items.some((item) => item.monthlyFee > 0) ||
					quote.bonuses.some((bonus) => bonus.renewalFee > 0),
			)
			.map(
				(quote): QuoteOption => ({
					id: quote.id,
					label: `${quote.number} · ${quote.clientName}`,
					clientId: quote.clientId,
					clientName: quote.clientName,
					phone: quote.clientPhone ?? quote.client?.phone ?? null,
					items: quote.items,
					bonuses: quote.bonuses,
				}),
			),
	}
}
