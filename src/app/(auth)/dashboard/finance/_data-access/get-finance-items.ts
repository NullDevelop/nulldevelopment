import type { FinanceItem, FinanceKind } from '@/lib/finance'
import { prisma } from '@/lib/prisma'

export async function getFinanceItems(): Promise<FinanceItem[]> {
	const entries = await prisma.financeEntry.findMany({
		orderBy: { createdAt: 'asc' },
	})

	return entries.map((entry) => ({
		id: entry.id,
		kind: entry.kind as FinanceKind,
		description: entry.description,
		category: entry.category,
		amountCents: entry.amountCents,
		account: entry.account,
		date: entry.date.toISOString().slice(0, 10),
		monthly: entry.monthly,
		endsOn: entry.endsOn,
	}))
}
