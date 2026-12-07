import { daysUntil, getDomainStatus, todayInSaoPaulo } from '@/lib/domains'
import { prisma } from '@/lib/prisma'

export async function getDomains() {
	const domains = await prisma.domain.findMany({
		orderBy: [{ expiresOn: 'asc' }, { name: 'asc' }],
	})
	const today = todayInSaoPaulo()

	return domains.map((domain) => {
		const expiresOn = domain.expiresOn.toISOString().slice(0, 10)
		return {
			id: domain.id,
			name: domain.name,
			expiresOn,
			contact: domain.contact,
			status: getDomainStatus(expiresOn, today),
			daysLeft: daysUntil(expiresOn, today),
		}
	})
}

export type DomainRow = Awaited<ReturnType<typeof getDomains>>[number]
